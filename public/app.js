// Monitor de ruído - interface. Feito por Guilherme Meloni De Souza.
// Toda a medição roda no navegador de cada pessoa; o servidor só guarda contas e reclamações.
const $ = s => document.querySelector(s);
const AREAS = { rural: 'Sítios e fazendas', residencial: 'Área estritamente residencial', misto: 'Área mista, residencial', comercial: 'Área mista, comercial', recreacional: 'Área mista, recreacional', industrial: 'Área industrial' };
const LIM = { rural: [40, 35], residencial: [50, 45], misto: [55, 50], comercial: [60, 55], recreacional: [65, 55], industrial: [70, 60] };
const CAMPUS = [
  { id: 's1', nome: 'Portaria principal', area: 'residencial', x: 16, y: 74, base: 51 },
  { id: 's2', nome: 'Estacionamento', area: 'misto', x: 80, y: 78, base: 55 },
  { id: 's3', nome: 'Área de convivência', area: 'comercial', x: 52, y: 44, base: 56 },
  { id: 's4', nome: 'Laboratórios', area: 'residencial', x: 24, y: 22, base: 43 },
];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const api = async (u, b) => {
  const r = await fetch(u, b ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) } : {});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || 'Algo deu errado.');
  return j;
};
const guardar = (k, v) => { try { localStorage[k] = v; } catch (e) {} };
const COR = { normal: '#17958b', atencao: '#e0a400', alerta: '#d03b2f' };
const NOME_ESTADO = { normal: 'Normal', atencao: 'Atenção', alerta: 'Alerta' };
let sel = 's1', est = null, aba = 'medicao', demo = true, contas = 0, ocLocal = [];
try { demo = localStorage.demo !== '0'; ocLocal = JSON.parse(localStorage.oc || '[]'); } catch (e) {}

// ---------- motor de medição (roda no navegador) ----------
const S = {};
const novo = o => ({ ...o, hist: [], db: 0, media: 0, estado: 'normal', desde: null, boostAte: 0, oc: false });
CAMPUS.forEach(c => S[c.id] = novo({ ...c, tipo: 'campus' }));
const cfg = () => ({ tAtencao: demo ? 20 : 300, tAlerta: demo ? 60 : 900, janela: demo ? 10 : 60 }); // Quadro 3 (demo = 15x mais rápido)
const diurno = () => { const h = new Date().getHours(); return h >= 7 && h < 22; };
const limite = s => LIM[s.area][diurno() ? 0 : 1];
function ingest(s, v) {
  const t = Date.now(), c = cfg();
  s.db = v; s.hist.push({ t, db: v }); if (s.hist.length > 900) s.hist.shift();
  const w = s.hist.slice(-c.janela); // LAeq: média de energia, não de decibéis
  s.media = 10 * Math.log10(w.reduce((a, p) => a + 10 ** (p.db / 10), 0) / w.length);
  if (s.media > limite(s)) {
    if (!s.desde) s.desde = t;
    const d = (t - s.desde) / 1000;
    s.estado = d >= c.tAlerta ? 'alerta' : d >= c.tAtencao ? 'atencao' : 'normal';
    if (s.estado === 'alerta' && !s.oc) {
      s.oc = true;
      const pico = Math.max(...s.hist.filter(p => p.t >= s.desde).map(p => p.db));
      ocLocal.unshift({ nome: s.nome, inicio: s.desde, criado: t, pico, media: s.media }); ocLocal = ocLocal.slice(0, 30);
      guardar('oc', JSON.stringify(ocLocal));
    }
  } else { s.desde = null; s.estado = 'normal'; s.oc = false; }
}
function montar() {
  const c = cfg(), n = Date.now();
  est = { dia: diurno(), demo, tAtencao: c.tAtencao, tAlerta: c.tAlerta, contas,
    sensores: Object.values(S).map(s => ({ tipo: s.tipo, id: s.id, nome: s.nome, area: s.area, x: s.x, y: s.y, limite: limite(s), db: s.db, media: s.media, estado: s.estado, dur: s.desde ? (n - s.desde) / 1000 : 0, real: s.tipo === 'celular' })) };
}
function tick() {
  const t = Date.now() / 1000;
  for (const s of Object.values(S)) {
    if (s.tipo !== 'campus') continue;
    let v = s.base + 4 * Math.sin(t / 37 + s.x) + 2 * Math.sin(t / 7 + s.y) + (Math.random() - .5) * 3;
    if (Math.random() < .01) v += 8;
    if (Date.now() < s.boostAte) v += 22 + Math.random() * 3;
    ingest(s, Math.round(Math.min(110, Math.max(30, v)) * 10) / 10);
  }
  if (S.celular) S.celular.area = $('#micArea').value;
  atualizar();
}
function atualizar() { montar(); render(); if (aba === 'medicao') grafico(); }

