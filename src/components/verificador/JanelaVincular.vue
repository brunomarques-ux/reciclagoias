<script setup lang="ts">
/**
 * Janela "Vincular Nota Fiscal" (dossiê do Verificador 3.3) com o aviso antes de vincular (decisão de 04/12,
 * demanda 3, proposta 3A enxugada).
 *
 * Figma: página `06 · Telas · Verificador de Resultados`, seção 6648:1485, L1·2 (6648:1897). O bloco de aviso lista
 * cada nota com aviso pela chave e pela origem; o Vincular continua igual: avisa, não bloqueia.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

import { GESTORAS, chaveEmGrupos, type NotaDoVerificador, type OrigemDoAviso } from '@/data/mocks/verificador';
import { useVerificadorStore } from '@/stores/verificador';
import VxSelo from './VxSelo.vue';

const props = defineProps<{ notas: NotaDoVerificador[] }>();
const emit = defineEmits<{ (e: 'fechar'): void; (e: 'vincular', relatorioId: string): void }>();

const store = useVerificadorStore();
const gestora = ref('');
const relatorio = ref('');
const relatoriosDaGestora = computed(() => store.relatorios.filter((r) => r.gestora.cnpj === gestora.value));

const comAviso = computed(() => props.notas.filter((n) => n.aviso));
const ORIGEM_CURTA: Record<OrigemDoAviso, string> = {
  operador: 'No operador',
  verificador: 'Em outro verificador',
  ambos: 'No operador e em outro verificador',
};

const janela = ref<HTMLElement | null>(null);
let quemAbriu: HTMLElement | null = null;
function teclas(ev: KeyboardEvent) {
  if (ev.key === 'Escape') {
    ev.stopPropagation();
    emit('fechar');
  }
}
onMounted(() => {
  quemAbriu = document.activeElement as HTMLElement | null;
  void nextTick(() => janela.value?.querySelector<HTMLElement>('select')?.focus());
});
onBeforeUnmount(() => quemAbriu?.focus?.());
</script>

<template>
  <div class="vx-vinc__veu" @mousedown.self="emit('fechar')">
    <div ref="janela" class="vx-vinc" role="dialog" aria-modal="true" aria-labelledby="vx-vinc-titulo" @keydown="teclas">
      <h2 id="vx-vinc-titulo" class="vx-vinc__titulo">Vincular Nota Fiscal</h2>

      <div class="vx-vinc__corpo">
        <label class="vx-vinc__campo">
          <span class="vx-vinc__rotulo">Entidade Gestora</span>
          <select v-model="gestora" @change="relatorio = ''">
            <option value="" disabled>Escolha a entidade gestora</option>
            <option v-for="g in GESTORAS" :key="g.cnpj" :value="g.cnpj">{{ g.nomeFantasia }}</option>
          </select>
          <span class="vx-vinc__ajuda">Digite ao menos 3 letras do nome da Entidade Gestora para buscar</span>
        </label>

        <label class="vx-vinc__campo">
          <span class="vx-vinc__rotulo">Ano de Exercício</span>
          <select disabled><option>2026</option></select>
        </label>

        <label class="vx-vinc__campo">
          <span class="vx-vinc__rotulo">Relatório</span>
          <select v-model="relatorio" :disabled="!gestora">
            <option value="" disabled>Escolha o relatório</option>
            <option v-for="r in relatoriosDaGestora" :key="r.id" :value="r.id">{{ r.titulo }}</option>
          </select>
        </label>

        <p class="vx-vinc__contagem">
          {{ notas.length }} {{ notas.length === 1 ? 'nota selecionada' : 'notas selecionadas' }}
        </p>

        <section v-if="comAviso.length" class="vx-vinc__aviso" aria-labelledby="vx-vinc-aviso">
          <h3 id="vx-vinc-aviso" class="vx-vinc__aviso-titulo">
            <v-icon icon="mdi-alert" size="18" aria-hidden="true" />
            {{ comAviso.length }} {{ comAviso.length === 1 ? 'nota já cadastrada' : 'notas já cadastradas' }} em outro lugar
          </h3>
          <ul class="vx-vinc__aviso-lista">
            <li v-for="n in comAviso" :key="n.id">
              <span class="vx-vinc__chave">{{ chaveEmGrupos(n.chave) }}</span>
              <VxSelo :texto="ORIGEM_CURTA[n.aviso!]" estatico />
            </li>
          </ul>
          <p class="vx-vinc__aviso-texto">Se vincular, o relatório pode ficar não conforme por colidência.</p>
        </section>
      </div>

      <div class="vx-vinc__acoes">
        <button type="button" class="vx-vinc__botao vx-vinc__botao--contorno" @click="emit('fechar')">Voltar para Notas</button>
        <button
          type="button"
          class="vx-vinc__botao vx-vinc__botao--primario"
          :disabled="!relatorio"
          @click="emit('vincular', relatorio)"
        >
          Vincular
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.vx-vinc__veu {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: grid;
  place-items: center;
  padding: var(--rg-space-6);
  background: rgb(15 23 42 / 0.45);
}

.vx-vinc {
  width: min(523px, 100%);
  max-height: 100%;
  overflow: auto;
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-raised);
  box-shadow: 0 24px 48px -12px rgb(15 23 42 / 0.3);
}

.vx-vinc__titulo {
  margin: 0;
  padding: var(--rg-space-4) var(--rg-space-6);
  background: var(--rg-color-action-primary);
  font-size: 18px;
  line-height: 24px;
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-on-brand);
}

.vx-vinc__corpo {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-4);
  padding: var(--rg-space-6);
}

.vx-vinc__campo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.vx-vinc__rotulo {
  font-size: 12px;
  font-weight: var(--rg-font-weight-medium);
  color: var(--rg-color-text-secondary);
}

.vx-vinc__campo select {
  height: 44px;
  padding: 0 var(--rg-space-3);
  border: 1px solid var(--rg-color-border-base);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-raised);
  font: inherit;
  font-size: 14px;
  color: var(--rg-color-text-primary);
}

.vx-vinc__campo select:disabled {
  background: var(--rg-color-surface-subtle);
  color: var(--rg-color-text-muted);
}

.vx-vinc__campo select:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 1px;
}

.vx-vinc__ajuda {
  font-size: 12px;
  color: var(--rg-color-text-muted);
}

.vx-vinc__contagem {
  margin: 0;
  font-size: 14px;
  font-weight: var(--rg-font-weight-semibold);
}

.vx-vinc__aviso {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-2);
  padding: var(--rg-space-3) var(--rg-space-4);
  border-left: 4px solid var(--rg-color-feedback-danger);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-feedback-danger-soft);
}

.vx-vinc__aviso-titulo {
  display: flex;
  align-items: center;
  gap: var(--rg-space-2);
  margin: 0;
  font-size: 14px;
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-primitive-red-700);
}

.vx-vinc__aviso-lista {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.vx-vinc__aviso-lista li {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.vx-vinc__chave {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.vx-vinc__aviso-texto {
  margin: 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--rg-color-text-primary);
}

.vx-vinc__acoes {
  display: flex;
  justify-content: flex-end;
  gap: var(--rg-space-3);
  padding: 0 var(--rg-space-6) var(--rg-space-6);
}

.vx-vinc__botao {
  height: 40px;
  padding: 0 var(--rg-space-5);
  border: 1.5px solid transparent;
  border-radius: var(--rg-radius-md);
  font: inherit;
  font-size: 14px;
  font-weight: var(--rg-font-weight-semibold);
  cursor: pointer;
}

.vx-vinc__botao--contorno {
  border-color: var(--rg-color-border-brand);
  background: var(--rg-color-surface-raised);
  color: var(--rg-color-text-brand);
}

.vx-vinc__botao--primario {
  background: var(--rg-color-action-primary);
  color: var(--rg-color-text-on-brand);
}

.vx-vinc__botao--primario:disabled {
  background: var(--rg-color-surface-subtle);
  color: var(--rg-color-text-disabled);
  cursor: not-allowed;
}

.vx-vinc__botao:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}

.vx-vinc__campo select {
  appearance: none;
  padding-right: 36px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24'%3E%3Cpath fill='%23475569' d='M7 10l5 5 5-5z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  cursor: pointer;
}
</style>
