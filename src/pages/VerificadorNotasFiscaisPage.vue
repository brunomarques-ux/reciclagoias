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
 *   08/12  janela Adicionar nota fiscal nova (duas colunas), com a chave repetida barrada no campo. Na revisão da
 *          noite, a Sarah preferiu o texto de 04/12 na janela do aviso ("exclua ou desvincule do relatório"), que já diz
 *          o que fazer para evitar a colidência; a troca por "use Ver relatório" foi desfeita.
 *
 * Figma: `Recicla Goiás - Figma`, página `06 · Telas · Verificador de Resultados` (6605:1169).
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import GestoraShell from '@/components/gestora/GestoraShell.vue';
import JanelaAdicionarNotas, { type AnexoDaNota, type DadosDaNota, type NotaDaJanela } from '@/components/verificador/JanelaAdicionarNotas.vue';
import JanelaVincular from '@/components/verificador/JanelaVincular.vue';
import VxJanelaAviso from '@/components/verificador/VxJanelaAviso.vue';
import VxSelo from '@/components/verificador/VxSelo.vue';
import {
  MATERIAIS,
  ORIGEM_NA_JANELA,
  PLANO_VINCULADO,
  SELO_DA_LISTAGEM,
  chaveEmGrupos,
  totalDaNota,
  type NotaDoVerificador,
  type StatusDaNota,
} from '@/data/mocks/verificador';
import { useVerificadorStore } from '@/stores/verificador';

const router = useRouter();
const store = useVerificadorStore();

/* ---------- cards ---------- */

