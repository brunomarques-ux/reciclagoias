import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';

import { useSessaoStore } from '@/stores/sessao';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'landing',
    component: () => import('@/pages/LandingPage.vue'),
    meta: { titulo: 'Recicla Goiás · Logística Reversa' },
  },
  {
    path: '/apresentacao',
    name: 'apresentacao',
    component: () => import('@/pages/PresentationView.vue'),
    meta: { titulo: 'Apresentação' },
  },
  {
    // Deck próprio da proposta do Operador Logístico — apresentação nova,
    // separada da institucional de propósito (mesma view, outro conjunto de slides).
    path: '/apresentacao-operador',
    name: 'apresentacao-operador',
    component: () => import('@/pages/PresentationView.vue'),
    meta: { titulo: 'Apresentação · Operador Logístico', deck: 'complemento' },
  },
  {
    path: '/consulta',
    name: 'consulta',
    component: () => import('@/pages/ConsultaPage.vue'),
    meta: { titulo: 'Consulta de regularidade' },
  },
  {
    // Rota curta e canônica: é ela que vai impressa na certidão, e /consulta
    // fica sendo só a regularidade da empresa. `/consulta/validar` sobrevive
    // como alias porque os pacotes de entrega já publicados apontam pra lá.
    path: '/validar',
    alias: '/consulta/validar',
    name: 'consulta-validar',
    component: () => import('@/pages/ConsultaValidarPage.vue'),
    meta: { titulo: 'Validação de documento' },
  },

  // ----- Área logada (login provisório, sem autenticação real) -----
  {
    path: '/entrar',
    name: 'entrar',
    component: () => import('@/pages/EntrarPage.vue'),
    meta: { titulo: 'Entrar no sistema' },
  },
  {
    path: '/gestora',
    name: 'gestora',
    component: () => import('@/pages/GestoraDashboardPage.vue'),
    meta: { titulo: 'Dashboard da Entidade Gestora', requerPerfil: 'gestora' },
  },
  {
    path: '/verificador',
    name: 'verificador',
    component: () => import('@/pages/VerificadorDashboardPage.vue'),
    meta: { titulo: 'Dashboard do Verificador de Resultados', requerPerfil: 'verificador' },
  },
  {
    // Dezembro/2026: aviso de nota já cadastrada (decisões de 04/12, retorno da Sarah de 07/12, janela de 08/12).
    path: '/verificador/notas-fiscais',
    name: 'verificador-notas-fiscais',
    component: () => import('@/pages/VerificadorNotasFiscaisPage.vue'),
    meta: { titulo: 'Notas Fiscais', requerPerfil: 'verificador' },
  },
  {
    path: '/verificador/relatorios',
    name: 'verificador-relatorios',
    component: () => import('@/pages/VerificadorRelatoriosPage.vue'),
    meta: { titulo: 'Relatórios', requerPerfil: 'verificador' },
  },
  {
    path: '/verificador/relatorios/:id',
    name: 'verificador-relatorio',
    component: () => import('@/pages/VerificadorRelatorioPage.vue'),
    meta: { titulo: 'Resumo do Relatório', requerPerfil: 'verificador' },
  },
  {
    // Editar, no menu do relatório em preenchimento: a tela Incluir Relatório do sistema (vídeo da reunião de 14/12).
    path: '/verificador/relatorios/:id/editar/:etapa(notas|documentos|revisar)?',
    name: 'verificador-relatorio-editar',
    component: () => import('@/pages/VerificadorRelatorioEditarPage.vue'),
    meta: { titulo: 'Incluir Relatório', requerPerfil: 'verificador' },
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('@/pages/AdminDashboardPage.vue'),
    meta: { titulo: 'Dashboard da Administração (SIC)', requerPerfil: 'admin' },
  },
  {
    // O operador entra no sistema antes de aprovado, mas só para isto: a conta
    // nasce "em complementação" e o dashboard dele só existe depois da análise.
    path: '/operador',
    name: 'operador',
    component: () => import('@/pages/OperadorComplementoPage.vue'),
    meta: { titulo: 'Complemento de cadastro', requerPerfil: 'operador' },
  },
  {
    // Regras de 19/11/2026: o que o período parcialmente ativo suspende (nota fiscal nova) e o que segue (créditos).
    path: '/operador/notas-fiscais',
    name: 'operador-notas-fiscais',
    component: () => import('@/pages/OperadorNotasFiscaisPage.vue'),
    meta: { titulo: 'Notas Fiscais', requerPerfil: 'operador' },
  },
  {
    path: '/operador/saldo',
    name: 'operador-saldo',
    component: () => import('@/pages/OperadorSaldoPage.vue'),
    meta: { titulo: 'Saldo', requerPerfil: 'operador' },
  },
  {
    path: '/operador/dashboard',
    name: 'operador-dashboard',
    component: () => import('@/pages/OperadorDashboardPage.vue'),
    meta: { titulo: 'Dashboard do Operador Logístico', requerPerfil: 'operador' },
  },
  {
    path: '/operador/certificados',
    name: 'operador-certificados',
    component: () => import('@/pages/OperadorCertificadosPage.vue'),
    meta: { titulo: 'Certificado de Massa', requerPerfil: 'operador' },
  },
  // Relatórios e não conformidades: a mesma tela para a gestora e a Administração, como no sistema.
  {
    path: '/gestora/relatorios',
    name: 'gestora-relatorios',
    component: () => import('@/pages/RelatoriosPage.vue'),
    meta: { titulo: 'Relatórios', requerPerfil: 'gestora' },
  },
  {
    path: '/gestora/relatorios/:id/situacao',
    name: 'gestora-relatorio-situacao',
    component: () => import('@/pages/NaoConformidadesPage.vue'),
    meta: { titulo: 'Verificação de não conformidades', requerPerfil: 'gestora' },
  },
  {
    path: '/admin/relatorios',
    name: 'admin-relatorios',
    component: () => import('@/pages/RelatoriosPage.vue'),
    meta: { titulo: 'Relatórios', requerPerfil: 'admin' },
  },
  {
    path: '/admin/relatorios/:id/situacao',
    name: 'admin-relatorio-situacao',
    component: () => import('@/pages/NaoConformidadesPage.vue'),
    meta: { titulo: 'Verificação de não conformidades', requerPerfil: 'admin' },
  },
  {
    path: '/admin/cadastros',
    name: 'admin-cadastros',
    component: () => import('@/pages/AdminCadastrosPage.vue'),
    meta: { titulo: 'Cadastros de operador logístico', requerPerfil: 'admin' },
  },
  {
    path: '/admin/cadastros/:protocolo',
    name: 'admin-analise',
    component: () => import('@/pages/AdminAnalisePage.vue'),
    meta: { titulo: 'Análise do cadastro', requerPerfil: 'admin' },
  },
  {
    // Moldura de protótipo: os e-mails do complemento num cliente de e-mail, só visual.
    path: '/emails-operador',
    name: 'emails-operador',
    component: () => import('@/pages/EmailsOperadorPage.vue'),
    meta: { titulo: 'E-mails do complemento' },
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.hash) return { el: to.hash, behavior: 'smooth', top: 80 };
    return { top: 0 };
  },
});

/**
 * Guard do protótipo: sem perfil na store a área logada volta para o login, e cada
 * dashboard só abre para o seu perfil — entrar como verificador e digitar /admin
 * devolve a pessoa para o dashboard dela.
 */
router.beforeEach((to) => {
  const exigido = to.meta.requerPerfil as string | undefined;
  if (!exigido) return true;

  const sessao = useSessaoStore();
  if (!sessao.autenticado) return { name: 'entrar', query: { destino: to.fullPath } };
  if (sessao.perfilId === exigido) return true;

  return sessao.perfil?.rota ?? { name: 'entrar' };
});

/**
 * WCAG 2.4.2: as oito rotas dividiam o mesmo título de aba, e com a sessão em
 * `sessionStorage` (por aba) comparar dois dashboards lado a lado dava duas abas
 * com o mesmo nome.
 *
 * O foco NÃO é movido aqui: o `h1` das telas logadas é a saudação, e este gancho
 * também dispara nos `replace` que sincronizam o `?cenario=`.
 */
router.afterEach((to) => {
  const titulo = to.meta.titulo as string | undefined;
  document.title = titulo ? `${titulo} · Recicla Goiás` : 'Recicla Goiás · Logística Reversa';
});
