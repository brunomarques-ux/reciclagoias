<script setup lang="ts">
/**
 * Janela "Cadastrar Nota Fiscal" do operador, igual à do sistema (homologação, 04/12/2026, print
 * op-notas-modal-cadastrar): chave de acesso, os dois anexos e a contagem. Cada nota é salva ao clicar em Cadastrar.
 * No protótipo o anexo é simulado: o clique põe um arquivo de exemplo, e outro clique tira.
 */
import { computed, nextTick, ref } from 'vue';

import { useJanela } from '@/composables/useJanela';
import { chaveEmGrupos } from '@/data/mocks/verificador';
import { useMassasDoOperador } from '@/stores/massasDoOperador';

const emit = defineEmits<{ (e: 'fechar'): void }>();
const store = useMassasDoOperador();
const { janela, teclas } = useJanela(() => emit('fechar'), 'input');

const ANEXOS = [
  { id: 'cdf', rotulo: 'CDF - Certificado de Destinação Final' },
  { id: 'mtr', rotulo: 'MTR - Manifesto de Transporte de Resíduos' },
] as const;

const campo = ref<HTMLInputElement | null>(null);
const digitado = ref('');
const erro = ref('');
const anexos = ref<Record<'cdf' | 'mtr', string | null>>({ cdf: null, mtr: null });
const adicionadas = ref<string[]>([]);
const chave = computed(() => digitado.value.replace(/\D/g, ''));

function aoDigitar(ev: Event) {
  const el = ev.target as HTMLInputElement;
  digitado.value = el.value = chaveEmGrupos(el.value.replace(/\D/g, '').slice(0, 44));
  erro.value = '';
}
function anexar(id: 'cdf' | 'mtr') {
  anexos.value[id] = anexos.value[id] ? null : `${id}-${chave.value.slice(-4) || 'nota'}.pdf`;
}
function cadastrar() {
  if (chave.value.length !== 44) erro.value = 'A chave de acesso tem 44 números.';
  else if (store.temChave(chave.value)) erro.value = 'Esta nota já está na sua lista.';
  else {
    store.cadastrar(chave.value, anexos.value.cdf, anexos.value.mtr);
    adicionadas.value.unshift(chave.value);
    digitado.value = '';
    anexos.value = { cdf: null, mtr: null };
  }
  void nextTick(() => campo.value?.focus());
}
</script>

<template>
  <div class="vj-veu" @mousedown.self="emit('fechar')">
    <div ref="janela" class="jc" role="dialog" aria-modal="true" aria-labelledby="jc-titulo" tabindex="-1" @keydown="teclas">
      <header class="jc__topo">
        <h2 id="jc-titulo">Cadastrar Nota Fiscal</h2>
        <button type="button" class="sx-redondo" aria-label="Fechar a janela" @click="emit('fechar')">
          <v-icon icon="mdi-close" size="22" aria-hidden="true" />
        </button>
      </header>

      <form class="jc__corpo" @submit.prevent="cadastrar">
        <label class="sx-campo">
          <input
            ref="campo"
            :value="digitado"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            placeholder=" "
            :aria-invalid="!!erro || undefined"
            aria-describedby="jc-erro"
            @input="aoDigitar"
          />
          <span class="sx-campo__rotulo">Chave de Acesso</span>
        </label>
        <button type="submit" class="sx-botao sx-botao--cheio"><v-icon icon="mdi-plus" size="18" aria-hidden="true" />Cadastrar</button>
        <p id="jc-erro" class="jc__erro" role="alert">{{ erro }}</p>
        <div class="jc__anexos">
          <button
            v-for="a in ANEXOS"
            :key="a.id"
            type="button"
            class="jc__anexo"
            :class="{ 'jc__anexo--sim': anexos[a.id] }"
            :aria-pressed="!!anexos[a.id]"
            :title="a.rotulo"
            @click="anexar(a.id)"
          >
            <v-icon icon="mdi-file-pdf-box" size="20" aria-hidden="true" /><span>{{ anexos[a.id] ?? a.rotulo }}</span>
          </button>
        </div>
      </form>

      <section class="jc__notas" aria-live="polite">
        <h3>{{ adicionadas.length }} {{ adicionadas.length === 1 ? 'Nota adicionada' : 'Notas adicionadas' }}</h3>
        <TransitionGroup tag="ul" name="rg-linha">
          <li v-for="c in adicionadas" :key="c" class="rg-acende">{{ chaveEmGrupos(c) }}</li>
        </TransitionGroup>
      </section>

      <footer class="jc__rodape">
        <button type="button" class="sx-botao sx-botao--contorno" @click="emit('fechar')">
          <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />Voltar para Notas
        </button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.jc.jc {
  --rg-font-family-sans: var(--rg-sis-fonte);
  width: min(750px, 100%);
  max-height: 100%;
  overflow: auto;
  border-radius: 4px;
  background: var(--rg-sis-superficie);
  box-shadow: 0 20px 40px rgb(0 0 0 / 0.25);
}

.jc:focus {
  outline: none;
}

.jc__topo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-bottom: 1px solid var(--rg-sis-linha);
}

.jc h2,
.jc h3 {
  margin: 0;
  font-size: 20px;
  font-weight: 500;
}

.jc__corpo {
  display: flex;
  flex-wrap: wrap;
  gap: 0 24px;
  padding: 20px;
}

.jc__corpo .sx-campo {
  flex: 1 1 320px;
}

.jc__erro {
  flex-basis: 100%;
  min-height: 32px;
  margin: 0;
  padding: 4px 16px;
  font-size: 12px;
  line-height: 20px;
  color: var(--rg-primitive-red-700);
}

.jc__anexos {
  display: flex;
  flex-wrap: wrap;
  flex-basis: 100%;
  gap: 8px;
}

.jc__anexos .jc__anexo[type] {
  display: flex;
  flex: 1 1 260px;
  align-items: center;
  gap: 10px;
  min-width: 0;
  height: 40px;
  padding: 0 14px;
  border: 1px solid var(--rg-sis-campo-borda);
  border-radius: 4px;
  background: none;
  font: inherit;
  font-size: 15px;
  color: var(--rg-sis-texto);
  cursor: pointer;
}

.jc__anexos .jc__anexo[type]:hover {
  border-color: var(--rg-sis-marca);
}

.jc__anexos .jc__anexo--sim[type] {
  border-color: var(--rg-sis-marca);
  background: var(--rg-sis-marca-suave);
  color: var(--rg-sis-marca);
}

.jc__anexo:focus-visible {
  outline: 2px solid var(--rg-sis-marca);
  outline-offset: 2px;
}

.jc__anexo span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.jc__notas {
  padding: 24px 36px;
  border-block: 1px solid var(--rg-sis-linha);
}

.jc__notas ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.jc__notas li {
  padding: 10px 0;
  border-bottom: 1px solid var(--rg-sis-linha);
  font-size: 14px;
  font-weight: 500;
}

.jc__rodape {
  display: flex;
  justify-content: flex-end;
  padding: 16px 20px 24px;
}
</style>
