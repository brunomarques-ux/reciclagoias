// A CAMADA DO PROTÓTIPO, num ponto só. Tudo o que existe só para o protótipo mora em src/prototipo e entra no app
// por esta função, chamada uma vez no main.ts:
//
//   fluxos/     o motor das jornadas guiadas, o painel sobreposto, o cursor e o destaque
//   simulador/  a página /simulador: quem você vai ser e as tarefas do dia a dia dessa pessoa
//   entregas/   o catálogo das entregas e as páginas /fluxos e /fluxos/<entrega> (o que mudou)
//   provisorias/ a etiqueta "Tela provisória" nas telas sem print do sistema, com o que é dele e o que é nosso
//   cenarios/   os pontos de partida (?demo=), as simulações (?simular=) e as ferramentas da tela do operador
//
// As telas não importam nada daqui. Para levar o código ao desenvolvimento sem a camada: apagar esta pasta e as duas
// linhas do main.ts. O passo a passo e o que mais é de protótipo estão em docs/sistema/CAMADA-DE-PROTOTIPO.md.
import { h, render, type App } from 'vue';
import type { Pinia } from 'pinia';
import type { Router } from 'vue-router';

import { PERFIS, type PerfilId } from '@/data/mocks/sessao';
import { registrarSemeadorDeExemplos } from '@/stores/complemento';
import { useSessaoStore } from '@/stores/sessao';

import { aplicarCenario, ehCenario, ligarGanchoDaSimulacao, semearExemplo, simulandoAnalise } from './cenarios/complemento';
import { definirTipo, retomarTipo } from './cenarios/tipo';
import { mudancaPorId } from './entregas/catalogo';
import RealceDaMudanca from './entregas/RealceDaMudanca.vue';
import { telaDoFigma, type TelaDoFigma } from './entregas/telas-do-figma';
import RaizDosFluxos from './fluxos/RaizDosFluxos.vue';
import { limparChaves } from './fluxos/iniciar';
import { Controle, esperarTelaPronta, executarAcao } from './fluxos/motor';
import AvisoDeProvisoria from './provisorias/AvisoDeProvisoria.vue';

/**
 * ?mudanca=<id> (o "Ver na tela" da aba O que mudou): limpa o estado que o registro pede ANTES de qualquer store
 * nascer, tira o parâmetro da barra e devolve o id para o realce montar depois.
 */
function lerMudancaDoEndereco(): string | null {
  const url = new URL(window.location.href);
  const id = url.searchParams.get('mudanca');
  if (id === null) return null;
  url.searchParams.delete('mudanca');
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  const achada = mudancaPorId(id);
  if (!achada) return null;
  limparChaves(achada.mudanca.tela.limpar ?? []);
  return id;
}

/**
 * ?tela=<id> (a pílula "Ver no protótipo" do Figma): limpa o estado que a tela pede antes de qualquer store nascer e
 * devolve os gestos que a deixam igual ao desenho. Id desconhecido só abre a rota.
 */
function lerTelaDoEndereco(): TelaDoFigma | null {
  const url = new URL(window.location.href);
  const id = url.searchParams.get('tela');
  if (id === null) return null;
  const achada = telaDoFigma(id) ?? null;
  url.searchParams.delete('tela');
  if (achada && !url.searchParams.has('perfil')) url.searchParams.set('perfil', achada.perfil);
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  if (achada) limparChaves(achada.limpar);
  return achada;
}

/** Refaz os gestos rápido, sem cursor. Se um deles não achar o alvo, a tela fica onde parou, ainda utilizável. */
async function prepararTela(tela: TelaDoFigma): Promise<void> {
  const controle = new Controle();
  try {
    await esperarTelaPronta(controle);
    for (const acao of tela.preparo) await executarAcao(acao, { controle, ritmo: () => ({ rapido: true, fator: 1 }) });
    document.documentElement.setAttribute('data-tela-pronta', 'ok');
  } catch (e) {
    console.warn('[protótipo] a tela do Figma não ficou igual ao desenho:', e);
    document.documentElement.setAttribute('data-tela-pronta', 'falhou');
  }
}

/**
 * Chamar depois do `app.use(pinia)` e ANTES do `app.use(router)`: a primeira navegação começa quando o roteador
 * entra no app, e as rotas da camada e o perfil do endereço precisam estar lá.
 */
