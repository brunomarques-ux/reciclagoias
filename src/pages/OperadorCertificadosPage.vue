<script setup lang="ts">
/**
 * Certificado de Massa do operador, igual à tela do sistema (homologação, 04/12/2026, print op-certificados-vazio).
 * Só vimos a tela vazia: a lista com certificados e o cadastro de um novo não foram desenhados para não inventar.
 */
import { ref } from 'vue';

import GestoraShell from '@/components/gestora/GestoraShell.vue';
import OxAvisoDaValidade from '@/components/operador/OxAvisoDaValidade.vue';
import SxCabecalhoComAno from '@/components/sistema/SxCabecalhoComAno.vue';
import SxCardsDeMaterial from '@/components/sistema/SxCardsDeMaterial.vue';
import { useAcessoDoOperador } from '@/composables/useAcessoDoOperador';
import { ANOS_DO_OPERADOR, ANO_ATUAL_DO_OPERADOR, MATERIAIS_DO_SALDO, SEM_MASSA } from '@/data/mocks/operador-massas';
import { menuDoOperadorAprovado } from '@/data/mocks/sessao';

useAcessoDoOperador();
const ano = ref(ANO_ATUAL_DO_OPERADOR);
const formulario = ref<HTMLFormElement | null>(null);
const recado = ref('');
const NOVO = 'O cadastro de certificado usa a tela que já existe no sistema e não faz parte deste protótipo.';
</script>

<template>
  <GestoraShell secao-ativa="Certificados de Massa" :itens-do-menu="menuDoOperadorAprovado(false)" :explorador="false">
    <SxCabecalhoComAno v-model="ano" titulo="Certificado de Massa" :anos="ANOS_DO_OPERADOR" />
    <OxAvisoDaValidade onde="saldo" class="rg-entra" style="--ordem: 0.5" />
    <SxCardsDeMaterial class="rg-entra" style="--ordem: 1" :massa="SEM_MASSA" />

    <section class="sx-painel rg-sem-entrada" aria-label="Certificados">
      <form ref="formulario" class="sx-filtro rg-entra" style="--ordem: 3" aria-label="Filtrar certificados" @submit.prevent>
        <p class="sx-filtro__titulo">Filtrar por:</p>
        <div class="sx-filtro__campos">
          <label class="sx-campo">
            <input type="text" autocomplete="off" placeholder=" " />
            <span class="sx-campo__rotulo">CNPJ/Razão Social</span>
          </label>
          <label class="sx-campo">
            <input type="text" inputmode="numeric" autocomplete="off" placeholder=" " />
            <span class="sx-campo__rotulo">Chave de Acesso</span>
          </label>
          <label class="sx-campo">
            <select>
              <option>Todos</option>
              <option v-for="m in MATERIAIS_DO_SALDO" :key="m.id">{{ m.rotulo }}</option>
            </select>
            <span class="sx-campo__rotulo">Tipo de Material</span>
          </label>
          <label class="sx-campo">
            <select>
              <option>Todos</option>
            </select>
            <span class="sx-campo__rotulo">Status do Certificado</span>
          </label>
        </div>
        <div class="ct-botoes">
          <button type="submit" class="sx-botao sx-botao--cheio"><v-icon icon="mdi-magnify" size="18" aria-hidden="true" />Buscar Certificado</button>
          <button type="button" class="sx-botao sx-botao--contorno" @click="formulario?.reset()">
            <v-icon icon="mdi-broom" size="18" aria-hidden="true" />Limpar
          </button>
          <button type="button" class="sx-botao sx-botao--contorno" @click="recado = NOVO">
            <v-icon icon="mdi-plus" size="18" aria-hidden="true" />Novo Certificado
          </button>
        </div>
        <p v-if="recado" class="ct-recado rg-aparece" role="status">{{ recado }}</p>
      </form>

      <div class="ct-vazio rg-entra" style="--ordem: 2">
        <v-icon icon="mdi-file-document" size="64" aria-hidden="true" />
        <p class="ct-vazio__titulo">Nenhum certificado cadastrado</p>
        <p>Clique em "Novo Certificado" para começar</p>
      </div>
    </section>
  </GestoraShell>
</template>

<style scoped>
.ct-botoes {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 32px;
}

.ct-recado {
  margin: 16px 0 0;
  font-size: 13px;
  color: var(--rg-sis-texto-apoio);
}

.ct-vazio {
  display: grid;
  justify-items: center;
  margin-inline: 16px;
  padding: 32px 16px 48px;
  border-top: 1px solid var(--rg-sis-linha);
  text-align: center;
  color: var(--rg-sis-texto-apoio);
}

.ct-vazio .v-icon {
  opacity: 0.35;
}

.ct-vazio p {
  margin: 4px 0 0;
  font-size: 15px;
}

.ct-vazio .ct-vazio__titulo {
  margin-top: 20px;
  font-size: 20px;
  font-weight: 500;
}
</style>
