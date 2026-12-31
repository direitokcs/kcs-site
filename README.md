# kcs-site

Site institucional e blog **KCS | Kayllane Cruz** — https://kayllanecruz.com.br

## Como funciona
- **Painel editorial:** https://kayllanecruz.com.br/admin/ (Decap CMS + Decap Turbo). Artigos e configurações do site são editados por lá.
- **Artigos:** `src/_posts/*.md`
- **Dados do site (contatos, OAB, texto Sobre, foto, logo):** `src/_data/site.json`
- **Visual:** `src/assets/css/style.css` (cores nas variáveis do início do arquivo)
- **Geração:** `npm run build` cria a pasta `_site/`, publicada pela Cloudflare Pages.

## Cloudflare Pages
- Build command: `npm run build`
- Output directory: `_site`
- Versão do Node: 22 (arquivo `.nvmrc`)

## Capas dos artigos
Todo artigo tem uma capa (1200x630), que também é a imagem do compartilhamento no WhatsApp.
1. Acrescente o artigo em `capas/capas.json`: `arquivo` (nome curto), `titulo` (até ~20 letras), `linhas` (duas linhas curtas), `cor` (`rosa`, `creme`, `preto` ou `rosa-claro`; use uma diferente da do último artigo) e `icone` (desenho simples em SVG, só linhas, área 200x196).
2. Rode `node capas/gera.mjs <arquivo>` (usa o Google Chrome) e confira a imagem em `src/assets/uploads/capa-<arquivo>.png`.
3. No cabeçalho do artigo, inclua `thumbnail: /assets/uploads/capa-<arquivo>.png`.

Cores da marca: tons de rosa, creme, dourado e preto. Não usar vinho.
