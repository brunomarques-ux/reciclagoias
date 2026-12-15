<script setup lang="ts">
/**
 * Dashboard do Verificador de Resultados, igual ao do sistema (homologação, 04/12/2026, print vr-01).
 *
 * A tela mais enxuta dos três perfis: a documentação do ano e o prazo de verificação. Os números saem das notas e dos
 * relatórios da store: cadastrar ou vincular uma nota muda o que aparece aqui. Até 15/12 tinha o card Acesso Rápido e
 * o prazo em período restritivo, dos frames de agosto; o sistema não mostra nenhum dos dois hoje.
 */
import { computed, ref } from 'vue';

import ContextStrip from '@/components/gestora/ContextStrip.vue';
import DeadlineCard from '@/components/gestora/DeadlineCard.vue';
import DocumentationCard from '@/components/gestora/DocumentationCard.vue';
import GestoraShell from '@/components/gestora/GestoraShell.vue';
import YearSelect from '@/components/gestora/YearSelect.vue';
import type { LinhaDocumentacao } from '@/data/mocks/gestora';
import { ANOS_VERIFICADOR, ANO_ATUAL_VERIFICADOR, PRAZO_VERIFICACAO } from '@/data/mocks/perfis';
import type { StatusDaNota } from '@/data/mocks/verificador';
import { useSessaoStore } from '@/stores/sessao';
import { useVerificadorStore } from '@/stores/verificador';

const sessao = useSessaoStore();
const store = useVerificadorStore();
const anoExecucao = ref(ANO_ATUAL_VERIFICADOR);
const anoBase = computed(() => anoExecucao.value - 1);

const documentacao = computed<LinhaDocumentacao[]>(() => {
  const doAno = anoExecucao.value === ANO_ATUAL_VERIFICADOR;
  const notas = doAno ? store.notas : [];
  const relatorios = doAno ? store.relatorios : [];
  const com = (...s: StatusDaNota[]) => notas.filter((n) => s.includes(n.status)).length;
  const enviados = relatorios.filter((r) => r.enviado).length;
  return [
    {
      id: 'notas',
      icone: 'mdi-receipt-text',
      titulo: `Notas Fiscais ${anoExecucao.value}`,
      total: notas.length,
      statuses: [
        { singular: 'aprovada/enviada', plural: 'aprovadas/enviadas', quantidade: com('Aprovado', 'Enviado'), tone: 'success' },
        { singular: 'em análise', plural: 'em análise', quantidade: com('Em análise'), tone: 'info' },
        { singular: 'inconsistente', plural: 'inconsistentes', quantidade: com('Inconsistente'), tone: 'warning' },
      ],
      fraseVazia: 'Nenhuma nota fiscal recebida até agora.',
      linkRotulo: 'Ver notas fiscais',
      linkRota: '/verificador/notas-fiscais',
    },
    {
      id: 'relatorios',
      icone: 'mdi-file-document',
      titulo: `Relatórios ${anoExecucao.value}`,
      total: relatorios.length,
      statuses: [
        { singular: 'enviado', plural: 'enviados', quantidade: enviados, tone: 'success' },
        { singular: 'em preenchimento', plural: 'em preenchimento', quantidade: relatorios.length - enviados, tone: 'warning' },
      ],
      fraseVazia: 'Nenhum relatório enviado ainda.',
      linkRotulo: 'Ver relatórios',
      linkRota: '/verificador/relatorios',
    },
  ];
});
</script>

<template>
  <GestoraShell secao-ativa="Dashboard" :explorador="false">
    <header class="gx-dash__header rg-entra" style="--ordem: 0">
      <div class="gx-dash__saudacao">
        <h1 class="gx-dash__titulo">Olá, {{ sessao.usuario?.nome }}</h1>
        <p class="gx-dash__identificacao">{{ sessao.usuario?.identificacao }}</p>
      </div>

      <YearSelect v-model="anoExecucao" :anos="ANOS_VERIFICADOR" />
    </header>

    <ContextStrip class="rg-entra" style="--ordem: 3" :ano-execucao="anoExecucao" :ano-base="anoBase" />

    <div class="gx-dash__grade rg-sem-entrada">
      <div class="gx-dash__principal rg-entra" style="--ordem: 2">
        <DocumentationCard
          :ano-execucao="anoExecucao"
          :linhas="documentacao"
          descricao="Notas fiscais e relatórios do ano de execução"
        />
      </div>

      <div class="gx-dash__lateral rg-entra" style="--ordem: 1">
        <DeadlineCard :prazo="PRAZO_VERIFICACAO" />
      </div>
    </div>
  </GestoraShell>
</template>

<style scoped>
.gx-dash__header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--rg-space-6);
}

.gx-dash__saudacao {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-1);
}

.gx-dash__titulo {
  margin: 0;
  font-size: 28px;
  line-height: 34px;
  font-weight: var(--rg-font-weight-bold);
  letter-spacing: var(--rg-letter-spacing-tight);
  color: var(--rg-color-text-primary);
}

.gx-dash__identificacao {
  margin: 0;
  font-size: 13px;
  line-height: 18px;
  color: var(--rg-color-text-secondary);
}

.gx-dash__grade {
  display: flex;
  align-items: flex-start;
  gap: var(--rg-space-5);
}

.gx-dash__principal {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-5);
  flex: 1;
  min-width: 0;
}

.gx-dash__lateral {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-5);
  flex-shrink: 0;
  width: clamp(360px, 22%, 520px);
}

@media (max-width: 1120px) {
  .gx-dash__grade {
    flex-direction: column;
  }

  .gx-dash__lateral {
    flex-direction: row;
    flex-wrap: wrap;
    width: 100%;
  }

  .gx-dash__lateral > * {
    flex: 1 1 320px;
  }
}

@media (max-width: 720px) {
  .gx-dash__header {
    flex-direction: column;
    align-items: stretch;
    gap: var(--rg-space-4);
  }

  .gx-dash__titulo {
    font-size: 24px;
    line-height: 30px;
  }
}
</style>
