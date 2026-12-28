// Monta o antes e depois lado a lado, na mesma escala, a partir das fotos.
// Uso: node docs/sistema/documentos-sim-ou-nao-28dez/montar.mjs [começo do nome]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import puppeteer from 'puppeteer-core';
const AQUI = dirname(fileURLToPath(import.meta.url));
const f = (n) => 'data:image/png;base64,' + readFileSync(join(AQUI, 'fotos', n + '.png')).toString('base64');
// recorte: [x, y, largura, altura] em px da tela (as fotos têm o dobro)
const T = {
  '1-cooperativa-computador': { t: 'Cooperativa: Sim ou Não em cada documento', a: 'Uma caixa para marcar e uma única observação, lá no fim da tela.', d: 'Cada documento pergunta. Em Não, a justificativa abre ali mesmo.', w: 1440, i: ['cooperativa', 'computador'], r: [[0, 0, 1440, 1852], [0, 0, 1440, 2192]] },
  '1-cooperativa-celular': { t: 'Cooperativa, no celular', a: 'A justificativa ficava no fim da tela, longe do documento.', d: 'A justificativa abre embaixo do documento marcado como Não.', w: 390, i: ['cooperativa', 'celular'], r: [[0, 345, 390, 2003], [0, 345, 390, 2003]], corta: [0, 1] },
  '2-privado-computador': { t: 'Operador privado: tudo obrigatório', a: 'Já era tudo obrigatório. Sobrava a observação no fim e faltava a validade.', d: 'Sem Sim ou Não e sem justificativa. A observação saiu e a validade entrou.', w: 1440, i: ['privado', 'computador'], r: [[0, 0, 1440, 1841], [0, 0, 1440, 1909]] },
  '2-privado-celular': { t: 'Operador privado, no celular', a: 'Só o arquivo de cada documento.', d: 'O arquivo e a data de validade.', w: 390, i: ['privado', 'celular'], r: [[0, 345, 390, 1901], [0, 345, 390, 1901]], corta: [0, 1] },
  '3-revisao-computador': { t: 'Revisão antes de enviar', a: 'A justificativa aparecia solta, no fim da lista.', d: 'A justificativa aparece no próprio documento.', w: 1440, i: ['revisao', 'computador'], r: [[0, 0, 1440, 1316], [0, 0, 1440, 1287]] },
  '4-analista-computador': { t: 'Pré-análise: o que o analista lê', a: 'O analista só lia que a cooperativa não possui. O motivo não chegava a ele.', d: 'A justificativa vem junto, no mesmo documento.', w: 1184, i: ['analista', 'computador'], r: [[256, 1090, 1184, 760], [256, 1090, 1184, 760]], corta: [1, 1] },
};
const nav = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
// uma imagem por vez: com várias abas abertas, a foto da aba de trás fica parada
for (const [nome, c] of Object.entries(T)) {
  if (process.argv[2] && !nome.startsWith(process.argv[2])) continue;
  const cel = c.w === 390, W = cel ? c.w * 2 + 260 : c.w * 2 + 200, k = cel ? 0.62 : 1;
  const lado = (q, frase, [x, y, w, h], corta) => `<section class="${q}"><h2>${q === 'antes' ? 'Antes' : 'Depois'}</h2><p>${frase}</p><div class="tela ${corta ? 'corta' : ''}" style="width:${w}px;height:${h}px"><img src="${f(`${q}-${c.i.join('-')}`)}" style="left:${-x}px;top:${-y}px;width:${x + w}px"></div></section>`;
  const html = `<style>*{box-sizing:border-box;margin:0}body{background:#e2e8f0;padding:${64 * k}px;font-family:'Roboto Flex',Roboto,'Segoe UI',sans-serif;width:${W}px}h1{font-size:${52 * k}px;color:#0f172a;margin-bottom:${36 * k}px;letter-spacing:-.01em}main{display:flex;justify-content:space-between;align-items:flex-start}section{width:${c.w}px}h2{display:inline-block;font-size:${30 * k}px;padding:${6 * k}px ${22 * k}px;border-radius:99px;color:#fff;background:#475569;margin-bottom:${14 * k}px}.depois h2{background:#15803d}p{font-size:${28 * k}px;line-height:1.4;color:#334155;min-height:${cel ? '3.9em' : '1.4em'};margin-bottom:${22 * k}px}.tela{position:relative;overflow:hidden;border-radius:12px;background:#fff;box-shadow:0 12px 40px #0f172a2e}.tela img{position:absolute;height:auto}.corta::after{content:'';position:absolute;inset:auto 0 0;height:90px;background:linear-gradient(#e2e8f000,#e2e8f0)}</style><h1>${c.t}</h1><main>${lado('antes', c.a, c.r[0], c.corta?.[0])}${lado('depois', c.d, c.r[1], c.corta?.[1])}</main>`;
  const p = await nav.newPage();
  await p.setViewport({ width: W, height: 800, deviceScaleFactor: cel ? 2 : 1 });
  await p.setContent(html, { waitUntil: 'load' });
  await p.screenshot({ path: join(AQUI, nome + '.png'), fullPage: true });
  await p.close();
  console.log(nome);
}
await nav.close();
