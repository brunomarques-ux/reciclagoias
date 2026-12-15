<script setup lang="ts">
/**
 * Notas Fiscais do operador logístico, igual à tela do sistema (homologação, 04/12/2026, prints op-notas-*).
 *
 * Por cima do sistema, o que as regras de validade de 19/11/2026 mudam (Figma, seção 6558:1924): nos 10 dias depois do
 * vencimento o cadastro fica parcialmente ativo e não cadastra nota nova. A tela diz por quê, até quando e como
 * resolver, e o botão fica desativado com a explicação ligada a ele. Com o cadastro bloqueado, a tela não abre.
 */
import { computed, reactive, ref } from 'vue';

import GestoraShell from '@/components/gestora/GestoraShell.vue';
import JanelaCadastrarNota from '@/components/operador/JanelaCadastrarNota.vue';
import OxAvisoDaValidade from '@/components/operador/OxAvisoDaValidade.vue';
import SxCabecalhoComAno from '@/components/sistema/SxCabecalhoComAno.vue';
import SxMenuAcoes, { type AcaoDaLinha } from '@/components/sistema/SxMenuAcoes.vue';
import VxJanelaAviso from '@/components/verificador/VxJanelaAviso.vue';
import { useAcessoDoOperador } from '@/composables/useAcessoDoOperador';
import { ANOS_DO_OPERADOR, ANO_ATUAL_DO_OPERADOR, type NotaDoOperador } from '@/data/mocks/operador-massas';
import { menuDoOperadorAprovado } from '@/data/mocks/sessao';
import { chaveEmGrupos } from '@/data/mocks/verificador';
import { useMassasDoOperador } from '@/stores/massasDoOperador';

const complemento = useAcessoDoOperador();
const suspensa = computed(() => complemento.acesso === 'parcial');
const store = useMassasDoOperador();

const ano = ref(ANO_ATUAL_DO_OPERADOR);
const rascunho = reactive({ chave: '', status: '' });
const filtro = ref({ chave: '', status: '' });
const lista = computed(() =>
  ano.value !== ANO_ATUAL_DO_OPERADOR
    ? []
    : store.notas.filter(
        (n) => n.chave.includes(filtro.value.chave.replace(/\D/g, '')) && (!filtro.value.status || n.status === filtro.value.status),
      ),
);
function buscar() {
  filtro.value = { ...rascunho };
}
function limpar() {
  rascunho.chave = rascunho.status = '';
  buscar();
}

const TOM = { Aprovado: 'sx-status--verde', 'Em análise': 'sx-status--amarelo', Inconsistente: '' };
const EXCLUIR: AcaoDaLinha = { id: 'excluir', rotulo: 'Excluir', icone: 'mdi-cancel' };
const acoesDa = (n: NotaDoOperador): AcaoDaLinha[] =>
  n.status === 'Inconsistente' ? [{ id: 'motivo', rotulo: 'Visualizar Motivo(s)', icone: 'mdi-magnify' }, EXCLUIR] : [EXCLUIR];

const cadastrando = ref(false);
const motivoDe = ref<NotaDoOperador | null>(null);
const excluindo = ref<NotaDoOperador | null>(null);
function escolher(n: NotaDoOperador, acao: string) {
  if (acao === 'motivo') motivoDe.value = n;
  else excluindo.value = n;
}
function excluir() {
  if (excluindo.value) store.excluir(excluindo.value.id);
  excluindo.value = null;
}
</script>