// ---------- tela ----------
const barra = $('#barra'), segs = [];
for (let i = 0; i < 36; i++) { const d = document.createElement('div'); barra.insertBefore(d, $('#marca')); segs.push(d); }

function render() {
  if (!est) return;
  const s = est.sensores.find(x => x.id === sel) || est.sensores[0]; sel = s.id;
  $('#btnPico').hidden = s.tipo === 'celular';
  $('#nome').textContent = s.nome;
  $('#area').textContent = `${AREAS[s.area]} · limite de ${s.limite} dB(A) no período ${est.dia ? 'diurno' : 'noturno'}`;
  $('#valor').textContent = s.db ? s.db.toFixed(1) : '--.-';
  $('#media').textContent = s.media ? s.media.toFixed(1) : '--';
  segs.forEach((e, i) => {
    const v = 30 + i * 2, on = s.db >= v;
    e.className = on ? 'on ' + (v <= s.limite ? 'ok' : v <= s.limite + 6 ? 'warn' : 'bad') : '';
  });
  $('#marca').style.left = ((s.limite - 30) / 72 * 100) + '%';
  const selo = $('#selo'); selo.textContent = NOME_ESTADO[s.estado]; selo.className = 'selo ' + s.estado;
  const aRest = Math.max(0, Math.ceil(est.tAtencao - s.dur)), oRest = Math.max(0, Math.ceil(est.tAlerta - s.dur));
  $('#msg').textContent =
    s.estado === 'alerta' ? 'Nível persistente. Ocorrência gerada com gráfico, horários e dados do sensor.' :
    s.estado === 'atencao' ? `Moradores avisados. Se continuar assim, a ocorrência sai em ${oRest} s.` :
    s.dur > 0 ? `Acima do limite há ${Math.round(s.dur)} s. O aviso sai em ${aRest} s se continuar.` :
    'Dentro do limite da área.';
  $('#contas').textContent = est.contas;
  $('#notaDemo').textContent = est.demo ? 'Modo demonstração: os tempos de 5 e 10 minutos rodam 15 vezes mais rápido para dar para mostrar o ciclo completo.' : '';
  const ul = $('#lista');
  const chave = est.sensores.map(x => x.id).join();
  if (ul.dataset.k !== chave) {
    ul.dataset.k = chave;
    ul.innerHTML = est.sensores.map(x => `<li data-id="${x.id}"><i class="pt"></i><div><b style="font:600 1rem 'Segoe UI',sans-serif">${esc(x.nome)}</b><small></small></div><b></b></li>`).join('');
  }
  est.sensores.forEach((x, i) => {
    const li = ul.children[i];
    li.className = x.id === sel ? 'sel' : '';
    li.querySelector('.pt').className = 'pt ' + x.estado;
    li.querySelector('small').textContent = x.tipo === 'celular' ? 'seu celular · ' + AREAS[x.area] : AREAS[x.area] + ' · simulado';
    li.lastElementChild.textContent = x.db ? x.db.toFixed(0) : '--';
  });
  desenharMapa();
}

