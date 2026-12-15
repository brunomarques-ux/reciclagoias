<script setup lang="ts">
/**
 * Dashboard do operador logístico, igual ao do sistema (homologação, 04/12/2026, print op-dashboard). Aparece depois
 * que o cadastro é aprovado. Os números saem das notas do operador, as mesmas da lista e do saldo.
 */
import { computed, ref } from 'vue';

import ContextStrip from '@/components/gestora/ContextStrip.vue';
import DocumentationCard from '@/components/gestora/DocumentationCard.vue';
import GestoraShell from '@/components/gestora/GestoraShell.vue';
import YearSelect from '@/components/gestora/YearSelect.vue';
import OxAvisoDaValidade from '@/components/operador/OxAvisoDaValidade.vue';
import SxCardsDeMaterial from '@/components/sistema/SxCardsDeMaterial.vue';
import { useAcessoDoOperador } from '@/composables/useAcessoDoOperador';
import type { LinhaDocumentacao } from '@/data/mocks/gestora';
import { ANOS_DO_OPERADOR, ANO_ATUAL_DO_OPERADOR, SEM_MASSA } from '@/data/mocks/operador-massas';
import { menuDoOperadorAprovado } from '@/data/mocks/sessao';
import { useMassasDoOperador } from '@/stores/massasDoOperador';
import { useSessaoStore } from '@/stores/sessao';

useAcessoDoOperador();
const sessao = useSessaoStore();
const store = useMassasDoOperador();

const ANOS = [...ANOS_DO_OPERADOR].reverse();
const ano = ref(ANO_ATUAL_DO_OPERADOR);
const atual = computed(() => ano.value === ANO_ATUAL_DO_OPERADOR);

const documentacao = computed<LinhaDocumentacao[]>(() => {
  const notas = atual.value ? store.notas : [];
  const com = (s: string) => notas.filter((n) => n.status === s).length;
  return [
    {
      id: 'notas',
      icone: 'mdi-receipt-text',
      titulo: `Notas Fiscais ${ano.value}`,
      total: notas.length,
      statuses: [
        { singular: 'aprovada', plural: 'aprovadas', quantidade: com('Aprovado'), tone: 'success' },
        { singular: 'em análise', plural: 'em análise', quantidade: com('Em análise'), tone: 'info' },
        { singular: 'inconsistente', plural: 'inconsistentes', quantidade: com('Inconsistente'), tone: 'warning' },
      ],
      fraseVazia: 'Nenhuma nota fiscal recebida até agora.',
      linkRotulo: 'Ver notas fiscais',
      linkRota: '/operador/notas-fiscais',
    },
    {
      id: 'certificados',
      icone: 'mdi-clipboard-text',
      titulo: `Certificados de Massa ${ano.value}`,
      total: 0,
      statuses: [],
      fraseVazia: 'Nenhum certificado emitido até agora.',
      linkRotulo: 'Ver certificados',
      linkRota: '/operador/certificados',
    },
  ];
});
</script>

<template>
  <GestoraShell secao-ativa="Dashboard" :itens-do-menu="menuDoOperadorAprovado(false)" :explorador="false">
    <header class="od__topo rg-entra" style="--ordem: 0">
      <div>
        <h1 class="od__titulo">Olá, {{ sessao.usuario?.nome }}</h1>
        <p class="od__apoio">Bem-vindo(a) ao sistema Recicla Goiás.</p>
      </div>
      <YearSelect v-model="ano" :anos="ANOS" />
    </header>

    <OxAvisoDaValidade onde="notas" class="rg-entra" style="--ordem: 0.5" />
    <ContextStrip class="rg-entra" style="--ordem: 3" :ano-execucao="ano" :ano-base="ano - 1" />

    <section class="od__bloco rg-entra" style="--ordem: 1" aria-labelledby="od-saldo">
      <h2 id="od-saldo" class="od__subtitulo">Saldo de Materiais Disponível (Ton)</h2>
      <SxCardsDeMaterial :massa="atual ? store.saldo : SEM_MASSA" />
    </section>

    <DocumentationCard
      class="rg-entra"
      style="--ordem: 2"
      :ano-execucao="ano"
      :linhas="documentacao"
      descricao="Notas fiscais e certificados de massa do ano de execução"
    />
  </GestoraShell>
</template>

<style scoped>
.od__topo {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.od__titulo {
  margin: 0;
  font-size: 28px;
  line-height: 40px;
  font-weight: 700;
  color: var(--rg-color-text-primary);
}

.od__apoio {
  margin: 0;
  font-size: 13px;
  color: var(--rg-color-text-secondary);
}

.od__bloco {
  padding: 24px 24px 40px;
  border: 1px solid var(--rg-color-border-subtle);
  border-radius: 12px;
  background: var(--rg-sis-superficie);
}

.od__subtitulo {
  margin: 0 0 20px;
  font-size: 16px;
  line-height: 24px;
  font-weight: 600;
}
</style>
