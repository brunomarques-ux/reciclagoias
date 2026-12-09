<script setup lang="ts">
/**
 * /simulador e /simulador/<perfil> · Simular o dia a dia (camada do protótipo, fora do produto; 08/12/2026).
 *
 * Pedido do Bruno: a jornada não valida requisito, ela simula o que uma pessoa faz no sistema. "Ele quer fazer X, ele
 * faz X." Sem perfil, a página pergunta quem você vai ser. Com perfil, mostra a pessoa e as tarefas dela, as do dia a
 * dia e as de quando algo sai do esperado. Cada tarefa tem dois começos:
 *   Fazer     você clica; o painel diz o gesto e destaca o alvo (manual);
 *   Assistir  o protótipo faz sozinho, devagar (automático).
 * "Explorar livre" entra no sistema como aquela pessoa, sem tarefa.
 *
 * Nada de documentação aqui: o que mudou em cada entrega mora em /fluxos. As tarefas vêm de fluxos/dados/simulador.ts.
 */
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';

import { PERFIS, USUARIOS } from '@/data/mocks/sessao';
import BotaoDoFluxo from '../fluxos/BotaoDoFluxo.vue';
import { iniciarFluxo } from '../fluxos/iniciar';
import { BLOCOS, todosOsFluxos } from '../fluxos/registro';
import { definirVelocidadePreferida, preferenciasDoFluxo, type ModoDoFluxo, type VelocidadeDoFluxo } from '../fluxos/sessao';
import type { Fluxo, PessoaDoSimulador } from '../fluxos/tipos';

interface Pessoa extends PessoaDoSimulador {
  icone: string;
  iniciais: string;
  tarefas: Fluxo[];
}

const route = useRoute();

const pessoas: Pessoa[] = BLOCOS.flatMap((b) => {
  const s = b.simulador;
  if (!s) return [];
  return [
    {
      ...s,
      icone: PERFIS.find((p) => p.id === s.perfil)?.icone ?? 'mdi-account-outline',
      iniciais: USUARIOS[s.perfil].iniciais,
      tarefas: todosOsFluxos().filter((f) => f.bloco === b.id),
    },
  ];
});

const atual = computed(() => pessoas.find((p) => p.perfil === route.params.perfil));
const perfilDesconhecido = computed(() => !!route.params.perfil && !atual.value);
const doDia = computed(() => atual.value?.tarefas.filter((t) => t.tipo !== 'excecao') ?? []);
const imprevistos = computed(() => atual.value?.tarefas.filter((t) => t.tipo === 'excecao') ?? []);

const velocidade = ref<VelocidadeDoFluxo>(preferenciasDoFluxo().velocidade);
function escolherVelocidade(v: VelocidadeDoFluxo) {
  velocidade.value = v;
  definirVelocidadePreferida(v);
}

function comecar(t: Fluxo, modo: ModoDoFluxo) {
  iniciarFluxo(t, modo);
}
/** Entra no sistema como a pessoa, por carga completa: o ?perfil= só é lido quando a página carrega. */
function explorar(p: Pessoa) {
  window.location.assign(`${p.inicio}?perfil=${p.perfil}`);
}

const contaDeTarefas = (n: number) => (n === 1 ? '1 tarefa' : `${n} tarefas`);
const contaDePassos = (n: number) => (n === 1 ? '1 passo' : `${n} passos`);
</script>