function desenharMapa() {
  const m = $('#mapa');
  if (!m.dataset.base) {
    m.dataset.base = 1;
    m.innerHTML = `<rect x="0" y="86" width="100" height="14" fill="#c9d1d6"/><rect x="0" y="91.4" width="100" height="1.2" fill="#f3f5f6" opacity=".8"/>
      <rect x="8" y="10" width="34" height="22" rx="1.5" fill="#b7c8c2"/><rect x="46" y="30" width="24" height="26" rx="1.5" fill="#b7c8c2"/>
      <rect x="6" y="52" width="26" height="22" rx="1.5" fill="#b7c8c2"/><rect x="62" y="64" width="34" height="16" rx="1.5" fill="#cfd6d9"/>
      <circle cx="82" cy="24" r="9" fill="#a9c9a0"/><circle cx="90" cy="38" r="6" fill="#a9c9a0"/><g id="pts"></g>`;
  }
  $('#pts').innerHTML = est.sensores.filter(s => s.x != null).map(s => `<g class="dot" data-id="${s.id}"><circle class="halo" cx="${s.x}" cy="${s.y}" r="3" fill="${COR[s.estado]}"/><circle cx="${s.x}" cy="${s.y}" r="${s.id === sel ? 4.2 : 3.2}" fill="${COR[s.estado]}" stroke="#14253a" stroke-width="${s.id === sel ? 1 : .4}"/><text x="${s.x}" y="${s.y - 5.5}" text-anchor="middle" font-size="3.6" fill="#14253a" font-weight="600">${s.db ? s.db.toFixed(0) : ''}</text></g>`).join('');
}

function grafico() {
  const sn = S[sel], hist = sn && { limite: limite(sn), pontos: sn.hist.slice(-300).map(p => [p.t, p.db]) };
  const c = $('#grafico'), dpr = devicePixelRatio || 1; c.style.width = '100%'; c.style.height = '220px';
  const w = c.clientWidth, h = 220;
  c.width = w * dpr; c.height = h * dpr;
  const g = c.getContext('2d'); g.scale(dpr, dpr); g.clearRect(0, 0, w, h);
  const L = 36, B = 22, T = 8, R = 6, W = w - L - R, H = h - T - B, lo = 30, hi = 100;
  const y = v => T + H - (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo) * H;
  g.font = '12px Segoe UI, sans-serif'; g.fillStyle = '#5b6b7b'; g.strokeStyle = '#e3eaee'; g.lineWidth = 1;
  for (let v = 30; v <= 100; v += 10) { g.beginPath(); g.moveTo(L, y(v)); g.lineTo(w - R, y(v)); g.stroke(); g.fillText(v, 6, y(v) + 4); }
  if (!hist || !hist.pontos.length) return;
  const fim = hist.pontos[hist.pontos.length - 1][0], ini = fim - 300000, x = t => L + (t - ini) / 300000 * W;
  g.strokeStyle = '#d03b2f'; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(L, y(hist.limite)); g.lineTo(w - R, y(hist.limite)); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#d03b2f'; g.fillText('limite ' + hist.limite, w - 80, y(hist.limite) - 5);
  g.strokeStyle = '#12263f'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath();
  hist.pontos.forEach(([t, v], i) => i ? g.lineTo(x(t), y(v)) : g.moveTo(x(t), y(v))); g.stroke();
  g.fillStyle = '#5b6b7b'; g.fillText('-5 min', L, h - 5); g.fillText('agora', w - R - 34, h - 5);
}

function escolher(id) { sel = id; render(); grafico(); }
$('#lista').addEventListener('click', e => { const li = e.target.closest('li'); if (li) escolher(li.dataset.id); });
$('#mapa').addEventListener('click', e => { const d = e.target.closest('.dot'); if (d) escolher(d.dataset.id); });
$('#btnPico').addEventListener('click', () => { const s = S[sel]; if (s && s.tipo === 'campus') s.boostAte = Date.now() + 120000; });
$('#demo').checked = demo;
$('#demo').addEventListener('change', e => {
  demo = e.target.checked; guardar('demo', demo ? '1' : '0');
  Object.values(S).forEach(s => { s.desde = null; s.estado = 'normal'; s.oc = false; }); atualizar();
});

