// Todos os robôs do protótipo num comando: `pnpm robo` (com o `pnpm dev` aberto em outra janela).
//
//   1. tarefas    faz cada tarefa do simulador de ponta a ponta, como a pessoa faria (scripts/robo-jornadas.js)
//   2. telas      abre cada endereço da pílula "Ver no protótipo" do Figma e confere se a tela chega ao estado do desenho
//   3. mudanças   abre cada registro do O que mudou e confere se todos os destaques aparecem
//   4. larguras   abre as telas da área logada no celular, no tablet e em 1440 e acusa o que estoura para o lado
//   5. teclado    tira uma nota, desfaz e fecha a janela sem usar o mouse
//   6. cnpj       consulta pública com o CNPJ de letras e números, digitado no teclado como a pessoa digitaria
//
// Um só: `pnpm robo telas`. Outro endereço: `pnpm robo tarefas http://localhost:4173`. Usa o Chrome instalado na máquina,
// sem janela. O caminho pode vir na variável CHROME.
import { existsSync, readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const [, , qual = 'todos', BASE = 'http://localhost:5173'] = process.argv;
const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((c) => c && existsSync(c));
if (!CHROME) throw new Error('Chrome não encontrado: diga o caminho na variável CHROME.');

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const navegador = await puppeteer.launch({ executablePath: CHROME, headless: true, protocolTimeout: 900_000 });
let falhas = 0;
const linha = (ok, texto) => {
  if (!ok) falhas++;
  console.log(`${ok ? '  ok   ' : '  FALHA'} ${texto}`);
};

/** Cada página nasce num contexto novo: sem nada guardado de um teste para o outro. */
async function pagina(medida = { width: 1440, height: 900 }) {
  const contexto = await navegador.createBrowserContext();
  const pg = await contexto.newPage();
  await pg.setViewport(medida);
  pg.erros = [];
  pg.on('pageerror', (e) => pg.erros.push(e.message));
  return { pg, fechar: () => contexto.close() };
}
const telaPronta = (pg) => pg.waitForFunction(() => document.documentElement.dataset.telaPronta, { timeout: 30_000 });
const dados = async (caminho, f) => {
  const { pg, fechar } = await pagina();
  await pg.goto(`${BASE}/fluxos`);
  const r = await pg.evaluate(`import('${caminho}').then(${f})`);
  await fechar();
  return r;
};

const ROBOS = {
  async tarefas() {
    const { pg, fechar } = await pagina();
    await pg.goto(`${BASE}/simulador`, { waitUntil: 'networkidle2' });
    await pg.waitForFunction(() => window.__fluxos);
    const codigo = readFileSync(new URL('./robo-jornadas.js', import.meta.url), 'utf8').replace(/^\/\/.*$/gm, '').trim().replace(/;$/, '');
    const { resultado } = await pg.evaluate(`(${codigo})()`);
    for (const [id, r] of Object.entries(resultado)) linha(r === 'ok', r === 'ok' ? id : `${id}: ${r}`);
    await fechar();
  },

  async telas() {
    const telas = await dados('/src/prototipo/entregas/telas-do-figma.ts', '(m) => Object.entries(m.TELAS_DO_FIGMA).map(([id, t]) => [id, t.rota])');
    for (const [id, rota] of telas) {
      const { pg, fechar } = await pagina();
      await pg.goto(`${BASE}${rota}?tela=${id}`);
      await telaPronta(pg).catch(() => {});
      const estado = await pg.evaluate(() => document.documentElement.dataset.telaPronta ?? 'não terminou');
      linha(estado === 'ok' && !pg.erros.length, `${id} ${estado === 'ok' ? '' : estado} ${pg.erros.join(' | ')}`);
      await fechar();
    }
    // as pílulas que usam cenário, jornada ou a área pública: a tela abre e mostra o que precisa mostrar
    const outros = JSON.parse(readFileSync(new URL('./enderecos-do-figma.json', import.meta.url), 'utf8'));
    for (const [endereco, texto] of outros) {
      const { pg, fechar } = await pagina();
      await pg.goto(BASE + endereco, { waitUntil: 'networkidle2' });
      const achou = await pg
        .waitForFunction((t) => (document.body.textContent + [...document.querySelectorAll('iframe')].map((i) => i.contentDocument?.body?.textContent ?? '').join(' ')).toLowerCase().includes(t.toLowerCase()), { timeout: 10_000 }, texto)
        .then(() => true, () => false);
      const mesma = await pg.evaluate(() => location.pathname.toLowerCase());
      linha(achou && mesma === endereco.split('?')[0].toLowerCase() && !pg.erros.length, `${endereco} ${achou ? '' : `não mostrou "${texto}"`} ${pg.erros.join(' | ')}`);
      await fechar();
    }
  },

  async mudancas() {
    const lista = await dados('/src/prototipo/entregas/catalogo.ts', '(m) => m.ENTREGAS.flatMap((e) => (e.mudancas ?? []).flatMap((d) => d.mudancas.map((x) => [x.id, x.tela.rota, x.tela.perfil, x.tela.destaques.length])))');
    for (const [id, rota, perfil, esperados] of lista) {
      const { pg, fechar } = await pagina();
      await pg.goto(`${BASE}${rota}?perfil=${perfil}&mudanca=${id}`);
      await pg.waitForFunction((n) => document.querySelectorAll('.rx__caixa').length === n, { timeout: 15_000 }, esperados).catch(() => {});
      const achados = await pg.evaluate(() => document.querySelectorAll('.rx__caixa').length);
      linha(achados === esperados, `${id}: ${achados} de ${esperados} destaques`);
      await fechar();
    }
  },

  async larguras() {
    const R = '/verificador/relatorios/c4b09e72-5f18-4d2a-b631-9e8a07d3c258';
    const N = '/relatorios/d90e4c17-3ab2-4f58-b6e1-72c5f8a0d364/situacao';
    const POR_PERFIL = {
      verificador: ['/verificador', '/verificador/notas-fiscais', '/verificador/relatorios', R, `${R}/editar`, `${R}/editar/documentos`, `${R}/editar/revisar`],
      operador: ['/operador?demo=aprovado', '/operador/dashboard', '/operador/notas-fiscais', '/operador/certificados', '/operador/saldo'],
      admin: ['/admin', '/admin/relatorios', `/admin${N}`, '/admin/cadastros'],
      gestora: ['/gestora', '/gestora/relatorios', `/gestora${N}`],
    };
    for (const largura of [390, 820, 1440]) {
      const toque = largura < 1024;
      const { pg, fechar } = await pagina({ width: largura, height: 900, isMobile: toque, hasTouch: toque });
      for (const [perfil, rotas] of Object.entries(POR_PERFIL)) {
        for (const rota of rotas) {
          await pg.goto(`${BASE}${rota}${rota.includes('?') ? '&' : '?'}perfil=${perfil}`, { waitUntil: 'networkidle2' });
          await esperar(700);
          const r = await pg.evaluate(() => ({ sobra: document.documentElement.scrollWidth - innerWidth, onde: location.pathname }));
          linha(r.sobra <= 0 && r.onde === rota.split('?')[0], `${largura} ${rota} ${r.sobra > 0 ? `estoura ${r.sobra}px` : r.onde}`);
        }
      }
      linha(!pg.erros.length, `${largura}: erros de página ${pg.erros.join(' | ') || 'nenhum'}`);
      await fechar();
    }
  },

  async teclado() {
    const { pg, fechar } = await pagina();
    const foco = () => pg.evaluate(() => document.activeElement.getAttribute('aria-label') ?? document.activeElement.innerText ?? '');
    const ate = async (inicio) => {
      for (let i = 0; i < 60 && !(await foco()).startsWith(inicio); i++) await pg.keyboard.press('Tab');
      return (await foco()).startsWith(inicio);
    };
    await pg.goto(`${BASE}/verificador/notas-fiscais?tela=s14dez-l4-2`);
    await telaPronta(pg);
    linha(await ate('Tirar da lista'), 'o Tab chega ao X da nota');
    await pg.keyboard.press('Enter');
    await esperar(300);
    linha((await foco()).startsWith('Desfazer'), 'o foco passa para o Desfazer');
    await esperar(6000);
    linha((await foco()).startsWith('Desfazer'), 'a contagem espera quem está no Desfazer');
    await pg.keyboard.press('Enter');
    await esperar(300);
    linha((await foco()).startsWith('Tirar da lista'), 'desfeito, o foco volta para o X');
    await pg.keyboard.press('Escape');
    await esperar(600);
    linha(!(await pg.$('[role="dialog"]')) && (await foco()).startsWith('Vincular'), 'Esc fecha e o foco volta para quem abriu');
    await pg.goto(`${BASE}/verificador/notas-fiscais`, { waitUntil: 'networkidle2' });
    await esperar(1500);
    linha((await ate('Já cadastrada')) && !!(await pg.waitForSelector('.vx-dica', { timeout: 2000 }).catch(() => null)), 'a dica abre com o foco no selo');
    await pg.keyboard.press('Escape');
    await esperar(500);
    linha(!(await pg.$('.vx-dica')), 'Esc fecha a dica');
    await fechar();
  },

  async cnpj() {
    const { pg, fechar } = await pagina({ width: 390, height: 844 });
    await pg.goto(`${BASE}/consulta`, { waitUntil: 'networkidle2' });
    const campo = await pg.waitForSelector('#cx-cnpj');
    linha((await campo.evaluate((i) => i.inputMode)) === 'text', 'o celular abre o teclado com letras');
    await campo.type('a7k3m2p90001ab24', { delay: 20 });
    const valor = await campo.evaluate((i) => i.value);
    linha(valor === 'A7.K3M.2P9/0001-24', `a letra vira maiúscula, a máscara se aplica e letra não entra nos dígitos finais (${valor})`);
    await pg.click('.cx-busca__card button[type=submit]');
    await esperar(300);
    const dica = await pg.$eval('.cx-busca__hint', (p) => p.textContent).catch(() => '');
    linha(dica.includes('robô'), 'com o CNPJ completo, a próxima checagem é o captcha');
    await pg.click('.cx-captcha');
    await esperar(1500);
    await pg.click('.cx-busca__card button[type=submit]');
    const achou = await pg.waitForFunction(() => document.body.innerText.includes('RECICLA SERRA DOURADA'), { timeout: 20_000 }).catch(() => null);
    linha(!!achou, 'a consulta acha a empresa do CNPJ com letras');
    linha(pg.erros.length === 0, `sem erro na página${pg.erros.length ? ': ' + pg.erros[0] : ''}`);
    await fechar();
  },
};

for (const [nome, robo] of Object.entries(ROBOS)) {
  if (qual !== 'todos' && qual !== nome) continue;
  console.log(`\n${nome}`);
  await robo();
}
await navegador.close();
console.log(falhas ? `\n${falhas} falha(s).` : '\nTudo certo.');
process.exit(falhas ? 1 : 0);
