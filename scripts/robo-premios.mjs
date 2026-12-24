/**
 * Robô da seção de prêmios da landing. Usa a página como a pessoa usaria: passa pela
 * abertura rolando, chega aos prêmios, abre cada um, amplia a imagem, volta e confere
 * que caiu no mesmo cartão. No computador vai de teclado e mouse; no celular, de toque.
 *
 *   node scripts/robo-premios.mjs                      (com o pnpm dev aberto)
 *   SITE=https://reciclagoias.vercel.app node scripts/robo-premios.mjs
 *   FOTOS=pasta guarda a lista e o detalhe de cada tamanho; TAMANHOS=1440,390 roda só esses.
 */
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

const SITE = (process.env.SITE ?? 'http://localhost:5173').replace(/\/$/, '');
const FOTOS = process.env.FOTOS;
const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
].find((c) => c && existsSync(c));
const TAMANHOS = [[1920, 1080], [1880, 892], [1440, 900], [1100, 800], [768, 1024], [390, 844]].filter(
  ([w]) => !process.env.TAMANHOS || process.env.TAMANHOS.split(',').includes(String(w)),
);
const PREMIOS = [
  ['inovacao-setor-publico-2026', ['4º lugar', 'Melhor Solução de Inovação Estadual', 'SECTI'], 'observatoriodeinovacao'],
  ['pmi-goias-2025', ['Goiânia · GO'], ''],
  ['goias-sustentavel-2026', ['3º lugar', 'Goiânia · GO'], 'meioambiente'],
];
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let falhas = 0;

async function visita([w, h]) {
  const toque = w < 800;
  const linhas = [];
  const ok = (v, t) => {
    if (!v) falhas++;
    linhas.push(`${v ? '  ok     ' : '  FALHA  '}${w}: ${t}`);
  };
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true });
  try {
    const p = await b.newPage();
    const erros = [];
    p.on('pageerror', (e) => erros.push(e.message));
    p.setDefaultTimeout(12000);
    await p.setViewport({ width: w, height: h, isMobile: toque, hasTouch: toque, deviceScaleFactor: toque ? 2 : 1 });
    await p.goto(`${SITE}/`, { waitUntil: 'load', timeout: 40000 });
    await p.waitForSelector('#premio .rg-premio-card');

    // A abertura segura a página no topo até a pessoa rolar por ela.
    await p.mouse.move(w / 2, h / 2);
    for (let i = 0; i < 20; i++) {
      await p.mouse.wheel({ deltaY: 200 });
      await espera(80);
      if (await p.evaluate(() => !document.documentElement.classList.contains('rg-hero-locked') && scrollY > 5)) break;
    }

    // Leva até o alvo, espera a página parar e só então clica, se nada estiver por cima.
    const parar = async (s) => {
      const y = () => p.evaluate((s) => document.querySelector(s).getBoundingClientRect().top, s);
      let a = await y();
      for (let i = 0, n = 0; i < 40 && n < 3; i++) {
        await espera(100);
        const c = await y();
        n = c === a ? n + 1 : 0;
        a = c;
      }
    };
    const usar = async (s) => {
      await p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'center', behavior: 'instant' }), s);
      await parar(s);
      const livre = await p.evaluate((s) => {
        const e = document.querySelector(s);
        const r = e.getBoundingClientRect();
        return e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      }, s);
      if (!livre) ok(false, `algo cobre ${s}`);
      if (toque) await p.tap(s);
      else await p.click(s);
    };

    await p.evaluate(() => document.querySelector('#premio').scrollIntoView({ behavior: 'instant' }));
    await espera(1400);
    const lista = await p.evaluate(() => {
      const c = [...document.querySelectorAll('.rg-premio-card')];
      return {
        n: c.length,
        alturas: c.map((x) => Math.round(x.getBoundingClientRect().height)),
        imagens: c.every((x) => x.querySelector('img').naturalWidth > 0),
        sobra: document.documentElement.scrollWidth > innerWidth + 1,
      };
    });
    ok(lista.n === PREMIOS.length && lista.imagens && !lista.sobra, `${lista.n} prêmios, com imagem, alturas ${lista.alturas}`);
    if (FOTOS) await (await p.$('#premio')).screenshot({ path: `${FOTOS}/lista-${w}.png` });

    for (const [slug, textos, link] of PREMIOS) {
      const botao = `[data-award-slug="${slug}"] .rg-premio-card__btn`;
      if (toque) await usar(botao);
      else {
        await p.focus(botao);
        await p.keyboard.press('Enter');
      }
      await p.waitForSelector('.rg-premio-detail');
      await espera(1100);
      await parar('.rg-premio-detail');
      const d = await p.evaluate(() => ({
        t: document.querySelector('.rg-premio-detail').innerText,
        href: document.querySelector('.rg-premio-detail__cta')?.href ?? '',
        foco: document.querySelector('.rg-premio-detail').contains(document.activeElement),
        sobra: document.documentElement.scrollWidth > innerWidth + 1,
      }));
      const falta = textos.filter((t) => !d.t.includes(t));
      ok(!falta.length && !/undefined/.test(d.t) && d.href.includes(link) && d.foco && !d.sobra, `${slug} abre ${falta.length ? 'sem ' + falta : 'completo'}`);
      if (FOTOS && slug === PREMIOS[0][0]) await (await p.$('.rg-premio-detail')).screenshot({ path: `${FOTOS}/detalhe-${w}.png` });
      await usar('.rg-premio-detail__media');
      await p.waitForSelector('.rg-lightbox');
      await espera(400);
      await p.keyboard.press('Escape');
      await p.waitForSelector('.rg-lightbox', { hidden: true });
      ok(await p.$('.rg-premio-detail'), `${slug}: a imagem amplia e o Esc fecha só ela`);
      await usar('.rg-premio-detail__back');
      await p.waitForSelector('.rg-premio__grid');
      await espera(900);
      ok(await p.evaluate((s) => document.activeElement === document.querySelector(s), botao), `${slug}: voltar devolve ao mesmo cartão`);
    }
    ok(!erros.length, `sem erro na página ${erros}`);
  } catch (e) {
    ok(false, `parou: ${e.message}`);
  } finally {
    await b.close().catch(() => {});
    console.log(linhas.join('\n'));
  }
}

// Um navegador por tamanho, três por vez: aba de trás fica pausada no Chrome.
for (let i = 0; i < TAMANHOS.length; i += 3) await Promise.all(TAMANHOS.slice(i, i + 3).map(visita));
console.log(falhas ? `${falhas} falha(s)` : 'tudo certo');
process.exit(falhas ? 1 : 0);