const numero = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const somaDe = (campo: keyof NotaDoVerificador['massas']) => store.notas.reduce((t, n) => t + n.massas[campo], 0);
const CARDS = computed(() => [
  { id: 'total', rotulo: 'Total de notas', valor: String(store.notas.length), unidade: 'notas fiscais', icone: 'mdi-receipt-text-outline' },
  { id: 'massa', rotulo: 'Massa total', valor: numero(store.notas.reduce((t, n) => t + totalDaNota(n.massas), 0)), unidade: 'toneladas', icone: 'mdi-sigma' },
  { id: 'papel', rotulo: 'Papel', valor: numero(somaDe('papel')), unidade: 'toneladas', icone: 'mdi-newspaper-variant-outline' },
  { id: 'plastico', rotulo: 'Plástico', valor: numero(somaDe('plastico')), unidade: 'toneladas', icone: 'mdi-recycle' },
  { id: 'metal', rotulo: 'Metal', valor: numero(somaDe('metal')), unidade: 'toneladas', icone: 'mdi-cog-outline' },
  { id: 'vidro', rotulo: 'Vidro', valor: numero(somaDe('vidro')), unidade: 'toneladas', icone: 'mdi-glass-wine' },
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
  Aprovado: 'aprovado',
  Inconsistente: 'inconsistente',
  Enviado: 'enviado',
  'Em análise': 'analise',
};

/* ---------- menu de ações da nota ---------- */

const menuAberto = ref<string | null>(null);
const acoesDa = (n: NotaDoVerificador) => {
  const lista: { id: 'motivo' | 'relatorio'; rotulo: string; icone: string }[] = [];
  if (n.status === 'Inconsistente') lista.push({ id: 'motivo', rotulo: 'Visualizar motivo(s)', icone: 'mdi-magnify' });
  // retorno da Sarah, 07/12: no lugar de "Desvincular do relatório", só na nota vinculada
  if (n.relatorioId) lista.push({ id: 'relatorio', rotulo: 'Ver relatório', icone: 'mdi-file-document-outline' });
  return lista;
};
function abrirMenu(id: string) {
  menuAberto.value = menuAberto.value === id ? null : id;
  if (menuAberto.value) void nextTick(() => document.querySelector<HTMLElement>(`#vx-menu-${id} [role="menuitem"]`)?.focus());
}
function fecharMenu(devolverFoco = true) {
  const id = menuAberto.value;
  menuAberto.value = null;
  if (devolverFoco && id) document.getElementById(`vx-acoes-${id}`)?.focus();
}
function escolher(n: NotaDoVerificador, acao: 'motivo' | 'relatorio') {
  fecharMenu(false);
  if (acao === 'motivo') motivoDe.value = n;
  else void router.push(`/verificador/relatorios/${n.relatorioId}`);
}
function teclasDoMenu(ev: KeyboardEvent) {
  const itens = [...((ev.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('[role="menuitem"]'))];
  const atual = itens.indexOf(document.activeElement as HTMLElement);
  if (ev.key === 'Escape') {
    ev.preventDefault();
    fecharMenu();
  } else if (ev.key === 'ArrowDown') {
    ev.preventDefault();
    itens[(atual + 1) % itens.length]?.focus();
  } else if (ev.key === 'ArrowUp') {
    ev.preventDefault();
    itens[(atual - 1 + itens.length) % itens.length]?.focus();
  } else if (ev.key === 'Tab') {
    fecharMenu(false);
  }
}
function cliqueFora(ev: MouseEvent) {
  if (!menuAberto.value) return;
  const alvo = ev.target as HTMLElement;
  if (!alvo.closest('.vx-menu') && !alvo.closest('.vx-tabela__acoes-botao')) fecharMenu(false);
}
onMounted(() => document.addEventListener('mousedown', cliqueFora));
onBeforeUnmount(() => document.removeEventListener('mousedown', cliqueFora));

/* ---------- janelas ---------- */

const avisoDe = ref<NotaDoVerificador | null>(null);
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
    <h1 class="vx-titulo">Listagem de Notas Fiscais</h1>

    <ul class="vx-cards" aria-label="Totais das notas fiscais">
      <li v-for="c in CARDS" :key="c.id" class="vx-card" :class="`vx-card--${c.id}`">
        <span class="vx-card__rotulo">{{ c.rotulo }}</span>
        <span class="vx-card__valor">{{ c.valor }}</span>
        <span class="vx-card__unidade">{{ c.unidade }}</span>
        <v-icon :icon="c.icone" size="28" class="vx-card__icone" aria-hidden="true" />
      </li>
    </ul>

    <section class="vx-painel" aria-label="Notas fiscais">
      <form class="vx-filtro" aria-label="Filtrar notas" @submit.prevent="filtrar">
        <p class="vx-filtro__titulo">Filtrar por:</p>
        <div class="vx-filtro__campos">
          <label class="vx-campo vx-campo--chave">
            <span class="vx-campo__rotulo">Chave de Acesso</span>
            <input v-model="rascunho.chave" type="text" inputmode="numeric" autocomplete="off" />
          </label>
          <label class="vx-campo">
            <span class="vx-campo__rotulo">Status</span>
            <select v-model="rascunho.status">
              <option value="">Todos</option>
              <option>Aprovado</option>
              <option>Inconsistente</option>
              <option>Enviado</option>
              <option>Em análise</option>
            </select>
          </label>
          <label class="vx-campo">
            <span class="vx-campo__rotulo">Vínculo</span>
            <select v-model="rascunho.vinculo">
              <option value="">Todos</option>
              <option value="sim">Vinculado</option>
              <option value="nao">Não vinculado</option>
            </select>
          </label>
          <label class="vx-campo">
            <span class="vx-campo__rotulo">Nota já cadastrada</span>
            <select v-model="rascunho.aviso">
              <option value="">Todas</option>
              <option value="com">Com aviso</option>
              <option value="operador">No operador</option>
              <option value="verificador">Em outro verificador</option>
            </select>
          </label>
          <div class="vx-filtro__botoes">
            <button type="submit" class="vx-botao vx-botao--primario"><v-icon icon="mdi-magnify" size="18" aria-hidden="true" />Filtrar</button>
            <button type="button" class="vx-botao vx-botao--contorno" @click="limparFiltros">Limpar Filtros</button>
          </div>
        </div>
      </form>

      <div v-if="faixa" class="vx-faixa" role="status">
        <v-icon icon="mdi-alert-outline" size="22" class="vx-faixa__icone" aria-hidden="true" />
        <p class="vx-faixa__texto"><strong>{{ faixa.forte }}</strong> {{ faixa.resto }}</p>
        <button v-if="faixa.filtrada" type="button" class="vx-faixa__botao" @click="mostrarTodas">
          <v-icon icon="mdi-close" size="16" aria-hidden="true" />Mostrar todas
        </button>
        <button v-else type="button" class="vx-faixa__botao" @click="mostrarSoEssas">
          <v-icon icon="mdi-filter-variant" size="16" aria-hidden="true" />Mostrar só essas
        </button>
      </div>

      <div class="vx-tabela__rolagem">
        <table class="vx-tabela">
          <caption class="vx-oculto">Notas fiscais, página {{ pagina }} de {{ totalDePaginas }}</caption>
          <thead>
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
              <th scope="col">Chave de acesso</th>
              <th scope="col" class="vx-centro">Status</th>
              <th scope="col" class="vx-centro">Vínculo</th>
              <th scope="col" class="vx-centro">Documentos</th>
              <th scope="col" class="vx-centro">Ações</th>
              <th scope="col"><span class="vx-oculto">Detalhes</span></th>
            </tr>
          </thead>
          <!-- trocar de filtro ou de página: o bloco novo entra com passagem (styles/movimento.css). Sem a saída do
               antigo por cima: as duas listas juntas empurrariam a tabela -->
          <tbody :key="chaveDaLista" class="rg-aparece">
            <tr v-if="!visiveis.length">
              <td colspan="7" class="vx-tabela__vazia">Nenhuma nota encontrada com esses filtros.</td>
            </tr>
            <template v-for="n in visiveis" :key="n.id">
              <tr class="vx-tabela__linha" :class="{ 'vx-tabela__linha--aviso': n.aviso }">
                <td class="vx-tabela__marca">
                  <input
                    v-model="selecionadas"
                    type="checkbox"
                    :value="n.id"
                    :disabled="!!n.relatorioId"
                    :title="n.relatorioId ? 'Nota vinculada a um relatório' : undefined"
                    :aria-label="`Selecionar a nota ${chaveEmGrupos(n.chave)}`"
                  />
                </td>
                <td>
                  <span class="vx-tabela__chave">{{ chaveEmGrupos(n.chave) }}</span>
                  <VxSelo v-if="n.aviso" class="vx-tabela__selo" :texto="SELO_DA_LISTAGEM[n.aviso]" @abrir="avisoDe = n" />
                </td>
                <td class="vx-centro">
                  <span class="vx-status" :class="`vx-status--${TOM_DO_STATUS[n.status]}`">{{ n.status }}</span>
                </td>
                <td class="vx-centro vx-tabela__vinculo">{{ n.relatorioId ?? '-' }}</td>
                <td class="vx-centro">
                  <span v-if="n.cdf || n.mtr" class="vx-docs">
                    <v-icon v-if="n.cdf" icon="mdi-file-certificate-outline" size="18" :title="`CDF: ${n.cdf}`" :aria-label="`CDF: ${n.cdf}`" />
                    <v-icon v-if="n.mtr" icon="mdi-truck-outline" size="18" :title="`MTR: ${n.mtr}`" :aria-label="`MTR: ${n.mtr}`" />
                  </span>
                  <template v-else>-</template>
                </td>
                <td class="vx-centro vx-tabela__acoes">
                  <template v-if="acoesDa(n).length">
                    <button
                      :id="`vx-acoes-${n.id}`"
                      type="button"
                      class="vx-tabela__acoes-botao"
                      aria-haspopup="menu"
                      :aria-expanded="menuAberto === n.id"
                      :aria-controls="`vx-menu-${n.id}`"
                      :aria-label="`Ações da nota ${chaveEmGrupos(n.chave)}`"
                      @click="abrirMenu(n.id)"
                    >
                      <v-icon icon="mdi-dots-vertical" size="20" aria-hidden="true" />
                    </button>
                    <Transition name="rg-menu">
                    <ul
                      v-if="menuAberto === n.id"
                      :id="`vx-menu-${n.id}`"
                      class="vx-menu"
                      role="menu"
                      :aria-label="`Ações da nota ${chaveEmGrupos(n.chave)}`"
                      @keydown="teclasDoMenu"
                    >
                      <li v-for="a in acoesDa(n)" :key="a.id" role="none">
                        <button type="button" role="menuitem" tabindex="-1" class="vx-menu__item" @click="escolher(n, a.id)">
                          <v-icon :icon="a.icone" size="18" aria-hidden="true" />{{ a.rotulo }}
                        </button>
                      </li>
                    </ul>
                    </Transition>
                  </template>
                  <template v-else>-</template>
                </td>
                <td class="vx-centro">
                  <button
                    type="button"
                    class="vx-tabela__expandir"
                    :aria-expanded="expandidas.includes(n.id)"
                    :aria-label="`Massas da nota ${chaveEmGrupos(n.chave)}`"
                    @click="alternarExpandida(n.id)"
                  >
                    <v-icon :icon="expandidas.includes(n.id) ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="20" aria-hidden="true" />
                  </button>
                </td>
              </tr>
              <tr v-if="expandidas.includes(n.id)" class="vx-tabela__detalhe rg-aparece" :class="{ 'vx-tabela__linha--aviso': n.aviso }">
                <td />
                <td colspan="6">
                  <span v-for="mat in MATERIAIS" :key="mat.id">{{ mat.rotulo }}: {{ n.massas[mat.id] }} · </span>
                  <span>Documentos: {{ [n.cdf, n.mtr].filter(Boolean).join(', ') || '-' }}</span>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <div class="vx-paginacao">
        <label class="vx-paginacao__linhas">
          Linhas por página
          <select v-model.number="porPagina">
            <option :value="10">10</option>
            <option :value="25">25</option>
            <option :value="50">50</option>
          </select>
        </label>
        <span>{{ pagina }} de {{ totalDePaginas }} {{ totalDePaginas === 1 ? 'página' : 'páginas' }}</span>
        <button type="button" class="vx-paginacao__seta" :disabled="pagina === 1" aria-label="Página anterior" @click="pagina--">
          <v-icon icon="mdi-chevron-left" size="20" aria-hidden="true" />
        </button>
        <button type="button" class="vx-paginacao__seta" :disabled="pagina === totalDePaginas" aria-label="Próxima página" @click="pagina++">
          <v-icon icon="mdi-chevron-right" size="20" aria-hidden="true" />
        </button>
      </div>

      <div class="vx-lote">
        <button type="button" class="vx-botao vx-botao--primario" :disabled="!selecionadas.length" @click="vinculando = true">
          Vincular Notas Selecionadas
        </button>
        <button type="button" class="vx-botao vx-botao--perigo" :disabled="!selecionadas.length" @click="excluindo = true">
          Excluir Notas Selecionadas
        </button>
        <button type="button" class="vx-botao vx-botao--contorno" @click="abrirAdicionar">
          <v-icon icon="mdi-plus" size="18" aria-hidden="true" />Cadastrar Nota
        </button>
        <span v-if="selecionadas.length" class="vx-lote__contagem">
          {{ selecionadas.length }} {{ selecionadas.length === 1 ? 'nota selecionada' : 'notas selecionadas' }}
        </span>
      </div>
    </section>

    <p class="vx-oculto" role="status" aria-live="polite">{{ aviso }}</p>
    <Transition name="vx-recado">
      <p v-if="aviso" class="vx-recado" aria-hidden="true">
        <v-icon icon="mdi-check-circle" size="18" />{{ aviso }}
      </p>
    </Transition>

    <!-- Nota fiscal já cadastrada (texto de 04/12, mantido pela Sarah em 08/12) -->
    <Transition name="rg-janela">
    <VxJanelaAviso v-if="avisoDe" titulo="Nota fiscal já cadastrada" @fechar="avisoDe = null">
      <p>{{ ORIGEM_NA_JANELA[avisoDe.aviso!] }} O sistema não informa quem cadastrou.</p>
      <p>Se vincular, o relatório pode ficar não conforme por colidência.</p>
      <p>Em caso de disputa, a preferência é do operador logístico. Se a nota não for sua, exclua ou desvincule do relatório.</p>
    </VxJanelaAviso>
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
        <button type="button" class="vx-botao vx-botao--contorno" @click="excluindo = false">Cancelar</button>
        <button type="button" class="vx-botao vx-botao--perigo-cheio" @click="excluirSelecionadas">Excluir</button>
      </template>
    </VxJanelaAviso>
    </Transition>

    <Transition name="rg-janela">
      <JanelaVincular v-if="vinculando" :notas="notasSelecionadas" @fechar="vinculando = false" @vincular="vincular" />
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
.vx-titulo {
  margin: 0;
  font-size: 32px;
  line-height: 40px;
  font-weight: var(--rg-font-weight-medium);
  letter-spacing: var(--rg-letter-spacing-tight);
  color: var(--rg-color-text-primary);
}

/* ---------- cards ---------- */

.vx-cards {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: var(--rg-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.vx-card {
  --vx-cor: var(--rg-primitive-neutral-600);
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding: var(--rg-space-5) var(--rg-space-5) var(--rg-space-4);
  border-left: 4px solid var(--vx-cor);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-raised);
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.06);
}

.vx-card--massa { --vx-cor: var(--rg-color-action-primary); }
.vx-card--papel { --vx-cor: var(--rg-data-material-paper); }
.vx-card--plastico { --vx-cor: var(--rg-data-material-plastic); }
.vx-card--metal { --vx-cor: var(--rg-data-material-metal); }
.vx-card--vidro { --vx-cor: var(--rg-data-material-glass); }

.vx-card__rotulo {
  font-size: 12px;
  line-height: 16px;
  font-weight: var(--rg-font-weight-semibold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--vx-cor);
}

.vx-card--total .vx-card__rotulo {
  color: var(--rg-color-text-secondary);
}

.vx-card__valor {
  overflow: hidden;
  font-size: 24px;
  line-height: 32px;
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-color-text-primary);
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.vx-card__unidade {
  font-size: 12px;
  color: var(--rg-color-text-muted);
}

.vx-card__icone {
  position: absolute;
  top: 50%;
  right: var(--rg-space-5);
  transform: translateY(-50%);
  color: var(--vx-cor);
}

/* ---------- painel, filtro ---------- */

.vx-painel {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-4);
  padding: var(--rg-space-6) var(--rg-space-4);
  border-radius: var(--rg-radius-lg);
  background: var(--rg-color-surface-raised);
}

.vx-filtro {
  padding: var(--rg-space-5) var(--rg-space-4);
  border-radius: var(--rg-radius-md);
  background: var(--rg-color-surface-muted);
}

.vx-filtro__titulo {
  margin: 0 0 var(--rg-space-4);
  font-size: 14px;
  font-weight: var(--rg-font-weight-medium);
}

.vx-filtro__campos {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--rg-space-4) var(--rg-space-8);
}

