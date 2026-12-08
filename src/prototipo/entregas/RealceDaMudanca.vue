<script setup lang="ts">
/**
 * O realce de uma mudança na tela codada (camada do protótipo, fora do produto).
 *
 * Chega pelo endereço `?mudanca=<id>` (o botão "Ver na tela" da aba O que mudou). O index.ts da camada lê o
 * parâmetro, limpa o estado do protótipo e monta esta peça; ela espera a tela, faz o preparo do registro rápido e
 * sem cursor (abrir o menu, a janela, adicionar as notas) e desenha SÓ os destaques daquele registro, numerados,
 * com o cartão do que mudou no canto. Os contornos não recebem clique: a tela continua funcionando por baixo.
 *
 * O rosa é a cor de anotação do protótipo (a mesma do destaque das jornadas, camada.css), fora dos tokens de
 * propósito: ninguém confunde com a interface.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import { resolverAlvo, visivelNaTela } from '../fluxos/alvo';
import { Controle, dormir, esperarTelaPronta, executarAcao, FalhaDaAcao, type Execucao } from '../fluxos/motor';
import { mudancaPorId } from './catalogo';

const props = defineProps<{ id: string }>();
const emit = defineEmits<{ fechar: [] }>();

const achada = mudancaPorId(props.id);
const fase = ref<'preparando' | 'pronto' | 'falhou'>('preparando');
const falha = ref('');
const visiveis = ref(true);
const recolhido = ref(false);
/** O canto do cartão: o que não cobre nenhum destaque (decidido uma vez, quando os destaques aparecem). */
const canto = ref<'direita' | 'esquerda'>('direita');
const cartao = ref<HTMLElement | null>(null);

interface Caixa {
  n: number;
  rotulo: string;
  el: Element | null;
  x: number;
  y: number;
  w: number;
  h: number;
  ok: boolean;
}
const caixas = ref<Caixa[]>([]);

const controle = new Controle();
let quadro = 0;

const voltar = computed(() =>
  achada ? `/fluxos/${achada.entrega.id}?aba=mudancas#mudanca-${achada.mudanca.id}` : '/fluxos',
);

function medir() {
  caixas.value = caixas.value.map((c) => {
    if (!c.el || !c.el.isConnected || !visivelNaTela(c.el)) return { ...c, ok: false };
    const r = c.el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return { ...c, ok: false };
    return { ...c, x: r.left - 6, y: r.top - 6, w: r.width + 12, h: r.height + 12, ok: true };
  });
  quadro = requestAnimationFrame(medir);
}

async function achar(alvo: Parameters<typeof resolverAlvo>[0]): Promise<Element | null> {
  const limite = performance.now() + 4000;
  while (performance.now() < limite) {
    const el = resolverAlvo(alvo);
    if (el) return el;
    await dormir(100);
  }
  return null;
}

