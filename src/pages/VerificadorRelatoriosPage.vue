<script setup lang="ts">
/**
 * Relatórios do Verificador de Resultados, "Listagem de Relatórios" (dossiê do Verificador 3.5).
 *
 * Seletor de ano em abas, busca por descrição e a tabela com as duas situações: a da entidade gestora (enviado ou não)
 * e a do verificador. Visualizar abre o Resumo do Relatório, o mesmo destino do "Ver relatório" do menu da nota.
 */
import { computed, ref } from 'vue';

import GestoraShell from '@/components/gestora/GestoraShell.vue';
import { useVerificadorStore } from '@/stores/verificador';

const store = useVerificadorStore();
const ANOS = [2027, 2026, 2025, 2024, 2023];
const ano = ref(2026);
const busca = ref('');
const buscado = ref('');

const lista = computed(() =>
  ano.value !== 2026
    ? []
    : store.relatorios.filter((r) =>
        `${r.titulo} ${r.gestora.nomeFantasia}`.toLowerCase().includes(buscado.value.trim().toLowerCase()),
      ),
);
const notasDo = (id: string) => store.notas.filter((n) => n.relatorioId === id).length;
</script>

<template>
  <GestoraShell secao-ativa="Relatórios" :explorador="false">
    <header class="vr-topo">
      <h1 class="vr-titulo">Listagem de Relatórios</h1>
      <div class="vr-anos" role="group" aria-label="Ano de execução">
        <button v-for="a in ANOS" :key="a" type="button" :aria-pressed="ano === a" @click="ano = a">{{ a }}</button>
      </div>
    </header>

    <p class="vr-contexto">
      <v-icon icon="mdi-calendar-blank-outline" size="18" aria-hidden="true" />
      Ano de execução <strong>{{ ano }}</strong> · ano base <strong>{{ ano - 1 }}</strong>
    </p>

    <section class="vr-painel" aria-label="Relatórios">
      <form class="vr-busca" role="search" @submit.prevent="buscado = busca">
        <label class="vr-busca__campo">
          <span class="vr-oculto">Buscar por descrição</span>
          <input v-model="busca" type="search" placeholder="Buscar por descrição" />
        </label>
        <button type="submit" class="vr-botao"><v-icon icon="mdi-magnify" size="18" aria-hidden="true" />Buscar relatório</button>
      </form>

      <div class="vr-rolagem">
        <table class="vr-tabela">
          <caption class="vr-oculto">Relatórios de {{ ano }}</caption>
          <thead>
            <tr>
              <th scope="col">Id relatório</th>
              <th scope="col">Entidade gestora</th>
              <th scope="col">Vigência</th>
              <th scope="col">Status (entidade gestora)</th>
              <th scope="col">Status (verificador de resultados)</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!lista.length">
              <td colspan="6" class="vr-vazia">Nenhum relatório em {{ ano }}.</td>
            </tr>
            <tr v-for="r in lista" :key="r.id">
              <td class="vr-id">{{ r.id }}</td>
              <td>
                {{ r.gestora.nomeFantasia }}
                <span class="vr-sub">{{ notasDo(r.id) }} {{ notasDo(r.id) === 1 ? 'nota vinculada' : 'notas vinculadas' }}</span>
              </td>
              <td>{{ r.vigencia }}</td>
              <td>
                <span class="vr-status" :class="r.enviado ? 'vr-status--enviado' : 'vr-status--rascunho'">
                  {{ r.enviado ? 'Enviado' : 'Em preenchimento' }}
                </span>
              </td>
              <td>
                <span class="vr-status" :class="r.statusVerificador === 'Finalizado' ? 'vr-status--ok' : 'vr-status--rascunho'">
                  {{ r.statusVerificador }}
                </span>
              </td>
              <td>
                <RouterLink :to="`/verificador/relatorios/${r.id}`" class="vr-acao" :aria-label="`Visualizar o relatório de ${r.gestora.nomeFantasia}`">
                  <v-icon icon="mdi-eye-outline" size="18" aria-hidden="true" />Visualizar
                </RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </GestoraShell>
