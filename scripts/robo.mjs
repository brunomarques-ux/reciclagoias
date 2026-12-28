// Todos os robôs do protótipo num comando: `pnpm robo` (com o `pnpm dev` aberto em outra janela).
//
//   1. tarefas    faz cada tarefa do simulador de ponta a ponta, como a pessoa faria (scripts/robo-jornadas.js)
//   2. telas      abre cada endereço da pílula "Ver no protótipo" do Figma e confere se a tela chega ao estado do desenho
//   3. mudanças   abre cada registro do O que mudou e confere se todos os destaques aparecem
//   4. larguras   abre as telas da área logada no celular, no tablet e em 1440 e acusa o que estoura para o lado
//   5. teclado    tira uma nota, desfaz e fecha a janela sem usar o mouse
//   6. saida      tenta sair da janela Adicionar notas com a nota pela metade, por todos os caminhos, em três larguras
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
/** Várias telas ao mesmo tempo, poucas por vez: o mesmo teste, sem a fila. */
const emParalelo = async (lista, fazer, vagas = 3) => {
  const fila = [...lista];
  await Promise.all(Array.from({ length: vagas }, async () => {
    while (fila.length) await fazer(fila.shift());
  }));
};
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
    await emParalelo(telas, async ([id, rota]) => {
      const { pg, fechar } = await pagina();
      await pg.goto(`${BASE}${rota}?tela=${id}`);
      await telaPronta(pg).catch(() => {});
      const estado = await pg.evaluate(() => document.documentElement.dataset.telaPronta ?? 'não terminou');
      linha(estado === 'ok' && !pg.erros.length, `${id} ${estado === 'ok' ? '' : estado} ${pg.erros.join(' | ')}`);
      await fechar();
    });
    // as pílulas que usam cenário, jornada ou a área pública: a tela abre e mostra o que precisa mostrar
    const outros = JSON.parse(readFileSync(new URL('./enderecos-do-figma.json', import.meta.url), 'utf8'));
    await emParalelo(outros, async ([endereco, texto]) => {
      const { pg, fechar } = await pagina();
      await pg.goto(BASE + endereco, { waitUntil: 'networkidle2' });
      const achou = await pg
        .waitForFunction((t) => (document.body.textContent + [...document.querySelectorAll('iframe')].map((i) => i.contentDocument?.body?.textContent ?? '').join(' ')).toLowerCase().includes(t.toLowerCase()), { timeout: 10_000 }, texto)
        .then(() => true, () => false);
      const mesma = await pg.evaluate(() => location.pathname.toLowerCase());
      linha(achou && mesma === endereco.split('?')[0].toLowerCase() && !pg.erros.length, `${endereco} ${achou ? '' : `não mostrou "${texto}"`} ${pg.erros.join(' | ')}`);
      await fechar();
    });
  },

  async mudancas() {
    const lista = await dados('/src/prototipo/entregas/catalogo.ts', '(m) => m.ENTREGAS.flatMap((e) => (e.mudancas ?? []).flatMap((d) => d.mudancas.map((x) => [x.id, x.tela.rota, x.tela.perfil, x.tela.destaques.length])))');
    await emParalelo(lista, async ([id, rota, perfil, esperados]) => {
      const { pg, fechar } = await pagina();
      await pg.goto(`${BASE}${rota}?perfil=${perfil}&mudanca=${id}`);
      await pg.waitForFunction((n) => document.querySelectorAll('.rx__caixa').length === n, { timeout: 15_000 }, esperados).catch(() => {});
      const achados = await pg.evaluate(() => document.querySelectorAll('.rx__caixa').length);
      linha(achados === esperados, `${id}: ${achados} de ${esperados} destaques`);
      await fechar();
    });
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
    await emParalelo([390, 820, 1440], async (largura) => {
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
    });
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

  async saida() {
    const NOVA = '52261108451237000141550010000188006344021198';
    const JA_NA_LISTA = '52261108451237000141550010000187441907613385';
    await emParalelo([390, 1024, 1920], async (largura) => {
      const { pg, fechar } = await pagina({ width: largura, height: { 390: 844, 1024: 768, 1920: 1080 }[largura], isMobile: largura < 1000, hasTouch: largura < 1000 });
      await pg.evaluateOnNewDocument(() => Object.keys(sessionStorage).filter((k) => k.startsWith('rg:verificador:')).forEach((k) => sessionStorage.removeItem(k)));
      const aberta = async () => { await esperar(450); return !!(await pg.$('.jan-nf')); };
      const fechou = () => pg.waitForFunction(() => !document.querySelector('.jan-nf'), { timeout: 4000 }).then(() => true, () => false);
      const texto = () => pg.$eval('.jan-nf__saida', (e) => e.innerText.replace(/\s+/g, ' ').trim()).catch(() => '');
      const botao = (nome) => pg.evaluate((n) => { const b = [...document.querySelectorAll('.jan-nf button')].find((x) => x.offsetParent && x.innerText.trim() === n); b?.click(); return !!b; }, nome);
      const noTopo = () => pg.evaluate((c) => document.body.innerText.replace(/\s/g, '').includes(c), NOVA);
      const abrir = async () => {
        await pg.goto(`${BASE}/verificador/notas-fiscais?perfil=verificador`, { waitUntil: 'networkidle2' });
        await pg.evaluate(() => sessionStorage.removeItem('rg:verificador:v1'));
        await esperar(600);
        await pg.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Cadastrar Nota').click());
        await pg.waitForSelector('.jan-nf');
        await esperar(500);
      };
      const preencher = async (chave, papel) => {
        const campos = await pg.$$('.jan-nf input');
        await campos[0].click({ clickCount: 3 });
        if (chave) await campos[0].type(chave);
        if (papel) { await campos[1].click({ clickCount: 3 }); await campos[1].type(papel); }
      };
      const x = () => pg.click('.jan-nf__fechar');
      const l = (ok, t) => linha(ok, `${largura}: ${t}`);

      for (const [nome, sair] of [['Concluir', () => botao('Concluir')], ['X', x], ['Esc', () => pg.keyboard.press('Escape')], ...(largura > 1000 ? [['clique fora', () => pg.mouse.click(8, 450)]] : [])]) {
        await abrir();
        await sair();
        l((await fechou()), `${nome} com o formulário vazio fecha direto`);
        await abrir();
        await preencher(NOVA, '5');
        const antes = await pg.$eval('.jan-nf', (e) => e.getBoundingClientRect().height);
        await sair();
        l((await aberta()) && (await texto()).startsWith('A nota 0063 4402 1198 ainda não foi adicionada.'), `${nome} com a nota preenchida avisa`);
        const m = await pg.evaluate(() => { const j = document.querySelector('.jan-nf'), r = document.querySelector('.jan-nf__rodape').getBoundingClientRect(); return { h: j.getBoundingClientRect().height, sobra: j.scrollWidth - j.clientWidth, visivel: r.top >= 0 && r.bottom <= innerHeight + 1 }; });
        const folga = await pg.evaluate(() => { const j = document.querySelector('.jan-nf'); j.scrollTop = j.scrollHeight; const f = document.querySelector('.jan-nf__nota').getBoundingClientRect().bottom, r = document.querySelector('.jan-nf__saida').getBoundingClientRect().top; j.scrollTop = 0; return r - f; });
        l(folga >= 8, `${nome}: rolando até o fim, o aviso não cobre o formulário (folga de ${Math.round(folga)} px)`);
        l(Math.abs(m.h - antes) < 1 && m.sobra <= 0 && m.visivel, `${nome}: a janela não muda de altura e o aviso inteiro está à vista`);
      }
      const massa = (await pg.$$('.jan-nf input'))[2];
      await massa.click();
      await massa.type('3');
      l((await aberta()) && !(await texto()) && (await pg.$eval('.jan-nf input', (e) => e.value.replace(/\s/g, ''))) === NOVA, 'mexer em um campo fecha o aviso e mantém a nota preenchida');
      await botao('Concluir');
      await esperar(300);
      await pg.keyboard.press('Escape');
      l((await aberta()) && !(await texto()), 'Esc no aviso volta ao formulário');
      await botao('Concluir');
      await esperar(300);
      await botao('Sair sem adicionar');
      l((await fechou()) && !(await noTopo()), 'Sair sem adicionar fecha e a nota não entra');

      await abrir();
      await preencher(NOVA, '5');
      await botao('Concluir');
      await esperar(300);
      await pg.keyboard.press('Enter');
      l((await fechou()) && (await noTopo()), 'Adicionar e concluir (com Enter) salva e fecha');

      await abrir();
      await preencher(NOVA, '');
      await botao('Concluir');
      await esperar(300);
      l((await texto()) === 'A nota 0063 4402 1198 está incompleta. Falta a massa de ao menos um material.', 'sem massa, diz o que falta');
      await botao('Completar a nota');
      await esperar(300);
      l((await pg.evaluate(() => document.activeElement.id)).endsWith('-papel'), 'Completar a nota leva ao campo que falta');
      await pg.keyboard.type('4');
      await botao('Adicionar nota');
      await esperar(500);
      await pg.evaluate(() => document.querySelector('[aria-label^="Editar a nota"]').click());
      await botao('Concluir');
      l((await fechou()), 'edição sem mudança fecha direto');

      await abrir();
      await preencher(NOVA.replace('0063', '0064'), '4');
      await botao('Adicionar nota');
      await esperar(500);
      await pg.evaluate(() => document.querySelector('[aria-label^="Editar a nota"]').click());
      await esperar(300);
      await preencher('', '9');
      await botao('Concluir');
      await esperar(300);
      l((await texto()).startsWith('As alterações da nota 0064 4402 1198 não foram salvas.'), 'edição não salva avisa');
      await botao('Salvar e concluir');
      l((await fechou()), 'Salvar e concluir salva e fecha');

      await abrir();
      await preencher('', '5');
      await botao('Concluir');
      await esperar(300);
      l((await texto()) === 'A nota está incompleta. Falta a chave de acesso com 44 números.', 'sem chave, diz o que falta');
      await preencher(JA_NA_LISTA, '');
      await botao('Concluir');
      await esperar(300);
      await botao('Adicionar e concluir');
      l((await aberta()) && !(await texto()) && (await pg.$eval('.jan-nf__erro', (e) => e.innerText)).includes('já está na sua listagem'), 'chave repetida não fecha: mostra o erro no campo');
      linha(!pg.erros.length, `${largura}: erros de página ${pg.erros.join(' | ') || 'nenhum'}`);
      await fechar();
    });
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
