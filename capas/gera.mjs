// Capas dos artigos (1200x630), nas cores da marca KCS: rosa, creme, dourado e preto.
// Uso: node capas/gera.mjs [arquivo]   (sem nome, gera todas as de capas.json)
// Precisa do Google Chrome. A imagem sai em src/assets/uploads/capa-<arquivo>.png.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const asset = (p) => pathToFileURL(path.join(raiz, 'src/assets', p)).href;
const cores = {
  rosa:         { fundo: '#e0a9ae', titulo: '#231f20', texto: '#3a3133', icone: '#fffdfc', logo: 'logo-kcs.png' },
  creme:        { fundo: '#f8f2ee', titulo: '#231f20', texto: '#463f41', icone: '#c49a3c', logo: 'logo-kcs.png' },
  preto:        { fundo: '#231f20', titulo: '#fffdfc', texto: '#f1e3de', icone: '#d9a83f', logo: 'logo-kcs-claro.png' },
  'rosa-claro': { fundo: '#f1e3de', titulo: '#231f20', texto: '#463f41', icone: '#a35f68', logo: 'logo-kcs.png' },
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const fonte = (nome, arq, peso) => `@font-face{font-family:${nome};font-weight:${peso};src:url("${asset(`fonts/${arq}-latin-${peso}-normal.woff2`)}")}`;

const alvo = process.argv[2];
const lista = JSON.parse(fs.readFileSync(path.join(raiz, 'capas/capas.json'), 'utf8')).filter((c) => !alvo || c.arquivo === alvo);
if (!lista.length) throw new Error(`Capa "${alvo}" não está em capas.json`);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'capas-'));

for (const c of lista) {
  const k = cores[c.cor];
  if (!k) throw new Error(`Cor desconhecida: ${c.cor}`);
  const html = `<!doctype html><meta charset="utf-8"><style>
${fonte('C', 'cormorant-garamond', 600)}${fonte('C', 'cormorant-garamond', 700)}${fonte('S', 'source-sans-3', 600)}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:${k.fundo};text-align:center;overflow:hidden;position:relative}
svg{position:absolute;left:515px;top:44px;width:170px;height:170px;fill:none;stroke:${k.icone};stroke-width:6;stroke-linecap:round;stroke-linejoin:round}
h1{position:absolute;top:232px;width:100%;font:700 77px/1 C;color:${k.titulo};white-space:nowrap;letter-spacing:-.5px}
p{position:absolute;top:334px;width:100%;font:600 52px/1.12 C;color:${k.texto}}
div{position:absolute;bottom:42px;width:100%;display:flex;justify-content:center;align-items:center;gap:20px;font:600 30px S;color:${k.titulo}}
img{height:66px}</style>
<svg viewBox="0 0 200 196">${c.icone}</svg><h1>${esc(c.titulo)}</h1><p>${c.linhas.map(esc).join('<br>')}</p>
<div><img src="${asset(`img/${k.logo}`)}">Kayllane Cruz</div>`;
  const pagina = path.join(tmp, `${c.arquivo}.html`);
  fs.writeFileSync(pagina, html);
  const saida = path.join(raiz, `src/assets/uploads/capa-${c.arquivo}.png`);
  execFileSync(process.env.CHROME || 'google-chrome', ['--headless', '--hide-scrollbars', '--allow-file-access-from-files',
    '--window-size=1200,630', `--screenshot=${saida}`, pathToFileURL(pagina).href], { stdio: 'ignore', timeout: 90000 });
  console.log(saida);
}
