<script setup lang="ts">
/**
 * Notas Fiscais do Verificador de Resultados, "Listagem de Notas Fiscais".
 *
 * Base: a tela real da homologação (dossiê do Verificador 3.2: seis cards, filtro, tabela, ações em lote). Por cima,
 * as decisões do aviso de nota já cadastrada:
 *   04/12  demanda 1: selo abaixo da chave (o selo todo abre a janela) e linha rosada com a barra vermelha;
 *          demanda 2: campo "Nota já cadastrada" no filtro e faixa com a contagem ("Mostrar só essas");
 *          demanda 3: aviso dentro da janela Vincular;
 *   07/12  retorno da Sarah: o menu da nota vinculada troca "Desvincular do relatório" por "Ver relatório";
 *   08/12  janela Adicionar nota fiscal nova (duas colunas), com a chave repetida barrada no campo;
 *   15/12  ajustes da reunião de 14/12 com a Sarah: o aviso vira dica ao passar o mouse, o filtro diz "Por outro
 *          usuário (qualquer origem)", a linha aberta fica em vermelho e a janela de vínculo foi refeita.
 *
 * Ordem de entrada, para guiar o olho (styles/movimento.css, 6): o título e o aviso vermelho, as notas com aviso, os
 * totais, as outras notas e, por último, os filtros e os botões.
 *
 * Figma: `Recicla Goiás - Figma`, página 06 (6605:1169) e, dos ajustes de 15/12, seção 6776:3093.
 */
