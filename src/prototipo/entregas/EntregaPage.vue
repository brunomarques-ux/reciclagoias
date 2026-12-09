<script setup lang="ts">
/**
 * /fluxos/<entrega> · as jornadas de uma entrega (camada do protótipo, fora do produto).
 *
 * Lista as linhas da entrega na ordem em que foram pedidas, com o minuto da reunião e uma frase do que muda. Cada
 * linha abre o protótipo na tela e no perfil certos, com o painel da jornada por cima, de dois jeitos:
 *   Passo a passo    o painel diz o gesto, o alvo fica destacado e o passo avança quando a pessoa faz (manual);
 *   Executar direto  o cursor faz os gestos, devagar, e quem apresenta só narra (automático).
 * A velocidade escolhida aqui vale para a jornada que começar; no painel dá para trocar a qualquer momento.
 *
 * Com `mudancas` no catálogo, a página ganha a aba "O que mudou" (?aba=mudancas): por dia, cada registro mostra como
 * era (a imagem com os pontos marcados) e o "Ver na tela" abre a tela codada com só aquele ponto destacado
 * (?mudanca=<id>, RealceDaMudanca.vue).
 *
 * Com `simulador` no catálogo (08/12/2026), a página é só documentação: o que mudou, sem as abas e sem jornadas. As
 * tarefas daquela pessoa ficam no simulador, e um atalho leva até lá.
 */
import { computed, nextTick, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import BotaoDoFluxo from '../fluxos/BotaoDoFluxo.vue';
import { iniciarFluxo } from '../fluxos/iniciar';
import { capitulosDe, fluxoPorId } from '../fluxos/registro';
import { definirVelocidadePreferida, preferenciasDoFluxo, type ModoDoFluxo, type VelocidadeDoFluxo } from '../fluxos/sessao';
import { PERFIS } from '@/data/mocks/sessao';

import { entregaPorId, type ItemDaEntrega, type MudancaDaEntrega } from './catalogo';

const route = useRoute();
const router = useRouter();

const entrega = computed(() => entregaPorId(route.params.entrega));
const velocidade = ref<VelocidadeDoFluxo>(preferenciasDoFluxo().velocidade);

function escolherVelocidade(v: VelocidadeDoFluxo) {
  velocidade.value = v;
  definirVelocidadePreferida(v);
}

const passosDe = (i: ItemDaEntrega) => fluxoPorId(i.fluxo)?.passos.length ?? 0;
const textoDosPassos = (n: number) => (n === 1 ? '1 tela' : `${n} telas`);

function iniciar(i: ItemDaEntrega, modo: ModoDoFluxo) {
  const f = fluxoPorId(i.fluxo);
  if (f) iniciarFluxo(f, modo);
}

const TOM = { 'Fluxo novo': 'success', Ajuste: 'info', Proposta: 'warning' } as const;

/** A jornada de apresentação da entrega, se houver: abre sempre no automático, um capítulo por vez. */
const apresentacao = computed(() => {
  const f = fluxoPorId(entrega.value?.apresentacao?.fluxo);
  return f ? { fluxo: f, capitulos: capitulosDe(f).length } : undefined;
});
function apresentar() {
  if (apresentacao.value) iniciarFluxo(apresentacao.value.fluxo, 'auto');
}

// ── a aba O que mudou ──────────────────────────────────────────────────────────────────────────────
type Aba = 'jornadas' | 'mudancas';
const temMudancas = computed(() => (entrega.value?.mudancas?.length ?? 0) > 0);
/** A entrega só de documentação: as tarefas dela estão no simulador. */
const soMudancas = computed(() => temMudancas.value && !!entrega.value?.simulador);
const aba = computed<Aba>(() => (temMudancas.value && (soMudancas.value || route.query.aba === 'mudancas') ? 'mudancas' : 'jornadas'));
const pessoaDoSimulador = computed(() => {
  const p = entrega.value?.simulador;
  return p ? PERFIS.find((x) => x.id === p)?.nome : undefined;
});
const totalDeMudancas = computed(() => entrega.value?.mudancas?.reduce((s, d) => s + d.mudancas.length, 0) ?? 0);

function escolherAba(a: Aba) {
  const { aba: _aba, ...resto } = route.query;
  void router.replace({ query: a === 'mudancas' ? { ...resto, aba: 'mudancas' } : resto, hash: '' });
}
function teclasDasAbas(ev: KeyboardEvent) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(ev.key)) return;
  ev.preventDefault();
  const proxima: Aba = ev.key === 'Home' ? 'jornadas' : ev.key === 'End' ? 'mudancas' : aba.value === 'jornadas' ? 'mudancas' : 'jornadas';
  escolherAba(proxima);
  void nextTick(() => document.getElementById(`px-aba-${proxima}`)?.focus());
}

