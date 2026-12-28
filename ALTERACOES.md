# O que foi feito nesta branch (`Frajo`)

Data: 2026-12-06 · Autora: Frajolina (assistente do Gui) · Branch: `Frajo`, a partir de `main` (commit `8c7127e59`)

## Resumo

Só foi mexido na **documentação e nas imagens do README**. Nenhum arquivo de código do site (`public/`, `api/`, `vercel.json`, `package.json`) foi alterado, e nada no repositório foi tornado público — a visibilidade continua sendo decisão do Gui, no dia da apresentação.

## Arquivos novos

| Arquivo | O que é |
| --- | --- |
| `README.md` | README novo, em pt-BR, substituindo o `LEIA-ME.md` antigo como vitrine do repositório (o `LEIA-ME.md` original foi mantido, sem alterações) |
| `docs/prints/desktop.png` | Print real do site ao vivo em desktop (1440×900, página inteira), medidor em 49,9 dB(A) |
| `docs/prints/mobile.png` | Print real do site ao vivo em mobile (390 px de largura), medidor em 50,2 dB(A) |
| `docs/prints/sobre.png` | Print real da aba "Sobre o sistema" em desktop |
| `ALTERACOES.md` | Este arquivo |

## O que o README novo tem

- Cabeçalho com o nome do projeto, selos (demo ao vivo, Vercel, Neon, Node.js) e link para a demonstração em https://fisica-bice.vercel.app/
- Prints reais do site em desktop e mobile, lado a lado, mais a aba "Sobre o sistema" num bloco expansível
- Tabela com os recursos do site (microfone, pontos de medição, mapa, gráfico, estados Normal/Atenção/Alerta, reclamações e contas)
- A física por trás: fórmula do nível de pressão sonora, +3 dB ≈ dobro da intensidade, −6 dB por dobro da distância, ponderação A, LAeq e calibração
- Tabela de limites de referência da NBR 10151
- Tecnologias, como rodar localmente e como subir na Vercel, estrutura de pastas e autor

## Atenção: o que os prints mostram (e o que não mostram)

- Os valores do medidor nos prints são **da demonstração simulada** do site (os pontos do campus são simulados no navegador). Isso está escrito no README, para ninguém achar que é medição real.
- O gráfico "Últimos 5 minutos" do print de desktop está quase vazio — é o comportamento real do site, que só preenche o gráfico a partir do momento em que a página é aberta.
- No print de mobile, a barra de abas corta a aba "Sobre o sistema" na borda direita — é o comportamento real do site no celular, não um erro do print.
- O rodapé do site mostra "0 contas cadastradas" nos prints de desktop. É só o contador público do site, nada foi alterado por causa disso.

## Como os prints foram feitos

Capturas reais do site ao vivo (https://fisica-bice.vercel.app/), com Playwright/Chromium, esperando alguns segundos para o medidor simulado carregar. Nenhum botão de demonstração foi acionado, nenhum login foi feito e nenhum formulário foi enviado.

## Para revisar / publicar

1. Veja a prévia do README nesta branch (`Frajo`) no GitHub.
2. Se estiver bom, faça o merge para `main` quando quiser.
3. Só então, no dia da apresentação, mude o repositório de privado para público — essa parte é com o Gui, não foi feita aqui.

# Alterações — licença MIT (28/12/2026)

- Criado o arquivo `LICENSE` (MIT, Guilherme Meloni), por decisão do Gui. O repo estava público sem licença nenhuma.
- README: badge de licença agora diz MIT e linka para `LICENSE` (antes linkava para `#`).
- `package.json`: adicionado `"license": "MIT"` (o `"private": true` foi mantido, ele só impede publicação no npm).
