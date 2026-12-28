// Simulador do dia a dia (08/12/2026, pedido do Bruno): as tarefas de cada pessoa no sistema, contadas do jeito de
// quem faz. "Ele quer fazer X, ele faz X." Nada de documentação aqui: nenhuma decisão, reunião, pedido ou "o que
// mudou". Isso mora na aba O que mudou de cada entrega (src/prototipo/entregas).
//
// Uma tarefa usa os cliques de uma jornada que já existe (a base) e troca só os textos: o título vira a intenção da
// pessoa ("Quero..."), a abertura fala na primeira pessoa e o "observe" diz o que ela vê, não como a tela foi
// desenhada. Assim os passos não se duplicam: se a tela mudar, a base muda e a tarefa acompanha. As tarefas da
// gestora não têm base e são escritas aqui.
//
// Contrato em ../tipos.ts. Os arquivos de dados importam só tipos e outros dados.
import type { BlocoDeFluxos, Fluxo, PassoDoFluxo, TipoDeFluxo } from '../tipos';
import { FLUXOS_ADMIN } from './admin';
import { FLUXOS_OPERADOR } from './operador';
import { FLUXOS_VALIDADE_19NOV } from './validade-19nov';
import { FLUXOS_VERIFICADOR_DEZ } from './verificador-dez';

// ── as pessoas ─────────────────────────────────────────────────────────────────────────────────────

export const BLOCOS_SIMULADOR: BlocoDeFluxos[] = [
  {
    id: 'sim-verificador',
    titulo: 'Verificador de resultados',
    simulador: {
      perfil: 'verificador',
      nome: 'Renaldo Nikael',
      papel: 'Verificador de resultados',
      curto: 'Verificador',
      rotina: 'Audita as notas fiscais das entidades e monta os relatórios de resultado.',
      inicio: '/verificador/notas-fiscais',
    },
  },
  {
    id: 'sim-operador',
    titulo: 'Operador logístico',
    simulador: {
      perfil: 'operador',
      nome: 'Recicla Cerrado',
      papel: 'Operador logístico',
      curto: 'Operador',
      rotina: 'Mantém o cadastro e os documentos da empresa em dia para poder operar no programa.',
      inicio: '/operador',
    },
  },
  {
    id: 'sim-admin',
    titulo: 'Administração (SIC)',
    simulador: {
      perfil: 'admin',
      nome: 'Analista da SIC',
      papel: 'Administração',
      rotina: 'Confere os cadastros dos operadores, devolve o que está errado e libera o acesso.',
      inicio: '/admin/cadastros',
    },
  },
  {
    id: 'sim-gestora',
    titulo: 'Entidade gestora',
    simulador: {
      perfil: 'gestora',
      nome: 'Testador Company',
      papel: 'Entidade gestora',
      curto: 'Gestora',
      rotina: 'Acompanha a documentação, os prazos e o que ainda pode fazer em cada ano.',
      inicio: '/gestora',
    },
  },
];

// ── como uma tarefa nasce de uma jornada ───────────────────────────────────────────────────────────

/** O texto de um passo: `observar: null` tira a nota do passo. Passo que não aparece fica com o texto da base. */
type TextoDoPasso = { fazer?: string; observar?: string | null };

interface Tarefa {
  id: string;
  bloco: BlocoDeFluxos['id'];
  /** Do dia a dia ou quando algo sai do esperado. */
  momento: 'dia-a-dia' | 'imprevisto';
  /** A intenção, na voz da pessoa: "Quero cadastrar as notas que auditei". */
  titulo: string;
  apresentacao: string;
  resultado: string;
  passos?: Record<number, TextoDoPasso>;
}

const TIPO: Record<Tarefa['momento'], TipoDeFluxo> = { 'dia-a-dia': 'principal', imprevisto: 'excecao' };

const BASES: readonly Fluxo[] = [...FLUXOS_VERIFICADOR_DEZ, ...FLUXOS_OPERADOR, ...FLUXOS_ADMIN, ...FLUXOS_VALIDADE_19NOV];