function verNaTela(m: MudancaDaEntrega) {
  const { rota, perfil } = m.tela;
  window.location.assign(`${rota}?perfil=${perfil}&mudanca=${encodeURIComponent(m.id)}`);
}

const posicaoDaImagem = (m: MudancaDaEntrega) => `50% ${m.imagem.foco ?? 0}%`;

/**
 * A miniatura aproxima no ponto marcado: escala em torno da origem que leva o ponto (x, y) para o centro do recorte,
 * presa às bordas para não mostrar fundo vazio. O = (50 - z·p) / (1 - z).
 */
function aproximacao(m: MudancaDaEntrega) {
  const z = m.imagem.zoom;
  if (!z || z.escala <= 1) return undefined;
  const origem = (p: number) => Math.min(100, Math.max(0, (50 - z.escala * p) / (1 - z.escala)));
  return { transform: `scale(${z.escala})`, transformOrigin: `${origem(z.x)}% ${origem(z.y)}%` };
}

/** A imagem ampliada (clique na miniatura): fecha com Esc, clique fora ou no X. */
const ampliada = ref<MudancaDaEntrega | null>(null);
const fecharDaAmpliada = ref<HTMLButtonElement | null>(null);
let quemAbriu: HTMLElement | null = null;
function ampliar(m: MudancaDaEntrega, ev: Event) {
  quemAbriu = ev.currentTarget as HTMLElement;
  ampliada.value = m;
  void nextTick(() => fecharDaAmpliada.value?.focus());
}
function fecharAmpliada() {
  ampliada.value = null;
  quemAbriu?.focus();
}

// voltando do realce (#mudanca-<id>), o registro aparece no meio da tela
onMounted(() => {
  if (!route.hash.startsWith('#mudanca-')) return;
  void nextTick(() => {
    const el = document.querySelector(route.hash);
    el?.scrollIntoView({ block: 'center' });
    el?.classList.add('px-mudanca--voltou');
  });
});
</script>