.vx-campo {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1 1 200px;
  min-width: 0;
}

.vx-campo--chave {
  flex-basis: 260px;
}

.vx-campo__rotulo {
  font-size: 12px;
  font-weight: var(--rg-font-weight-medium);
  color: var(--rg-color-text-secondary);
}

.vx-campo input,
.vx-campo select {
  height: 40px;
  padding: 0 var(--rg-space-3);
  border: 1px solid var(--rg-primitive-neutral-500);
  border-radius: var(--rg-radius-xs);
  background: var(--rg-color-surface-raised);
  font: inherit;
  font-size: 15px;
  color: var(--rg-color-text-primary);
}

.vx-campo input:focus-visible,
.vx-campo select:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 0;
}

.vx-filtro__botoes {
  display: flex;
  gap: var(--rg-space-2);
  margin-left: auto;
}

/* ---------- botões ---------- */

.vx-botao {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--rg-space-2);
  height: 40px;
  padding: 0 var(--rg-space-4);
  border: 1px solid transparent;
  border-radius: var(--rg-radius-xs);
  font: inherit;
  font-size: 14px;
  font-weight: var(--rg-font-weight-semibold);
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: background-color 0.15s ease, opacity 0.15s ease;
}

.vx-botao:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
}

.vx-botao--primario {
  background: var(--rg-color-action-primary);
  color: var(--rg-color-text-on-brand);
}