onMounted(async () => {
  if (!achada) {
    fase.value = 'falhou';
    falha.value = 'Este registro não existe mais no catálogo.';
    return;
  }
  const { tela } = achada.mudanca;
  const ex: Execucao = { controle, ritmo: () => ({ rapido: true, fator: 1 }) };
  try {
    await esperarTelaPronta(controle);
    for (const acao of tela.preparo ?? []) await executarAcao(acao, ex);
    await dormir(250);
  } catch (e) {
    if (controle.cancelado) return;
    fase.value = 'falhou';
    falha.value =
      e instanceof FalhaDaAcao && e.sumiu
        ? `Não achei "${e.sumiu}" na tela para preparar o destaque.`
        : 'Não consegui preparar a tela para o destaque.';
    return;
  }
  const els = await Promise.all(tela.destaques.map((d) => achar(d.alvo)));
  caixas.value = tela.destaques.map((d, i) => ({ n: i + 1, rotulo: d.rotulo, el: els[i], x: 0, y: 0, w: 0, h: 0, ok: false }));
  const primeiro = els.find((el): el is Element => !!el);
  if (primeiro) {
    const r = primeiro.getBoundingClientRect();
    if (r.top < 80 || r.bottom > window.innerHeight - 40) primeiro.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  fase.value = els.some((el) => !el) && !els.some((el) => !!el) ? 'falhou' : 'pronto';
  if (fase.value === 'falhou') falha.value = 'A tela abriu, mas o ponto da mudança não apareceu.';
  medir();
  await dormir(500); // a rolagem suave termina
  escolherCanto(els);
});

/** Quanto o cartão, num canto, cobre dos destaques (área somada, em px²). */
function cobertura(lado: 'direita' | 'esquerda', els: (Element | null)[]): number {
  const c = cartao.value?.getBoundingClientRect();
  if (!c) return 0;
  const x0 = lado === 'direita' ? window.innerWidth - 20 - c.width : 20;
  const r = { x0, x1: x0 + c.width, y0: window.innerHeight - 20 - c.height, y1: window.innerHeight - 20 };
  return els.reduce((soma, el) => {
    if (!el) return soma;
    const b = el.getBoundingClientRect();
    const w = Math.min(r.x1, b.right + 8) - Math.max(r.x0, b.left - 8);
    const h = Math.min(r.y1, b.bottom + 8) - Math.max(r.y0, b.top - 8);
    return soma + (w > 0 && h > 0 ? w * h : 0);
  }, 0);
}
function escolherCanto(els: (Element | null)[]) {
  const direita = cobertura('direita', els);
  const esquerda = direita === 0 ? Infinity : cobertura('esquerda', els);
  canto.value = esquerda < direita ? 'esquerda' : 'direita';
  if (Math.min(direita, esquerda) > 0) {
    recolhido.value = true;
    return;
  }
  // uma janela aberta (o que o registro mostra): se o cartão cobre boa parte dela, começa recolhido
  const janela = document.querySelector('[role="dialog"][aria-modal="true"], [role="alertdialog"]');
  const c = cartao.value?.getBoundingClientRect();
  if (janela && c) {
    const sobre = cobertura(canto.value, [janela]);
    if (sobre > c.width * c.height * 0.15) recolhido.value = true;
  }
}

onBeforeUnmount(() => {
  controle.cancelar();
  cancelAnimationFrame(quadro);
});

function refazer() {
  if (!achada) return;
  const { rota, perfil } = achada.mudanca.tela;
  window.location.assign(`${rota}?perfil=${perfil}&mudanca=${encodeURIComponent(achada.mudanca.id)}`);
}

/**
 * Onde a pílula fica: à direita da caixa (não cobre o que vem embaixo); sem espaço à direita, embaixo; sem espaço
 * embaixo, em cima. O cartão do canto ocupa ~400px à direita na parte de baixo da tela.
 */
const larguraDaTela = window.innerWidth;
function ladoDaPilula(c: Caixa): 'direita' | 'baixo' | 'cima' {
  const sobraDireita = window.innerWidth - (c.x + c.w);
  const atrasDoCartao = c.y + c.h > window.innerHeight - 460 && c.x + c.w + 260 > window.innerWidth - 400;
  if (sobraDireita > 260 && c.w < 600 && !atrasDoCartao) return 'direita';
  return c.y + c.h + 40 > window.innerHeight ? 'cima' : 'baixo';
}
</script>

<template>
  <div v-if="achada" class="rx" data-prototipo="realce-da-mudanca">
    <div v-show="visiveis" class="rx__marcas" aria-hidden="true">
      <template v-for="c in caixas" :key="c.n">
        <div v-if="c.ok" class="rx__caixa" :style="{ transform: `translate(${c.x}px, ${c.y}px)`, width: `${c.w}px`, height: `${c.h}px` }">
          <span class="rx__numero">{{ c.n }}</span>
          <span class="rx__pilula" :class="[`rx__pilula--${ladoDaPilula(c)}`, { 'rx__pilula--fim': c.x + 320 > larguraDaTela }]">{{ c.rotulo }}</span>
        </div>
      </template>
    </div>

    <aside
      ref="cartao"
      class="rx__cartao"
      :class="{ 'rx__cartao--recolhido': recolhido, 'rx__cartao--esquerda': canto === 'esquerda' }"
      aria-labelledby="rx-titulo"
    >
      <header class="rx__cabeca">
        <p class="rx__eyebrow">O que mudou · {{ achada.dia.data }}</p>
        <div class="rx__cabeca-acoes">
          <button
            type="button"
            class="rx__icone"
            :aria-expanded="!recolhido"
            :aria-label="recolhido ? 'Abrir o cartão' : 'Recolher o cartão'"
            @click="recolhido = !recolhido"
          >
            <v-icon :icon="recolhido ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="20" aria-hidden="true" />
          </button>
          <button type="button" class="rx__icone" aria-label="Fechar o realce" @click="emit('fechar')">
            <v-icon icon="mdi-close" size="20" aria-hidden="true" />
          </button>
        </div>
      </header>
      <h2 id="rx-titulo" class="rx__titulo">
        <span class="rx__codigo">{{ achada.mudanca.codigo }}</span>{{ achada.mudanca.titulo }}
      </h2>

      <div v-show="!recolhido" class="rx__corpo">
        <p v-if="fase === 'preparando'" class="rx__estado" role="status">
          <span class="rx__girando" aria-hidden="true" />Preparando a tela…
        </p>
        <p v-else-if="fase === 'falhou'" class="rx__estado rx__estado--falha" role="alert">{{ falha }}</p>

        <dl class="rx__antes-depois">
          <dt>Antes</dt>
          <dd>{{ achada.mudanca.antes }}</dd>
          <dt>Agora</dt>
          <dd>{{ achada.mudanca.depois }}</dd>
        </dl>

        <ol v-if="fase === 'pronto'" class="rx__lista" aria-label="Pontos destacados na tela">
          <li v-for="c in caixas" :key="c.n" :class="{ 'rx__lista--fora': !c.ok }">
            <span class="rx__lista-n" aria-hidden="true">{{ c.n }}</span>
            <span>{{ c.rotulo }}<span v-if="!c.ok" class="rx__fora"> (fora da tela agora)</span></span>
          </li>
        </ol>

        <p class="rx__pedido">{{ achada.mudanca.pedido }}</p>

        <div class="rx__acoes">
          <button type="button" class="rx__botao" :aria-pressed="!visiveis" @click="visiveis = !visiveis">
            <v-icon :icon="visiveis ? 'mdi-eye-off-outline' : 'mdi-eye-outline'" size="18" aria-hidden="true" />
            {{ visiveis ? 'Esconder destaques' : 'Mostrar destaques' }}
          </button>
          <button type="button" class="rx__botao" @click="refazer">
            <v-icon icon="mdi-refresh" size="18" aria-hidden="true" />Refazer
          </button>
          <a class="rx__botao rx__botao--marca" :href="voltar">
            <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />Voltar ao que mudou
          </a>
        </div>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.rx {
  --rx-rosa: #e0287d;
  --rx-rosa-forte: #be226a;
  font-family: var(--rg-font-family-sans);
}

.rx__marcas {
  position: fixed;
  inset: 0;
  /* acima das janelas do produto (2000) e abaixo do cartão e do painel das jornadas */
  z-index: 9990;
  pointer-events: none;
}

.rx__caixa {
  position: absolute;
  left: 0;
  top: 0;
  box-sizing: border-box;
  border: 3px solid var(--rx-rosa);
  border-radius: var(--rg-radius-md);
  background: color-mix(in srgb, var(--rx-rosa) 7%, transparent);
  animation: rx-entra 0.35s ease-out;
}
.rx__caixa::after {
  content: '';
  position: absolute;
  inset: -3px;
  border-radius: inherit;
  animation: rx-pulso 1.8s ease-out 0.35s 3;
}

.rx__numero {
  position: absolute;
  top: -14px;
  left: -14px;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: var(--rx-rosa-forte);
  color: #fff;
  font-size: 13px;
  font-weight: var(--rg-font-weight-bold);
  box-shadow: 0 2px 6px rgb(0 0 0 / 0.25);
}

.rx__pilula {
  position: absolute;
  top: calc(100% + 6px);
  left: -3px;
  max-width: min(22rem, 80vw);
  padding: 3px 10px;
  border-radius: var(--rg-radius-pill);
  background: var(--rx-rosa-forte);
  color: #fff;
  font-size: 13px;
  line-height: 18px;
  font-weight: var(--rg-font-weight-semibold);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  box-shadow: 0 4px 12px color-mix(in srgb, var(--rx-rosa) 35%, transparent);
}
.rx__pilula--direita {
  top: 50%;
  left: calc(100% + 10px);
  transform: translateY(-50%);
}
.rx__pilula--cima {
  top: auto;
  bottom: calc(100% + 6px);
}
/* perto da borda direita, a pílula se alinha pela direita da caixa */
.rx__pilula--fim:not(.rx__pilula--direita) {
  left: auto;
  right: -3px;
}

@keyframes rx-entra {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes rx-pulso {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--rx-rosa) 45%, transparent); }
  70% { box-shadow: 0 0 0 14px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}

