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
