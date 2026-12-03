# Monitor de Ruído (versão web)

Feito por **Guilherme Meloni De Souza** · UEMG Ituiutaba · Projeto Hackathon de Física Geral e Experimental I

Interface do monitor acústico comunitário para rodar na internet (Vercel + Neon).

## Como funciona

- **Medição no navegador:** cada pessoa pode ligar o microfone do próprio celular. O som é processado no aparelho (peso A, LAeq de 1 s, estados Normal/Atenção/Alerta). Nada é gravado nem enviado.
- **Pontos do campus:** simulados no navegador, só para demonstração.
- **Servidor (`api/index.js`):** guarda contas (nome, hash scrypt da senha, IP) e reclamações no Neon Postgres. A sessão é um cookie assinado.
- **Ocorrências:** ficam no próprio aparelho (`localStorage`).

## Subir (Git → Vercel)

1. No [Neon](https://neon.tech), copie a connection string do banco (pode ser o mesmo de outro projeto: as tabelas daqui começam com `mr_`).
2. Gere um segredo:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Suba para o GitHub:
   ```bash
   git init && git add . && git commit -m "monitor de ruído"
   git branch -M main
   git remote add origin git@github.com:SEU_USUARIO/monitor-ruido.git
   git push -u origin main
   ```
4. Na Vercel: **Add New > Project**, importe o repositório e deixe as configurações padrão (framework "Other").
5. Em **Settings > Environment Variables**, crie:
   - `DATABASE_URL` = connection string do Neon
   - `SESSION_SECRET` = o segredo gerado
6. Faça **Deploy** (ou *Redeploy* se criou as variáveis depois). As tabelas são criadas sozinhas na primeira requisição.

O endereço da Vercel já é HTTPS, então o microfone do celular funciona sem configuração extra.

## Testar local

```bash
npm install
cp .env.example .env     # preencha DATABASE_URL e SESSION_SECRET
npx vercel dev
```

## Estrutura

```
api/index.js    API Express (contas, reclamações)
public/         site estático (index.html, style.css, app.js)
vercel.json     pasta pública e rota /api/*
```

## Limitações

- O celular não tem calibração: use o "Ajuste de calibração" comparando com outro medidor.
- Medições indicativas, sem validade pericial.
- O limite de tentativas de login é por instância da Vercel (melhor esforço).
- O ESP32 não envia dados para esta versão. Para sensores reais em rede local, use a versão com servidor Node (`monitor-ruido.zip`).
