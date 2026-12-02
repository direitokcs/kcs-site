// Gerador do site KCS | Kayllane Cruz
// Lê os artigos (src/_posts/*.md) e os dados do site (src/_data/site.json)
// e gera o site pronto em _site/. Uso: npm run build
'use strict';

const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, '_site');

// ---------- utilidades ----------
const esc = (s = '') => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const slugify = (s = '') => String(s)
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
  'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dataExtenso = (d) => `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
const dataISO = (d) => d.toISOString().slice(0, 10);

function write(rel, content) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
}

// Leitor simples de front matter (formato gerado pelo painel Decap)
function parseFrontMatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };
  const data = {};
  const lines = m[1].split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const kv = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1];
    let val = kv[2].trim();
    if (/^[|>][-+]?$/.test(val)) {
      const folded = val.startsWith('>');
      const block = [];
      while (i + 1 < lines.length && (/^\s+/.test(lines[i + 1]) || lines[i + 1] === '')) {
        block.push(lines[++i].replace(/^\s{2}/, ''));
      }
      val = folded ? block.join(' ').replace(/\s+/g, ' ').trim() : block.join('\n').trim();
    } else if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.startsWith('"')
        ? val.slice(1, -1).replace(/\\"/g, '"').replace(/\\n/g, '\n')
        : val.slice(1, -1).replace(/''/g, "'");
    } else if (val === 'true' || val === 'false') {
      val = val === 'true';
    }
    data[key] = val;
  }
  return { data, body: m[2] };
}

// ---------- dados ----------
const site = JSON.parse(fs.readFileSync(path.join(SRC, '_data', 'site.json'), 'utf8'));
site.url = (site.url || '').replace(/\/$/, '');

const avisos = [];
for (const campo of ['oab', 'whatsapp', 'email', 'cidade']) {
  if (!site[campo]) avisos.push(`site.json: campo "${campo}" ainda vazio`);
}

const postsDir = path.join(SRC, '_posts');
const posts = (fs.existsSync(postsDir) ? fs.readdirSync(postsDir) : [])
  .filter((f) => f.endsWith('.md'))
  .map((f) => {
    const { data, body } = parseFrontMatter(fs.readFileSync(path.join(postsDir, f), 'utf8'));
    const slug = slugify(f.replace(/\.md$/, ''));
    const date = data.date ? new Date(data.date) : new Date();
    const words = body.split(/\s+/).filter(Boolean).length;
    return {
      ...data,
      slug,
      date,
      url: `/blog/${slug}/`,
      categorySlug: slugify(data.category || 'geral'),
      html: marked.parse(body),
      minutos: Math.max(1, Math.round(words / 200)),
    };
  })
  .filter((p) => p.draft !== true)
  .sort((a, b) => b.date - a.date);

const categorias = (site.areas || []).map((a) => ({ ...a, slug: slugify(a.nome) }));

// ---------- componentes ----------
const whatsLink = (msg) => site.whatsapp
  ? `https://wa.me/${site.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`
  : '/contato/';

const assinatura = () => site.oab ? `${esc(site.nome)} · OAB/${esc(site.oab)}` : esc(site.nome);