<template>
  <div class="px-entrega">
    <main class="px-entrega__conteudo">
      <section v-if="!entrega" class="px-entrega__vazio">
        <h1 class="px-entrega__title">Entrega não encontrada</h1>
        <p class="px-entrega__lead">Esta entrega não existe no catálogo do protótipo.</p>
        <BotaoDoFluxo rotulo="Ver as entregas" variante="contorno" tom="neutro" icone="mdi-arrow-left" @click="router.push('/fluxos')" />
      </section>

      <template v-else>
        <header class="px-entrega__header">
          <p class="px-entrega__eyebrow">Protótipo · fora do desenho</p>
          <h1 class="px-entrega__title">{{ entrega.titulo }}</h1>
          <p class="px-entrega__lead">{{ entrega.resumo }}</p>
          <p class="px-entrega__origem">{{ entrega.origem }}<br />{{ entrega.figma }}</p>

          <div class="px-entrega__barra">
            <BotaoDoFluxo
              rotulo="Todas as entregas"
              variante="contorno"
              tom="neutro"
              icone="mdi-arrow-left"
              @click="router.push('/fluxos')"
            />
            <div v-if="!soMudancas" class="px-entrega__velocidade" role="group" aria-label="Velocidade do executar direto">
              <span class="px-entrega__velocidade-rotulo" aria-hidden="true">Velocidade</span>
              <button type="button" :aria-pressed="velocidade === 'normal'" @click="escolherVelocidade('normal')">Normal</button>
              <button type="button" :aria-pressed="velocidade === 'lenta'" @click="escolherVelocidade('lenta')">Lenta</button>
            </div>
          </div>
        </header>

        <div v-if="temMudancas && !soMudancas" class="px-abas" role="tablist" aria-label="O que ver nesta entrega" @keydown="teclasDasAbas">
          <button
            id="px-aba-jornadas"
            type="button"
            role="tab"
            class="px-abas__aba"
            :aria-selected="aba === 'jornadas'"
            aria-controls="px-painel-jornadas"
            :tabindex="aba === 'jornadas' ? 0 : -1"
            @click="escolherAba('jornadas')"
          >
            <v-icon icon="mdi-account-arrow-right-outline" size="18" aria-hidden="true" />Jornadas
            <span class="px-abas__conta">{{ entrega.itens.length }}</span>
          </button>
          <button
            id="px-aba-mudancas"
            type="button"
            role="tab"
            class="px-abas__aba"
            :aria-selected="aba === 'mudancas'"
            aria-controls="px-painel-mudancas"
            :tabindex="aba === 'mudancas' ? 0 : -1"
            @click="escolherAba('mudancas')"
          >
            <v-icon icon="mdi-history" size="18" aria-hidden="true" />O que mudou
            <span class="px-abas__conta">{{ totalDeMudancas }}</span>
          </button>
        </div>

        <div
          v-if="!soMudancas"
          v-show="aba === 'jornadas'"
          id="px-painel-jornadas"
          :role="temMudancas ? 'tabpanel' : undefined"
          :aria-labelledby="temMudancas ? 'px-aba-jornadas' : undefined"
        >
        <section v-if="apresentacao" class="px-entrega__item px-entrega__apresentacao" aria-labelledby="px-apresentacao-titulo">
          <span class="px-entrega__codigo" aria-hidden="true"><v-icon icon="mdi-presentation-play" size="20" /></span>
          <div class="px-entrega__body">
            <div class="px-entrega__item-head">
              <h2 id="px-apresentacao-titulo" class="px-entrega__item-title">{{ entrega.apresentacao!.titulo }}</h2>
              <span class="px-selo px-selo--success">{{ apresentacao.capitulos }} capítulos</span>
            </div>
            <p class="px-entrega__muda">{{ entrega.apresentacao!.resumo }}</p>
          </div>
          <div class="px-entrega__start">
            <BotaoDoFluxo
              v-if="entrega.apresentacao!.slides"
              rotulo="Abrir os slides"
              icone="mdi-presentation-play"
              @click="router.push(entrega.apresentacao!.slides!)"
            />
            <BotaoDoFluxo
              :rotulo="entrega.apresentacao!.slides ? 'Só a jornada' : 'Apresentar'"
              :variante="entrega.apresentacao!.slides ? 'contorno' : undefined"
              :tom="entrega.apresentacao!.slides ? 'neutro' : undefined"
              icone="mdi-play"
              @click="apresentar"
            />
          </div>
        </section>
        <ol class="px-entrega__lista">
          <li v-for="i in entrega.itens" :key="i.codigo" class="px-entrega__item">
            <span class="px-entrega__codigo" aria-hidden="true">{{ i.codigo }}</span>
            <div class="px-entrega__body">
              <div class="px-entrega__item-head">
                <h2 class="px-entrega__item-title"><span class="px-oculto">{{ i.codigo }}: </span>{{ i.titulo }}</h2>
                <span class="px-selo" :class="`px-selo--${TOM[i.natureza]}`">{{ i.natureza }}</span>
              </div>
              <p class="px-entrega__muda">{{ i.muda }}</p>
              <p class="px-entrega__meta">
                <span class="px-entrega__minuto">
                  <v-icon icon="mdi-clock-outline" size="14" aria-hidden="true" />
                  <span class="px-oculto">Minuto da reunião: </span>{{ i.minuto }}
                </span>
                · {{ i.perfil }} · {{ textoDosPassos(passosDe(i)) }}
              </p>
            </div>
            <div class="px-entrega__start">
              <BotaoDoFluxo
                rotulo="Passo a passo"
                icone="mdi-cursor-default-click-outline"
                :aria-label="`Passo a passo: ${i.codigo}, ${i.titulo}`"
                @click="iniciar(i, 'manual')"
              />
              <BotaoDoFluxo
                rotulo="Executar direto"
                variante="contorno"
                tom="neutro"
                icone="mdi-play"
                :aria-label="`Executar direto: ${i.codigo}, ${i.titulo}`"
                @click="iniciar(i, 'auto')"
              />
            </div>
          </li>
        </ol>

        <p class="px-entrega__nota">
          No passo a passo, o painel diz o gesto, o alvo fica destacado e o passo avança quando você faz. No executar
          direto, um cursor faz os gestos devagar e você só narra. No painel dá para pausar, voltar, repetir o passo e
          trocar de modo.
        </p>
        </div>

        <div
          v-if="temMudancas"
          v-show="aba === 'mudancas'"
          id="px-painel-mudancas"
          :role="soMudancas ? undefined : 'tabpanel'"
          :aria-labelledby="soMudancas ? undefined : 'px-aba-mudancas'"
        >
          <RouterLink v-if="soMudancas" class="px-simulador" :to="`/simulador/${entrega.simulador}`">
            <span class="px-simulador__icone" aria-hidden="true"><v-icon icon="mdi-cursor-default-click-outline" size="22" /></span>
            <span class="px-simulador__texto">
              <strong>Fazer as tarefas no simulador</strong>
              <span>As telas desta entrega, no dia a dia de quem usa: {{ pessoaDoSimulador }}.</span>
            </span>
            <v-icon class="px-simulador__seta" icon="mdi-arrow-right" size="20" aria-hidden="true" />
          </RouterLink>
          <p class="px-mudancas__intro">
            Cada registro mostra como era, com os pontos de mudança marcados. <strong>Ver na tela</strong> abre a tela
            codada, já no estado certo, com só aquele ponto destacado.
          </p>
          <section v-for="dia in entrega.mudancas" :key="dia.data" class="px-dia" :aria-labelledby="`px-dia-${dia.data.replace(/\//g, '')}`">
            <header class="px-dia__cabeca">
              <p class="px-dia__data">{{ dia.data }}</p>
              <h2 :id="`px-dia-${dia.data.replace(/\//g, '')}`" class="px-dia__titulo">{{ dia.titulo }}</h2>
              <p class="px-dia__resumo">{{ dia.resumo }}</p>
            </header>
            <ol class="px-mudancas">
              <li v-for="m in dia.mudancas" :id="`mudanca-${m.id}`" :key="m.id" class="px-mudanca">
                <button
                  type="button"
                  class="px-mudanca__imagem"
                  :aria-label="`Ampliar como era: ${m.titulo}`"
                  @click="ampliar(m, $event)"
                >
                  <span class="px-mudanca__recorte">
                    <span class="px-mudanca__palco" :style="aproximacao(m)">
                      <img :src="m.imagem.src" :alt="m.imagem.alt" :style="{ objectPosition: posicaoDaImagem(m) }" loading="lazy" />
                      <span
                        v-for="mk in m.imagem.marcas ?? []"
                        :key="mk.n"
                        class="px-marca"
                        :style="{ left: `${mk.x}%`, top: `${mk.y}%`, width: `${mk.w}%`, height: `${mk.h}%` }"
                        aria-hidden="true"
                      ><span class="px-marca__n">{{ mk.n }}</span></span>
                    </span>
                  </span>
                  <span class="px-mudanca__antes-selo">Antes</span>
                  <span class="px-mudanca__lupa" aria-hidden="true"><v-icon icon="mdi-magnify-plus-outline" size="18" /></span>
                </button>
                <div class="px-mudanca__texto">
                  <div class="px-entrega__item-head">
                    <span class="px-mudanca__codigo">{{ m.codigo }}</span>
                    <h3 class="px-mudanca__titulo">{{ m.titulo }}</h3>
                    <span v-if="m.jaExiste" class="px-mudanca__ja-existe">
                      <v-icon icon="mdi-check-circle-outline" size="16" aria-hidden="true" />Já existe no sistema
                    </span>
                  </div>
                  <p class="px-mudanca__pedido">{{ m.pedido }}<template v-if="m.jaExiste"> · {{ m.jaExiste }}</template></p>
                  <dl class="px-mudanca__ad">
                    <dt>Antes</dt>
                    <dd>{{ m.antes }}</dd>
                    <dt>Agora</dt>
                    <dd>{{ m.depois }}</dd>
                  </dl>
                  <div class="px-mudanca__acoes">
                    <BotaoDoFluxo
                      rotulo="Ver na tela"
                      icone="mdi-target"
                      :aria-label="`Ver na tela: ${m.codigo}, ${m.titulo}`"
                      @click="verNaTela(m)"
                    />
                    <span class="px-mudanca__destaques">
                      {{ m.tela.destaques.length }} {{ m.tela.destaques.length === 1 ? 'ponto destacado' : 'pontos destacados' }}
                    </span>
                  </div>
                </div>
              </li>
            </ol>
          </section>
        </div>

        <div v-if="ampliada" class="px-ampliada" role="dialog" aria-modal="true" :aria-label="`Como era: ${ampliada.titulo}`" @click.self="fecharAmpliada" @keydown.esc="fecharAmpliada">
          <figure class="px-ampliada__figura">
            <div class="px-ampliada__imagem">
              <img :src="ampliada.imagem.src" :alt="ampliada.imagem.alt" />
              <span
                v-for="mk in ampliada.imagem.marcas ?? []"
                :key="mk.n"
                class="px-marca"
                :style="{ left: `${mk.x}%`, top: `${mk.y}%`, width: `${mk.w}%`, height: `${mk.h}%` }"
                aria-hidden="true"
              ><span class="px-marca__n">{{ mk.n }}</span></span>
            </div>
            <figcaption class="px-ampliada__legenda"><strong>{{ ampliada.codigo }} · Antes.</strong> {{ ampliada.antes }}</figcaption>
          </figure>
          <button ref="fecharDaAmpliada" type="button" class="px-ampliada__fechar" aria-label="Fechar a imagem" @click="fecharAmpliada">
            <v-icon icon="mdi-close" size="22" aria-hidden="true" />
          </button>
        </div>
      </template>
    </main>
  </div>