// abas
$('#abas').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  aba = b.dataset.aba;
  document.querySelectorAll('#abas button').forEach(x => x.classList.toggle('ativa', x === b));
  document.querySelectorAll('.aba').forEach(s => s.hidden = s.id !== aba);
  if (aba === 'medicao') grafico(); if (aba === 'ocorrencias') mostrarOc(); if (aba === 'reclamacoes') carregarRec();
});
const quando = t => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
function mostrarOc() {
  $('#listaOc').innerHTML = ocLocal.length ? ocLocal.map(o => `<div class="item"><b>${esc(o.nome)}</b><span>${quando(o.inicio)} · ${Math.round((o.criado - o.inicio) / 1000)} s acima do limite · pico ${o.pico.toFixed(1)} dB(A) · média ${o.media.toFixed(1)} dB(A)</span></div>`).join('') : '<p class="vazio">Nenhuma ocorrência ainda. Na aba Medição, use "Provocar ruído" e aguarde cerca de um minuto.</p>';
}
async function carregarRec() {
  try {
    const l = await api('/api/reclamacoes');
    $('#listaRec').innerHTML = l.length ? l.map(r => `<div class="item"><b>${esc(r.tipo)} · ${esc(r.sensor)}</b><span>${quando(r.criado)} · ${Number(r.nivel).toFixed(0)} dB(A) no momento · ${esc(r.autor)}</span>${r.texto ? `<div>${esc(r.texto)}</div>` : ''}</div>`).join('') : '<p class="vazio">Nenhuma reclamação registrada.</p>';
  } catch (e) { $('#listaRec').innerHTML = `<p class="vazio">${esc(e.message)}</p>`; }
}
function opcoesRec() {
  const a = $('#recSensor').value;
  $('#recSensor').innerHTML = Object.values(S).map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('');
  if (S[a]) $('#recSensor').value = a;
}
$('#formRec').addEventListener('submit', async e => {
  e.preventDefault(); const m = $('#recMsg'), s = S[$('#recSensor').value] || CAMPUS[0];
  try {
    await api('/api/reclamacao', { sensor: s.nome, nivel: s.db || 0, tipo: $('#recTipo').value, texto: $('#recTexto').value, anonimo: $('#recAnon').checked });
    m.className = 'aviso bom'; m.textContent = 'Reclamação registrada junto com o nível medido agora.'; $('#recTexto').value = ''; carregarRec();
  } catch (err) { m.className = 'aviso'; m.textContent = err.message; }
});

// conta
let modo = 'entrar', eu = null;
const dlg = $('#dlg');
function conta(n) { eu = n; $('#quem').textContent = n ? 'Olá, ' + n : ''; $('#btnConta').textContent = n ? 'Sair' : 'Entrar'; }
$('#btnConta').addEventListener('click', async () => {
  if (eu) { await api('/api/sair', {}); conta(null); } else { $('#cMsg').textContent = ''; dlg.showModal(); $('#cNome').focus(); }
});
$('#cFechar').addEventListener('click', () => dlg.close());
document.querySelectorAll('.tabs2 button').forEach(b => b.addEventListener('click', () => {
  modo = b.dataset.m; document.querySelectorAll('.tabs2 button').forEach(x => x.classList.toggle('ativa', x === b));
  $('#cOk').textContent = modo === 'entrar' ? 'Entrar' : 'Criar conta';
  $('#cSenha').autocomplete = modo === 'entrar' ? 'current-password' : 'new-password';
}));
$('#formConta').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    const r = await api(modo === 'entrar' ? '/api/entrar' : '/api/cadastro', { nome: $('#cNome').value, senha: $('#cSenha').value });
    conta(r.nome); dlg.close(); $('#cSenha').value = '';
    api('/api/eu').then(x => { contas = x.contas; atualizar(); }).catch(() => {});
  } catch (err) { $('#cMsg').textContent = err.message; }
});

