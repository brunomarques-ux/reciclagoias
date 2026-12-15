<script setup lang="ts">
/**
 * Número que conta até o valor quando a tela abre e quando ele muda (nota adicionada, nota retirada). Leva o olho até o
 * total sem precisar de destaque de cor. Quem pede menos movimento vê o valor final direto, e o leitor de tela também:
 * a contagem é só visual.
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = withDefaults(defineProps<{ valor: number; casas?: number; ms?: number }>(), { casas: 0, ms: 700 });

const semMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mostrado = ref(semMovimento ? props.valor : 0);
let quadro = 0;

const formatar = (n: number) =>
  n.toLocaleString('pt-BR', { minimumFractionDigits: props.casas, maximumFractionDigits: props.casas });

function contar(de: number, ate: number, ms: number) {
  cancelAnimationFrame(quadro);
  if (semMovimento || de === ate || document.hidden) {
    mostrado.value = ate;
    return;
  }
  const inicio = performance.now();
  const passo = (agora: number) => {
    const t = Math.min(1, (agora - inicio) / ms);
    mostrado.value = t === 1 ? ate : de + (ate - de) * (1 - (1 - t) ** 3);
    if (t < 1) quadro = requestAnimationFrame(passo);
  };
  quadro = requestAnimationFrame(passo);
}

onMounted(() => contar(0, props.valor, props.ms));
watch(
  () => props.valor,
  (novo) => contar(mostrado.value, novo, Math.min(props.ms, 400)),
);
onBeforeUnmount(() => cancelAnimationFrame(quadro));
</script>

<template>
  <span><span aria-hidden="true">{{ formatar(mostrado) }}</span><span class="sx-oculto">{{ formatar(valor) }}</span></span>
</template>