</template>

<style scoped>
.px-simulador {
  display: flex;
  align-items: center;
  gap: var(--rg-space-4);
  margin-bottom: var(--rg-space-6);
  padding: var(--rg-space-4) var(--rg-space-5);
  border: 1px solid var(--rg-color-border-brand);
  border-radius: var(--rg-radius-lg);
  background: var(--rg-color-surface-brand);
  color: inherit;
  text-decoration: none;
  transition:
    box-shadow var(--rg-motion-duration-base) var(--rg-motion-ease-standard),
    transform var(--rg-motion-duration-base) var(--rg-motion-ease-emphasized);
}
.px-simulador:hover {
  box-shadow: var(--rg-elevation-2);
  transform: translateY(-1px);
}
.px-simulador:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}
.px-simulador__icone {
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-action-primary);
  color: var(--rg-color-text-on-brand);
}
.px-simulador__texto {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
  color: var(--rg-color-text-secondary);
}
.px-simulador__texto strong {
  color: var(--rg-color-text-primary);
  font-size: var(--rg-font-size-md);
  line-height: 24px;
}
.px-simulador__seta {
  color: var(--rg-color-text-brand);
  transition: transform var(--rg-motion-duration-base) var(--rg-motion-ease-emphasized);
}
.px-simulador:hover .px-simulador__seta { transform: translateX(4px); }