<template>
  <div class="sx">
    <main class="sx__conteudo">
      <header class="sx__topo">
        <div class="sx__topo-texto">
          <p class="sx__eyebrow">Protótipo · simulador</p>
          <h1 class="sx__titulo">Simular o dia a dia</h1>
          <p class="sx__lead">
            Escolha quem você vai ser e faça o que essa pessoa faz no sistema. Você mesmo clica, ou assiste o protótipo
            fazer.
          </p>
        </div>
        <nav class="sx__links" aria-label="Outras páginas do protótipo">
          <RouterLink class="sx__link" to="/fluxos">
            <v-icon icon="mdi-history" size="18" aria-hidden="true" />O que mudou em cada entrega
          </RouterLink>
          <RouterLink class="sx__link" to="/entrar">
            <v-icon icon="mdi-login-variant" size="18" aria-hidden="true" />Entrar no protótipo
          </RouterLink>
        </nav>
      </header>

      <!-- quem você vai ser: grande na escolha, uma fileira compacta depois de escolher -->
      <section class="sx__quem" :data-escolhido="atual ? '' : undefined" aria-labelledby="sx-quem-titulo">
        <h2 id="sx-quem-titulo" :class="atual ? 'sx__oculto' : 'sx__pergunta'">Quem você vai ser hoje?</h2>
        <p v-if="perfilDesconhecido" class="sx__aviso" role="status">Essa pessoa não existe no simulador. Escolha uma abaixo.</p>
        <ul class="sx-pessoas" :aria-label="atual ? 'Trocar de pessoa' : undefined">
          <li v-for="p in pessoas" :key="p.perfil">
            <RouterLink
              class="sx-pessoa"
              :to="`/simulador/${p.perfil}`"
              :aria-current="atual?.perfil === p.perfil ? 'page' : undefined"
            >
              <span class="sx-pessoa__icone" aria-hidden="true"><v-icon :icon="p.icone" size="22" /></span>
              <span class="sx-pessoa__texto">
                <span class="sx-pessoa__papel">{{ atual ? (p.curto ?? p.papel) : p.papel }}</span>
                <span v-if="!atual" class="sx-pessoa__nome">{{ p.nome }}</span>
                <span v-if="!atual" class="sx-pessoa__rotina">{{ p.rotina }}</span>
              </span>
              <span class="sx-pessoa__conta">{{ contaDeTarefas(p.tarefas.length) }}</span>
              <v-icon v-if="!atual" class="sx-pessoa__seta" icon="mdi-arrow-right" size="20" aria-hidden="true" />
            </RouterLink>
          </li>
        </ul>
      </section>

      <Transition name="rg-troca" mode="out-in">
        <section v-if="atual" :key="atual.perfil" class="sx-dia" aria-labelledby="sx-dia-nome">
          <header class="sx-dia__cabeca">
            <span class="sx-dia__avatar" aria-hidden="true">{{ atual.iniciais }}</span>
            <div class="sx-dia__quem">
              <p class="sx-dia__voce">Você é</p>
              <h2 id="sx-dia-nome" class="sx-dia__nome">{{ atual.nome }}</h2>
              <p class="sx-dia__rotina">{{ atual.papel }}. {{ atual.rotina }}</p>
            </div>
            <BotaoDoFluxo
              class="sx-dia__explorar"
              rotulo="Explorar livre"
              variante="contorno"
              tom="neutro"
              icone="mdi-compass-outline"
              :aria-label="`Explorar livre como ${atual.nome}`"
              title="Entra no sistema como esta pessoa, sem tarefa"
              @click="explorar(atual)"
            />
          </header>

          <div class="sx-dia__como">
            <p>
              Em <strong>Fazer</strong>, você clica e o painel guia cada gesto. Em <strong>Assistir</strong>, o protótipo
              faz sozinho.
            </p>
            <div class="sx-velocidade" role="group" aria-label="Velocidade ao assistir">
              <span class="sx-velocidade__rotulo" aria-hidden="true">Velocidade</span>
              <button type="button" :aria-pressed="velocidade === 'normal'" @click="escolherVelocidade('normal')">Normal</button>
              <button type="button" :aria-pressed="velocidade === 'lenta'" @click="escolherVelocidade('lenta')">Devagar</button>
            </div>
          </div>

          <section
            v-for="grupo in [
              { id: 'dia', titulo: 'No dia a dia', lista: doDia, inicio: 0 },
              { id: 'imprevisto', titulo: 'Quando algo sai do esperado', lista: imprevistos, inicio: doDia.length },
            ].filter((g) => g.lista.length)"
            :key="grupo.id"
            class="sx-grupo"
            :data-grupo="grupo.id"
            :aria-labelledby="`sx-grupo-${grupo.id}`"
          >
            <h3 :id="`sx-grupo-${grupo.id}`" class="sx-grupo__titulo">{{ grupo.titulo }}</h3>
            <ol class="sx-tarefas" :start="grupo.inicio + 1">
              <li v-for="(t, i) in grupo.lista" :key="t.id" class="sx-tarefa" :style="{ '--i': i }">
                <span class="sx-tarefa__n" aria-hidden="true">{{ grupo.inicio + i + 1 }}</span>
                <div class="sx-tarefa__texto">
                  <h4 class="sx-tarefa__titulo">{{ t.titulo }}</h4>
                  <p v-if="t.resultado" class="sx-tarefa__resultado">
                    <v-icon icon="mdi-flag-checkered" size="16" aria-hidden="true" /><span class="sx__oculto">No fim: </span>{{ t.resultado }}
                  </p>
                  <p class="sx-tarefa__meta">{{ contaDePassos(t.passos.length) }}</p>
                </div>
                <div class="sx-tarefa__acoes">
                  <BotaoDoFluxo
                    rotulo="Fazer"
                    icone="mdi-cursor-default-click-outline"
                    :aria-label="`Fazer: ${t.titulo}`"
                    @click="comecar(t, 'manual')"
                  />
                  <BotaoDoFluxo
                    rotulo="Assistir"
                    variante="contorno"
                    tom="neutro"
                    icone="mdi-play"
                    :aria-label="`Assistir: ${t.titulo}`"
                    @click="comecar(t, 'auto')"
                  />
                </div>
              </li>
            </ol>
          </section>
        </section>
      </Transition>
    </main>
  </div>
