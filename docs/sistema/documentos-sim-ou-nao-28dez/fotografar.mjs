// Fotografa a etapa Documentos, a revisão e a pré-análise, antes e depois do Sim ou Não (Sarah, 28/12/2026).
// Uso, na raiz: node docs/sistema/documentos-sim-ou-nao-28dez/fotografar.mjs antes|depois http://localhost:4397
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
const [, , QUAL = 'depois', BASE = 'http://localhost:4397', SO] = process.argv;
const SAIDA = join(dirname(fileURLToPath(import.meta.url)), 'fotos'); mkdirSync(SAIDA, { recursive: true });
const nav = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--lang=pt-BR'] });
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const MOTIVO = 'O alvará foi pedido à prefeitura em outubro e ainda não saiu. Mandamos assim que chegar.';
const MEDIDAS = { computador: { width: 1440, height: 900, deviceScaleFactor: 2 }, monitor: { width: 1920, height: 1080, deviceScaleFactor: 1 }, celular: { width: 390, height: 844, deviceScaleFactor: 2 } };
const clicar = (p, t, sel = 'button,a,input,[role=radio]') => p.evaluate((t, sel) => { const n = (e) => (e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim(); const e = [...document.querySelectorAll(sel)].filter((e) => e.offsetParent).find((e) => n(e).includes(t)); e?.click(); return !!e; }, t, sel);
async function foto(p, medida, nome) {
  await p.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); }); await p.mouse.move(0, 0);
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.setViewport({ ...MEDIDAS[medida], height: Math.max(h, MEDIDAS[medida].height) }); await esperar(400);
  await p.screenshot({ path: join(SAIDA, `${QUAL}-${nome}-${medida}.png`) });
  const r = await p.evaluate(() => ({ altura: document.documentElement.scrollHeight, vazou: document.documentElement.scrollWidth > innerWidth }));
  await p.setViewport(MEDIDAS[medida]); console.log(QUAL, nome, medida, r);
}
async function abrir(medida, rota) {
  const p = await (await nav.createBrowserContext()).newPage(); p.on('pageerror', (e) => console.log('ERRO', e.message));
  await p.setViewport(MEDIDAS[medida]); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await p.goto(BASE + rota, { waitUntil: 'networkidle2', timeout: 90000 });
  await p.addStyleTag({ content: '.px-atalho,.px-ferramentas,.pv,[data-prototipo]{display:none!important}' }); await p.waitForSelector('main h1', { timeout: 60000 }); await esperar(900); return p;
}
async function semAlvara(p) {
  console.log('tela:', p.url(), await p.evaluate(() => document.querySelector('main')?.innerText.slice(0, 90)));
  if (!(await clicar(p, 'Documentos'))) throw new Error('não abriu Documentos');
  await p.waitForSelector('.ox-docs__item');
  if (QUAL === 'antes') {
    await clicar(p, 'Excluir o arquivo de Alvará'); await esperar(300); await clicar(p, 'não possui este documento: Alvará'); await esperar(300);
    await p.evaluate(() => { const o = document.querySelector('.ox-docs__observacao textarea'); o.value = ''; o.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.type('.ox-docs__observacao textarea', MOTIVO);
  } else {
    await p.evaluate(() => document.querySelector('.ox-docs__item [role=radio]:nth-child(2)').click()); await esperar(300);
    await p.type('.ox-docs__justificativa textarea', MOTIVO);
  }
  await esperar(300);
}
async function volta(medida) {
  const p = await abrir(medida, '/operador?perfil=operador&demo=pronto');
  await semAlvara(p); await foto(p, medida, 'cooperativa');
  await clicar(p, 'Revisão e envio'); await esperar(500);
  await p.evaluate(() => document.querySelectorAll('.ox-vis__alternar[aria-expanded=true]').forEach((b) => b.click()));
  await p.evaluate(() => [...document.querySelectorAll('.ox-vis__alternar')].find((b) => b.textContent.includes('Documentos')).click()); await esperar(300);
  await foto(p, medida, 'revisao');
  // o mesmo navegador segue: envia, e a equipe abre a pré-análise
  await clicar(p, 'Enviar cadastro'); await esperar(600); await p.evaluate(() => document.querySelector('[role=dialog] input[type=checkbox]')?.click()); await esperar(200);
  await clicar(p, 'Enviar para pré-análise', '[role=dialog] button'); await esperar(900);
  await p.goto(`${BASE}/admin/cadastros/OPL-2026-00184?perfil=admin`, { waitUntil: 'networkidle2' });
  await p.addStyleTag({ content: '.px-atalho,.px-ferramentas,.pv,[data-prototipo]{display:none!important}' }); await esperar(700);
  await clicar(p, 'niciar'); await esperar(700); await foto(p, medida, 'analista');
}
async function privado(medida) {
  const p = await abrir(medida, '/operador?perfil=operador&demo=pronto&tipo=empresa');
  if (await clicar(p, 'Documentos')) { await esperar(500); await foto(p, medida, 'privado'); }
}
const partes = Object.keys(MEDIDAS).flatMap((m) => (SO === 'privado' ? [privado(m)] : [volta(m), privado(m)]));
for (const r of await Promise.allSettled(partes)) if (r.status === 'rejected') console.log('PAROU', r.reason.message);
await nav.close();