.vx-botao--primario:hover:not(:disabled) {
  background: var(--rg-color-action-primary-hover);
}

.vx-botao--contorno {
  border-color: var(--rg-color-border-brand);
  background: var(--rg-color-surface-raised);
  color: var(--rg-color-text-brand);
}

.vx-botao--contorno:hover {
  background: var(--rg-color-surface-brand);
}

.vx-botao--perigo {
  border-color: var(--rg-color-feedback-danger);
  background: var(--rg-color-surface-raised);
  color: var(--rg-color-feedback-danger);
}

.vx-botao--perigo:hover:not(:disabled) {
  background: var(--rg-color-feedback-danger-soft);
}

.vx-botao--perigo-cheio {
  background: var(--rg-color-feedback-danger);
  color: #fff;
}

.vx-botao--perigo-cheio:hover {
  background: var(--rg-primitive-red-700);
}

.vx-botao:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

/* ---------- faixa ---------- */

.vx-faixa {
  display: flex;
  align-items: center;
  gap: var(--rg-space-3);
  padding: var(--rg-space-3) var(--rg-space-4);
  border-left: 4px solid var(--rg-color-feedback-danger);
  border-radius: var(--rg-radius-xs);
  background: var(--rg-color-feedback-danger-soft);
}

.vx-faixa__icone {
  color: var(--rg-color-feedback-danger);
}