function layout({ title, description, pathName, body, type = 'website', image, extraHead = '', active = '' }) {
  // O Google corta títulos com mais de ~60 caracteres: o nome do site só entra se couber.
  const fullTitle = !title ? site.titulo_site
    : `${title} | ${site.titulo_site}`.length <= 60 ? `${title} | ${site.titulo_site}`
    : site.marca && `${title} | ${site.marca}`.length <= 60 ? `${title} | ${site.marca}`
    : title;
  const canonical = `${site.url}${pathName}`;
  const ogImage = image ? (image.startsWith('http') ? image : site.url + image) : `${site.url}/assets/img/og-kcs.png`;
  const nav = [
    ['/', 'Início', 'inicio'],
    ['/sobre/', 'Sobre', 'sobre'],
    ['/blog/', 'Blog', 'blog'],
    ['/contato/', 'Contato', 'contato'],
  ].map(([href, label, key]) =>
    `<a href="${href}"${active === key ? ' aria-current="page"' : ''}>${label}</a>`).join('');

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || site.descricao)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:locale" content="pt_BR">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(site.titulo_site)}">
<meta property="og:title" content="${esc(title || site.titulo_site)}">
<meta property="og:description" content="${esc(description || site.descricao)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<meta name="theme-color" content="#95585f">
<link rel="preload" href="/assets/fonts/source-sans-3-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/cormorant-garamond-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
<script>try{var t=localStorage.getItem('tema');if(!t){t=window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'escuro':'claro'}document.documentElement.setAttribute('data-tema',t)}catch(e){}</script>
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="alternate" type="application/rss+xml" title="${esc(site.titulo_site)}" href="/feed.xml">
${extraHead}
</head>
<body>
<a class="pular" href="#conteudo">Pular para o conteúdo</a>
<header class="topo">
  <div class="container topo__inner">
    <a class="marca" href="/" aria-label="${esc(site.titulo_site)} - página inicial">
      <img class="logo-claro" src="${esc(site.logo)}" alt="KCS" width="52" height="46">
      <img class="logo-escuro" src="${esc(site.logo_claro || site.logo)}" alt="KCS" width="52" height="46">
      <span class="marca__nome">${esc(site.nome)}</span>
    </a>
    <div class="topo__acoes">
      <button class="tema-btn" type="button" aria-label="Alternar tema claro ou escuro" title="Tema claro / escuro">
        <svg class="ico-lua" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>
        <svg class="ico-sol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
      </button>
      <button class="menu-btn" aria-expanded="false" aria-controls="menu" aria-label="Abrir menu">
        <span></span><span></span><span></span>
      </button>
    </div>
    <nav id="menu" class="menu" aria-label="Menu principal">${nav}
      <a class="btn btn--pequeno" href="${esc(whatsLink('Olá, Kayllane! Vim pelo site e gostaria de conversar.'))}"${site.whatsapp ? ' target="_blank" rel="noopener"' : ''}>Fale comigo</a>
    </nav>
  </div>
</header>
<main id="conteudo">
${body}
</main>
<footer class="rodape">
  <div class="container rodape__grid">
    <div>
      <p class="rodape__marca"><img src="${esc(site.logo)}" alt="" width="50" height="44"> ${esc(site.nome)}</p>
      ${site.oab ? `<p>${assinatura()}</p>` : ''}
      ${site.cidade ? `<p>${esc(site.cidade)}${site.atendimento && site.oab ? ` · ${esc(site.atendimento)}` : ''}</p>` : ''}
    </div>
    <div>
      <p class="rodape__titulo">Navegação</p>
      <ul>
        <li><a href="/sobre/">Sobre</a></li>
        <li><a href="/blog/">Blog</a></li>
        <li><a href="/contato/">Contato</a></li>
        <li><a href="/politica-de-privacidade/">Política de privacidade</a></li>
      </ul>
    </div>
    <div>
      <p class="rodape__titulo">Áreas</p>
      <ul>${categorias.map((c) => `<li><a href="/blog/categoria/${c.slug}/">${esc(c.nome)}</a></li>`).join('')}</ul>
    </div>
    <div>
      <p class="rodape__titulo">Contato</p>
      <ul>
        ${site.whatsapp ? `<li><a href="${esc(whatsLink('Olá, Kayllane! Vim pelo site.'))}" target="_blank" rel="noopener">WhatsApp</a></li>` : ''}
        ${site.email ? `<li><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>` : ''}
        ${site.instagram ? `<li><a class="redes-icone" href="${esc(site.instagram)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg> @${esc(site.instagram.replace(/\/$/, '').split('/').pop())}</a></li>` : ''}
        ${site.linkedin ? `<li><a href="${esc(site.linkedin)}" target="_blank" rel="noopener">LinkedIn</a></li>` : ''}
        <li><a href="/contato/">Página de contato</a></li>
      </ul>
    </div>
  </div>
  <div class="container rodape__aviso">
    <p>O conteúdo deste site tem caráter exclusivamente informativo e não substitui a análise individual de cada situação.</p>
    <p>© ${new Date().getFullYear()} ${esc(site.titulo_site)}</p>
  </div>
