<div align="center">

# 🔊 Monitor de Ruído

### Monitoramento acústico comunitário de baixo custo

**UEMG Ituiutaba · Engenharia de Computação · Física Geral e Experimental I**

[![Demo ao vivo](https://img.shields.io/badge/demo-ao_vivo-2ea043?style=for-the-badge)](https://fisica-bice.vercel.app/)
[![Vercel](https://img.shields.io/badge/deploy-Vercel-000000?style=for-the-badge&logo=vercel)](https://fisica-bice.vercel.app/)
[![Neon Postgres](https://img.shields.io/badge/banco-Neon_Postgres-00e5a0?style=for-the-badge&logo=postgresql)](https://neon.tech)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-339933?style=for-the-badge&logo=node.js)](https://nodejs.org)
[![Licença](https://img.shields.io/badge/licen%C3%A7a-ver_no_reposit%C3%B3rio-lightgrey?style=for-the-badge)](#)

> Um site que mede o barulho ao redor com o microfone do próprio celular, compara com o limite da **NBR 10151** e avisa a comunidade quando o ruído passa do aceitável — **sem gravar nenhum áudio**.

**[👉 Abrir a demonstração ao vivo](https://fisica-bice.vercel.app/)**

</div>

---

## 📸 Como ficou

<table>
  <tr>
    <td align="center"><b>🖥️ Desktop</b></td>
    <td align="center"><b>📱 Mobile</b></td>
  </tr>
  <tr>
    <td><img src="docs/prints/desktop.png" alt="Monitor de ruído no desktop, mostrando o medidor com 49,9 dB(A)"></td>
    <td><img src="docs/prints/mobile.png" alt="Monitor de ruído no celular, mostrando o medidor com 50,2 dB(A)"></td>
  </tr>
  <tr>
    <td align="center">Medidor, pontos de medição, mapa do campus e gráfico dos últimos 5 minutos</td>
    <td align="center">O mesmo medidor, direto no bolso — é só abrir o site e ligar o microfone</td>
  </tr>
</table>

<details>
<summary><b>📖 Ver a aba “Sobre o sistema”</b></summary>
<br>
<img src="docs/prints/sobre.png" alt="Aba Sobre o sistema, com o fluxo Normal, Atenção, Alerta e Encaminhamento e a tabela da NBR 10151">
<br>
O fluxo completo do sistema e a tabela de limites de referência da NBR 10151.
</details>

> ⚠️ **Os valores dos prints são da demonstração:** os pontos do campus são simulados no navegador. O microfone do celular, quando ligado, mede de verdade — mas sem calibração o valor é aproximado.

---

## ✨ O que o site faz

| Recurso | Como funciona |
| --- | --- |
| 🎙️ **Medir com o celular** | Liga o microfone, processa o som **no próprio aparelho** (ponderação A, LAeq de 1 s) e mostra o nível em dB(A). Nada é gravado nem enviado. |
| 📍 **Pontos de medição** | Portaria principal, Estacionamento, Área de convivência e Laboratórios, cada um com seu limite conforme o tipo de área. |
| 🗺️ **Mapa do campus** | Esquema ilustrativo com os sensores e o nível atual de cada ponto. |
| 📈 **Gráfico dos últimos 5 minutos** | Acompanha a variação do nível e a linha do limite. |
| 🔔 **Normal → Atenção → Alerta** | Acima do limite por 5 min vira **Atenção**; 10 min depois, **Alerta** e nasce uma ocorrência. |
| 📝 **Reclamações** | Qualquer pessoa registra uma reclamação (tipo de ruído, ponto, descrição) — com ou sem o nome. |
| 👤 **Contas** | Cadastro e login simples; a senha é guardada só como hash (scrypt) e a sessão é um cookie assinado. |

---

## 🧪 A física por trás

O som é uma **onda mecânica** que se propaga pelo ar. O nível de pressão sonora é:

$$L_p = 20 \cdot \log_{10}\left(\frac{p_{rms}}{p_0}\right) \quad \text{com } p_0 = 20\ \mu\text{Pa}$$

Algumas relações que o projeto usa na prática:

- **+3 dB ≈ o dobro da intensidade** — por isso 70 + 70 dB não dá 140 dB, e sim ~73 dB
- **−6 dB a cada dobro da distância** da fonte (fonte pontual, em campo livre)
- **Ponderação A** — o ouvido humano não ouve todas as frequências com a mesma sensibilidade; o dB(A) imita essa resposta
- **LAeq** — a média de energia do nível sonoro numa janela de tempo, não uma média aritmética simples
- **Calibração a 94 dB** e incerteza propagada como $\delta L \approx 8{,}69 \cdot \frac{\delta x}{x}$

O sensor previsto é o **ESP32 + microfone MEMS INMP441** (I²S, 16 kHz), com piso de ruído de ~33 dB(A). Nesta versão web o ESP32 ainda não envia dados — o site roda com demonstração simulada e com o microfone do celular.

---

## 📏 Limites de referência (NBR 10151)

| Tipo de área | Dia | Noite |
| --- | --- | --- |
| Estritamente residencial, hospitais, escolas | 50 dB(A) | 45 dB(A) |
| Mista, predominantemente residencial | 55 dB(A) | 50 dB(A) |
| Mista, comercial e administrativa | 60 dB(A) | 55 dB(A) |
| Mista, recreacional | 65 dB(A) | 55 dB(A) |

---

## 🛠️ Tecnologias

- **Frontend:** HTML, CSS e JavaScript puros — sem framework, leve o suficiente para rodar até num celular simples
- **Backend:** Node.js + Express, em `api/index.js`
- **Banco de dados:** Neon Postgres (tabelas `mr_*`, criadas sozinhas na primeira requisição)
- **Deploy:** Vercel (o endereço já é HTTPS, então o microfone do celular funciona sem configuração extra)

---

## 🚀 Rodando localmente

```bash
npm install
cp .env.example .env   # preencha DATABASE_URL e SESSION_SECRET
npx vercel dev
```

### Subindo na Vercel (Git → Vercel)

1. No [Neon](https://neon.tech), copie a connection string do banco (as tabelas daqui começam com `mr_`, dá pra usar o mesmo banco de outro projeto).
2. Gere um segredo:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Suba para o GitHub e, na Vercel, **Add New > Project** — importe o repositório e deixe as configurações padrão (framework "Other").
4. Em **Settings > Environment Variables**, crie:
   - `DATABASE_URL` = connection string do Neon
   - `SESSION_SECRET` = o segredo gerado
5. Faça **Deploy** (ou *Redeploy* se criou as variáveis depois).

---

## 📁 Estrutura

```
api/index.js      API Express (contas e reclamações)
public/           site estático (index.html, style.css, app.js)
  index.html      as 4 abas: Medição, Ocorrências, Reclamações e Sobre o sistema
  style.css       visual do site
  app.js          medidor, microfone, gráfico, mapa e simulação
docs/prints/      capturas de tela usadas neste README
vercel.json       pasta pública e rota /api/*
```

---

## ⚠️ Limitações (ditas com honestidade)

- O celular **não tem calibração**: use o "Ajuste de calibração" comparando com outro medidor.
- Medições **indicativas, sem validade pericial**.
- O limite de tentativas de login é por instância da Vercel (melhor esforço).
- O ESP32 **não envia dados para esta versão**. Para sensores reais em rede local, use a versão com servidor Node (`monitor-ruido.zip`).
- As ocorrências ficam no próprio aparelho (`localStorage`).
- Recursos previstos para o site final — mapa real, histórico de vários dias, notificações, relatório em PDF, PWA instalável e classificação do ruído com TinyML — ainda **não estão prontos**, não foram apresentados como prontos.

---

## 👤 Autor

<div align="center">

**Guilherme Meloni De Souza**

Engenharia de Computação · UEMG Unidade Ituiutaba

Projeto Hackathon de Física Geral e Experimental I · Prof. Dr. Leandro Silva Moro

</div>