function aPartirDe(baseId: string, t: Tarefa): Fluxo {
  const base = BASES.find((f) => f.id === baseId);
  if (!base) throw new Error(`simulador: a jornada base "${baseId}" não existe (tarefa ${t.id})`);
  const passos: PassoDoFluxo[] = base.passos.map((p, i) => {
    const novo = t.passos?.[i];
    const { capitulo: _capitulo, ...semCapitulo } = p;
    const passo: PassoDoFluxo = { ...semCapitulo, fazer: novo?.fazer ?? p.fazer };
    const observar = novo && 'observar' in novo ? novo.observar : p.observar;
    if (observar) passo.observar = observar;
    else delete passo.observar;
    return passo;
  });
  return {
    id: t.id,
    bloco: t.bloco,
    tipo: TIPO[t.momento],
    titulo: t.titulo,
    apresentacao: t.apresentacao,
    resultado: t.resultado,
    regras: [],
    inicio: base.inicio,
    passos,
  };
}

// ── verificador ────────────────────────────────────────────────────────────────────────────────────

const VERIFICADOR: Fluxo[] = [
  aPartirDe('verificador-dez-adicionar', {
    id: 'sim-verificador-cadastrar-notas',
    bloco: 'sim-verificador',
    momento: 'dia-a-dia',
    titulo: 'Quero cadastrar as notas que auditei',
    apresentacao: 'Auditei duas notas fiscais e quero colocá-las na minha listagem, com as massas e os documentos.',
    resultado: 'As duas notas entram na listagem, já salvas.',
    passos: {
      0: { observar: 'A janela abre com a nota à esquerda e a lista à direita, ainda vazia.' },
      1: { observar: 'A chave se organiza de 4 em 4 e o total da nota vai somando.' },
      2: { observar: 'Cada documento mostra o nome do arquivo e o X para trocar.' },
      4: { observar: 'Esta chave já foi cadastrada por um operador. A nota entra assim mesmo, com o aviso vermelho.' },
    },
  }),
  aPartirDe('verificador-dez-aviso-na-lista', {
    id: 'sim-verificador-notas-com-aviso',
    bloco: 'sim-verificador',
    momento: 'dia-a-dia',
    titulo: 'Quero ver quais notas minhas já estão em outro lugar',
    apresentacao: 'Quero saber quais notas da minha listagem outra pessoa também cadastrou, e o que faço com elas.',
    resultado: 'Você filtra só essas notas e sabe o que fazer com cada uma.',
    passos: {
      0: { observar: 'A listagem fica só com as notas com aviso.' },
      1: { observar: 'A dica explica o aviso e diz o que fazer com a nota.' },
    },
  }),
  aPartirDe('verificador-dez-vincular', {
    id: 'sim-verificador-vincular',
    bloco: 'sim-verificador',
    momento: 'dia-a-dia',
    titulo: 'Quero vincular notas a um relatório',
    apresentacao: 'Tenho duas notas sem relatório e quero colocá-las no relatório anual de uma entidade.',
    resultado: 'As notas ficam no relatório, e você vê antes o risco de cada uma.',
    passos: {
      1: { observar: 'A nota que outro usuário também cadastrou fica em vermelho, no alto da lista, com o risco ao lado.' },
      2: { observar: 'As duas notas ganham o vínculo.' },
    },
  }),
  aPartirDe('verificador-dez-vincular-no-relatorio', {
    id: 'sim-verificador-montar-relatorio',
    bloco: 'sim-verificador',
    momento: 'dia-a-dia',
    titulo: 'Quero montar o relatório e finalizar',
    apresentacao: 'Estou preenchendo o relatório de uma entidade: faltam duas notas e os documentos.',
    resultado: 'As notas entram pela chave, os documentos ficam anexados e a entidade é avisada.',
  }),
  aPartirDe('verificador-dez-relatorio-nao-enviado', {
    id: 'sim-verificador-conferir-relatorio',
    bloco: 'sim-verificador',
    momento: 'dia-a-dia',
    titulo: 'Quero conferir um relatório antes de enviar',
    apresentacao: 'Antes de enviar o relatório, quero ver se alguma nota dele pode dar problema.',
    resultado: 'Você vê qual nota pode deixar o relatório não conforme e o que fazer antes do envio.',
  }),
  aPartirDe('verificador-dez-ver-relatorio', {
    id: 'sim-verificador-abrir-relatorio',
    bloco: 'sim-verificador',
    momento: 'dia-a-dia',
    titulo: 'Quero abrir o relatório onde uma nota está',
    apresentacao: 'Uma nota com aviso já está num relatório. Quero abrir esse relatório para decidir o que fazer.',
    resultado: 'Da nota você chega ao relatório, sem procurar.',
    passos: {
      1: { observar: 'O relatório já foi enviado, e a nota está marcada: usada em outro relatório.' },
    },
  }),
  aPartirDe('verificador-dez-tirar-e-desfazer', {
    id: 'sim-verificador-tirar-nota',
    bloco: 'sim-verificador',
    momento: 'imprevisto',
    titulo: 'Marquei uma nota a mais e quero tirar',
    apresentacao: 'Marquei notas demais e só percebi na hora de vincular.',
    resultado: 'Você tira a nota na própria janela e tem 5 segundos para voltar atrás.',
  }),
  aPartirDe('verificador-dez-editar', {
    id: 'sim-verificador-corrigir-nota',
    bloco: 'sim-verificador',
    momento: 'imprevisto',
    titulo: 'Digitei uma nota errado e quero corrigir',
    apresentacao: 'Acabei de adicionar uma nota com a massa errada e quero corrigir antes de sair.',
    resultado: 'A nota volta para o formulário, você corrige e ela fica salva de novo.',
  }),
  aPartirDe('verificador-dez-chave-repetida', {
    id: 'sim-verificador-nota-repetida',
    bloco: 'sim-verificador',
    momento: 'imprevisto',
    titulo: 'Tentei cadastrar uma nota que já estava na minha lista',
    apresentacao: 'Sem perceber, vou cadastrar de novo uma nota que já está na minha listagem.',
    resultado: 'O campo avisa na hora e a nota não entra duas vezes.',
  }),
  aPartirDe('verificador-dez-sair-sem-adicionar', {
    id: 'sim-verificador-sair-sem-adicionar',
    bloco: 'sim-verificador',
    momento: 'imprevisto',
    titulo: 'Preenchi a nota e cliquei em Concluir sem adicionar',
    apresentacao: 'Digitei a nota inteira e fui direto em Concluir. Não quero perder o que preenchi.',
    resultado: 'A janela avisa antes de fechar, e você salva a nota ali mesmo.',
  }),
];