// ---------- celular como microfone (só liga quando a pessoa toca no botão) ----------
let mic = null, ajuste = 0;
try { ajuste = +localStorage.ajuste || 0; if (localStorage.micArea) $('#micArea').value = localStorage.micArea; } catch (e) {}
$('#ajuste').value = ajuste; $('#ajusteV').textContent = ajuste;
$('#ajuste').addEventListener('input', e => { ajuste = +e.target.value; $('#ajusteV').textContent = ajuste; guardar('ajuste', ajuste); });
$('#micArea').addEventListener('change', e => guardar('micArea', e.target.value));

async function ligarMic() {
  const m = $('#micMsg'); m.className = 'aviso'; m.textContent = '';
  if (!navigator.mediaDevices || !window.isSecureContext) { m.textContent = 'O navegador só libera o microfone em conexão segura (HTTPS).'; return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
  catch (e) { m.textContent = 'Sem permissão para o microfone. Libere nas configurações do navegador e tente de novo.'; return; }
  const ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
  const an = ctx.createAnalyser(); an.fftSize = 4096; an.smoothingTimeConstant = 0;
  ctx.createMediaStreamSource(stream).connect(an);
  const n = an.frequencyBinCount, buf = new Float32Array(n), hz = ctx.sampleRate / an.fftSize, w = new Float32Array(n);
  for (let i = 1; i < n; i++) { // peso A (IEC 61672) por faixa de frequência, até 8 kHz como no projeto
    const f = i * hz; if (f < 20 || f > 8000) continue; const q = f * f;
    const ra = (12194 ** 2 * q * q) / ((q + 20.6 ** 2) * Math.sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + 12194 ** 2));
    w[i] = ra * ra * 1.585;
  }
  S.celular = novo({ id: 'celular', nome: 'Meu celular', tipo: 'celular', area: $('#micArea').value, x: null, y: null });
  opcoesRec(); sel = 'celular';
  let acc = 0, cnt = 0;
  const timer = setInterval(() => {
    an.getFloatFrequencyData(buf);
    let s = 0; for (let i = 1; i < n; i++) if (w[i]) s += 10 ** (buf[i] / 10) * w[i];
    acc += 10 ** ((10 * Math.log10(s + 1e-20) + 123 + ajuste) / 10);
    if (++cnt < 10) return;
    const laeq = Math.min(130, Math.max(20, 10 * Math.log10(acc / cnt))); acc = cnt = 0; // LAeq de 1 s
    if (S.celular) { ingest(S.celular, +laeq.toFixed(1)); atualizar(); }
  }, 100);
  let lock = null; try { lock = await navigator.wakeLock.request('screen'); } catch (e) {}
  mic = { stream, ctx, timer, lock };
  $('#btnMic').textContent = 'Desligar microfone'; $('#btnMic').classList.add('on'); $('#micOpts').hidden = false; $('.mic').classList.add('ligado');
  m.className = 'aviso bom'; m.textContent = 'Microfone ligado. Nada é gravado nem enviado. Mantenha esta página aberta.';
}
function desligarMic() {
  if (!mic) return;
  clearInterval(mic.timer); mic.stream.getTracks().forEach(t => t.stop()); mic.ctx.close(); if (mic.lock) mic.lock.release().catch(() => {});
  mic = null; delete S.celular; if (sel === 'celular') sel = 's1'; opcoesRec();
  $('#btnMic').textContent = 'Ligar microfone'; $('#btnMic').classList.remove('on'); $('#micOpts').hidden = true; $('.mic').classList.remove('ligado'); $('#micMsg').textContent = '';
  atualizar();
}
$('#btnMic').addEventListener('click', () => mic ? desligarMic() : ligarMic());
addEventListener('pagehide', desligarMic);

(async () => {
  opcoesRec(); tick(); setInterval(tick, 1000); addEventListener('resize', grafico);
  try { const e = await api('/api/eu'); conta(e.nome); contas = e.contas; atualizar(); } catch (e) {}
})();