.px-entrega {
  min-height: 100vh;
  background-color: var(--rg-color-surface-muted);
  color: var(--rg-color-text-primary);
}

.px-entrega__conteudo {
  box-sizing: border-box;
  max-width: 64rem;
  margin: 0 auto;
  padding: var(--rg-space-10) var(--rg-space-6);
}

.px-entrega__vazio {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--rg-space-3);
}

.px-entrega__header {
  margin-bottom: var(--rg-space-8);
}

.px-entrega__eyebrow {
  margin: 0 0 var(--rg-space-1);
  color: var(--rg-color-text-secondary);
  font-size: var(--rg-font-size-xs);
  line-height: 16px;
  font-weight: var(--rg-font-weight-semibold);
  letter-spacing: var(--rg-letter-spacing-wide);
  text-transform: uppercase;
}

.px-entrega__title {
  margin: 0 0 var(--rg-space-3);
  font-size: 28px;
  line-height: 34px;
  font-weight: var(--rg-font-weight-bold);
  letter-spacing: var(--rg-letter-spacing-tight);
}

.px-entrega__lead {
  max-width: 48rem;
  margin: 0;
  font-size: var(--rg-font-size-md);
  line-height: 24px;
  color: var(--rg-color-text-secondary);
}

.px-entrega__origem {
  margin: var(--rg-space-3) 0 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--rg-color-text-muted);
}