</footer>
<script src="/assets/js/site.js" defer></script>
</body>
</html>
`;
}

const cartao = (p) => `
<article class="cartao">
  ${p.thumbnail ? `<a href="${p.url}" class="cartao__img" tabindex="-1" aria-hidden="true"><img src="${esc(p.thumbnail)}" alt="" loading="lazy"></a>` : ''}
  <div class="cartao__corpo">
    <p class="etiqueta"><a href="/blog/categoria/${p.categorySlug}/">${esc(p.category || 'Geral')}</a></p>
    <h3><a href="${p.url}">${esc(p.title)}</a></h3>
    ${p.description ? `<p>${esc(p.description)}</p>` : ''}
    <p class="meta"><time datetime="${dataISO(p.date)}">${dataExtenso(p.date)}</time> · ${p.minutos} min de leitura</p>
  </div>
</article>`;

const listaPosts = (lista) => lista.length
  ? `<div class="grade-cartoes">${lista.map(cartao).join('')}</div>`
  : '<p class="vazio">Os primeiros artigos estão sendo preparados. Volte em breve!</p>';

const filtros = (ativo) => `
<nav class="filtros" aria-label="Filtrar por área">
  <a href="/blog/"${!ativo ? ' aria-current="page"' : ''}>Todos</a>
  ${categorias.map((c) => `<a href="/blog/categoria/${c.slug}/"${ativo === c.slug ? ' aria-current="page"' : ''}>${esc(c.nome)}</a>`).join('')}
</nav>`;

// Enquanto não houver número da OAB, a chamada convida a mandar dúvidas e sugestões
// de tema (sem oferecer atendimento jurídico). Com a OAB preenchida, vira convite de contato.
const chamadaContato = (titulo) => `
<section class="chamada">
  <div class="container chamada__inner">
    <div>
      <h2>${site.oab ? (titulo || 'Ficou com alguma dúvida?') : 'Tem uma dúvida ou sugestão de tema?'}</h2>
      <p>${site.oab ? 'Cada situação tem particularidades. Se quiser conversar sobre o seu caso, entre em contato.' : 'Mande sua mensagem: as perguntas dos leitores ajudam a escolher os próximos artigos do blog.'}</p>
    </div>
    <a class="btn btn--claro" href="${esc(whatsLink('Olá, Kayllane! Vim pelo site e gostaria de conversar.'))}"${site.whatsapp ? ' target="_blank" rel="noopener"' : ''}>${site.oab ? 'Entrar em contato' : 'Enviar mensagem'}</a>
  </div>
</section>`;

// ---------- páginas ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const jsonLdSite = site.oab ? {
  '@context': 'https://schema.org',
  '@type': 'LegalService',
  name: site.titulo_site,
  url: site.url,
  description: site.descricao,
  image: site.url + site.foto,
  ...(site.email ? { email: site.email } : {}),
  ...(site.cidade ? { areaServed: site.cidade } : {}),
  founder: { '@type': 'Person', name: site.nome },
} : {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: site.titulo_site,
  url: site.url,
  description: site.descricao,
  author: { '@type': 'Person', name: site.nome, image: site.url + site.foto, ...(site.instagram ? { sameAs: [site.instagram] } : {}) },
};

// Início
write('index.html', layout({
  pathName: '/',
  active: 'inicio',
  extraHead: `<script type="application/ld+json">${JSON.stringify(jsonLdSite)}</script>`,
  body: `
<section class="hero">
  <div class="container hero__inner">
    <div class="hero__texto">
      <p class="sobretitulo">${esc(site.titulo_site)}</p>
      <h1>${esc(site.chamada_inicio)}</h1>
      <p class="hero__sub">${esc(site.subchamada_inicio)}</p>
      <div class="hero__acoes">
        <a class="btn" href="/blog/">Ler os artigos</a>
        <a class="btn btn--contorno" href="/sobre/">Conheça a Kayllane</a>
      </div>
    </div>
    <div class="hero__foto">
      <img src="${esc(site.foto)}" alt="Foto de ${esc(site.nome)}" width="440" height="550">
    </div>
  </div>
</section>

