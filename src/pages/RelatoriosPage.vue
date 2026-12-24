<script setup lang="ts">
/**
 * Relatórios da Entidade Gestora e da Administração, iguais aos do sistema (homologação, 04/12/2026, prints
 * eg-relatorios-lista e admin-relatorios-lista). É a mesma tabela: a Administração vê todas as gestoras, com busca por
 * CNPJ ou nome fantasia; a gestora vê só os dela.
 *
 * "Visualizar situação" abre as não conformidades. Visualizar e Baixar PDF existem no sistema, mas não vimos essas
 * telas por estes perfis: aqui só avisam.
 */
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import GestoraShell from '@/components/gestora/GestoraShell.vue';
import SxCabecalhoComAno from '@/components/sistema/SxCabecalhoComAno.vue';
import SxMenuAcoes, { type AcaoDaLinha } from '@/components/sistema/SxMenuAcoes.vue';
import { ANOS_DOS_RELATORIOS, CNPJ_DA_GESTORA, RELATORIOS_DAS_GESTORAS, type RelatorioDaGestora, type StatusDoRelatorio } from '@/data/mocks/relatorios';
import { useSessaoStore } from '@/stores/sessao';

const router = useRouter();
const sessao = useSessaoStore();
const admin = computed(() => sessao.perfil?.id === 'admin');

const ano = ref(2026);
const busca = ref('');
const buscado = ref('');
const lista = computed(() => {
  if (ano.value !== 2026) return [];
  const termo = buscado.value.trim().toLowerCase();
  return RELATORIOS_DAS_GESTORAS.filter((r) =>
    admin.value
      ? `${r.cnpj} ${r.cnpj.replace(/[^A-Za-z0-9]/g, '')} ${r.fantasia}`.toLowerCase().includes(termo)
      : r.cnpj === CNPJ_DA_GESTORA,
  );
});

const TOM: Record<StatusDoRelatorio, string> = {
  Enviado: 'sx-status--azul',
  'Em preenchimento': 'sx-status--amarelo',
  'Retificação em preenchimento': 'sx-status--amarelo',
  'Inativo devido a retificação de plano': '',
};
const acoesDo = (r: RelatorioDaGestora): AcaoDaLinha[] => [
  { id: 'ver', rotulo: 'Visualizar', icone: 'mdi-eye-outline' },
  ...(r.situacao ? [{ id: 'situacao', rotulo: 'Visualizar situação', icone: 'mdi-clipboard-search-outline' }] : []),
  { id: 'pdf', rotulo: 'Baixar PDF', icone: 'mdi-file-document-outline' },
];
const recado = ref('');
function escolher(r: RelatorioDaGestora, acao: string) {
  if (acao === 'situacao') void router.push(`/${sessao.perfil?.id}/relatorios/${r.id}/situacao`);
  else recado.value = acao === 'pdf' ? 'No protótipo o PDF não é gerado.' : 'Visualizar usa a tela que já existe no sistema e não faz parte deste protótipo.';
}
/** Não conforme entra primeiro: é o que pede atitude. */
const ordemDaLinha = (r: RelatorioDaGestora, i: number) => ({ '--ordem': (r.situacao === 'Não conforme' ? 1 : 2) + i * 0.2 });
</script>

<template>
  <GestoraShell secao-ativa="Relatórios" :explorador="false">
    <SxCabecalhoComAno v-model="ano" titulo="Relatórios" :anos="ANOS_DOS_RELATORIOS" faixa />

    <section class="sx-painel re-painel rg-entra" style="--ordem: 0.6" aria-label="Relatórios">
      <form v-if="admin" class="re-busca" role="search" @submit.prevent="buscado = busca">
        <label class="sx-campo">
          <input v-model="busca" type="text" autocomplete="off" placeholder=" " />
          <span class="sx-campo__rotulo">CNPJ ou Nome Fantasia</span>
        </label>
        <button type="submit" class="sx-botao sx-botao--cheio">
          <v-icon icon="mdi-magnify" size="18" aria-hidden="true" />Buscar Relatórios por Entidades
        </button>
      </form>

      <div class="sx-rolagem">
        <table class="sx-tabela re-tabela">
          <caption class="sx-oculto">Relatórios de {{ ano }}</caption>
          <thead>
            <tr>
              <th v-if="admin" scope="col" class="sx-esq">CNPJ</th>
              <th v-if="admin" scope="col" class="sx-esq">Nome Fantasia</th>
              <th scope="col" class="sx-esq">Nome</th>
              <th scope="col">Vigência</th>
              <th scope="col">Status</th>
              <th scope="col">Situação do Relatório</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody :key="`${ano}${buscado}`">
            <tr v-if="!lista.length" class="rg-aparece"><td :colspan="admin ? 7 : 5" class="sx-tabela__vazia">Não há dados a serem exibidos</td></tr>
            <tr v-for="(r, i) in lista" :key="r.id" class="rg-entra" :style="ordemDaLinha(r, i)">
              <td v-if="admin" class="sx-esq sx-chave">{{ r.cnpj }}</td>
              <td v-if="admin" class="sx-esq">{{ r.fantasia }}</td>
              <td class="sx-esq">{{ r.nome }}</td>
              <td>{{ r.vigencia }}</td>
              <td><span class="sx-status" :class="TOM[r.status]">{{ r.status }}</span></td>
              <td>
                <span v-if="r.situacao" class="sx-status rg-surge" :class="r.situacao === 'Conforme' ? 'sx-status--verde' : 'sx-status--vermelho'">{{ r.situacao }}</span>
                <template v-else>-</template>
              </td>
              <td><SxMenuAcoes :nome="`Ações de ${r.nome}${admin ? ', ' + r.fantasia : ''}`" :acoes="acoesDo(r)" @escolher="escolher(r, $event)" /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="recado" :key="recado" class="re-recado rg-aparece" role="status">{{ recado }}</p>
      <p class="sx-paginacao rg-entra" style="--ordem: 4">1 de 1 página</p>
    </section>
  </GestoraShell>
</template>

<style scoped>
.re-painel {
  padding: 8px 0 12px;
}

.re-busca {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 16px 20px 40px;
}

.re-busca .sx-campo {
  flex: 1 1 320px;
}

@media (max-width: 720px) {
  .re-busca {
    padding: 12px 12px 24px;
  }

  .re-busca .sx-campo,
  .re-busca .sx-botao {
    flex: 1 1 100%;
    min-width: 0;
    padding-inline: 0;
    letter-spacing: 0.02em;
  }
}

.re-tabela {
  border-top: none;
}

.re-recado {
  margin: 16px 20px 0;
  font-size: 13px;
  color: var(--rg-sis-texto-apoio);
}
</style>
