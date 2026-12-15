/**
 * Notas fiscais e saldo do operador logístico, para as telas iguais às do sistema (homologação, 04/12/2026, prints
 * op-*.jpg). Dado inventado, no formato real.
 *
 * As notas que o Verificador vê como "já cadastrada no operador" são as mesmas daqui: as duas telas contam a mesma
 * história (`src/data/mocks/verificador.ts`).
 */
export type StatusDaNotaDoOperador = 'Aprovado' | 'Em análise' | 'Inconsistente';

export interface MassaPorMaterial {
  papel: number;
  plastico: number;
  metal: number;
  vidro: number;
}

export interface NotaDoOperador {
  id: string;
  chave: string;
  status: StatusDaNotaDoOperador;
  cdf: string | null;
  mtr: string | null;
  /** Toneladas ainda disponíveis para certificado. Só nota aprovada gera saldo. */
  disponivel: MassaPorMaterial;
  motivo?: string;
}

const t = (papel: number, plastico: number, metal: number, vidro: number): MassaPorMaterial => ({ papel, plastico, metal, vidro });
export const SEM_MASSA = t(0, 0, 0, 0);

export function notasDoOperadorIniciais(): NotaDoOperador[] {
  return [
    { id: '1f7c02d4-8a35-4be1-9c60-52d7e1a4b938', chave: '52261011229044000168550020000034552088141077', status: 'Aprovado', cdf: 'cdf-5520.pdf', mtr: 'mtr-5520.pdf', disponivel: t(8.4, 2.6, 0, 3.1) },
    { id: '3b90ae16-47cf-4d08-b2a7-6e15c8f03d21', chave: '52261011229044000168550020000035110244786650', status: 'Aprovado', cdf: 'cdf-1102.pdf', mtr: null, disponivel: t(6, 2.2, 0, 1.9) },
    { id: '58de71b3-0c92-4a6f-8f14-a93b2d706ec5', chave: '52261203331866000142550010000231556712903318', status: 'Inconsistente', cdf: null, mtr: null, disponivel: SEM_MASSA, motivo: 'CNPJ do recebedor bloqueado' },
    { id: '6a24f9c8-b517-4e30-a1d6-07e8c54b9f12', chave: '52261108451237000141550010000188004273165521', status: 'Em análise', cdf: 'cdf-5521.pdf', mtr: 'mtr-5521.pdf', disponivel: SEM_MASSA },
    { id: '7e13d05a-f268-49b7-93ce-b4a1608d72f4', chave: '52261108451237000141550010000188007122904436', status: 'Aprovado', cdf: 'cdf-4436.pdf', mtr: 'mtr-4436.pdf', disponivel: t(4, 4.9, 3.1, 0) },
    { id: '9c46b82e-135d-4f7a-8b09-d2f07e61a5c3', chave: '52261248170935000126550010000004161530278846', status: 'Aprovado', cdf: null, mtr: 'mtr-8846.pdf', disponivel: t(0, 0, 0, 1.2) },
    { id: 'b05f3a97-62e4-4c1d-a7f8-198e4d3c6b70', chave: '52261248170935000126550010000004288104665932', status: 'Inconsistente', cdf: 'cdf-5932.pdf', mtr: 'mtr-5932.pdf', disponivel: SEM_MASSA, motivo: 'Rejeição: Erro não catalogado' },
  ];
}

export const MATERIAIS_DO_SALDO: { id: keyof MassaPorMaterial; rotulo: string }[] = [
  { id: 'papel', rotulo: 'Papel' },
  { id: 'plastico', rotulo: 'Plástico' },
  { id: 'metal', rotulo: 'Metal' },
  { id: 'vidro', rotulo: 'Vidro' },
];
export const somaDaMassa = (x: MassaPorMaterial) => x.papel + x.plastico + x.metal + x.vidro;

/** Os anos das telas do operador e o ano corrente do protótipo. */
export const ANOS_DO_OPERADOR = [2027, 2026, 2025, 2024, 2023];
export const ANO_ATUAL_DO_OPERADOR = 2026;