import { computed, nextTick, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import GestoraShell from '@/components/gestora/GestoraShell.vue';
import SxMenuAcoes, { type AcaoDaLinha } from '@/components/sistema/SxMenuAcoes.vue';
import SxNumero from '@/components/sistema/SxNumero.vue';
import JanelaAdicionarNotas, { type AnexoDaNota, type DadosDaNota, type NotaDaJanela } from '@/components/verificador/JanelaAdicionarNotas.vue';
import JanelaVincular from '@/components/verificador/JanelaVincular.vue';
import VxJanelaAviso from '@/components/verificador/VxJanelaAviso.vue';
import VxSelo from '@/components/verificador/VxSelo.vue';
import {
  MATERIAIS,
  PLANO_VINCULADO,
  SELO_DA_LISTAGEM,
  chaveEmGrupos,
  mensagemNaListagem,
  totalDaNota,
  type NotaDoVerificador,
  type StatusDaNota,
} from '@/data/mocks/verificador';
import { useVerificadorStore } from '@/stores/verificador';

const router = useRouter();
const store = useVerificadorStore();

/* ---------- cards ---------- */

const somaDe = (campo: keyof NotaDoVerificador['massas']) => store.notas.reduce((t, n) => t + n.massas[campo], 0);
const CARDS = computed(() => [
  { id: 'total', rotulo: 'Total de notas', valor: store.notas.length, casas: 0, unidade: 'notas fiscais', icone: 'mdi-receipt-text-outline' },
  { id: 'massa', rotulo: 'Massa total', valor: store.notas.reduce((t, n) => t + totalDaNota(n.massas), 0), casas: 2, unidade: 'toneladas', icone: 'mdi-sigma' },
  { id: 'papel', rotulo: 'Papel', valor: somaDe('papel'), casas: 2, unidade: 'toneladas', icone: 'mdi-newspaper-variant-outline' },
  { id: 'plastico', rotulo: 'Plástico', valor: somaDe('plastico'), casas: 2, unidade: 'toneladas', icone: 'mdi-recycle' },
  { id: 'metal', rotulo: 'Metal', valor: somaDe('metal'), casas: 2, unidade: 'toneladas', icone: 'mdi-cog-outline' },
  { id: 'vidro', rotulo: 'Vidro', valor: somaDe('vidro'), casas: 2, unidade: 'toneladas', icone: 'mdi-glass-fragile' },
]);

/* ---------- filtro ---------- */

type FiltroDeAviso = '' | 'com' | 'operador' | 'verificador';
const rascunho = ref({ chave: '', status: '' as StatusDaNota | '', vinculo: '' as '' | 'sim' | 'nao', aviso: '' as FiltroDeAviso });
const filtro = ref({ ...rascunho.value });

function filtrar() {
  filtro.value = { ...rascunho.value };
  pagina.value = 1;
}
function limparFiltros() {
  rascunho.value = { chave: '', status: '', vinculo: '', aviso: '' };
  filtrar();
}
function mostrarSoEssas() {
  rascunho.value.aviso = 'com';
  filtrar();
}
function mostrarTodas() {
  rascunho.value.aviso = '';
  filtrar();
}

const passaNoAviso = (n: NotaDoVerificador, f: FiltroDeAviso) => {
  if (!f) return true;
  if (!n.aviso) return false;
  if (f === 'com') return true;
  if (f === 'operador') return n.aviso === 'operador' || n.aviso === 'ambos';
  return n.aviso === 'verificador' || n.aviso === 'ambos';
};

const filtradas = computed(() => {
  const f = filtro.value;
  const chave = f.chave.replace(/\D/g, '');
  return store.notas.filter(
    (n) =>
      (!chave || n.chave.includes(chave)) &&
      (!f.status || n.status === f.status) &&
      (!f.vinculo || (f.vinculo === 'sim') === !!n.relatorioId) &&
      passaNoAviso(n, f.aviso),
  );
});

/* ---------- paginação ---------- */

const porPagina = ref(10);
const pagina = ref(1);
const totalDePaginas = computed(() => Math.max(1, Math.ceil(filtradas.value.length / porPagina.value)));
const visiveis = computed(() => filtradas.value.slice((pagina.value - 1) * porPagina.value, pagina.value * porPagina.value));
/** Muda quando o recorte da lista muda (filtro, página, nota que entra ou sai): a tabela troca o bloco com passagem. */
const chaveDaLista = computed(() => visiveis.value.map((n) => n.id).join('|'));
watch([porPagina, () => filtradas.value.length], () => {
  if (pagina.value > totalDePaginas.value) pagina.value = totalDePaginas.value;
});

/* ---------- faixa com a contagem (demanda 2) ---------- */

const comAvisoNaListagem = computed(() => store.notas.filter((n) => n.aviso));
const paginasComAviso = computed(() => {
  const paginas = new Set<number>();
  store.notas.forEach((n, i) => n.aviso && paginas.add(Math.floor(i / porPagina.value)));
  return paginas.size;
});
const paginasDaListagem = computed(() => Math.max(1, Math.ceil(store.notas.length / porPagina.value)));
const ONDE_DO_FILTRO: Record<Exclude<FiltroDeAviso, ''>, string> = {
  com: 'em outro verificador ou no operador',
  operador: 'no operador',
  verificador: 'em outro verificador',
};
const faixa = computed(() => {
  const total = comAvisoNaListagem.value.length;
  if (!total) return null;
  const f = filtro.value.aviso;
  if (f) {
    const n = filtradas.value.length;
    const outras = store.notas.length - n;
    return {
      filtrada: true,
      forte:
        n === 1
          ? `Mostrando só a nota já cadastrada ${ONDE_DO_FILTRO[f]}.`
          : `Mostrando só as ${n} notas já cadastradas ${ONDE_DO_FILTRO[f]}.`,
      resto: outras === 1 ? 'A outra nota continua na listagem.' : `As outras ${outras} notas continuam na listagem.`,
    };
  }
  const p = paginasComAviso.value;
  const P = paginasDaListagem.value;
  return {
    filtrada: false,
    forte:
      total === 1
        ? '1 nota desta listagem já está cadastrada em outro verificador ou no operador.'
        : `${total} notas desta listagem já estão cadastradas em outro verificador ou no operador.`,
    resto: P === 1 ? '' : total === 1 ? `Ela está na página ${Math.floor(store.notas.findIndex((n) => n.aviso) / porPagina.value) + 1} de ${P}.` : `Elas estão em ${p} das ${P} páginas.`,
  };
});

/* ---------- seleção e linhas ---------- */

const selecionadas = ref<string[]>([]);
const expandidas = ref<string[]>([]);
const notasSelecionadas = computed(() => store.notas.filter((n) => selecionadas.value.includes(n.id)));
const selecionaveisDaPagina = computed(() => visiveis.value.filter((n) => !n.relatorioId));
const paginaToda = computed(
  () => selecionaveisDaPagina.value.length > 0 && selecionaveisDaPagina.value.every((n) => selecionadas.value.includes(n.id)),
);
function alternarPagina() {
  const ids = selecionaveisDaPagina.value.map((n) => n.id);
  selecionadas.value = paginaToda.value
    ? selecionadas.value.filter((id) => !ids.includes(id))
    : [...new Set([...selecionadas.value, ...ids])];
}
function alternarExpandida(id: string) {
  expandidas.value = expandidas.value.includes(id) ? expandidas.value.filter((x) => x !== id) : [...expandidas.value, id];
}

const TOM_DO_STATUS: Record<StatusDaNota, string> = {
  Aprovado: 'verde',
  Inconsistente: 'cinza',
  Enviado: 'amarelo',
  'Em análise': 'azul',
};

/* ---------- menu de ações da nota ---------- */

const acoesDa = (n: NotaDoVerificador): AcaoDaLinha[] => {
  const lista: AcaoDaLinha[] = [];
  if (n.status === 'Inconsistente') lista.push({ id: 'motivo', rotulo: 'Visualizar motivo(s)', icone: 'mdi-magnify' });
  // retorno da Sarah, 07/12: no lugar de "Desvincular do relatório", só na nota vinculada
  if (n.relatorioId) lista.push({ id: 'relatorio', rotulo: 'Ver relatório', icone: 'mdi-file-document-outline' });
  return lista;
};
function escolher(n: NotaDoVerificador, acao: string) {
  if (acao === 'motivo') motivoDe.value = n;
  else void router.push(`/verificador/relatorios/${n.relatorioId}`);
}

/* ---------- janelas ---------- */

const motivoDe = ref<NotaDoVerificador | null>(null);
const vinculando = ref(false);
const excluindo = ref(false);
const adicionando = ref(false);

const aviso = ref('');
function anunciar(texto: string) {
  aviso.value = '';
  void nextTick(() => (aviso.value = texto));
  window.setTimeout(() => {
    if (aviso.value === texto) aviso.value = '';
  }, 6000);
}

/** Na janela de vínculo, a nota retirada também sai da seleção da listagem. */
function tirarDaSelecao(id: string) {
  selecionadas.value = selecionadas.value.filter((x) => x !== id);
}

function vincular(relatorioId: string) {
  const n = selecionadas.value.length;
  store.vincular(selecionadas.value, relatorioId);
  selecionadas.value = [];
  vinculando.value = false;
  anunciar(n === 1 ? 'Nota vinculada ao relatório.' : `${n} notas vinculadas ao relatório.`);
}

function excluirSelecionadas() {
  const n = selecionadas.value.length;
  store.excluir(selecionadas.value);
  selecionadas.value = [];
  excluindo.value = false;
  anunciar(n === 1 ? 'Nota excluída.' : `${n} notas excluídas.`);
}

/* ---------- janela Adicionar notas fiscais (08/12) ---------- */

/** As notas que entraram nesta abertura da janela: cada uma já está salva na listagem. */
const idsDaJanela = ref<string[]>([]);
const anexo = (nome: string | null): AnexoDaNota | null => (nome ? { nome } : null);
const notasDaJanela = computed<NotaDaJanela[]>(() =>
  idsDaJanela.value
    .map((id) => store.notas.find((n) => n.id === id))
    .filter((n): n is NotaDoVerificador => !!n)
    .map((n) => ({ id: n.id, chave: n.chave, massas: n.massas, cdf: anexo(n.cdf), mtr: anexo(n.mtr), aviso: n.aviso })),
);

function abrirAdicionar() {
  idsDaJanela.value = [];
  adicionando.value = true;
}
function adicionarNota(dados: DadosDaNota) {
  const nota = store.adicionar({ chave: dados.chave, massas: dados.massas, cdf: dados.cdf?.nome ?? null, mtr: dados.mtr?.nome ?? null });
  idsDaJanela.value.unshift(nota.id);
}
function salvarNota(id: string, dados: DadosDaNota) {
  store.editar(id, { chave: dados.chave, massas: dados.massas, cdf: dados.cdf?.nome ?? null, mtr: dados.mtr?.nome ?? null });
}
function excluirNota(id: string) {
  store.excluir([id]);
  idsDaJanela.value = idsDaJanela.value.filter((x) => x !== id);
}
/** A ordem em que a linha entra: as com aviso primeiro, e dentro de cada grupo de cima para baixo. */
const ordemDaLinha = (n: NotaDoVerificador, i: number) => ({ '--ordem': (n.aviso ? 1.5 : 4) + Math.min(i, 9) * 0.25 });

let anexos = 0;
/** No protótipo não há arquivo de verdade: o Anexar anexa um PDF de exemplo. */
const anexoDeExemplo = async (tipo: 'cdf' | 'mtr'): Promise<AnexoDaNota> => ({
  nome: `${tipo}-${String(63 + anexos++).padStart(4, '0')}.pdf`,
});
function fecharAdicionar() {
  const n = idsDaJanela.value.length;
  adicionando.value = false;
  if (n) {
    pagina.value = 1;
    anunciar(n === 1 ? '1 nota adicionada à listagem.' : `${n} notas adicionadas à listagem.`);
  }
}
</script>

<template>
  <GestoraShell secao-ativa="Notas Fiscais" :explorador="false">
    <h1 class="sx-titulo rg-entra" style="--ordem: 0">Listagem de Notas Fiscais</h1>

    <ul class="sx-cards rg-entra" style="--ordem: 2" aria-label="Totais das notas fiscais">
      <li v-for="c in CARDS" :key="c.id" class="sx-card" :class="`sx-card--${c.id}`">
        <span class="sx-card__rotulo">{{ c.rotulo }}</span>
        <SxNumero class="sx-card__valor" :valor="c.valor" :casas="c.casas" />
        <span class="sx-card__unidade">{{ c.unidade }}</span>
        <v-icon :icon="c.icone" size="32" class="sx-card__icone" aria-hidden="true" />
      </li>
    </ul>

    <section class="sx-painel rg-sem-entrada" aria-label="Notas fiscais">
      <form class="sx-filtro rg-entra" style="--ordem: 5" aria-label="Filtrar notas" @submit.prevent="filtrar">
        <p class="sx-filtro__titulo">Filtrar por:</p>
        <div class="sx-filtro__campos">
          <label class="sx-campo vx-campo-chave">
            <input v-model="rascunho.chave" type="text" inputmode="numeric" autocomplete="off" placeholder=" " />
            <span class="sx-campo__rotulo">Chave de Acesso</span>
          </label>
          <label class="sx-campo">
            <select v-model="rascunho.status">
              <option value="">Todos</option>
              <option>Aprovado</option>
              <option>Inconsistente</option>
              <option>Enviado</option>
              <option>Em análise</option>
            </select>
            <span class="sx-campo__rotulo">Status</span>
          </label>
          <label class="sx-campo">
            <select v-model="rascunho.vinculo">
              <option value="">Todos</option>
              <option value="sim">Vinculado</option>
              <option value="nao">Não vinculado</option>
            </select>
            <span class="sx-campo__rotulo">Vínculo</span>
          </label>
          <label class="sx-campo vx-campo-aviso">
            <select v-model="rascunho.aviso">
              <option value="">Todas</option>
              <option value="com">Por outro usuário (qualquer origem)</option>
              <option value="verificador">Em outro verificador</option>
              <option value="operador">No operador</option>
            </select>
            <span class="sx-campo__rotulo">Nota já cadastrada</span>
          </label>
          <div class="sx-filtro__botoes">
            <button type="submit" class="sx-botao sx-botao--cheio"><v-icon icon="mdi-magnify" size="18" aria-hidden="true" />Filtrar</button>
            <button type="button" class="sx-botao sx-botao--contorno" @click="limparFiltros">Limpar Filtros</button>
          </div>
        </div>
      </form>

      <div v-if="faixa" class="vx-faixa rg-entra" style="--ordem: 1" role="status">
        <span class="vx-faixa__barra rg-barra" style="--ordem: 1" aria-hidden="true" />
        <v-icon icon="mdi-alert-outline" size="24" class="vx-faixa__icone" aria-hidden="true" />
        <p class="vx-faixa__texto"><strong>{{ faixa.forte }}</strong> {{ faixa.resto }}</p>
        <button v-if="faixa.filtrada" type="button" class="vx-faixa__botao" @click="mostrarTodas">
          <v-icon icon="mdi-close" size="18" aria-hidden="true" />Mostrar todas
        </button>
        <button v-else type="button" class="vx-faixa__botao" @click="mostrarSoEssas">
          <v-icon icon="mdi-filter-variant" size="18" aria-hidden="true" />Mostrar só essas
        </button>
      </div>

      <div class="sx-rolagem">
        <table class="sx-tabela vx-tabela">
          <caption class="sx-oculto">Notas fiscais, página {{ pagina }} de {{ totalDePaginas }}</caption>
          <thead class="rg-entra" style="--ordem: 1">
            <tr>
              <th scope="col" class="vx-tabela__marca">
                <input
                  type="checkbox"
                  :checked="paginaToda"
                  :disabled="!selecionaveisDaPagina.length"
                  aria-label="Selecionar as notas sem vínculo desta página"
                  @change="alternarPagina"
                />
              </th>
              <th scope="col" class="sx-esq">Chave de acesso</th>
              <th scope="col">Status</th>
              <th scope="col">Vínculo</th>
              <th scope="col">Documentos</th>
              <th scope="col">Ações</th>
              <th scope="col"><span class="sx-oculto">Detalhes</span></th>
            </tr>
          </thead>
          <!-- trocar de filtro ou de página refaz o bloco: as notas novas entram com a mesma ordem, as com aviso antes -->
          <tbody :key="chaveDaLista">
            <tr v-if="!visiveis.length" class="rg-aparece">
              <td colspan="7" class="sx-tabela__vazia">Nenhuma nota encontrada com esses filtros.</td>
            </tr>
            <template v-for="(n, i) in visiveis" :key="n.id">
              <tr class="rg-entra" :class="{ 'vx-linha--aviso': n.aviso }" :style="ordemDaLinha(n, i)">
                <td class="vx-tabela__marca">
                  <span v-if="n.aviso" class="vx-linha__barra rg-barra" aria-hidden="true" />
                  <input
                    v-model="selecionadas"
                    type="checkbox"
                    :value="n.id"
                    :disabled="!!n.relatorioId"
                    :title="n.relatorioId ? 'Nota vinculada a um relatório' : undefined"
                    :aria-label="`Selecionar a nota ${chaveEmGrupos(n.chave)}`"
                  />
                </td>
                <td class="sx-esq">
                  <span class="sx-chave">{{ chaveEmGrupos(n.chave) }}</span>
                  <VxSelo v-if="n.aviso" class="vx-linha__selo rg-surge" :texto="SELO_DA_LISTAGEM[n.aviso]" :mensagem="mensagemNaListagem(n.aviso)" />
                </td>
                <td><span class="sx-status" :class="`sx-status--${TOM_DO_STATUS[n.status]}`">{{ n.status }}</span></td>
                <td class="vx-tabela__vinculo">{{ n.relatorioId ?? '-' }}</td>
                <td>
                  <span v-if="n.cdf || n.mtr" class="vx-docs">
                    <v-icon v-if="n.cdf" icon="mdi-file-certificate-outline" size="20" :title="`CDF: ${n.cdf}`" :aria-label="`CDF: ${n.cdf}`" />
                    <v-icon v-if="n.mtr" icon="mdi-truck-outline" size="20" :title="`MTR: ${n.mtr}`" :aria-label="`MTR: ${n.mtr}`" />
                  </span>
                  <template v-else>-</template>
                </td>
                <td>
                  <SxMenuAcoes
                    v-if="acoesDa(n).length"
                    :nome="`Ações da nota ${chaveEmGrupos(n.chave)}`"
                    :acoes="acoesDa(n)"
                    @escolher="escolher(n, $event)"
                  />
                  <template v-else>-</template>
                </td>
                <td>
                  <button
                    type="button"
                    class="sx-redondo vx-expandir"
                    :aria-expanded="expandidas.includes(n.id)"
                    :aria-label="`Massas da nota ${chaveEmGrupos(n.chave)}`"
                    @click="alternarExpandida(n.id)"
                  >
                    <v-icon icon="mdi-chevron-down" size="22" aria-hidden="true" />
                  </button>
                </td>
              </tr>
              <!-- aberta, a linha continua sendo a mesma nota: a cor e a barra do aviso seguem até o fim (15/12) -->
              <tr v-if="expandidas.includes(n.id)" class="vx-detalhe" :class="{ 'vx-linha--aviso': n.aviso }">
                <td colspan="7" class="sx-esq">
                  <span v-if="n.aviso" class="vx-linha__barra rg-barra" aria-hidden="true" />
                  <div class="vx-detalhe__abre">
                    <dl class="vx-detalhe__pares">
                      <div v-for="(mat, m) in MATERIAIS" :key="mat.id" class="rg-surge" :style="{ '--ordem': m * 0.4 - 1.5 }">
                        <dt>{{ mat.rotulo }}:</dt>
                        <dd>{{ n.massas[mat.id] }}</dd>
                      </div>
                      <div class="rg-surge" style="--ordem: 0.5">
                        <dt>Documentos:</dt>
                        <dd>{{ [n.cdf, n.mtr].filter(Boolean).join(', ') || '-' }}</dd>
                      </div>
                    </dl>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <div class="sx-paginacao rg-entra" style="--ordem: 6">
        <label>
          Linhas por página
          <select v-model.number="porPagina">
            <option :value="10">10</option>
            <option :value="25">25</option>
            <option :value="50">50</option>
          </select>
        </label>
        <span>{{ pagina }} de {{ totalDePaginas }} {{ totalDePaginas === 1 ? 'página' : 'páginas' }}</span>
        <span class="sx-paginacao__setas">
          <button type="button" class="sx-redondo" :disabled="pagina === 1" aria-label="Página anterior" @click="pagina--">
            <v-icon icon="mdi-chevron-left" size="22" aria-hidden="true" />
          </button>
          <button type="button" class="sx-redondo" :disabled="pagina === totalDePaginas" aria-label="Próxima página" @click="pagina++">
            <v-icon icon="mdi-chevron-right" size="22" aria-hidden="true" />
          </button>
        </span>
      </div>

      <div class="vx-lote rg-entra" style="--ordem: 6">
        <button type="button" class="sx-botao sx-botao--cheio" :disabled="!selecionadas.length" @click="vinculando = true">
          Vincular Notas Selecionadas
        </button>
        <button type="button" class="sx-botao sx-botao--perigo" :disabled="!selecionadas.length" @click="excluindo = true">
          Excluir Notas Selecionadas
        </button>
        <button type="button" class="sx-botao sx-botao--contorno" @click="abrirAdicionar">
          <v-icon icon="mdi-plus" size="18" aria-hidden="true" />Cadastrar Nota
        </button>
        <span v-if="selecionadas.length" :key="selecionadas.length" class="vx-lote__contagem rg-aparece">
          {{ selecionadas.length }} {{ selecionadas.length === 1 ? 'nota selecionada' : 'notas selecionadas' }}
        </span>
      </div>
    </section>

    <p class="sx-oculto" role="status" aria-live="polite">{{ aviso }}</p>
    <Transition name="vx-recado">
      <p v-if="aviso" class="vx-recado rg-sem-entrada" aria-hidden="true">
        <v-icon icon="mdi-check-circle" size="18" />{{ aviso }}
      </p>
    </Transition>

    <Transition name="rg-janela">
      <VxJanelaAviso v-if="motivoDe" titulo="Nota fiscal inconsistente" @fechar="motivoDe = null">
        <p>A NF não atendeu aos critérios de validação. Verifique o motivo abaixo antes de tentar novamente.</p>
        <p class="vx-chave-na-janela">{{ chaveEmGrupos(motivoDe.chave) }}</p>
        <p><strong>Motivo:</strong> {{ motivoDe.motivo ?? 'Rejeição: Erro não catalogado' }}</p>
      </VxJanelaAviso>
    </Transition>

    <Transition name="rg-janela">
      <VxJanelaAviso v-if="excluindo" titulo="Excluir notas selecionadas" @fechar="excluindo = false">
        <p>
          {{ selecionadas.length === 1 ? 'A nota selecionada sai' : `As ${selecionadas.length} notas selecionadas saem` }}
          da listagem. Não dá para desfazer.
        </p>
        <template #acoes>
          <button type="button" class="sx-botao sx-botao--contorno" @click="excluindo = false">Cancelar</button>
          <button type="button" class="sx-botao sx-botao--perigo-cheio" @click="excluirSelecionadas">Excluir</button>
        </template>
      </VxJanelaAviso>
    </Transition>

    <Transition name="rg-janela">
      <JanelaVincular
        v-if="vinculando"
        :notas="notasSelecionadas"
        @fechar="vinculando = false"
        @retirar="tirarDaSelecao"
        @vincular="vincular"
      />
    </Transition>

    <Transition name="rg-janela">
      <JanelaAdicionarNotas
        v-if="adicionando"
        :plano="PLANO_VINCULADO"
        :notas="notasDaJanela"
        :conferir-chave="store.situacaoDaChave"
        :adicionar="adicionarNota"
        :salvar="salvarNota"
        :excluir="excluirNota"
        :escolher-arquivo="anexoDeExemplo"
        @concluir="fecharAdicionar"
        @fechar="fecharAdicionar"
      />
    </Transition>
  </GestoraShell>
</template>

<style scoped>
@media (min-width: 721px) {
  .vx-campo-chave {
    flex: 1.35 1 240px;
  }

  .vx-campo-aviso {
    flex: 1.6 1 300px;
  }
}

/* ---------- faixa ---------- */

.vx-faixa {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 60px;
  margin: 0 0 8px;
  padding: 12px 16px 12px 20px;
  overflow: hidden;
  border-radius: 6px;
  background: var(--rg-color-feedback-danger-soft);
}

.vx-faixa__barra {
  position: absolute;
  inset: 0 auto 0 0;
  width: 4px;
  background: var(--rg-color-feedback-danger);
}

.vx-faixa__icone {
  flex: none;
  color: var(--rg-color-feedback-danger);
}

.vx-faixa__texto {
  flex: 1;
  margin: 0;
  font-size: 15px;
  line-height: 22px;
  color: #7f1d1d;
}

.vx-faixa__texto strong {
  font-weight: 700;
}

.vx-faixa .vx-faixa__botao {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 16px;
  border: 1px solid var(--rg-primitive-red-700);
  border-radius: 4px;
  background: none;
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  color: var(--rg-primitive-red-700);
  cursor: pointer;
}

.vx-faixa .vx-faixa__botao:hover {
  background: var(--rg-primitive-red-100);
}

.vx-faixa__botao:focus-visible {
  outline: 2px solid var(--rg-primitive-red-600);
  outline-offset: 2px;
}

/* ---------- linhas ---------- */

.vx-tabela__marca {
  position: relative;
  width: 56px;
}

.vx-tabela .vx-tabela__marca {
  padding: 8px;
}

.vx-linha--aviso td {
  background: var(--rg-color-feedback-danger-soft);
}

.vx-tabela tr.vx-linha--aviso:not(.vx-detalhe) td {
  height: 72px;
}

.vx-linha__barra {
  position: absolute;
  inset: 0 auto -1px 0;
  width: 4px;
  background: var(--rg-color-feedback-danger);
}

.vx-linha__selo {
  display: flex;
  margin-top: 6px;
}

.vx-tabela__vinculo {
  font-variant-numeric: tabular-nums;
}

.vx-docs {
  display: inline-flex;
  gap: 8px;
  color: var(--rg-sis-texto-cabecalho);
}

.vx-expandir .v-icon {
  transition: transform var(--rg-motion-duration-base) var(--rg-motion-ease-standard);
}

.vx-expandir[aria-expanded='true'] .v-icon {
  transform: rotate(180deg);
}

/* ---------- linha aberta ---------- */

.vx-tabela .vx-detalhe td {
  position: relative;
  height: auto;
  padding: 0;
}

.vx-detalhe__abre {
  display: grid;
  animation: vx-abrir var(--rg-motion-duration-slow) var(--rg-motion-ease-emphasized);
}

@keyframes vx-abrir {
  from {
    grid-template-rows: 0fr;
    opacity: 0;
  }
  to {
    grid-template-rows: 1fr;
  }
}

.vx-detalhe__pares {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  min-height: 0;
  margin: 0;
  overflow: hidden;
  padding: 12px 16px 12px 20px;
}

.vx-detalhe__pares div {
  display: inline-flex;
  gap: 4px;
}

.vx-detalhe__pares dt {
  font-weight: 700;
}

.vx-detalhe__pares dd {
  margin: 0;
}

/* ---------- lote, recado e janelas ---------- */

.vx-lote {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
  padding: 16px 16px 4px;
}

.vx-lote__contagem {
  font-size: 14px;
  color: var(--rg-sis-texto-apoio);
}

.vx-recado {
  position: fixed;
  bottom: var(--rg-space-8);
  left: 50%;
  z-index: 30;
  display: inline-flex;
  align-items: center;
  gap: var(--rg-space-2);
  margin: 0;
  padding: var(--rg-space-3) var(--rg-space-5);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-inverse);
  box-shadow: 0 12px 24px rgb(15 23 42 / 0.25);
  font-size: 14px;
  color: var(--rg-color-text-on-inverse);
  transform: translateX(-50%);
}

.vx-recado .v-icon {
  color: var(--rg-primitive-brand-300);
}

.vx-recado-enter-active,
.vx-recado-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.vx-recado-enter-from,
.vx-recado-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}

.vx-chave-na-janela {
  font-weight: var(--rg-font-weight-semibold);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 720px) {
  .vx-faixa {
    flex-wrap: wrap;
  }

  .vx-faixa__texto {
    flex-basis: calc(100% - 40px);
  }

  .vx-faixa__botao {
    width: 100%;
    justify-content: center;
  }

  .vx-lote > .sx-botao {
    width: 100%;
  }
}
</style>