.vx-faixa__texto {
  flex: 1;
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  color: var(--rg-color-text-primary);
}

.vx-faixa__texto strong {
  font-weight: var(--rg-font-weight-semibold);
  color: var(--rg-primitive-red-700);
}

.vx-faixa__botao {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 var(--rg-space-4);
  border: 1px solid var(--rg-color-feedback-danger);
  border-radius: var(--rg-radius-xs);
  background: var(--rg-color-surface-raised);
  font: inherit;
  font-size: 14px;
  font-weight: var(--rg-font-weight-medium);
  color: var(--rg-primitive-red-700);
  cursor: pointer;
}

.vx-faixa__botao:hover {
  background: var(--rg-primitive-red-100);
}

.vx-faixa__botao:focus-visible {
  outline: 2px solid var(--rg-primitive-red-600);
  outline-offset: 2px;
}

/* ---------- tabela ---------- */

.vx-tabela__rolagem {
  overflow-x: auto;
}

.vx-tabela {
  width: 100%;
  min-width: 900px;
  border-collapse: collapse;
  font-size: 14px;
  color: var(--rg-color-text-primary);
}

.vx-tabela th {
  height: 56px;
  padding: 0 var(--rg-space-3);
  border-bottom: 1px solid var(--rg-color-border-strong);
  text-align: left;
  font-weight: var(--rg-font-weight-medium);
}