// ── operador ───────────────────────────────────────────────────────────────────────────────────────

const OPERADOR: Fluxo[] = [
  aPartirDe('operador-preencher-e-enviar', {
    id: 'sim-operador-enviar-cadastro',
    bloco: 'sim-operador',
    momento: 'dia-a-dia',
    titulo: 'Quero completar meu cadastro e enviar para pré-análise',
    apresentacao: 'Fiz o pré-cadastro da empresa. Agora quero completar os dados e mandar para a análise.',
    resultado: 'O cadastro fica Enviado, e você ainda pode corrigir até a análise começar.',
    passos: {
      0: { observar: 'Razão social, CNPJ e e-mail já vêm do pré-cadastro. O que falta preencher tem asterisco.' },
      1: { observar: 'Cada documento já está anexado, um por linha.' },
      2: { observar: null },
      4: { observar: 'A revisão mostra cada etapa, com Editar para voltar a ela.' },
      5: { observar: 'O termo abre antes do envio. Sem marcar que concorda, o cadastro não vai.' },
      6: { observar: 'O cadastro está Enviado. Enquanto a análise não começa, cada bloco ainda tem Editar.' },
    },
  }),
  aPartirDe('operador-corrigir-e-reenviar', {
    id: 'sim-operador-corrigir-devolvido',
    bloco: 'sim-operador',
    momento: 'dia-a-dia',
    titulo: 'Quero corrigir o que a análise me devolveu',
    apresentacao: 'A análise devolveu meu cadastro: o telefone está errado e o alvará foi recusado. Quero corrigir e reenviar.',
    resultado: 'O cadastro volta para pré-análise com o telefone e o alvará corrigidos.',
    passos: {
      0: { observar: 'O motivo escrito pelo analista aparece junto do campo. O que já foi conferido fica travado.' },
      2: { observar: 'O arquivo recusado continua na lista para consulta. Os outros documentos já estão conferidos.' },
      3: { observar: 'O arquivo novo aparece destacado e ainda dá para baixar ou excluir.' },
    },
  }),
  aPartirDe('operador-editar-antes-da-analise', {
    id: 'sim-operador-trocar-dado',
    bloco: 'sim-operador',
    momento: 'dia-a-dia',
    titulo: 'Quero trocar um dado que já enviei',
    apresentacao: 'Mandei o cadastro, mas o telefone mudou. A análise ainda não começou e quero corrigir.',
    resultado: 'O telefone novo fica no cadastro, sem precisar reenviar.',
    passos: {
      1: { observar: 'A etapa abre como no formulário, com Cancelar e Salvar alterações.' },
    },
  }),
  aPartirDe('validade-19nov-l2-regularizacao', {
    id: 'sim-operador-regularizar',
    bloco: 'sim-operador',
    momento: 'dia-a-dia',
    titulo: 'Meu alvará venceu e quero regularizar',
    apresentacao: 'O alvará da empresa venceu e eu ainda não troquei. Quero entender o que posso fazer e mandar o novo.',
    resultado: 'O alvará novo vai para conferência, e você sabe o que fica suspenso até lá.',
    passos: {
      0: { observar: 'O e-mail dá o prazo para trocar e diz o que fica suspenso até lá.' },
      1: { observar: 'O cadastro entra em pré-bloqueio por 30 dias. O menu continua funcionando.' },
      5: { observar: 'Só o alvará aceita troca. As outras etapas ficam para consulta.' },
    },
  }),
  aPartirDe('operador-envio-com-campo-faltando', {
    id: 'sim-operador-campo-faltando',
    bloco: 'sim-operador',
    momento: 'imprevisto',
    titulo: 'Tentei enviar e faltava um campo',
    apresentacao: 'Quero enviar o cadastro, mas esqueci de preencher um campo.',
    resultado: 'O sistema diz o que falta e onde, e você envia depois de preencher.',
    passos: {
      1: { observar: 'O bloco Estrutura e capacidade avisa o que falta.' },
      2: { observar: 'A janela diz qual campo falta e em qual etapa, e não envia.' },
      3: { observar: 'O campo aparece em vermelho, com o que preencher.' },
    },
  }),
  aPartirDe('operador-envio-sem-documento', {
    id: 'sim-operador-sem-documento',
    bloco: 'sim-operador',
    momento: 'imprevisto',
    titulo: 'A cooperativa não tem um dos documentos',
    apresentacao: 'A prefeitura ainda não liberou o nosso alvará, mas quero enviar o cadastro assim mesmo.',
    resultado: 'Você responde Não, escreve a justificativa e envia. A equipe lê a justificativa na pré-análise.',
  }),
  aPartirDe('operador-envio-sem-concordar', {
    id: 'sim-operador-termo',
    bloco: 'sim-operador',
    momento: 'imprevisto',
    titulo: 'Tentei enviar sem concordar com o termo',
    apresentacao: 'Quero enviar logo o cadastro e passo direto pelo termo.',
    resultado: 'O sistema pede para marcar que você leu e concorda, e o termo fica guardado para reler.',
  }),
  aPartirDe('operador-analise-comecou-na-edicao', {
    id: 'sim-operador-analise-comecou',
    bloco: 'sim-operador',
    momento: 'imprevisto',
    titulo: 'A pré-análise começou enquanto eu editava',
    apresentacao: 'Estou mudando um dado do cadastro enviado, mas a equipe começa a análise antes de eu salvar.',
    resultado: 'Você entende por que a mudança não entrou e acompanha a análise.',
    passos: {
      1: { observar: 'Neste exemplo, a análise começa no instante em que você salva.' },
    },
  }),
  aPartirDe('validade-19nov-l3-bloqueio-total', {
    id: 'sim-operador-bloqueado',
    bloco: 'sim-operador',
    momento: 'imprevisto',
    titulo: 'Meu cadastro foi bloqueado e quero voltar a operar',
    apresentacao: 'O prazo para trocar o alvará acabou e meu cadastro foi bloqueado. Quero mandar o documento novo.',
    resultado: 'O alvará novo vai para conferência. O acesso volta quando a equipe conferir o documento.',
  }),
];