<section class="secao">
  <div class="container">
    <p class="sobretitulo">Áreas</p>
    <h2>Sobre o que eu escrevo</h2>
    <div class="grade-areas">
      ${categorias.map((c) => `
      <a class="area" href="/blog/categoria/${c.slug}/">
        <h3>${esc(c.nome)}</h3>
        <p>${esc(c.texto)}</p>
        <span class="area__link">Ver artigos →</span>
      </a>`).join('')}
    </div>
  </div>
</section>

<section class="secao secao--clara">
  <div class="container">
    <div class="secao__cabecalho">
      <div>
        <p class="sobretitulo">Blog</p>
        <h2>Artigos recentes</h2>
      </div>
      <a class="link-seta" href="/blog/">Ver todos →</a>
    </div>
    ${listaPosts(posts.slice(0, 3))}
  </div>
</section>

<section class="secao">
  <div class="container sobre-resumo">
    <img src="${esc(site.foto_sobre || site.foto)}" alt="" width="220" height="275" loading="lazy">
    <div>
      <p class="sobretitulo">Sobre</p>
      <h2>Prazer, ${esc(site.nome.split(' ')[0])}</h2>
      ${marked.parse((site.sobre || '').split('\n\n')[0] || '')}
      <a class="link-seta" href="/sobre/">Saiba mais →</a>
    </div>
  </div>
</section>
${chamadaContato('Quer conversar sobre a sua situação?')}
`,
}));

// Sobre
write('sobre/index.html', layout({
  title: 'Sobre',
  description: `Conheça ${site.nome} e o propósito do ${site.titulo_site}.`,
  pathName: '/sobre/',
  active: 'sobre',
  type: 'profile',
  body: `
<section class="pagina-topo">
  <div class="container">
    <p class="sobretitulo">Sobre</p>
    <h1>${esc(site.nome)}</h1>
    ${site.oab ? `<p class="meta">OAB/${esc(site.oab)}</p>` : ''}
  </div>
</section>
<section class="secao">
  <div class="container sobre">
    <img class="sobre__foto" src="${esc(site.foto_sobre || site.foto)}" alt="Foto de ${esc(site.nome)}" width="400" height="500">
    <div class="texto">${marked.parse(site.sobre || '')}
      ${site.instagram ? `<p><a class="redes-icone" href="${esc(site.instagram)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none"/></svg> Siga no Instagram</a></p>` : ''}
      <h2>Áreas de interesse</h2>
      <ul>${categorias.map((c) => `<li><strong>${esc(c.nome)}:</strong> ${esc(c.texto)}</li>`).join('')}</ul>
    </div>
  </div>
</section>
${chamadaContato()}
`,
}));

// Blog e categorias
write('blog/index.html', layout({
  title: 'Blog',
  description: 'Artigos sobre Direito Previdenciário, do Consumidor e de Família em linguagem acessível.',
  pathName: '/blog/',
  active: 'blog',
  body: `
<section class="pagina-topo">
  <div class="container">
    <p class="sobretitulo">Blog</p>
    <h1>Artigos</h1>
    <p>Explicações práticas, com base na legislação e em fontes oficiais.</p>
    ${filtros()}
  </div>
</section>
<section class="secao"><div class="container">${listaPosts(posts)}</div></section>
`,
}));

for (const c of categorias) {
  const lista = posts.filter((p) => p.categorySlug === c.slug);
  write(`blog/categoria/${c.slug}/index.html`, layout({
    title: `Artigos de Direito ${c.nome === 'Família' ? 'de Família' : c.nome === 'Consumidor' ? 'do Consumidor' : c.nome}`,
    description: c.texto,
    pathName: `/blog/categoria/${c.slug}/`,
    active: 'blog',
    body: `
<section class="pagina-topo">
  <div class="container">
    <p class="sobretitulo">Blog · Área</p>
    <h1>${esc(c.nome)}</h1>
    <p>${esc(c.texto)}</p>
    ${filtros(c.slug)}
  </div>