.vx-tabela td {
  height: 52px;
  padding: var(--rg-space-2) var(--rg-space-3);
  border-bottom: 1px solid var(--rg-color-border-subtle);
}

.vx-tabela .vx-centro {
  text-align: center;
}

.vx-tabela__marca {
  width: 44px;
}

.vx-tabela input[type='checkbox'] {
  width: 18px;
  height: 18px;
  accent-color: var(--rg-color-action-primary);
  cursor: pointer;
}

.vx-tabela input[type='checkbox']:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.vx-tabela__linha--aviso td {
  background: var(--rg-color-feedback-danger-soft);
}

.vx-tabela__linha--aviso td:first-child {
  box-shadow: inset 4px 0 0 var(--rg-color-feedback-danger);
}

.vx-tabela__chave {
  display: block;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.vx-tabela__selo {
  margin-top: 6px;
}

.vx-tabela__vinculo {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.vx-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 26px;
  padding: 0 12px;
  border-radius: var(--rg-radius-pill);
  font-size: 13px;
  white-space: nowrap;
}

.vx-status::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}

.vx-status--inconsistente { background: var(--rg-primitive-neutral-200); color: var(--rg-primitive-neutral-800); }
.vx-status--enviado { background: var(--rg-primitive-amber-100); color: var(--rg-primitive-amber-700); }
.vx-status--aprovado { background: var(--rg-color-feedback-success-soft); color: var(--rg-color-text-brand); }
.vx-status--analise { background: var(--rg-primitive-blue-50); color: var(--rg-primitive-blue-700); }