// ── administração ──────────────────────────────────────────────────────────────────────────────────

const ADMIN: Fluxo[] = [
  aPartirDe('admin-conferir-e-devolver', {
    id: 'sim-admin-devolver',
    bloco: 'sim-admin',
    momento: 'dia-a-dia',
    titulo: 'Quero conferir um cadastro e devolver o que está errado',
    apresentacao: 'Chegou o cadastro da Recicla Cerrado. Quero conferir e devolver o que precisa ser corrigido.',
    resultado: 'O cadastro fica Devolvido, e o operador recebe o que corrigir.',
    passos: {
      0: { observar: 'A fila mostra a situação de cada cadastro e quem está analisando. Analisar assume o cadastro.' },
      1: { observar: 'Os dados ficam só para consulta. O problema se aponta no bloco.' },
      5: { observar: 'O motivo salvo vira texto, com o lápis para editar.' },
      6: { observar: 'A mensagem já vem montada com as pendências e pode ser editada.' },
    },
  }),
  aPartirDe('admin-reanalisar-e-aprovar', {
    id: 'sim-admin-aprovar',
    bloco: 'sim-admin',
    momento: 'dia-a-dia',
    titulo: 'Quero aprovar um cadastro que voltou corrigido',
    apresentacao: 'A Recicla Cerrado corrigiu o que eu devolvi. Quero conferir de novo e ativar.',
    resultado: 'O cadastro fica Ativo, e o operador ganha o acesso completo.',
    passos: {
      0: { observar: 'O cadastro voltou como Enviado, na data do reenvio.' },
      1: { observar: 'Os dados corrigidos ficam só para consulta. A conferência é a dos documentos.' },
      2: { observar: 'O arquivo novo aparece em destaque, junto do motivo anterior.' },
      4: { observar: 'O operador recebe o e-mail de ativação e ganha o acesso completo.' },
    },
  }),
  aPartirDe('admin-abrir-documento', {
    id: 'sim-admin-ver-documento',
    bloco: 'sim-admin',
    momento: 'dia-a-dia',
    titulo: 'Quero abrir um documento para conferir',
    apresentacao: 'Antes de marcar se o alvará está certo, quero ver o arquivo.',
    resultado: 'Você vê o arquivo sem sair da análise.',
    passos: {
      2: { observar: 'Fechar volta para a análise.' },
    },
  }),
  aPartirDe('admin-ver-termo', {
    id: 'sim-admin-termo',
    bloco: 'sim-admin',
    momento: 'dia-a-dia',
    titulo: 'Quero saber se o operador aceitou o termo',
    apresentacao: 'Antes de analisar, quero ver quando a Recicla Cerrado aceitou o termo e o que ele diz.',
    resultado: 'Você vê quando e por quem o termo foi aceito, e lê o texto.',
  }),
  aPartirDe('validade-19nov-l4-admin', {
    id: 'sim-admin-documento-novo',
    bloco: 'sim-admin',
    momento: 'dia-a-dia',
    titulo: 'Quero conferir o alvará novo de um operador',
    apresentacao: 'O alvará da Recicla Cerrado venceu e ela mandou o novo. Quero conferir para liberar o acesso.',
    resultado: 'O alvará novo é aceito e o operador volta a ter acesso completo.',
  }),
  aPartirDe('admin-salvar-sem-descricao', {
    id: 'sim-admin-motivo-vazio',
    bloco: 'sim-admin',
    momento: 'imprevisto',
    titulo: 'Tentei salvar o motivo sem descrever',
    apresentacao: 'Vou recusar um documento, mas esqueço de escrever a descrição do motivo.',
    resultado: 'O campo pede a descrição, que vai no e-mail para o operador.',
  }),
];

