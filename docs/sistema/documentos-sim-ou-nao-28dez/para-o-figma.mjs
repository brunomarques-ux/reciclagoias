// Gera um HTML solto de cada tela (sem scripts, com o CSS dentro), para virar camadas editáveis no Figma.
// Uso: node docs/sistema/documentos-sim-ou-nao-28dez/para-o-figma.mjs <pasta de saída> [endereço do depois] [endereço do antes]
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import puppeteer from 'puppeteer-core';
const [, , SAIDA, DEPOIS = 'http://localhost:4397', ANTES = 'https://reciclagoias.vercel.app'] = process.argv;
mkdirSync(SAIDA, { recursive: true });
const nav = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--lang=pt-BR'] });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const MOTIVO = 'O alvará foi pedido à prefeitura em outubro e ainda não saiu. Mandamos assim que chegar.';
const clicar = (p, t, sel = 'button,input') => p.evaluate((t, sel) => { const n = (e) => (e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim(); const e = [...document.querySelectorAll(sel)].filter((e) => e.offsetParent).find((e) => n(e).includes(t)); e?.click(); return !!e; }, t, sel);
async function abrir(base, rota, w) {
  const p = await (await nav.createBrowserContext()).newPage(); await p.setViewport({ width: w, height: 900 });
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await p.goto(base + rota, { waitUntil: 'networkidle2', timeout: 60000 }); await p.waitForSelector('main h1'); await esperar(700); return p;
}
async function gravar(p, nome) {
  await p.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
  const h = await p.evaluate(() => document.documentElement.scrollHeight); await p.setViewport({ width: p.viewport().width, height: h }); await esperar(300);
  const r = await p.evaluate(async () => {
    document.querySelectorAll('script,[data-prototipo],.px-atalho,.px-ferramentas,.pv,noscript,link[rel=modulepreload]').forEach((e) => e.remove());
    // o que a pessoa digitou vira texto no HTML
    for (const t of document.querySelectorAll('textarea')) { const d = document.createElement('div'); d.className = t.className; for (const a of t.attributes) if (a.name.startsWith('data-v')) d.setAttribute(a.name, ''); d.textContent = t.value; d.style.cssText = `height:${t.offsetHeight}px;box-sizing:border-box`; t.replaceWith(d); }
    for (const i of document.querySelectorAll('input:not([type=checkbox]):not([type=radio])')) {
      const c = getComputedStyle(i); const d = document.createElement('div'); d.className = i.className; for (const a of i.attributes) if (a.name.startsWith('data-v')) d.setAttribute(a.name, '');
      d.style.cssText = `height:${i.offsetHeight}px;box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;color:${c.color}`;
      const s = document.createElement('span'); s.textContent = i.type === 'date' ? (i.value ? i.value.split('-').reverse().join('/') : 'dd/mm/aaaa') : i.value; d.append(s);
      if (i.type === 'date') d.insertAdjacentHTML('beforeend', '<svg width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M19 19H5V8h14m-3-7v2H8V1H6v2H5c-1.11 0-2 .89-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-1V1z"/></svg>');
      i.replaceWith(d);
    }
    for (const img of document.querySelectorAll('img')) { const b = await (await fetch(img.src)).blob(); img.src = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); }
    const css = [...document.styleSheets].map((s) => { try { return [...s.cssRules].filter((r) => !(r instanceof CSSFontFaceRule)).map((r) => r.cssText).join('\n'); } catch { return ''; } }).join('\n');
    const icones = [...document.querySelectorAll('i.mdi')].map((i) => [...i.classList].find((c) => c.startsWith('mdi-')));
    document.querySelectorAll('style,link').forEach((e) => e.remove());
    return { html: document.documentElement.outerHTML, css, icones: [...new Set(icones)], atributos: 1 };
  });
  // o Figma abre a página em 1280 de largura: aqui a tela fica presa na largura e na altura em que foi fotografada
  const L = p.viewport().width;
  const vale = (q) => [...q.matchAll(/max-width:\s*([\d.]+)px/g)].every((m) => +m[1] >= L) && [...q.matchAll(/min-width:\s*([\d.]+)px/g)].every((m) => +m[1] <= L);
  r.css = r.css.replace(/@media ([^{]*)\{/g, (t, q) => (/width/.test(q) ? `@media ${vale(q) ? 'all' : 'not all'} {` : t)).replace(/\b100d?vh\b/g, `${h}px`).replace(/Roboto Flex Variable/g, 'Roboto Flex');
  r.css += `\nhtml,body{width:${L}px!important;max-width:${L}px!important;margin:0}.v-list-item__overlay,.v-btn__overlay{display:none!important}.ox-docs__pergunta>span{white-space:nowrap}`;
  const doc = r.html.replace('</head>', () => `<style>${r.css}</style></head>`);
  writeFileSync(join(SAIDA, `${nome}.html`), '<!DOCTYPE html>' + doc);
  console.log(nome, Math.round(doc.length / 1024) + ' KB', h, r.icones.join(' '));
}
const semAlvara = async (p, depois) => {
  await clicar(p, 'Documentos'); await p.waitForSelector('.ox-docs__item'); await esperar(200);
  if (depois) { await p.evaluate(() => document.querySelector('.ox-docs__item [role=radio]:nth-child(2)').click()); await esperar(200); await p.type('.ox-docs__justificativa textarea', MOTIVO); return; }
  await clicar(p, 'Excluir o arquivo de Alvará'); await esperar(200); await clicar(p, 'não possui este documento: Alvará'); await esperar(200);
  await p.evaluate(() => { const o = document.querySelector('.ox-docs__observacao textarea'); o.value = ''; o.dispatchEvent(new Event('input', { bubbles: true })); }); await p.type('.ox-docs__observacao textarea', MOTIVO);
};
const COOP = '/operador?perfil=operador&demo=pronto', PRIV = COOP + '&tipo=empresa';
const r = await Promise.allSettled([
  (async () => { const p = await abrir(ANTES, COOP, 1440); await semAlvara(p, false); await gravar(p, '1-antes-cooperativa'); })(),
  (async () => { const p = await abrir(DEPOIS, COOP, 1440); await semAlvara(p, true); await gravar(p, '2-depois-cooperativa'); })(),
  (async () => { const p = await abrir(DEPOIS, PRIV, 1440); await clicar(p, 'Documentos'); await p.waitForSelector('.ox-docs__item'); await gravar(p, '3-depois-privado'); })(),
  (async () => { const p = await abrir(DEPOIS, COOP, 390); await semAlvara(p, true); await gravar(p, '4-depois-cooperativa-celular'); })(),
  (async () => { const p = await abrir(DEPOIS, PRIV, 390); await clicar(p, 'Documentos'); await p.waitForSelector('.ox-docs__item'); await gravar(p, '5-depois-privado-celular'); })(),
  (async () => {
    const p = await abrir(DEPOIS, COOP, 1440); await semAlvara(p, true); await clicar(p, 'Revisão e envio'); await esperar(300);
    await clicar(p, 'Enviar cadastro'); await esperar(400); await p.evaluate(() => document.querySelector('[role=dialog] input[type=checkbox]').click()); await esperar(150); await clicar(p, 'Enviar para pré-análise', '[role=dialog] button'); await esperar(500);
    await p.goto(DEPOIS + '/admin/cadastros/OPL-2026-00184?perfil=admin', { waitUntil: 'networkidle2' }); await esperar(500); await clicar(p, 'Iniciar'); await esperar(500); await gravar(p, '6-depois-pre-analise');
  })(),
]);
for (const x of r) if (x.status === 'rejected') console.log('PAROU', x.reason.message);
await nav.close();