.px-entrega__barra {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--rg-space-3);
  margin-top: var(--rg-space-5);
}

.px-entrega__velocidade {
  display: inline-flex;
  align-items: center;
  gap: var(--rg-space-1);
  padding: 3px;
  border: 1px solid var(--rg-color-border-subtle);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-raised);
}

.px-entrega__velocidade-rotulo {
  padding: 0 var(--rg-space-2);
  font-size: var(--rg-font-size-xs);
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-secondary);
}

.px-entrega__velocidade button {
  min-height: 28px;
  padding: 0 var(--rg-space-3);
  border: none;
  border-radius: var(--rg-radius-sm);
  background: none;
  font-family: inherit;
  font-size: 13px;
  font-weight: var(--rg-font-weight-medium);
  color: var(--rg-color-text-secondary);
  cursor: pointer;
}

.px-entrega__velocidade button[aria-pressed='true'] {
  background: var(--rg-color-surface-brand);
  color: var(--rg-color-text-brand);
  font-weight: var(--rg-font-weight-semibold);
}

.px-entrega__velocidade button:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}

.px-entrega__lista {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.px-entrega__item {
  display: flex;
  align-items: flex-start;
  gap: var(--rg-space-4);
  padding: var(--rg-space-5);
  border: 1px solid var(--rg-color-border-subtle);
  border-radius: var(--rg-radius-lg);
  background: var(--rg-color-surface-raised);
}

/* a apresentação vem antes das linhas, com a borda de marca */
.px-entrega__apresentacao {
  margin-bottom: var(--rg-space-6);
  border-color: var(--rg-color-border-brand);
  background: var(--rg-color-surface-brand);
}
.px-entrega__apresentacao .px-entrega__codigo {
  background: var(--rg-color-action-primary);
  color: var(--rg-color-text-on-brand);
}

.px-entrega__codigo {
  flex: none;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-surface-brand);
  color: var(--rg-color-text-brand);
  font-size: var(--rg-font-size-sm);
  font-weight: var(--rg-font-weight-bold);
}

.px-entrega__body {
  flex: 1;
  min-width: 0;
}

.px-entrega__item-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--rg-space-2);
}

.px-entrega__item-title {
  margin: 0;
  font-size: var(--rg-font-size-md);
  line-height: 24px;
  font-weight: var(--rg-font-weight-semibold);
}

.px-entrega__muda {
  margin: var(--rg-space-1) 0 0;
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
}

.px-entrega__meta {
  margin: var(--rg-space-2) 0 0;
  color: var(--rg-color-text-secondary);
  font-size: 13px;
  line-height: 18px;
}

.px-entrega__minuto {
  display: inline-flex;
  align-items: center;
  gap: var(--rg-space-1);
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-primary);
  font-variant-numeric: tabular-nums;
}

.px-entrega__start {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--rg-space-2);
  align-self: center;
}

.px-entrega__nota {
  max-width: 48rem;
  margin: var(--rg-space-6) 0 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--rg-color-text-secondary);
}

.px-selo {
  display: inline-flex;
  align-items: center;
  padding: 2px var(--rg-space-2);
  border-radius: var(--rg-radius-pill);
  font-size: var(--rg-font-size-xs);
  line-height: 16px;
  font-weight: var(--rg-font-weight-semibold);
  white-space: nowrap;
}

.px-selo--success { background: var(--rg-color-feedback-success-soft); color: var(--rg-color-feedback-success); }
.px-selo--info { background: var(--rg-color-feedback-info-soft); color: var(--rg-color-feedback-info); }
.px-selo--warning { background: var(--rg-color-feedback-warning-soft); color: var(--rg-primitive-amber-700); }