// ── entidade gestora (sem base: escritas aqui) ─────────────────────────────────────────────────────

const GESTORA: Fluxo[] = [
  {
    id: 'sim-gestora-documentacao',
    bloco: 'sim-gestora',
    tipo: 'principal',
    titulo: 'Quero ver como está a documentação deste ano',
    apresentacao: 'Quero saber quantos planos, relatórios e certificados já foram enviados e quais prazos estão correndo.',
    resultado: 'Você vê a documentação do ano e os dois prazos.',
    regras: [],
    inicio: { rota: '/gestora', perfil: 'gestora' },
    passos: [
      {
        fazer: 'Veja o Status da Documentação.',
        observar: 'Planos, relatórios e certificados, cada um com o total e a conta por situação.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: 'Planos 2024', exato: true }, rotulo: 'Planos do ano' },
          { tipo: 'olhar', alvo: { texto: 'Relatórios 2024', exato: true }, rotulo: 'Relatórios do ano' },
        ],
      },
      {
        fazer: 'Veja os prazos de planos e de relatórios.',
        acoes: [
          { tipo: 'olhar', alvo: { texto: 'Prazo · Planos 2024' }, rotulo: 'Prazo dos planos' },
          { tipo: 'olhar', alvo: { texto: 'Prazo · Relatórios 2024' }, rotulo: 'Prazo dos relatórios' },
        ],
      },
    ],
  },
  {
    id: 'sim-gestora-periodo-restritivo',
    bloco: 'sim-gestora',
    tipo: 'principal',
    titulo: 'Quero saber o que ainda posso fazer depois do prazo',
    apresentacao: 'O prazo dos planos terminou, mas a diretoria liberou algumas ações. Quero saber quais e até quando.',
    resultado: 'Você sabe quais ações estão liberadas e até que dia.',
    regras: [],
    inicio: { rota: '/gestora', perfil: 'gestora' },
    passos: [
      {
        fazer: 'No prazo dos planos, clique em Ver as ações liberadas.',
        acoes: [{ tipo: 'clicar', alvo: { papel: 'button', nome: 'ações liberadas' }, rotulo: 'Ver as ações liberadas' }],
      },
      {
        // sem "olhar" aqui: com o popover aberto, o Entendi do painel contaria como clique fora e fecharia o popover
        fazer: 'Leia o que está liberado e até quando. Depois, clique em Fechar.',
        observar: 'O popover explica o período e lista as ações que ainda dá para fazer.',
        acoes: [{ tipo: 'clicar', alvo: { papel: 'button', nome: 'Fechar', exato: true } }],
      },
    ],
  },
  {
    id: 'sim-gestora-outro-ano',
    bloco: 'sim-gestora',
    tipo: 'principal',
    titulo: 'Quero ver como foi o ano passado',
    apresentacao: 'Quero comparar a documentação deste ano com a do ano anterior.',
    resultado: 'A tela inteira passa para o ano escolhido.',
    regras: [],
    inicio: { rota: '/gestora', perfil: 'gestora' },
    passos: [
      {
        fazer: 'No seletor de ano, clique em 2023.',
        observar: 'A documentação e os prazos passam para 2023.',
        acoes: [
          { tipo: 'clicar', alvo: { papel: 'button', nome: '2023', exato: true }, rotulo: 'Escolha 2023' },
          { tipo: 'olhar', alvo: { texto: 'Planos 2023', exato: true }, rotulo: 'Os números de 2023' },
        ],
      },
    ],
  },
];

export const FLUXOS_SIMULADOR: Fluxo[] = [...VERIFICADOR, ...OPERADOR, ...ADMIN, ...GESTORA];