</template>

<style scoped>
/* Página da camada do protótipo: mesmas medidas das páginas /fluxos (largura 64rem, fundo muted), só tokens --rg-*. */
.sx {
  min-height: 100vh;
  background:
    radial-gradient(60rem 22rem at 85% -8rem, var(--rg-color-surface-brand), transparent 70%),
    var(--rg-color-surface-muted);
  color: var(--rg-color-text-primary);
}

.sx__conteudo {
  box-sizing: border-box;
  max-width: 64rem;
  margin: 0 auto;
  padding: var(--rg-space-10) var(--rg-space-6) var(--rg-space-16);
}

.sx__oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* ── topo ─────────────────────────────────────────────────────────────────────────────────────── */
.sx__topo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: var(--rg-space-6);
  margin-bottom: var(--rg-space-8);
  animation: sx-subir var(--rg-motion-duration-slower) var(--rg-motion-ease-decelerate) backwards;
}
.sx__topo-texto { max-width: 40rem; }
.sx__eyebrow {
  margin: 0 0 var(--rg-space-1);
  color: var(--rg-color-text-brand);
  font-size: var(--rg-font-size-xs);
  line-height: 16px;
  font-weight: var(--rg-font-weight-semibold);
  letter-spacing: var(--rg-letter-spacing-wide);
  text-transform: uppercase;
}
.sx__titulo {
  margin: 0 0 var(--rg-space-3);
  font-size: 32px;
  line-height: 40px;
  font-weight: var(--rg-font-weight-bold);
  letter-spacing: var(--rg-letter-spacing-tight);
}
.sx__lead {
  margin: 0;
  font-size: var(--rg-font-size-md);
  line-height: 24px;
  color: var(--rg-color-text-secondary);
}
.sx__links {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--rg-space-1);
  margin-right: calc(-1 * var(--rg-space-3));
}
.sx__link {
  display: inline-flex;
  align-items: center;
  gap: var(--rg-space-2);
  min-height: 40px;
  padding: 0 var(--rg-space-3);
  border-radius: var(--rg-radius-md);
  color: var(--rg-color-text-secondary);
  font-size: var(--rg-font-size-sm);
  font-weight: var(--rg-font-weight-medium);
  text-decoration: none;
}
.sx__link:hover {
  background: var(--rg-color-surface-raised);
  color: var(--rg-color-text-primary);
}
.sx__link:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}