</template>

<style scoped>
.vr-topo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--rg-space-4);
}

.vr-titulo {
  margin: 0;
  font-size: 32px;
  line-height: 40px;
  font-weight: var(--rg-font-weight-medium);
  letter-spacing: var(--rg-letter-spacing-tight);
}

.vr-anos {
  display: inline-flex;
  gap: 2px;
  padding: 3px;
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-raised);
  border: 1px solid var(--rg-color-border-subtle);
}

.vr-anos button {
  min-width: 64px;
  height: 34px;
  border: none;
  border-radius: var(--rg-radius-sm);
  background: none;
  font: inherit;
  font-size: 14px;
  font-weight: var(--rg-font-weight-medium);
  color: var(--rg-color-text-secondary);
  cursor: pointer;
}

.vr-anos button[aria-pressed='true'] {
  background: var(--rg-color-action-primary);
  color: var(--rg-color-text-on-brand);
}

.vr-anos button:focus-visible,
.vr-acao:focus-visible,
.vr-botao:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}

.vr-contexto {
  display: flex;
  align-items: center;
  gap: var(--rg-space-2);
  margin: 0;
  padding: var(--rg-space-3) var(--rg-space-4);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-brand);
  font-size: 14px;
  color: var(--rg-color-text-brand);
}

.vr-painel {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-5);
  padding: var(--rg-space-6);
  border-radius: var(--rg-radius-lg);
  background: var(--rg-color-surface-raised);
}

.vr-busca {
  display: flex;
  flex-wrap: wrap;
  gap: var(--rg-space-3);
}

.vr-busca__campo {
  flex: 1 1 320px;
}

.vr-busca input {
  width: 100%;
  height: 40px;
  padding: 0 var(--rg-space-3);
  border: 1px solid var(--rg-primitive-neutral-500);
  border-radius: var(--rg-radius-xs);
  font: inherit;
  font-size: 15px;
}

.vr-botao {
  display: inline-flex;
  align-items: center;
  gap: var(--rg-space-2);
  height: 40px;
  padding: 0 var(--rg-space-4);
  border: none;
  border-radius: var(--rg-radius-xs);
  background: var(--rg-color-action-primary);
  font: inherit;
  font-size: 14px;
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-on-brand);
  cursor: pointer;
}

.vr-rolagem {
  overflow-x: auto;
}

.vr-tabela {
  width: 100%;
  min-width: 900px;
  border-collapse: collapse;
  font-size: 14px;
}

.vr-tabela th {
  height: 52px;
  padding: 0 var(--rg-space-3);
  border-bottom: 1px solid var(--rg-color-border-strong);
  text-align: left;
  font-weight: var(--rg-font-weight-medium);
}

.vr-tabela td {
  height: 60px;
  padding: var(--rg-space-2) var(--rg-space-3);
  border-bottom: 1px solid var(--rg-color-border-subtle);
}

.vr-id {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: var(--rg-color-text-secondary);
}

.vr-sub {
  display: block;
  font-size: 12px;
  color: var(--rg-color-text-muted);
}

.vr-status {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 12px;
  border-radius: var(--rg-radius-pill);
  font-size: 13px;
  white-space: nowrap;
}

.vr-status--enviado { background: var(--rg-primitive-amber-100); color: var(--rg-primitive-amber-700); }
.vr-status--rascunho { background: var(--rg-primitive-neutral-200); color: var(--rg-primitive-neutral-800); }
.vr-status--ok { background: var(--rg-color-feedback-success-soft); color: var(--rg-color-text-brand); }

.vr-acao {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: var(--rg-radius-sm);
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-brand);
  text-decoration: none;
}

.vr-acao:hover {
  background: var(--rg-color-surface-brand);
}

.vr-vazia {
  padding: var(--rg-space-10) !important;
  text-align: center;
  color: var(--rg-color-text-muted);
}

.vr-oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
</style>