export function instalarPrototipo({ app, router, pinia }: { app: App; router: Router; pinia: Pinia }): void {
  // 00. o realce de uma mudança: o estado sai antes de as stores lerem o armazenamento
  const mudanca = lerMudancaDoEndereco();
  const tela = lerTelaDoEndereco();
  retomarTipo(); // cooperativa ou operador privado, antes de a store do complemento nascer

  // 0. ?perfil=<id> entra na sessão antes do guard de perfil do roteador (um link de jornada abre direto na tela)
  const perfil = new URLSearchParams(window.location.search).get('perfil');
  if (PERFIS.some((p) => p.id === perfil) && window.location.pathname !== '/entrar') {
    const sessao = useSessaoStore(pinia);
    if (sessao.perfilId !== perfil) sessao.entrar(perfil as PerfilId);
  }

  // 0b. os cadastros de exemplo da fila do Admin nascem no estado da coluna situacao (CADASTROS_DE_EXEMPLO)
  registrarSemeadorDeExemplos(semearExemplo);

  // 1. as páginas da camada, sem perfil
  router.addRoute({
    path: '/simulador/:perfil?',
    name: 'simulador',
    component: () => import('./simulador/SimuladorPage.vue'),
    meta: { titulo: 'Simular o dia a dia' },
  });
  router.addRoute({
    path: '/fluxos',
    name: 'fluxos',
    component: () => import('./entregas/EntregasPage.vue'),
    meta: { titulo: 'Entregas do protótipo' },
  });
  router.addRoute({
    path: '/fluxos/anteriores',
    name: 'fluxos-anteriores',
    component: () => import('./fluxos/FluxosPage.vue'),
    meta: { titulo: 'Fluxos anteriores' },
  });
  router.addRoute({
    path: '/fluxos/:entrega',
    name: 'fluxos-entrega',
    component: () => import('./entregas/EntregaPage.vue'),
    meta: { titulo: 'Entrega do protótipo' },
  });

  // 1b. a apresentação em slides da validade (26/11/2026): alterna quadro e tela ao vivo, com o protótipo embutido
  router.addRoute({
    path: '/apresentacao-validade',
    name: 'apresentacao-validade',
    component: () => import('./apresentacao/ApresentacaoValidadePage.vue'),
    meta: { titulo: 'Apresentação · Validade dos documentos', palco: true },
  });
  // Embutido no quadro da apresentação, o painel e o atalho das jornadas somem e a barra de rolagem também: quem
  // comanda é o slide. O cursor e o destaque continuam. O painel segue montado (é ele que prepara e executa).
  if (window.self !== window.top) {
    document.documentElement.setAttribute('data-palco', '');
    const estilo = document.createElement('style');
    estilo.textContent =
      "html[data-palco] [data-prototipo='fluxo-painel'],html[data-palco] .px-atalho{display:none!important}" +
      'html[data-palco]{scrollbar-width:none}html[data-palco]::-webkit-scrollbar{display:none}';
    document.head.appendChild(estilo);
  }

  // 2. os cenários e as simulações pelo endereço: aplica, tira o parâmetro e segue para a tela
  let demoDaTela = tela?.demo;
  router.beforeEach(async (to, from) => {
    if (demoDaTela) {
      const nome = demoDaTela;
      demoDaTela = undefined;
      definirTipo(to.query.tipo);
      await aplicarCenario(pinia, nome);
    }
    // a consulta pública tem os próprios estados no ?demo= (regular, pendencia...): esses passam direto
    if (to.query.demo !== undefined && !ehCenario(to.query.demo)) return true;
    const { demo, simular, tipo, mudanca: _mudanca, tela: _tela, ...resto } = to.query;
    // o ?mudanca= e o ?tela= já foram lidos na instalação: o roteador guardou o endereço antes, então saem daqui também
    if ((_mudanca !== undefined || _tela !== undefined) && demo === undefined && simular === undefined) {
      return { path: to.path, query: resto, hash: to.hash, replace: true };
    }
    if (demo === undefined && simular === undefined) return true;
    const mesmaTela = from.matched.length > 0 && from.path === to.path;
    if (ehCenario(demo)) {
      definirTipo(tipo);
      await aplicarCenario(pinia, demo);
    }
    if (simular === 'analise-comecou') {
      ligarGanchoDaSimulacao(pinia);
      simulandoAnalise.value = true;
    }
    const limpo = { path: to.path, query: resto, hash: to.hash, replace: true };
    // a tela já aberta segura a store antiga: recarrega no endereço limpo, com o cenário já gravado
    if (mesmaTela && ehCenario(demo)) {
      window.location.replace(router.resolve(limpo).href);
      return false;
    }
    return limpo;
  });

  // 3. a raiz das jornadas (o painel sobreposto e as ferramentas), fora da árvore do App, com o contexto dele
  //    Monta numa microtarefa: depois de o main.ts terminar de instalar o roteador e o Vuetify no app.
  void Promise.resolve().then(() => {
    const no = document.createElement('div');
    no.setAttribute('data-prototipo', '');
    document.body.appendChild(no);
    const raiz = h(RaizDosFluxos);
    raiz.appContext = app._context;
    render(raiz, no);

    // 3a. a etiqueta das telas provisórias (no quadro da apresentação, não: lá quem explica é o slide)
    if (window.self === window.top) {
      const noDoAviso = document.createElement('div');
      noDoAviso.setAttribute('data-prototipo', 'provisoria');
      document.body.appendChild(noDoAviso);
      const aviso = h(AvisoDeProvisoria);
      aviso.appContext = app._context;
      render(aviso, noDoAviso);
    }

    // 3b. a tela do Figma: os gestos que a deixam igual ao desenho
    if (tela) void prepararTela(tela);

    // 4. o realce da mudança, por cima da tela, até fechar
    if (mudanca) {
      const noDoRealce = document.createElement('div');
      noDoRealce.setAttribute('data-prototipo', 'realce');
      document.body.appendChild(noDoRealce);
      const realce = h(RealceDaMudanca, { id: mudanca, onFechar: () => render(null, noDoRealce) });
      realce.appContext = app._context;
      render(realce, noDoRealce);
    }
  });
}