.rx__cartao {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 9995;
  box-sizing: border-box;
  width: min(380px, calc(100vw - 40px));
  max-height: calc(100vh - 40px);
  overflow: auto;
  padding: var(--rg-space-4) var(--rg-space-5) var(--rg-space-5);
  border: 1px solid var(--rg-color-border-subtle);
  border-top: 4px solid var(--rx-rosa);
  border-radius: var(--rg-radius-lg);
  background: var(--rg-color-surface-raised);
  color: var(--rg-color-text-primary);
  box-shadow: 0 16px 40px rgb(15 23 42 / 0.22);
  animation: rx-sobe 0.3s ease-out;
}
.rx__cartao--recolhido {
  padding-bottom: var(--rg-space-4);
}
.rx__cartao--esquerda {
  right: auto;
  left: 20px;
}
@keyframes rx-sobe {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: none; }
}

.rx__cabeca {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--rg-space-2);
}
.rx__eyebrow {
  margin: 0;
  color: var(--rx-rosa-forte);
  font-size: var(--rg-font-size-xs);
  line-height: 16px;
  font-weight: var(--rg-font-weight-bold);
  letter-spacing: var(--rg-letter-spacing-wide);
  text-transform: uppercase;
}
.rx__cabeca-acoes {
  display: flex;
  gap: 2px;
  margin-right: -6px;
}
.rx__icone {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: var(--rg-radius-md);
  background: none;
  color: var(--rg-color-text-secondary);
  cursor: pointer;
}
.rx__icone:hover {
  background: var(--rg-color-surface-subtle);
  color: var(--rg-color-text-primary);
}