.px-oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* ── as abas ── */
.px-abas {
  display: flex;
  gap: var(--rg-space-1);
  margin-bottom: var(--rg-space-6);
  border-bottom: 1px solid var(--rg-color-border-subtle);
}
.px-abas__aba {
  display: inline-flex;
  align-items: center;
  gap: var(--rg-space-2);
  margin-bottom: -1px;
  padding: var(--rg-space-3) var(--rg-space-4);
  border: none;
  border-bottom: 3px solid transparent;
  background: none;
  color: var(--rg-color-text-secondary);
  font-family: inherit;
  font-size: var(--rg-font-size-md);
  font-weight: var(--rg-font-weight-semibold);
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s;
}
.px-abas__aba:hover { color: var(--rg-color-text-primary); }
.px-abas__aba[aria-selected='true'] {
  border-bottom-color: var(--rg-color-action-primary);
  color: var(--rg-color-text-brand);
}
.px-abas__aba:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: -2px;
  border-radius: var(--rg-radius-sm);
}
.px-abas__conta {
  min-width: 22px;
  padding: 0 6px;
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-surface-subtle);
  color: var(--rg-color-text-secondary);
  font-size: var(--rg-font-size-xs);
  line-height: 20px;
  text-align: center;
}
.px-abas__aba[aria-selected='true'] .px-abas__conta {
  background: var(--rg-color-surface-brand);
  color: var(--rg-color-text-brand);
}

/* ── o que mudou ── */
.px-mudancas__intro {
  max-width: 48rem;
  margin: 0 0 var(--rg-space-6);
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
  color: var(--rg-color-text-secondary);
}
.px-dia + .px-dia { margin-top: var(--rg-space-10); }
.px-dia__cabeca { margin-bottom: var(--rg-space-4); }
.px-dia__data {
  display: inline-block;
  margin: 0 0 var(--rg-space-2);
  padding: 2px var(--rg-space-2);
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-action-primary);
  color: var(--rg-color-text-on-brand);
  font-size: var(--rg-font-size-xs);
  line-height: 16px;
  font-weight: var(--rg-font-weight-bold);
  font-variant-numeric: tabular-nums;
}
.px-dia__titulo {
  margin: 0;
  font-size: 20px;
  line-height: 28px;
  font-weight: var(--rg-font-weight-bold);
}
.px-dia__resumo {
  max-width: 48rem;
  margin: var(--rg-space-1) 0 0;
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
  color: var(--rg-color-text-secondary);
}

.px-mudancas {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
.px-mudanca {
  display: grid;
  grid-template-columns: minmax(0, 26rem) minmax(0, 1fr);
  gap: var(--rg-space-5);
  padding: var(--rg-space-4);
  border: 1px solid var(--rg-color-border-subtle);
  border-radius: var(--rg-radius-lg);
  background: var(--rg-color-surface-raised);
  scroll-margin: 96px;
}
.px-mudanca--voltou {
  animation: px-voltou 2.4s ease-out;
}
@keyframes px-voltou {
  0%, 40% { box-shadow: 0 0 0 3px var(--rg-color-action-primary); }
  100% { box-shadow: 0 0 0 0 transparent; }
}

.px-mudanca__imagem {
  position: relative;
  display: block;
  align-self: start;
  padding: 0;
  border: 1px solid var(--rg-color-border-subtle);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-muted);
  overflow: hidden;
  cursor: zoom-in;
}
.px-mudanca__recorte {
  position: relative;
  display: block;
  aspect-ratio: 16 / 10;
  overflow: hidden;
}
.px-mudanca__palco {
  position: absolute;
  inset: 0;
  display: block;
}
.px-mudanca__recorte img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: filter 0.2s ease;
}
.px-mudanca__imagem:hover img { filter: brightness(0.96); }
.px-mudanca__imagem:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}
.px-mudanca__antes-selo {
  position: absolute;
  top: var(--rg-space-2);
  left: var(--rg-space-2);
  padding: 2px var(--rg-space-2);
  border-radius: var(--rg-radius-pill);
  background: rgb(15 23 42 / 0.78);
  color: #fff;
  font-size: var(--rg-font-size-xs);
  line-height: 16px;
  font-weight: var(--rg-font-weight-semibold);
}
.px-mudanca__lupa {
  position: absolute;
  right: var(--rg-space-2);
  bottom: var(--rg-space-2);
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: var(--rg-color-surface-raised);
  color: var(--rg-color-text-primary);
  box-shadow: 0 2px 8px rgb(15 23 42 / 0.2);
}