</section>
<section class="secao"><div class="container">${listaPosts(lista)}</div></section>
`,
  }));
}

// Artigos
for (const p of posts) {
  const relacionados = posts.filter((o) => o !== p && o.categorySlug === p.categorySlug).slice(0, 2);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: p.title,
    description: p.description,
    datePublished: p.date.toISOString(),
    dateModified: p.date.toISOString(),
    inLanguage: 'pt-BR',
    articleSection: p.category,
    author: { '@type': 'Person', name: site.nome, url: `${site.url}/sobre/` },
    publisher: { '@type': 'Organization', name: site.titulo_site, url: site.url, logo: { '@type': 'ImageObject', url: site.url + site.logo } },
    mainEntityOfPage: site.url + p.url,
    // Sem capa, usa a imagem padrão da marca (o Google pede uma imagem em cada artigo).
    image: p.thumbnail ? (p.thumbnail.startsWith('http') ? p.thumbnail : site.url + p.thumbnail) : `${site.url}/assets/img/og-kcs.png`,
  };
  write(`blog/${p.slug}/index.html`, layout({
    title: p.title,
    description: p.description,
    pathName: p.url,
    active: 'blog',
    type: 'article',
    image: p.thumbnail,
    extraHead: `<meta property="article:published_time" content="${p.date.toISOString()}">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
    body: `
<article class="artigo">
  <header class="pagina-topo">
    <div class="container container--estreito">
      <p class="etiqueta"><a href="/blog/categoria/${p.categorySlug}/">${esc(p.category || 'Geral')}</a></p>
      <h1>${esc(p.title)}</h1>
      ${p.description ? `<p class="artigo__resumo">${esc(p.description)}</p>` : ''}
      <p class="meta">Por ${esc(site.nome)} · <time datetime="${dataISO(p.date)}">${dataExtenso(p.date)}</time> · ${p.minutos} min de leitura</p>
    </div>
  </header>
  ${p.thumbnail ? `<div class="container container--estreito"><img class="artigo__capa" src="${esc(p.thumbnail)}" alt=""></div>` : ''}
  <div class="container container--estreito texto artigo__corpo">
    ${p.html}
    <aside class="aviso">Este conteúdo tem caráter informativo e reflete a legislação e as orientações oficiais na data da publicação. Cada caso deve ser analisado individualmente.</aside>
    <div class="autora">
      <img src="${esc(site.avatar || site.foto)}" alt="" width="72" height="72" loading="lazy">
      <div>
        <p class="autora__nome">${assinatura()}</p>
        <p>Escreve sobre Direito Previdenciário, do Consumidor e de Família. <a href="/sobre/">Saiba mais</a>.</p>
      </div>
    </div>
  </div>
</article>
${relacionados.length ? `<section class="secao secao--clara"><div class="container"><h2>Leia também</h2>${listaPosts(relacionados)}</div></section>` : ''}
${chamadaContato()}
`,
  }));
}

// Contato
write('contato/index.html', layout({
  title: 'Contato',
  description: `Entre em contato com ${site.nome}.`,
  pathName: '/contato/',
  active: 'contato',
  body: `
<section class="pagina-topo">
  <div class="container">
    <p class="sobretitulo">Contato</p>
    <h1>Vamos conversar</h1>
    <p>Escolha o canal que for mais prático para você.</p>
  </div>
</section>
<section class="secao">
  <div class="container grade-contato">
    ${site.whatsapp ? `
    <a class="contato-card" href="${esc(whatsLink('Olá, Kayllane! Vim pelo site e gostaria de conversar.'))}" target="_blank" rel="noopener">
      <h2>WhatsApp</h2><p>Mande uma mensagem contando brevemente a sua dúvida.</p><span class="link-seta">Abrir conversa →</span>
    </a>` : ''}
    ${site.email ? `
    <a class="contato-card" href="mailto:${esc(site.email)}">
      <h2>E-mail</h2><p>${esc(site.email)}</p><span class="link-seta">Escrever e-mail →</span>
    </a>` : ''}
    ${site.instagram ? `
    <a class="contato-card" href="${esc(site.instagram)}" target="_blank" rel="noopener">
      <h2>Instagram</h2><p>@${esc(site.instagram.replace(/\/$/, '').split('/').pop())}: acompanhe os conteúdos também por lá.</p><span class="link-seta">Ver perfil →</span>
    </a>` : ''}
    ${!site.whatsapp && !site.email ? '<p class="vazio">Os canais de contato serão publicados em breve.</p>' : ''}
  </div>
  <div class="container">
    <p class="nota">${site.cidade ? `${esc(site.cidade)}${site.atendimento && site.oab ? ` · ${esc(site.atendimento)}` : ''}. ` : ''}Por favor, não envie documentos ou dados sensíveis na primeira mensagem.</p>
  </div>
</section>
`,
}));

