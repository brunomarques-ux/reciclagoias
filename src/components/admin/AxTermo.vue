<script setup lang="ts">
/**
 * O termo de autodeclaração e responsabilidade na análise do Admin: se foi aceito, quando, por quem, e o texto.
 *
 * Pedido do desenvolvimento em 17/12/2026 ("faltou a visão do admin"). Fecha a lista Dados do cadastro, na mesma linha
 * em acordeão das etapas. Não entra na conferência: é registro, o analista só consulta.
 *
 * - Fechado, já responde o principal: aceito, com o dia e a hora do último aceite.
 * - Aberto, mostra o registro que o sistema guarda (conta, CPF, IP e versão do texto).
 * - Ver termo abre a mesma janela do operador, só para leitura.
 * - Sem aceite registrado, a linha não aparece: é o caso do operador privado, que ainda não tem termo.
 */
import { computed, ref } from 'vue';

import JanelaTermo from '@/components/operador/JanelaTermo.vue';
import { useCadastroAtual } from '@/stores/complemento';

const c = useCadastroAtual();
const aberta = ref(false);
const lendo = ref(false);

const registro = computed<{ rotulo: string; valor: string; detalhe?: string }[]>(() => {
  const a = c.aceiteDoTermo;
  if (!a) return [];
  const conta = { rotulo: 'Conta que aceitou', valor: a.conta };
  return [
    ...(a.declaracao
      ? [{ rotulo: 'Representante legal', valor: a.declaracao.nome, detalhe: `CPF ${a.declaracao.cpf}` }, conta]
      : [conta, { rotulo: 'CPF vinculado à conta', valor: a.cpfDaConta }]),
    { rotulo: 'Endereço IP', valor: a.ip },
    { rotulo: 'Versão do termo', valor: a.versao },
  ];
});
</script>

<template>
  <section v-if="c.termo && c.aceiteDoTermo" class="ax-termo">
    <div class="ax-termo__cab">
      <h3 class="ax-termo__titulo">
        <button type="button" class="ax-termo__alternar" :aria-expanded="aberta" aria-controls="ax-termo-registro" @click="aberta = !aberta">
          <span class="ax-termo__marca" aria-hidden="true"><v-icon icon="mdi-check" size="15" /></span>
          <span class="ax-termo__textos">
            <span class="ax-termo__nome">{{ c.termo.titulo }}</span>
            <span class="ax-termo__resumo">
              Aceito em {{ c.aceiteDoTermo.em }}<template v-if="c.situacao === 'devolvido'"> · o reenvio pede um novo aceite</template>
            </span>
          </span>
        </button>
      </h3>
      <button type="button" class="ax-termo__ver" aria-haspopup="dialog" @click="lendo = true">Ver termo</button>
      <button
        type="button"
        class="ax-termo__seta"
        :aria-expanded="aberta"
        aria-controls="ax-termo-registro"
        :aria-label="`${aberta ? 'Recolher' : 'Expandir'} ${c.termo.titulo}`"
        @click="aberta = !aberta"
      >
        <v-icon :icon="aberta ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="20" aria-hidden="true" />
      </button>
    </div>

    <dl v-show="aberta" id="ax-termo-registro" class="ax-termo__registro">
      <div v-for="r in registro" :key="r.rotulo">
        <dt>{{ r.rotulo }}</dt>
        <dd>{{ r.valor }}</dd>
        <dd v-if="r.detalhe">{{ r.detalhe }}</dd>
      </div>
    </dl>

    <Teleport to="body">
      <Transition name="rg-janela">
        <JanelaTermo
          v-if="lendo"
          :termo="c.termo"
          :aceito-em="c.aceiteDoTermo.em"
          :declaracao="c.aceiteDoTermo.declaracao"
          @fechar="lendo = false"
        />
      </Transition>
    </Teleport>
  </section>
</template>

<style scoped>
.ax-termo {
  display: flex;
  flex-direction: column;
  gap: var(--rg-space-4);
  padding: var(--rg-space-5) var(--rg-space-6);
  border: 1px solid var(--rg-color-border-subtle);
  border-radius: var(--rg-radius-lg);
  background: var(--rg-color-surface-raised);
}

.ax-termo__cab {
  display: flex;
  align-items: center;
  gap: var(--rg-space-4);
}

.ax-termo__titulo {
  flex: 1;
  min-width: 0;
  margin: 0;
  font: inherit;
}

.ax-termo__alternar {
  display: flex;
  align-items: center;
  gap: var(--rg-space-4);
  width: 100%;
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.ax-termo__marca {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: var(--rg-radius-pill);
  background: var(--rg-color-feedback-success-soft);
  color: var(--rg-color-text-brand);
}

.ax-termo__textos {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ax-termo__nome {
  font-size: var(--rg-font-size-sm);
  font-weight: var(--rg-font-weight-semibold);
  line-height: 20px;
  color: var(--rg-color-text-primary);
}

.ax-termo__resumo {
  font-size: 13px;
  line-height: 18px;
  color: var(--rg-color-text-secondary);
}

.ax-termo__ver {
  flex-shrink: 0;
  padding: var(--rg-space-1) var(--rg-space-2);
  border: none;
  border-radius: var(--rg-radius-sm);
  background: none;
  font: inherit;
  font-size: var(--rg-font-size-sm);
  font-weight: var(--rg-font-weight-semibold);
  line-height: 20px;
  color: var(--rg-color-text-brand);
  cursor: pointer;
}

.ax-termo__ver:hover {
  background: var(--rg-color-surface-brand);
}

.ax-termo__seta {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  border-radius: var(--rg-radius-sm);
  background: none;
  color: var(--rg-color-text-secondary);
  cursor: pointer;
}

:is(.ax-termo__alternar, .ax-termo__ver, .ax-termo__seta):focus-visible {
  outline: 2px solid var(--rg-color-action-primary);
  outline-offset: 2px;
  border-radius: var(--rg-radius-sm);
}

.ax-termo__registro {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--rg-space-4) var(--rg-space-6);
  margin: 0;
  padding-top: var(--rg-space-4);
  border-top: 1px solid var(--rg-color-border-subtle);
}

.ax-termo__registro dt {
  margin-bottom: var(--rg-space-1);
  font-size: 13px;
  line-height: 18px;
  color: var(--rg-color-text-secondary);
}

.ax-termo__registro dd {
  margin: 0;
  overflow-wrap: anywhere;
  font-size: var(--rg-font-size-sm);
  line-height: 20px;
  color: var(--rg-color-text-primary);
}

@media (max-width: 1023px) {
  .ax-termo__registro {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .ax-termo__cab {
    flex-wrap: wrap;
    gap: var(--rg-space-2);
  }

  .ax-termo__titulo {
    flex-basis: 100%;
  }

  .ax-termo__ver {
    margin: 0 auto 0 36px;
  }

  .ax-termo__registro {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