/* a marca de anotação do protótipo: o rosa dos destaques, fora dos tokens de propósito */
.px-marca {
  position: absolute;
  box-sizing: border-box;
  border: 2px solid #e0287d;
  border-radius: 4px;
  background: rgb(224 40 125 / 0.08);
  pointer-events: none;
}
.px-marca__n {
  position: absolute;
  top: -10px;
  left: -10px;
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #be226a;
  color: #fff;
  font-size: 11px;
  font-weight: var(--rg-font-weight-bold);
}

.px-mudanca__texto { min-width: 0; }
.px-mudanca__codigo {
  padding: 1px 8px;
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-surface-brand);
  color: var(--rg-color-text-brand);
  font-size: 13px;
  line-height: 20px;
  font-weight: var(--rg-font-weight-bold);
}
.px-mudanca__ja-existe {
  display: inline-flex;
  align-items: center;
  gap: var(--rg-space-1);
  padding: 1px 8px;
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-feedback-info-soft);
  color: var(--rg-color-text-primary);
  font-size: 12px;
  line-height: 20px;
  font-weight: var(--rg-font-weight-semibold);
  white-space: nowrap;
}
.px-mudanca__ja-existe .v-icon { color: var(--rg-color-feedback-info); }
.px-mudanca__titulo {
  margin: 0;
  font-size: var(--rg-font-size-md);
  line-height: 24px;
  font-weight: var(--rg-font-weight-semibold);
}
.px-mudanca__pedido {
  margin: 2px 0 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--rg-color-text-muted);
}
.px-mudanca__ad {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--rg-space-2) var(--rg-space-3);
  margin: var(--rg-space-3) 0 0;
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
}
.px-mudanca__ad dt {
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-secondary);
}
.px-mudanca__ad dd { margin: 0; }
.px-mudanca__ad dt:first-of-type + dd { color: var(--rg-color-text-secondary); }
.px-mudanca__acoes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--rg-space-3);
  margin-top: var(--rg-space-4);
}
.px-mudanca__destaques {
  font-size: 13px;
  color: var(--rg-color-text-secondary);
}

/* a imagem ampliada */
.px-ampliada {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: grid;
  place-items: center;
  padding: var(--rg-space-8);
  background: rgb(15 23 42 / 0.72);
  animation: px-aparece 0.2s ease-out;
}
@keyframes px-aparece { from { opacity: 0; } }
.px-ampliada__figura {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-3);
  max-width: min(72rem, 100%);
  max-height: 100%;
  margin: 0;
  overflow: auto;
}
.px-ampliada__imagem {
  position: relative;
  border-radius: var(--rg-radius-md);
  overflow: hidden;
  background: #fff;
}
.px-ampliada__imagem img { display: block; width: 100%; height: auto; }
.px-ampliada__legenda {
  color: #fff;
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
}
.px-ampliada__fechar {
  position: fixed;
  top: var(--rg-space-4);
  right: var(--rg-space-4);
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 50%;
  background: var(--rg-color-surface-raised);
  color: var(--rg-color-text-primary);
  cursor: pointer;
}
.px-ampliada__fechar:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }

@media (prefers-reduced-motion: reduce) {
  .px-mudanca__recorte img, .px-ampliada, .px-mudanca--voltou { transition: none; animation: none; }
}

@media (max-width: 52rem) {
  .px-mudanca { grid-template-columns: 1fr; }
}

@media (max-width: 40rem) {
  .px-entrega__conteudo { padding: var(--rg-space-8) var(--rg-space-4); }
  .px-entrega__item { flex-wrap: wrap; }
  .px-entrega__start { flex-direction: row; flex-wrap: wrap; width: 100%; }
}
</style>