.rx__titulo {
  display: flex;
  align-items: baseline;
  gap: var(--rg-space-2);
  margin: var(--rg-space-1) 0 0;
  font-size: 17px;
  line-height: 24px;
  font-weight: var(--rg-font-weight-bold);
}
.rx__codigo {
  flex: none;
  padding: 1px 8px;
  border-radius: var(--rg-radius-pill);
  background: color-mix(in srgb, var(--rx-rosa) 12%, transparent);
  color: var(--rx-rosa-forte);
  font-size: 13px;
  line-height: 20px;
}

.rx__corpo {
  margin-top: var(--rg-space-3);
}

.rx__estado {
  display: flex;
  align-items: center;
  gap: var(--rg-space-2);
  margin: 0 0 var(--rg-space-3);
  padding: var(--rg-space-2) var(--rg-space-3);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-subtle);
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
}
.rx__estado--falha {
  background: var(--rg-color-feedback-danger-soft);
  color: var(--rg-color-feedback-danger);
}
.rx__girando {
  width: 14px;
  height: 14px;
  border: 2px solid color-mix(in srgb, var(--rx-rosa) 25%, transparent);
  border-top-color: var(--rx-rosa);
  border-radius: 50%;
  animation: rx-gira 0.8s linear infinite;
}
@keyframes rx-gira {
  to { transform: rotate(360deg); }
}

.rx__antes-depois {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--rg-space-2) var(--rg-space-3);
  margin: 0;
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
}
.rx__antes-depois dt {
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-secondary);
}
.rx__antes-depois dd {
  margin: 0;
}
.rx__antes-depois dt:first-of-type + dd {
  color: var(--rg-color-text-secondary);
}

.rx__lista {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: var(--rg-space-4) 0 0;
  padding: var(--rg-space-3) 0 0;
  border-top: 1px solid var(--rg-color-border-subtle);
  list-style: none;
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
}
.rx__lista li {
  display: flex;
  align-items: flex-start;
  gap: var(--rg-space-2);
}
.rx__lista-n {
  flex: none;
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--rx-rosa-forte);
  color: #fff;
  font-size: 12px;
  font-weight: var(--rg-font-weight-bold);
}
.rx__lista--fora {
  color: var(--rg-color-text-muted);
}
.rx__lista--fora .rx__lista-n {
  background: var(--rg-primitive-neutral-500);
}
.rx__fora {
  font-size: 12px;
}

.rx__pedido {
  margin: var(--rg-space-3) 0 0;
  color: var(--rg-color-text-muted);
  font-size: 12px;
  line-height: 16px;
}

.rx__acoes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--rg-space-2);
  margin-top: var(--rg-space-4);
}
.rx__botao {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 var(--rg-space-3);
  border: 1px solid var(--rg-color-border-base);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-raised);
  color: var(--rg-color-text-primary);
  font-family: inherit;
  font-size: 13px;
  font-weight: var(--rg-font-weight-semibold);
  text-decoration: none;
  cursor: pointer;
}
.rx__botao:hover {
  background: var(--rg-color-surface-subtle);
}
.rx__botao--marca {
  margin-left: auto;
  border-color: var(--rg-color-action-primary);
  background: var(--rg-color-action-primary);
  color: var(--rg-color-text-on-brand);
}
.rx__botao--marca:hover {
  background: var(--rg-color-action-primary-hover);
}
.rx__botao:focus-visible,
.rx__icone:focus-visible {
  outline: 2px solid var(--rx-rosa);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .rx__caixa,
  .rx__caixa::after,
  .rx__cartao,
  .rx__girando {
    animation: none;
  }
}
</style>
