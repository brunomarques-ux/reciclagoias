// As telas do protótipo que não vieram de print do sistema: CAMADA DO PROTÓTIPO, FORA DO PRODUTO.
//
// Regra (Bruno, 26/11 e 15/12/2026): quando falta o print de uma tela, ela entra só para mostrar a mudança, e a própria
// tela avisa que é provisória. Sem isso, o time acha que a gente está propondo mudar o que já funciona: aconteceu com o
// login e, em 14/12, com a janela de vincular notas.
//
// `sistema`: o que já existe e não muda. `nosso`: o que foi montado por nós. Quando o print chegar, a tela é refeita por
// ele e o registro sai daqui.

export interface TelaProvisoria {
  /** Começo exato da rota, com `:id` no lugar do que varia. */
  rota: string;
  sistema: string;
  nosso: string;
}

export const TELAS_PROVISORIAS: readonly TelaProvisoria[] = [
  {
    rota: '/verificador/relatorios/:id/editar',
    sistema: 'Vincular notas pelo relatório, uma por vez, já existe e continua como está.',
    nosso: 'No vídeo, a tela estava vazia. A lista de notas, os documentos e o X foram montados por nós, para mostrar onde entra o aviso.',
  },
  {
    rota: '/verificador/relatorios/:id/editar/documentos',
    sistema: 'A etapa Documentos Obrigatórios já existe e continua como está.',
    nosso: 'Não vimos esta etapa. Os campos vieram de um manual antigo.',
  },
  {
    rota: '/verificador/relatorios/:id/editar/revisar',
    sistema: 'A etapa Revisar e Finalizar já existe e continua como está.',
    nosso: 'Não vimos esta etapa. A tela inteira foi montada por nós, só para o caminho ter fim.',
  },
  {
    rota: '/operador/saldo',
    sistema: 'A tela de saldo já existe e continua como está.',
    nosso: 'O botão Transferir créditos e a linha aberta foram montados por nós, para mostrar a regra de validade dos documentos.',
  },
  {
    rota: '/operador/notas-fiscais',
    sistema: 'A lista e a janela Cadastrar Nota Fiscal já existem e continuam como estão.',
    nosso: 'O menu das notas aprovadas e em análise e a janela de excluir foram montados por nós. A mudança é só o aviso de documento vencido.',
  },
  {
    rota: '/operador/certificados',
    sistema: 'A tela de certificados já existe e continua como está.',
    nosso: 'Só vimos a tela vazia. O cadastro e a lista com certificados não foram desenhados.',
  },
  {
    rota: '/gestora/relatorios',
    sistema: 'A lista de relatórios da entidade gestora já existe e continua como está.',
    nosso: 'O menu de ações foi copiado do que vimos na Administração. Falta a linha que abre, com a seta.',
  },
  {
    rota: '/admin/relatorios',
    sistema: 'A lista de relatórios da Administração já existe e continua como está.',
    nosso: 'Falta a linha que abre, com a seta: não vimos o que ela mostra.',
  },
];

export function telaProvisoria(caminho: string): TelaProvisoria | undefined {
  const limpo = caminho.replace(/\/$/, '').replace(/\/editar\/notas$/, '/editar');
  return TELAS_PROVISORIAS.find((t) => new RegExp(`^${t.rota.replace(':id', '[^/]+')}$`).test(limpo));
}