// Política de privacidade
write('politica-de-privacidade/index.html', layout({
  title: 'Política de privacidade',
  description: 'Como este site trata dados pessoais.',
  pathName: '/politica-de-privacidade/',
  body: `
<section class="pagina-topo"><div class="container container--estreito"><h1>Política de privacidade</h1></div></section>
<section class="secao"><div class="container container--estreito texto">
<p>Este site é mantido por ${esc(site.nome)} e tem finalidade informativa. Esta política explica, de forma simples, como os dados pessoais são tratados, em observância à Lei Geral de Proteção de Dados (Lei nº 13.709/2018).</p>
<h2>Quais dados são coletados</h2>
<p>O site não possui cadastro nem formulários que armazenem dados. Quando você entra em contato por WhatsApp ou e-mail, recebemos as informações que você decidir enviar, como nome, telefone e a descrição da sua dúvida.</p>
<h2>Para que os dados são usados</h2>
<p>Os dados recebidos são usados apenas para responder ao seu contato. Eles não são vendidos nem compartilhados com terceiros para fins comerciais.</p>
<h2>Dados técnicos</h2>
<p>A hospedagem do site pode registrar dados técnicos de acesso (como endereço IP e tipo de navegador) para segurança e funcionamento. As fontes de letra ficam hospedadas no próprio site, sem conexão com serviços externos.</p>
<h2>Seus direitos</h2>
<p>Você pode pedir a confirmação, o acesso, a correção ou a exclusão dos seus dados a qualquer momento${site.email ? ` pelo e-mail <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>` : ' pelos canais da página de contato'}.</p>
</div></section>
`,
}));

// 404
write('404.html', layout({
  title: 'Página não encontrada',
  pathName: '/404.html',
  body: `
<section class="pagina-topo"><div class="container">
  <h1>Página não encontrada</h1>
  <p>O endereço pode ter mudado. Que tal voltar ao início ou ver os artigos?</p>
  <div class="hero__acoes"><a class="btn" href="/">Ir para o início</a><a class="btn btn--contorno" href="/blog/">Ver artigos</a></div>
</div></section>`,
}).replace('<head>', '<head>\n<meta name="robots" content="noindex">'));

// sitemap, robots e feed
// Data de atualização: a do artigo; nas listas, a do artigo mais recente que aparece nelas.
const maisRecente = (lista) => (lista.length ? dataISO(lista[0].date) : null);
const urls = [
  ['/', maisRecente(posts)],
  ['/sobre/'], ['/contato/'], ['/politica-de-privacidade/'],
  ['/blog/', maisRecente(posts)],
  ...categorias.map((c) => [`/blog/categoria/${c.slug}/`, maisRecente(posts.filter((p) => p.categorySlug === c.slug))]),
  ...posts.map((p) => [p.url, dataISO(p.date)]),
];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([u, d]) => `  <url><loc>${site.url}${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${site.url}/sitemap.xml\n`);
write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>${esc(site.titulo_site)}</title><link>${site.url}/</link><description>${esc(site.descricao)}</description><language>pt-br</language>
${posts.map((p) => `<item><title>${esc(p.title)}</title><link>${site.url}${p.url}</link><guid>${site.url}${p.url}</guid><pubDate>${p.date.toUTCString()}</pubDate><description>${esc(p.description || '')}</description></item>`).join('\n')}
</channel></rss>
`);

// arquivos estáticos e painel
copyDir(path.join(SRC, 'assets'), path.join(OUT, 'assets'));
copyDir(path.join(ROOT, 'admin'), path.join(OUT, 'admin'));
write('_headers', `/admin/*\n  X-Robots-Tag: noindex\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n`);

console.log(`Site gerado em _site/ com ${posts.length} artigo(s).`);
if (avisos.length) console.log('Pendências:\n - ' + avisos.join('\n - '));
