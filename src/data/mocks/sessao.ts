/**
 * Mocks da sessão — perfis do login provisório e quem entra no sistema.
 *
 * O login não tem autenticação: escolhe o perfil, grava na store e redireciona
 * (docs/sistema/PLANO-AREA-GESTORA.md §3).
 *
 * `Usuario` é separado de `Entidade` de propósito: o verificador e o admin são
 * **pessoas/órgão**, não entidades gestoras — misturar os dois faria a TopBar mostrar
 * as iniciais de uma "entidade" chamada Renaldo Nikael.
 */

export type PerfilId = 'gestora' | 'verificador' | 'operador' | 'admin';

export interface Perfil {
  id: PerfilId;
  nome: string;
  descricao: string;
  icone: string;
  /** Rota inicial do perfil. `null` = ainda não existe tela. */
  rota: string | null;
}

export const PERFIS: Perfil[] = [
  {
    id: 'gestora',
    nome: 'Entidade Gestora',
    descricao: 'Envia planos e relatórios, acompanha metas e recebe certificados de massa.',
    icone: 'mdi-domain',
    rota: '/gestora',
  },
  {
    id: 'verificador',
    nome: 'Verificador de Resultados',
    descricao: 'Audita relatórios e confirma a massa recuperada declarada pelas entidades.',
    icone: 'mdi-clipboard-check-outline',
    rota: '/verificador',
  },
  {
    id: 'admin',
    nome: 'Administração (SIC)',
    descricao: 'Acompanha metas, massa recuperada e a documentação de todas as entidades.',
    icone: 'mdi-shield-account-outline',
    rota: '/admin',
  },
  {
    id: 'operador',
    nome: 'Operador Logístico',
    descricao: 'Registra coleta, transporte e destinação da massa reciclável.',
    icone: 'mdi-truck-outline',
    rota: '/operador',
  },
];

export interface Usuario {
  /** Vai no "Olá, ..." e no avatar da TopBar. */
  nome: string;
  iniciais: string;
  /** Segunda linha do cabeçalho: quem é essa pessoa no sistema. */
  identificacao: string;
}

export const USUARIOS: Record<PerfilId, Usuario> = {
  gestora: {
    nome: 'Testador Company',
    iniciais: 'TC',
    identificacao: 'Entidade gestora · CNPJ 41.536.241/0001-37',
  },
  verificador: {
    nome: 'Renaldo Nikael',
    iniciais: 'RN',
    identificacao: 'Verificador de resultados · Recicla Goiás',
  },
  admin: {
    nome: 'SIC',
    iniciais: 'SI',
    identificacao: 'Bem-vindo(a) ao sistema Recicla Goiás.',
  },
  operador: {
    nome: 'Recicla Cerrado',
    iniciais: 'RC',
    identificacao: 'Operador logístico · CNPJ 23.481.907/0001-55',
  },
};

/**
 * Itens do menu lateral por perfil, na ordem e com os ícones do sistema (homologação, 04/12/2026). Item sem tela no
 * protótipo fica com `rota: null`: aparece, mas não leva a lugar nenhum.
 */
export interface ItemMenu {
  rotulo: string;
  icone: string;
  rota: string | null;
  /** Subitens que abrem no próprio menu (no Admin: Usuários, Documentação e Massas). */
  filhos?: { rotulo: string; rota: string | null }[];
  /** Linha separando este item dos seguintes. */
  separar?: boolean;
}

const DASHBOARD = 'mdi-view-dashboard-outline';
const CONTA = 'mdi-cog-outline';
const NOTAS = 'mdi-receipt-text-outline';
const RELATORIOS = 'mdi-checkbook';

