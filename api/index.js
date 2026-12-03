// Monitor de ruído - API (Vercel Serverless + Neon Postgres)
// Feito por Guilherme Meloni De Souza (UEMG Ituiutaba)
const express = require('express'), crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');

const sql = neon(process.env.DATABASE_URL || 'postgresql://x:x@localhost/x');
const SECRET = process.env.SESSION_SECRET || '';

let pronto = null; // cria as tabelas uma vez por instância (prefixo mr_ para não colidir com outros projetos no mesmo banco)
const iniciar = () => pronto || (pronto = (async () => {
  await sql`create table if not exists mr_usuarios(id serial primary key, nome text not null, hash text not null, sal text not null, ip text, criado double precision)`;
  await sql`create unique index if not exists mr_usuarios_nome on mr_usuarios (lower(nome))`;
  await sql`create table if not exists mr_reclamacoes(id serial primary key, uid integer, sensor text, tipo text, texto text, nivel double precision, criado double precision)`;
})().catch(e => { pronto = null; throw e; }));

// sessão em cookie assinado (HMAC), sem tabela de sessões
const assinar = p => { const d = Buffer.from(JSON.stringify(p)).toString('base64url'); return d + '.' + crypto.createHmac('sha256', SECRET).update(d).digest('base64url'); };
function ler(tk) {
  if (!tk || !SECRET) return null;
  const [d, s] = tk.split('.'); if (!d || !s) return null;
  const e = crypto.createHmac('sha256', SECRET).update(d).digest('base64url');
  if (e.length !== s.length || !crypto.timingSafeEqual(Buffer.from(e), Buffer.from(s))) return null;
  try { const p = JSON.parse(Buffer.from(d, 'base64url')); return p.exp > Date.now() ? p : null; } catch (e) { return null; }
}
const cookies = r => Object.fromEntries((r.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(a => a[0]));
const ipDe = r => (r.headers['x-forwarded-for'] || '').split(',')[0].trim() || r.socket.remoteAddress || '';
const hash = (senha, sal) => crypto.scryptSync(senha, sal, 64).toString('hex');
const tentativas = new Map(); // limite simples por instância (melhor esforço)
function limita(k, max, ms) {
  const a = (tentativas.get(k) || []).filter(t => Date.now() - t < ms);
  if (a.length >= max) return false;
  a.push(Date.now()); tentativas.set(k, a); return true;
}
const abrirSessao = (res, u) => res.setHeader('Set-Cookie',
  `sessao=${assinar({ uid: u.id, nome: u.nome, exp: Date.now() + 30 * 864e5 })}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`);

const app = express();
app.use(express.json({ limit: '10kb' }));
app.use(async (req, res, next) => {
  if (!SECRET) return res.status(500).json({ erro: 'Falta a variável SESSION_SECRET no servidor.' });
  try { await iniciar(); } catch (e) { return res.status(500).json({ erro: 'Banco indisponível. Confira a variável DATABASE_URL.' }); }
  req.user = ler(cookies(req).sessao);
  next();
});

app.post('/api/cadastro', async (req, res) => {
  const ip = ipDe(req); if (!limita('c' + ip, 8, 60000)) return res.status(429).json({ erro: 'Muitas tentativas. Aguarde um minuto.' });
  const nome = String(req.body.nome || '').trim(), senha = String(req.body.senha || '');
  if (nome.length < 2 || nome.length > 24) return res.status(400).json({ erro: 'O nome precisa ter de 2 a 24 caracteres.' });
  if (senha.length < 4 || senha.length > 100) return res.status(400).json({ erro: 'A senha precisa ter pelo menos 4 caracteres.' });
  if ((await sql`select 1 from mr_usuarios where lower(nome)=lower(${nome})`).length) return res.status(409).json({ erro: 'Esse nome já está em uso.' });
  const sal = crypto.randomBytes(16).toString('hex');
  try {
    const r = await sql`insert into mr_usuarios(nome,hash,sal,ip,criado) values(${nome},${hash(senha, sal)},${sal},${ip},${Date.now()}) returning id`;
    abrirSessao(res, { id: r[0].id, nome }); res.json({ nome });
  } catch (e) { res.status(409).json({ erro: 'Esse nome já está em uso.' }); }
});
app.post('/api/entrar', async (req, res) => {
  const ip = ipDe(req); if (!limita('e' + ip, 8, 60000)) return res.status(429).json({ erro: 'Muitas tentativas. Aguarde um minuto.' });
  const r = await sql`select * from mr_usuarios where lower(nome)=lower(${String(req.body.nome || '').trim()})`;
  const u = r[0];
  const ok = u && crypto.timingSafeEqual(Buffer.from(hash(String(req.body.senha || ''), u.sal)), Buffer.from(u.hash));
  if (!ok) return res.status(401).json({ erro: 'Nome ou senha incorretos.' });
  await sql`update mr_usuarios set ip=${ip} where id=${u.id}`;
  abrirSessao(res, u); res.json({ nome: u.nome });
});
app.post('/api/sair', (req, res) => { res.setHeader('Set-Cookie', 'sessao=; Path=/; Max-Age=0'); res.json({}); });
app.get('/api/eu', async (req, res) => {
  const n = (await sql`select count(*)::int as n from mr_usuarios`)[0].n;
  res.json({ nome: req.user ? req.user.nome : null, contas: n });
});

app.get('/api/reclamacoes', async (req, res) => {
  res.json(await sql`select r.id, r.sensor, r.tipo, r.texto, r.nivel, r.criado, coalesce(u.nome,'Anônimo') as autor
    from mr_reclamacoes r left join mr_usuarios u on u.id=r.uid order by r.id desc limit 30`);
});
app.post('/api/reclamacao', async (req, res) => {
  if (!limita('r' + ipDe(req), 3, 60000)) return res.status(429).json({ erro: 'Aguarde um pouco antes de enviar outra reclamação.' });
  const b = req.body, nivel = Math.min(140, Math.max(0, +b.nivel || 0));
  const uid = (b.anonimo || !req.user) ? null : req.user.uid;
  await sql`insert into mr_reclamacoes(uid,sensor,tipo,texto,nivel,criado)
    values(${uid},${String(b.sensor || 'Ponto').slice(0, 40)},${String(b.tipo || 'Outro').slice(0, 30)},${String(b.texto || '').slice(0, 280)},${nivel},${Date.now()})`;
  res.json({ ok: true });
});

module.exports = app;