/* ── quem você vai ser ────────────────────────────────────────────────────────────────────────── */
.sx__quem { margin-bottom: var(--rg-space-8); }
.sx__pergunta {
  margin: 0 0 var(--rg-space-4);
  font-size: var(--rg-font-size-xl);
  line-height: 28px;
  font-weight: var(--rg-font-weight-semibold);
}
.sx__aviso {
  margin: 0 0 var(--rg-space-4);
  padding: var(--rg-space-3) var(--rg-space-4);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-feedback-warning-soft);
  color: var(--rg-color-text-primary);
}

.sx-pessoas {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--rg-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.sx__quem[data-escolhido] .sx-pessoas {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--rg-space-2);
}
.sx-pessoas > li {
  animation: sx-subir var(--rg-motion-duration-slower) var(--rg-motion-ease-decelerate) backwards;
}
.sx-pessoas > li:nth-child(2) { animation-delay: 50ms; }
.sx-pessoas > li:nth-child(3) { animation-delay: 100ms; }
.sx-pessoas > li:nth-child(4) { animation-delay: 150ms; }

.sx-pessoa {
  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-areas:
    'icone texto seta'
    'icone conta seta';
  align-items: start;
  column-gap: var(--rg-space-4);
  row-gap: var(--rg-space-3);
  height: 100%;
  box-sizing: border-box;
  padding: var(--rg-space-6);
  border: 1px solid var(--rg-color-border-subtle);
  border-radius: var(--rg-radius-lg);
  background: var(--rg-color-surface-raised);
  box-shadow: var(--rg-elevation-1);
  color: inherit;
  text-decoration: none;
  transition:
    border-color var(--rg-motion-duration-fast) var(--rg-motion-ease-standard),
    box-shadow var(--rg-motion-duration-base) var(--rg-motion-ease-standard),
    transform var(--rg-motion-duration-base) var(--rg-motion-ease-emphasized);
}
.sx-pessoa:hover {
  border-color: var(--rg-color-border-brand);
  box-shadow: var(--rg-elevation-2);
  transform: translateY(-2px);
}
.sx-pessoa:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}
.sx-pessoa__icone {
  grid-area: icone;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-brand);
  color: var(--rg-color-text-brand);
  transition:
    background-color var(--rg-motion-duration-base) var(--rg-motion-ease-standard),
    color var(--rg-motion-duration-base) var(--rg-motion-ease-standard);
}
.sx-pessoa__texto {
  grid-area: texto;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.sx-pessoa__papel {
  font-size: var(--rg-font-size-lg);
  line-height: 24px;
  font-weight: var(--rg-font-weight-semibold);
}
.sx-pessoa__nome {
  color: var(--rg-color-text-secondary);
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
}
.sx-pessoa__rotina {
  margin-top: var(--rg-space-2);
  color: var(--rg-color-text-secondary);
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
}
.sx-pessoa__conta {
  grid-area: conta;
  justify-self: start;
  padding: 2px var(--rg-space-2);
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-surface-subtle);
  color: var(--rg-color-text-secondary);
  font-size: var(--rg-font-size-xs);
  line-height: 16px;
  font-weight: var(--rg-font-weight-semibold);
}
.sx-pessoa__seta {
  grid-area: seta;
  align-self: center;
  color: var(--rg-color-text-brand);
  transition: transform var(--rg-motion-duration-base) var(--rg-motion-ease-emphasized);
}
.sx-pessoa:hover .sx-pessoa__seta { transform: translateX(4px); }

