/** Antes da aprovação do cadastro, e no bloqueio total, as telas do operador não abrem: volta para a Minha Conta. */
import { watchEffect } from 'vue';
import { useRouter } from 'vue-router';

import { useComplementoStore } from '@/stores/complemento';

export function useAcessoDoOperador() {
  const router = useRouter();
  const complemento = useComplementoStore();
  watchEffect(() => {
    if (complemento.acesso === null || complemento.acesso === 'bloqueado') void router.replace('/operador');
  });
  return complemento;
}
