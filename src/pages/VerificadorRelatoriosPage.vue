<script setup lang="ts">
/**
 * Relatórios do Verificador de Resultados, "Listagem de Relatórios", igual ao sistema (homologação, 04/12; réplica do
 * Figma 6609:355; vídeo da reunião de 14/12).
 *
 * O menu de ações muda com a situação, como no sistema: relatório em preenchimento tem Editar (que abre Incluir
 * Relatório) e Visualizar; enviado tem Visualizar e Baixar pdf. Visualizar abre o Resumo do Relatório.
 *
 * Ordem de entrada: o título, os relatórios ainda não finalizados (o trabalho que falta) e depois os outros.
 */
import { computed, nextTick, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import GestoraShell from '@/components/gestora/GestoraShell.vue';
import SxMenuAcoes, { type AcaoDaLinha } from '@/components/sistema/SxMenuAcoes.vue';
import type { RelatorioDoVerificador } from '@/data/mocks/verificador';
import { useVerificadorStore } from '@/stores/verificador';

const store = useVerificadorStore();
const router = useRouter();
const route = useRoute();

const ANOS = [2027, 2026, 2025, 2024, 2023];
const ano = ref(2026);
const busca = ref('');
const buscado = ref('');

const lista = computed(() =>
  ano.value !== 2026
    ? []
    : store.relatorios.filter((r) =>
        `${r.id} ${r.titulo} ${r.gestora.nomeFantasia}`.toLowerCase().includes(buscado.value.trim().toLowerCase()),
      ),
);

const acoesDo = (r: RelatorioDoVerificador): AcaoDaLinha[] =>
  r.enviado
    ? [
        { id: 'ver', rotulo: 'Visualizar', icone: 'mdi-eye-outline' },
        { id: 'pdf', rotulo: 'Baixar pdf', icone: 'mdi-file-document-outline' },
      ]
    : [
        { id: 'editar', rotulo: 'Editar', icone: 'mdi-pencil' },
        { id: 'ver', rotulo: 'Visualizar', icone: 'mdi-eye-outline' },
      ];

const aviso = ref('');
let some: number | undefined;
function anunciar(texto: string) {
  aviso.value = '';
  void nextTick(() => (aviso.value = texto));
  window.clearTimeout(some);
  some = window.setTimeout(() => (aviso.value = ''), 5000);
}
function escolher(r: RelatorioDoVerificador, acao: string) {
  if (acao === 'editar') void router.push(`/verificador/relatorios/${r.id}/editar`);
  else if (acao === 'ver') void router.push(`/verificador/relatorios/${r.id}`);
  else anunciar('No protótipo o PDF não é gerado.');
}

onMounted(() => {
  const gestora = route.query.finalizado;
  if (typeof gestora !== 'string') return;
  anunciar(`Relatório finalizado. ${gestora} foi avisada.`);
  void router.replace({ path: route.path });
});

const ordemDaLinha = (r: RelatorioDoVerificador, i: number) => ({
  '--ordem': (r.statusVerificador === 'Não finalizado' ? 1 : 2.5) + i * 0.3,
});
</script>

<template>
  <GestoraShell secao-ativa="Relatórios" :explorador="false">
    <header class="sx-cabecalho rg-entra" style="--ordem: 0">
      <h1 class="sx-titulo">Listagem de Relatórios</h1>
      <div class="sx-anos">
        <span id="vr-ano" class="sx-anos__rotulo">Ano de execução</span>
        <div class="sx-anos__trilho" role="group" aria-labelledby="vr-ano">
          <button v-for="a in ANOS" :key="a" type="button" :aria-pressed="ano === a" @click="ano = a">{{ a }}</button>
        </div>
      </div>
    </header>

    <p class="sx-faixa-ano rg-entra" style="--ordem: 3">
      <span>Ano de execução: <strong>{{ ano }}</strong> <small>recuperação das embalagens</small></span>
      <span>Ano base: <strong>{{ ano - 1 }}</strong> <small>embalagens colocadas no mercado</small></span>
    </p>

    <section class="sx-painel rg-entra" style="--ordem: 0.6" aria-label="Relatórios">
      <form class="vr-busca" role="search" @submit.prevent="buscado = busca">
        <label class="sx-campo">
          <input v-model="busca" type="text" autocomplete="off" placeholder=" " />
          <span class="sx-campo__rotulo">Descrição</span>
        </label>
        <button type="submit" class="sx-botao sx-botao--contorno"><v-icon icon="mdi-magnify" size="18" aria-hidden="true" />Buscar Relatório</button>
      </form>

      <div class="sx-rolagem">
        <table class="sx-tabela vr-tabela">
          <caption class="sx-oculto">Relatórios de {{ ano }}</caption>
          <thead>
            <tr>
              <th scope="col" class="sx-esq">Id Relatório</th>
              <th scope="col">Entidade Gestora</th>
              <th scope="col">Vigência</th>
              <th scope="col">Status(Entidade Gestora)</th>
              <th scope="col">Status(Verificador de Resultados)</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <tbody :key="`${ano}${buscado}`">
            <tr v-if="!lista.length" class="rg-aparece">
              <td colspan="6" class="sx-tabela__vazia">Não há dados a serem exibidos</td>
            </tr>
            <tr v-for="(r, i) in lista" :key="r.id" class="rg-entra" :style="ordemDaLinha(r, i)">
              <td class="sx-esq sx-chave">{{ r.id }}</td>
              <td>{{ r.gestora.nomeFantasia }}</td>
              <td>{{ r.vigencia }}</td>
              <td>
                <span class="sx-status rg-surge" :class="r.enviado ? 'sx-status--azul' : 'sx-status--amarelo'">{{ r.enviado ? 'Enviado' : 'Em preenchimento' }}</span>
              </td>
              <td>
                <span class="sx-status rg-surge" :class="r.statusVerificador === 'Finalizado' ? 'sx-status--verde' : 'sx-status--vermelho'">{{ r.statusVerificador }}</span>
              </td>
              <td>
                <SxMenuAcoes :nome="`Ações do relatório de ${r.gestora.nomeFantasia}`" :acoes="acoesDo(r)" @escolher="escolher(r, $event)" />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <p class="sx-oculto" role="status" aria-live="polite">{{ aviso }}</p>
    <Transition name="rg-troca">
      <p v-if="aviso" class="vr-recado rg-sem-entrada" aria-hidden="true"><v-icon icon="mdi-check-circle" size="18" />{{ aviso }}</p>
    </Transition>
  </GestoraShell>
</template>

<style scoped>
.vr-busca {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 12px 20px;
}

.vr-busca .sx-campo {
  flex: 1 1 320px;
}

.vr-tabela {
  border-top: none;
}

.vr-recado {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 30;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 12px 20px;
  border: 1px solid var(--rg-sis-ano-borda);
  border-radius: 10px;
  background: var(--rg-sis-ano-fundo);
  box-shadow: 0 12px 24px rgb(15 23 42 / 0.14);
  font-size: 14px;
  color: var(--rg-sis-ano);
}

@media (max-width: 720px) {
  .vr-recado {
    right: 12px;
    left: 68px;
  }
}
</style>