/* escolhida a pessoa: a fileira vira o seletor, compacto, com a escolhida marcada */
.sx__quem[data-escolhido] .sx-pessoa {
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-areas:
    'icone texto'
    'icone conta';
  align-items: center;
  column-gap: var(--rg-space-3);
  row-gap: 2px;
  padding: var(--rg-space-3) var(--rg-space-4);
  box-shadow: none;
}
.sx__quem[data-escolhido] .sx-pessoa:hover { transform: none; }
.sx__quem[data-escolhido] .sx-pessoa__icone {
  width: 36px;
  height: 36px;
}
.sx__quem[data-escolhido] .sx-pessoa__papel {
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
}
.sx__quem[data-escolhido] .sx-pessoa__conta {
  padding: 0;
  background: none;
  font-weight: var(--rg-font-weight-medium);
}
.sx-pessoa[aria-current='page'] {
  border-color: var(--rg-color-action-primary);
  background: var(--rg-color-surface-brand);
  box-shadow: inset 0 0 0 1px var(--rg-color-action-primary);
}
.sx-pessoa[aria-current='page'] .sx-pessoa__icone {
  background: var(--rg-color-action-primary);
  color: var(--rg-color-text-on-brand);
}

/* ── o dia da pessoa ──────────────────────────────────────────────────────────────────────────── */
.sx-dia {
  border: 1px solid var(--rg-color-border-subtle);
  border-radius: var(--rg-radius-lg);
  background: var(--rg-color-surface-raised);
  box-shadow: var(--rg-elevation-1);
  overflow: hidden;
}
.sx-dia__cabeca {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--rg-space-4);
  padding: var(--rg-space-6);
  border-bottom: 1px solid var(--rg-color-border-subtle);
}
.sx-dia__avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--rg-color-action-primary);
  color: var(--rg-color-text-on-brand);
  font-size: var(--rg-font-size-lg);
  font-weight: var(--rg-font-weight-semibold);
  letter-spacing: var(--rg-letter-spacing-wide);
}
.sx-dia__quem {
  flex: 1;
  min-width: 16rem;
}
.sx-dia__voce {
  margin: 0;
  color: var(--rg-color-text-secondary);
  font-size: var(--rg-font-size-xs);
  line-height: 16px;
  font-weight: var(--rg-font-weight-semibold);
  letter-spacing: var(--rg-letter-spacing-wide);
  text-transform: uppercase;
}
.sx-dia__nome {
  margin: 0;
  font-size: var(--rg-font-size-2xl);
  line-height: 32px;
  font-weight: var(--rg-font-weight-bold);
  letter-spacing: var(--rg-letter-spacing-tight);
}
.sx-dia__rotina {
  margin: var(--rg-space-1) 0 0;
  color: var(--rg-color-text-secondary);
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
}

.sx-dia__como {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--rg-space-3);
  padding: var(--rg-space-3) var(--rg-space-6);
  background: var(--rg-color-surface-subtle);
  color: var(--rg-color-text-secondary);
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
}
.sx-dia__como p { margin: 0; }
.sx-dia__como strong { color: var(--rg-color-text-primary); }

.sx-velocidade {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border: 1px solid var(--rg-color-border-subtle);
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-surface-raised);
}
.sx-velocidade__rotulo {
  padding: 0 var(--rg-space-2) 0 var(--rg-space-3);
  font-size: var(--rg-font-size-xs);
  font-weight: var(--rg-font-weight-semibold);
}
.sx-velocidade button {
  min-height: 28px;
  padding: 0 var(--rg-space-3);
  border: 0;
  border-radius: var(--rg-radius-pill);
  background: none;
  color: var(--rg-color-text-secondary);
  font: inherit;
  font-size: var(--rg-font-size-xs);
  font-weight: var(--rg-font-weight-semibold);
  cursor: pointer;
}
.sx-velocidade button:hover { color: var(--rg-color-text-primary); }
.sx-velocidade button[aria-pressed='true'] {
  background: var(--rg-color-action-primary);
  color: var(--rg-color-text-on-brand);
}
.sx-velocidade button:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 1px;
}