<template>
  <GestoraShell secao-ativa="Notas Fiscais" :itens-do-menu="menuDoOperadorAprovado(false)" :explorador="false">
    <SxCabecalhoComAno v-model="ano" titulo="Notas Fiscais" :anos="ANOS_DO_OPERADOR" />

    <div id="nf-suspensa" class="rg-entra" style="--ordem: 0.5"><OxAvisoDaValidade onde="notas" /></div>

    <section class="sx-painel rg-sem-entrada" aria-label="Notas fiscais">
      <form class="sx-filtro rg-entra" style="--ordem: 3" aria-label="Filtrar notas" @submit.prevent="buscar">
        <p class="sx-filtro__titulo">Filtrar por:</p>
        <div class="sx-filtro__campos">
          <label class="sx-campo">
            <input v-model="rascunho.chave" type="text" inputmode="numeric" autocomplete="off" placeholder=" " />
            <span class="sx-campo__rotulo">Chave de Acesso</span>
          </label>
          <label class="sx-campo">
            <select v-model="rascunho.status">
              <option value="">Todos</option>
              <option>Aprovado</option>
              <option>Em análise</option>
              <option>Inconsistente</option>
            </select>
            <span class="sx-campo__rotulo">Status</span>
          </label>
          <div class="sx-filtro__botoes">
            <button type="submit" class="sx-botao sx-botao--contorno"><v-icon icon="mdi-magnify" size="18" aria-hidden="true" />Buscar</button>
            <button type="button" class="sx-botao sx-botao--contorno" @click="limpar"><v-icon icon="mdi-broom" size="18" aria-hidden="true" />Limpar</button>
            <button type="button" class="sx-botao sx-botao--cheio" :disabled="suspensa" aria-describedby="nf-suspensa" @click="cadastrando = true">
              <v-icon icon="mdi-plus" size="18" aria-hidden="true" />Cadastrar Nota
            </button>
          </div>
        </div>
      </form>

      <div class="sx-rolagem rg-entra" style="--ordem: 1">
        <table class="sx-tabela">
          <caption class="sx-oculto">Notas fiscais de {{ ano }}</caption>
          <thead>
            <tr>
              <th scope="col" class="sx-esq">Identificador da Nota</th>
              <th scope="col">Chave de acesso</th>
              <th scope="col">Status</th>
              <th scope="col">Documentos</th>
              <th scope="col">Ações</th>
            </tr>
          </thead>
          <TransitionGroup tag="tbody" name="rg-linha">
            <tr v-if="!lista.length" key="vazia"><td colspan="5" class="sx-tabela__vazia">Não há dados a serem exibidos</td></tr>
            <tr v-for="(n, i) in lista" :key="n.id" class="rg-entra" :style="{ '--ordem': 1 + Math.min(i, 9) * 0.25 }">
              <td class="sx-esq sx-chave">{{ n.id }}</td>
              <td class="sx-chave">{{ chaveEmGrupos(n.chave) }}</td>
              <td><span class="sx-status" :class="TOM[n.status]">{{ n.status }}</span></td>
              <td>
                <span v-if="n.cdf || n.mtr" class="nf-docs">
                  <v-icon v-if="n.cdf" icon="mdi-file-certificate-outline" size="20" :title="`CDF: ${n.cdf}`" :aria-label="`CDF: ${n.cdf}`" />
                  <v-icon v-if="n.mtr" icon="mdi-truck-outline" size="20" :title="`MTR: ${n.mtr}`" :aria-label="`MTR: ${n.mtr}`" />
                </span>
                <template v-else>-</template>
              </td>
              <td><SxMenuAcoes :nome="`Ações da nota ${chaveEmGrupos(n.chave)}`" :acoes="acoesDa(n)" @escolher="escolher(n, $event)" /></td>
            </tr>
          </TransitionGroup>
        </table>
      </div>
      <div class="sx-paginacao rg-entra" style="--ordem: 4">
        <label>
          Linhas por página
          <select>
            <option>10</option>
            <option>25</option>
            <option>50</option>
          </select>
        </label>
      </div>
    </section>

    <Transition name="rg-janela"><JanelaCadastrarNota v-if="cadastrando" @fechar="cadastrando = false" /></Transition>
    <Transition name="rg-janela">
      <VxJanelaAviso v-if="motivoDe" titulo="Nota fiscal inconsistente" @fechar="motivoDe = null">
        <p>A NF não atendeu aos critérios de validação. Verifique o motivo abaixo antes de tentar novamente.</p>
        <p><strong>Chave de acesso:</strong> {{ chaveEmGrupos(motivoDe.chave) }}</p>
        <p><strong>Motivo:</strong> {{ motivoDe.motivo }}</p>
      </VxJanelaAviso>
    </Transition>
    <Transition name="rg-janela">
      <VxJanelaAviso v-if="excluindo" titulo="Excluir nota fiscal" @fechar="excluindo = null">
        <p>A nota de final <strong>{{ excluindo.chave.slice(-4) }}</strong> sai da lista. Não dá para desfazer.</p>
        <template #acoes>
          <button type="button" class="sx-botao sx-botao--contorno" @click="excluindo = null">Cancelar</button>
          <button type="button" class="sx-botao sx-botao--perigo-cheio" @click="excluir">Excluir</button>
        </template>
      </VxJanelaAviso>
    </Transition>
  </GestoraShell>
</template>

<style scoped>
.nf-docs {
  display: inline-flex;
  gap: 8px;
}

.nf-docs .v-icon.v-icon {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--rg-sis-marca-suave);
}
</style>