.vx-docs {
  display: inline-flex;
  gap: var(--rg-space-2);
  color: var(--rg-color-text-secondary);
}

.vx-tabela__acoes {
  position: relative;
}

.vx-tabela__acoes-botao,
.vx-tabela__expandir {
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: none;
  color: var(--rg-color-text-primary);
  cursor: pointer;
}

.vx-tabela__acoes-botao:hover,
.vx-tabela__expandir:hover,
.vx-tabela__acoes-botao[aria-expanded='true'] {
  background: rgb(15 23 42 / 0.06);
}

.vx-tabela__acoes-botao:focus-visible,
.vx-tabela__expandir:focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
}

.vx-menu {
  position: absolute;
  transform-origin: top right; /* abre a partir do botão (rg-menu) */
  top: calc(100% - 6px);
  right: 50%;
  z-index: 20;
  min-width: 248px;
  margin: 0;
  padding: var(--rg-space-2) 0;
  border-radius: var(--rg-radius-xs);
  background: var(--rg-color-surface-raised);
  box-shadow: 0 8px 24px rgb(15 23 42 / 0.18);
  list-style: none;
  text-align: left;
}

.vx-menu__item {
  display: flex;
  align-items: center;
  gap: var(--rg-space-3);
  width: 100%;
  height: 48px;
  padding: 0 var(--rg-space-4);
  border: none;
  background: none;
  font: inherit;
  font-size: 15px;
  color: var(--rg-color-text-primary);
  cursor: pointer;
}

.vx-menu__item:hover,
.vx-menu__item:focus-visible {
  background: var(--rg-color-surface-muted);
  outline: none;
}

.vx-tabela__detalhe td {
  height: auto;
  padding-top: var(--rg-space-2);
  padding-bottom: var(--rg-space-3);
  font-size: 13px;
  color: var(--rg-color-text-secondary);
}

.vx-tabela__vazia {
  padding: var(--rg-space-10) !important;
  text-align: center;
  color: var(--rg-color-text-muted);
}

/* ---------- paginação e lote ---------- */

.vx-paginacao {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--rg-space-5);
  font-size: 14px;
  font-weight: var(--rg-font-weight-medium);
}

.vx-paginacao__linhas {
  display: inline-flex;
  align-items: center;
  gap: var(--rg-space-3);
}

.vx-paginacao__linhas select {
  height: 36px;
  padding: 0 var(--rg-space-2);
  border: none;
  border-bottom: 1px solid var(--rg-color-border-strong);
  background: var(--rg-color-surface-muted);
  font: inherit;
}

.vx-paginacao__seta {
  display: inline-grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: 50%;
  background: none;
  cursor: pointer;
}

.vx-paginacao__seta:disabled {
  opacity: 0.35;
  cursor: default;
}

.vx-lote {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--rg-space-4);
}

.vx-lote__contagem {
  font-size: 14px;
  color: var(--rg-color-text-secondary);
}

/* ---------- recado e janelas ---------- */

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

.vx-oculto {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

@media (max-width: 1280px) {
  .vx-cards {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .vx-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .vx-filtro__botoes {
    margin-left: 0;
  }

  .vx-faixa {
    flex-wrap: wrap;
  }
}

@media (prefers-reduced-motion: reduce) {
  .vx-recado-enter-active,
  .vx-recado-leave-active {
    transition: none;
  }
}

.vx-campo select,
.vx-paginacao__linhas select {
  appearance: none;
  padding-right: 36px;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24'%3E%3Cpath fill='%23475569' d='M7 10l5 5 5-5z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  cursor: pointer;
}
</style>