export const MENUS: Record<PerfilId, ItemMenu[]> = {
  gestora: [
    { rotulo: 'Dashboard', icone: DASHBOARD, rota: '/gestora' },
    { rotulo: 'Minha Conta', icone: CONTA, rota: null, separar: true },
    { rotulo: 'Planos', icone: 'mdi-map-outline', rota: null },
    { rotulo: 'Relatórios', icone: RELATORIOS, rota: '/gestora/relatorios' },
    { rotulo: 'Massas', icone: 'mdi-recycle', rota: null },
  ],
  verificador: [
    { rotulo: 'Dashboard', icone: DASHBOARD, rota: '/verificador' },
    { rotulo: 'Minha Conta', icone: CONTA, rota: null, separar: true },
    { rotulo: 'Notas Fiscais', icone: NOTAS, rota: '/verificador/notas-fiscais' },
    { rotulo: 'Relatórios', icone: RELATORIOS, rota: '/verificador/relatorios' },
  ],
  admin: [
    { rotulo: 'Dashboard', icone: DASHBOARD, rota: '/admin', separar: true },
    { rotulo: 'Relatórios', icone: RELATORIOS, rota: '/admin/relatorios' },
    { rotulo: 'Planos', icone: 'mdi-map-outline', rota: null },
    { rotulo: 'Parâmetros', icone: 'mdi-tune', rota: null },
    {
      rotulo: 'Usuários',
      icone: 'mdi-account-multiple-outline',
      rota: null,
      filhos: [
        { rotulo: 'Admin Comitê', rota: null },
        { rotulo: 'Verificadores de Resultados', rota: null },
        { rotulo: 'Entidades Gestoras', rota: null },
        { rotulo: 'Operadores Logísticos', rota: null },
      ],
    },
    {
      rotulo: 'Documentação',
      icone: 'mdi-file-document-multiple-outline',
      rota: null,
      filhos: [
        { rotulo: 'FAQs', rota: null },
        { rotulo: 'Não enquadramento', rota: null },
        { rotulo: 'Autodeclaratórias', rota: null },
        { rotulo: 'Empresas bloqueadas', rota: null },
        { rotulo: 'Empresas aderentes', rota: null },
      ],
    },
    {
      rotulo: 'Massas',
      icone: 'mdi-recycle',
      rota: null,
      filhos: [
        { rotulo: 'Certificados de massa', rota: null },
        { rotulo: 'Operadores com massa', rota: null },
      ],
    },
    { rotulo: 'Cadastros de operador', icone: 'mdi-clipboard-text', rota: '/admin/cadastros' },
  ],
  // Conta em complementação: até a aprovação da análise o operador só enxerga
  // Minha Conta e o próprio complemento. O Dashboard nasce depois de aprovado.
  operador: [
    { rotulo: 'Minha Conta', icone: CONTA, rota: null, separar: true },
    { rotulo: 'Complemento de cadastro', icone: 'mdi-clipboard-text-outline', rota: '/operador' },
  ],
};

/**
 * Menu do operador com o cadastro aprovado (planning de 13/11/2026): o complemento
 * passa a morar dentro de Minha Conta e as funções do operador aparecem.
 */
export const MENU_OPERADOR_APROVADO: ItemMenu[] = [
  { rotulo: 'Dashboard', icone: DASHBOARD, rota: '/operador/dashboard' },
  { rotulo: 'Minha Conta', icone: CONTA, rota: '/operador', separar: true },
  // Regras de 19/11/2026: Notas Fiscais e Saldo ganham tela para mostrar o que o período parcial suspende e o que segue.
  { rotulo: 'Notas Fiscais', icone: NOTAS, rota: '/operador/notas-fiscais' },
  { rotulo: 'Certificados de Massa', icone: 'mdi-certificate-outline', rota: '/operador/certificados' },
  { rotulo: 'Saldo', icone: 'mdi-wallet-outline', rota: '/operador/saldo' },
];

/** Bloqueio total (regras de 19/11, item 3): o acesso fica só na Minha Conta, onde se troca o documento vencido. */
export function menuDoOperadorAprovado(bloqueado: boolean): ItemMenu[] {
  return bloqueado
    ? MENU_OPERADOR_APROVADO.map((i) => (i.rotulo === 'Minha Conta' ? i : { ...i, rota: null }))
    : MENU_OPERADOR_APROVADO;
}

export interface Entidade {
  nome: string;
  cnpj: string;
  iniciais: string;
}

export const ENTIDADE_MOCK: Entidade = {
  nome: 'Testador Company',
  cnpj: '41.536.241/0001-37',
  iniciais: 'TC',
};