.sx-grupo { padding: var(--rg-space-6) var(--rg-space-6) var(--rg-space-2); }
.sx-grupo + .sx-grupo {
  border-top: 1px solid var(--rg-color-border-subtle);
}
.sx-grupo__titulo {
  margin: 0 0 var(--rg-space-3);
  color: var(--rg-color-text-secondary);
  font-size: var(--rg-font-size-xs);
  line-height: 16px;
  font-weight: var(--rg-font-weight-semibold);
  letter-spacing: var(--rg-letter-spacing-wide);
  text-transform: uppercase;
}

.sx-tarefas {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}
.sx-tarefa {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--rg-space-4);
  margin: 0 calc(-1 * var(--rg-space-3));
  padding: var(--rg-space-4) var(--rg-space-3);
  border-radius: var(--rg-radius-md);
  animation: sx-subir var(--rg-motion-duration-slower) var(--rg-motion-ease-decelerate) backwards;
  animation-delay: calc(var(--i, 0) * 40ms + 80ms);
  transition: background-color var(--rg-motion-duration-fast) var(--rg-motion-ease-standard);
}
.sx-tarefa + .sx-tarefa { border-top: 1px solid var(--rg-color-border-subtle); }
.sx-tarefa:hover { background: var(--rg-color-surface-subtle); }
.sx-tarefa:hover + .sx-tarefa,
.sx-tarefa:hover { border-top-color: transparent; }

.sx-tarefa__n {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--rg-color-surface-brand);
  color: var(--rg-color-text-brand);
  font-size: var(--rg-font-size-sm);
  font-weight: var(--rg-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}
.sx-grupo[data-grupo='imprevisto'] .sx-tarefa__n {
  background: var(--rg-color-feedback-warning-soft);
  color: var(--rg-color-text-primary);
}
.sx-tarefa__texto {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.sx-tarefa__titulo {
  margin: 0;
  font-size: var(--rg-font-size-md);
  line-height: 24px;
  font-weight: var(--rg-font-weight-semibold);
}
.sx-tarefa__resultado {
  display: flex;
  align-items: flex-start;
  gap: var(--rg-space-2);
  margin: 0;
  color: var(--rg-color-text-secondary);
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
}
.sx-tarefa__resultado .v-icon {
  flex: none;
  margin-top: 2px;
  color: var(--rg-color-text-brand);
}
.sx-tarefa__meta {
  margin: 0;
  color: var(--rg-color-text-muted);
  font-size: var(--rg-font-size-xs);
  line-height: 16px;
}
.sx-tarefa__acoes {
  display: flex;
  gap: var(--rg-space-2);
}

@keyframes sx-subir {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
}

/* ── telas menores ────────────────────────────────────────────────────────────────────────────── */
@media (max-width: 52rem) {
  .sx-pessoas,
  .sx__quem[data-escolhido] .sx-pessoas { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 40rem) {
  .sx__topo { grid-template-columns: minmax(0, 1fr); gap: var(--rg-space-3); }
  .sx__links { flex-direction: row; flex-wrap: wrap; align-items: center; margin: 0 0 0 calc(-1 * var(--rg-space-3)); }
  .sx__conteudo { padding: var(--rg-space-6) var(--rg-space-4) var(--rg-space-12); }
  .sx__titulo { font-size: 26px; line-height: 32px; }
  .sx-pessoas { grid-template-columns: minmax(0, 1fr); }
  .sx-pessoa { padding: var(--rg-space-4); }
  .sx-dia__cabeca,
  .sx-grupo { padding-left: var(--rg-space-4); padding-right: var(--rg-space-4); }
  .sx-dia__como { padding-left: var(--rg-space-4); padding-right: var(--rg-space-4); }
  .sx-tarefa {
    grid-template-columns: auto minmax(0, 1fr);
  }
  .sx-tarefa__acoes { grid-column: 2; }
}
</style>
