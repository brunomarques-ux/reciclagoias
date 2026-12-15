<script setup lang="ts">
/**
 * Visualizar Saldo do operador, igual à tela do sistema (homologação, 04/12/2026, print op-saldo-2025).
 *
 * Por cima do sistema, o botão Transferir créditos: nas regras de validade de 19/11/2026 (Figma, seção 6558:1924) a
 * transferência continua liberada nos 10 dias de regularização, e a tela mostra o contraste com Notas Fiscais. A
 * transferência em si usa a tela que já existe no sistema. Com o cadastro bloqueado, a tela não abre.
 */
import { computed, reactive, ref } from 'vue';

import GestoraShell from '@/components/gestora/GestoraShell.vue';
import OxAvisoDaValidade from '@/components/operador/OxAvisoDaValidade.vue';
import SxCabecalhoComAno from '@/components/sistema/SxCabecalhoComAno.vue';
import SxCardsDeMaterial from '@/components/sistema/SxCardsDeMaterial.vue';
import { useAcessoDoOperador } from '@/composables/useAcessoDoOperador';
import {
  ANOS_DO_OPERADOR,
  ANO_ATUAL_DO_OPERADOR,
  MATERIAIS_DO_SALDO,
  SEM_MASSA,
  somaDaMassa,
  type MassaPorMaterial,
  type NotaDoOperador,
} from '@/data/mocks/operador-massas';
import { menuDoOperadorAprovado } from '@/data/mocks/sessao';
import { chaveEmGrupos } from '@/data/mocks/verificador';
import { useMassasDoOperador } from '@/stores/massasDoOperador';

useAcessoDoOperador();
const store = useMassasDoOperador();
const ano = ref(ANO_ATUAL_DO_OPERADOR);
const atual = computed(() => ano.value === ANO_ATUAL_DO_OPERADOR);

const rascunho = reactive<{ chave: string; material: '' | keyof MassaPorMaterial }>({ chave: '', material: '' });
const filtro = ref({ ...rascunho });
const lista = computed(() => {
  const { chave, material } = filtro.value;
  return atual.value
    ? store.aprovadas.filter((n) => n.chave.includes(chave.replace(/\D/g, '')) && (!material || n.disponivel[material] > 0))
    : [];
});
function filtrar() {
  filtro.value = { ...rascunho };
}
function limpar() {
  rascunho.chave = rascunho.material = '';
  filtrar();
}

const toneladas = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const materiaisDe = (n: NotaDoOperador) => MATERIAIS_DO_SALDO.filter((m) => n.disponivel[m.id] > 0);
const abertas = ref<string[]>([]);
const alternar = (id: string) =>
  (abertas.value = abertas.value.includes(id) ? abertas.value.filter((x) => x !== id) : [...abertas.value, id]);
const recado = ref('');
const TRANSFERENCIA = 'A transferência usa a tela que já existe no sistema e não faz parte deste protótipo.';
</script>

<template>
  <GestoraShell secao-ativa="Saldo" :itens-do-menu="menuDoOperadorAprovado(false)" :explorador="false">
    <SxCabecalhoComAno v-model="ano" titulo="Visualizar Saldo" :anos="ANOS_DO_OPERADOR" />
    <OxAvisoDaValidade onde="saldo" class="rg-entra" style="--ordem: 0.5" />
    <SxCardsDeMaterial class="rg-entra" style="--ordem: 1" :massa="atual ? store.saldo : SEM_MASSA" />

    <section class="sx-painel rg-sem-entrada" aria-label="Saldo por nota">
      <form class="sx-filtro rg-entra" style="--ordem: 4" aria-label="Filtrar saldo" @submit.prevent="filtrar">
        <p class="sx-filtro__titulo">Filtrar por:</p>
        <div class="sx-filtro__campos">
          <label class="sx-campo">
            <input v-model="rascunho.chave" type="text" inputmode="numeric" autocomplete="off" placeholder=" " />
            <span class="sx-campo__rotulo">Chave de acesso</span>
          </label>
          <label class="sx-campo">
            <select v-model="rascunho.material">
              <option value="">Todos</option>
              <option v-for="m in MATERIAIS_DO_SALDO" :key="m.id" :value="m.id">{{ m.rotulo }}</option>
            </select>
            <span class="sx-campo__rotulo">Tipo de Material</span>
          </label>
          <div class="sx-filtro__botoes">
            <button type="submit" class="sx-botao sx-botao--contorno"><v-icon icon="mdi-magnify" size="18" aria-hidden="true" />Filtrar Notas</button>
            <button type="button" class="sx-botao sx-botao--contorno" @click="limpar"><v-icon icon="mdi-broom" size="18" aria-hidden="true" />Limpar</button>
            <button type="button" class="sx-botao sx-botao--contorno" @click="recado = TRANSFERENCIA">Transferir créditos</button>
            <button type="button" class="sx-botao sx-botao--cheio" @click="recado = 'No protótipo o extrato não é gerado.'">
              <v-icon icon="mdi-tray-arrow-down" size="18" aria-hidden="true" />Emitir Extrato
            </button>
          </div>
        </div>
        <p v-if="recado" :key="recado" class="sd-recado rg-aparece" role="status">{{ recado }}</p>
      </form>

      <div class="sx-rolagem rg-entra" style="--ordem: 2">
        <table class="sx-tabela">
          <caption class="sx-oculto">Saldo por nota aprovada em {{ ano }}</caption>
          <thead>
            <tr>
              <th scope="col" class="sx-esq">Chave de Acesso</th>
              <th scope="col" class="sx-esq">Materiais</th>
              <th scope="col">Massa Total Disponível (T)</th>
              <th scope="col"><span class="sx-oculto">Detalhes</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!lista.length"><td colspan="4" class="sx-tabela__vazia">Não há dados a serem exibidos</td></tr>
            <template v-for="n in lista" :key="n.id">
              <tr>
                <td class="sx-esq sx-chave">{{ chaveEmGrupos(n.chave) }}</td>
                <td class="sx-esq">{{ materiaisDe(n).map((m) => m.rotulo).join(', ') }}</td>
                <td>{{ toneladas(somaDaMassa(n.disponivel)) }}</td>
                <td>
                  <button
                    type="button"
                    class="sx-redondo sd-abre"
                    :aria-expanded="abertas.includes(n.id)"
                    :aria-label="`Massa por material da nota ${chaveEmGrupos(n.chave)}`"
                    @click="alternar(n.id)"
                  >
                    <v-icon icon="mdi-chevron-down" size="22" aria-hidden="true" />
                  </button>
                </td>
              </tr>
              <tr v-if="abertas.includes(n.id)">
                <td colspan="4" class="sx-esq">
                  <span class="sd-pares rg-aparece">
                    <span v-for="m in materiaisDe(n)" :key="m.id"><b>{{ m.rotulo }}:</b> {{ toneladas(n.disponivel[m.id]) }} T</span>
                  </span>
                </td>
              </tr>
            </template>
          </tbody>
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
  </GestoraShell>
</template>

<style scoped>
.sd-recado {
  margin: 16px 0 0;
  font-size: 13px;
  color: var(--rg-sis-texto-apoio);
}

.sd-abre .v-icon {
  transition: transform var(--rg-motion-duration-base) var(--rg-motion-ease-standard);
}

.sd-abre[aria-expanded='true'] .v-icon {
  transform: rotate(180deg);
}

.sd-pares {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 24px;
}
</style>
