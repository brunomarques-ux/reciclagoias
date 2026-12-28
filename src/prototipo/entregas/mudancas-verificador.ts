// O que mudou na entrega "Verificador: nota já cadastrada": CAMADA DO PROTÓTIPO, FORA DO PRODUTO.
//
// Um registro por mudança, agrupado por dia. Cada registro tem a imagem de como era (com os pontos de mudança
// marcados) e o que destacar na tela codada: o botão "Ver na tela" abre a rota com o perfil, faz o preparo rápido
// (abre o menu, a janela...) e desenha só os destaques daquele registro (RealceDaMudanca.vue).
//
// As imagens de 08/12 saem da seção da Sarah no Figma (`Recicla Goiás - Figma`, página 06, seção 6684:2472) e já
// trazem os marcadores roxos do arquivo. As de 04/12 saem das réplicas do sistema atual (6606:2, 6608:204, 6608:624)
// e os marcadores são desenhados por cima, em porcentagem da imagem. As de 15/12 são deste protótipo como estava antes.
import type { Acao, Alvo } from '../fluxos/tipos';
import type { DiaDeMudancas } from './catalogo';
import { TELAS_DO_FIGMA } from './telas-do-figma';

const NOTAS = '/verificador/notas-fiscais';
const LIMPAR = ['rg:verificador:*'];
const IMG = '/img/changelog/verificador';
const JANELA: Alvo = { papel: 'dialog', nome: 'Adicionar notas fiscais' };
const NA_JANELA = (nome: string, exato = false): Alvo => ({ papel: 'textbox', nome, exato, dentro: JANELA });

/** Chaves de exemplo (inventadas, formato real), as mesmas das jornadas. */
const CHAVE_ENVIADA = '5226 1011 2290 4400 0168 5500 2000 0034 5520';
const CHAVE_NOVA = '5226 1108 4512 3700 0141 5500 1000 0188 0057 1190 2287';
const CHAVE_DO_OPERADOR = '5226 1108 4512 3700 0141 5500 1000 0188 0042 7316 5521';
const CHAVE_JA_NA_LISTA = '5226 1108 4512 3700 0141 5500 1000 0187 4419 0761 3385';
const RELATORIO_ENVIADO = '/verificador/relatorios/a81d5e07-2c3b-4f96-8e1a-0b7c64f2d915';
const RELATORIO_NAO_ENVIADO = '/verificador/relatorios/c4b09e72-5f18-4d2a-b631-9e8a07d3c258';

/** Abre a janela Adicionar nota e adiciona duas notas, a segunda já cadastrada por um operador. */
const DUAS_NOTAS: Acao[] = [
  { tipo: 'clicar', alvo: { papel: 'button', nome: 'Cadastrar Nota' } },
  { tipo: 'digitar', alvo: NA_JANELA('Chave de acesso'), texto: CHAVE_NOVA },
  { tipo: 'digitar', alvo: NA_JANELA('Papel', true), texto: '8' },
  { tipo: 'digitar', alvo: NA_JANELA('Metal', true), texto: '2' },
  { tipo: 'clicar', alvo: { papel: 'button', nome: 'Adicionar nota', exato: true, dentro: JANELA } },
  { tipo: 'digitar', alvo: NA_JANELA('Chave de acesso'), texto: CHAVE_DO_OPERADOR },
  { tipo: 'digitar', alvo: NA_JANELA('Papel', true), texto: '12' },
  { tipo: 'digitar', alvo: NA_JANELA('Plástico', true), texto: '4' },
  { tipo: 'clicar', alvo: { papel: 'button', nome: 'Adicionar nota', exato: true, dentro: JANELA } },
];

export const MUDANCAS_VERIFICADOR: DiaDeMudancas[] = [
  {
    data: '28/12/2026',
    titulo: 'Ajuste da homologação de 23/12',
    resumo: 'A janela Adicionar notas avisa antes de fechar com uma nota que ainda não foi adicionada. Figma: página 05, seção Ajustes pedidos pela homologação, linha L2.',
    mudancas: [
      {
        id: 'h1-sair-sem-adicionar',
        codigo: 'H1',
        titulo: 'A janela avisa antes de perder a nota',
        pedido: 'Sarah e Flávio, 23/12',
        antes: 'Quem preenchia a nota e clicava em Concluir, sem clicar em Adicionar nota, perdia o que digitou. A janela fechava sem avisar.',
        depois:
          'A janela continua aberta. O rodapé diz qual nota não foi adicionada e oferece Adicionar e concluir ou Sair sem adicionar. O formulário segue aberto: quem mexe nele continua a nota. Vale também para o X, o clique fora, a tecla Esc e a edição não salva.',
        imagem: {
          src: `${IMG}/h1-janela-antes.png`,
          alt: 'Janela Adicionar notas fiscais com uma nota preenchida e só o botão Concluir no rodapé',
          marcas: [{ n: 1, x: 87, y: 88.5, w: 11.5, h: 9 }],
          foco: 100,
        },
        tela: {
          ...TELAS_DO_FIGMA['a28dez-l2-1']!,
          destaques: [{ alvo: { texto: 'ainda não foi adicionada', dentro: JANELA }, rotulo: 'O aviso, no lugar do Concluir' }],
        },
      },
    ],
  },
  {
    data: '15/12/2026',
    titulo: 'Reunião com a Sarah de 14/12',
    resumo:
      'O aviso passa a ser explicado ao passar o mouse, a janela de vincular mostra as notas e deixa tirar e desfazer, e o vínculo por dentro do relatório ganha o mesmo aviso. Figma: página 05, seção Ajustes da reunião com a Sarah, 14/12.',
    mudancas: [
      {
        id: 'm1-dica-do-aviso',
        codigo: 'M1',
        titulo: 'A explicação do aviso aparece ao passar o mouse',
        pedido: 'Sarah, 14/12',
        antes: 'O selo abria uma janela, que cobria a listagem e pedia um clique em Fechar a cada nota.',
        depois: 'Ao passar o mouse no selo, uma dica diz onde a nota também está, o risco ao vincular e o que fazer. Vale na listagem, no vínculo e no resumo do relatório. Pelo teclado, abre com o foco; no toque, com um toque.',
        imagem: {
          src: `${IMG}/m1-janela-do-aviso-antes.png`,
          alt: 'Listagem de notas com a janela Nota fiscal já cadastrada aberta',
          marcas: [{ n: 1, x: 32.6, y: 33.3, w: 34.7, h: 33.3 }],
        },
        tela: { ...TELAS_DO_FIGMA['s14dez-l1-1']!, destaques: [{ alvo: { papel: 'button', nome: 'Já cadastrada no operador' }, rotulo: 'Passe o mouse aqui' }] },
      },
      {
        id: 'm2-filtro-por-outro-usuario',
        codigo: 'M2',
        titulo: 'O filtro diz por quem a nota foi cadastrada',
        pedido: 'Sarah, 14/12',
        antes: 'A primeira opção do filtro Nota já cadastrada era "Com aviso", que não dizia que aviso era.',
        depois: 'A opção passa a ser "Por outro usuário (qualquer origem)", seguida de "Em outro verificador" e "No operador".',
        imagem: {
          src: `${IMG}/m3-linha-aberta-antes.png`,
          alt: 'Listagem de notas como estava, com o filtro no alto',
          marcas: [{ n: 1, x: 22, y: 0.5, w: 74, h: 15 }],
        },
        tela: { ...TELAS_DO_FIGMA['s14dez-l1-3']!, destaques: [{ alvo: { papel: 'combobox', nome: 'Nota já cadastrada' }, rotulo: 'Por outro usuário (qualquer origem)' }] },
      },
      {
        id: 'm3-janela-vincular',
        codigo: 'M3',
        titulo: 'A janela de vincular mostra as notas, com desfazer',
        pedido: 'Sarah, 14/12, e Bruno, 15/12',
        antes: 'A janela só contava as notas. Para tirar uma, era preciso voltar à listagem e desmarcar.',
        depois: 'O relatório de destino fica à esquerda e as notas à direita, as com aviso primeiro. O X tira a nota ali mesmo: a linha fica riscada no lugar, com 5 segundos para desfazer. O botão diz quantas notas vão.',
        imagem: {
          src: `${IMG}/m4-janela-vincular-antes.png`,
          alt: 'Janela Vincular Nota Fiscal como estava, só com a contagem de notas',
          marcas: [{ n: 1, x: 31.8, y: 24.2, w: 36.3, h: 51.7 }],
        },
        tela: {
          ...TELAS_DO_FIGMA['s14dez-l4-2']!,
          destaques: [
            { alvo: { papel: 'region', nome: 'Notas selecionadas' }, rotulo: 'As notas, com o X em cada uma' },
            { alvo: { papel: 'button', nome: 'Vincular 3 notas' }, rotulo: 'Quantas notas vão' },
          ],
        },
      },
      {
        id: 'm4-vincular-no-relatorio',
        codigo: 'M4',
        titulo: 'Vincular por dentro do relatório, com o aviso',
        pedido: 'Sarah, 14/12',
        antes: 'O protótipo não tinha a tela em que o verificador edita o relatório. No sistema, a janela de vincular dali não diz que outro usuário também cadastrou a nota.',
        depois: 'A tela Incluir Relatório entra no protótipo, pelo menu do relatório em preenchimento. A nota já cadastrada por outro usuário vincula sem bloqueio, com o aviso na própria linha, e o X desvincula com 5 segundos para desfazer.',
        imagem: {
          src: `${IMG}/m5-relatorios-antes.png`,
          alt: 'Listagem de relatórios como estava, só com Visualizar',
          marcas: [{ n: 1, x: 87, y: 44, w: 9, h: 18 }],
        },
        tela: {
          ...TELAS_DO_FIGMA['s14dez-l5-3']!,
          destaques: [
            { alvo: { texto: 'Nota vinculada a este relatório' }, rotulo: 'Vinculou, sem bloquear' },
            { alvo: { papel: 'region', nome: 'Notas vinculadas' }, rotulo: 'O aviso na linha e o X para desvincular' },
          ],
        },
      },
      {
        id: 'm5-cadastrar-e-vincular',
        codigo: 'M5',
        titulo: 'Nota ainda não cadastrada: cadastra e vincula',
        pedido: 'Sarah, 14/12',
        antes: 'Faltava o caminho de quem digita, no relatório, a chave de uma nota que ainda não cadastrou e que outro usuário já tem.',
        depois: 'A mensagem embaixo do campo diz que a nota não está cadastrada e, se for o caso, onde ela já está. Cadastrar nota cadastra e já vincula. Em aberto com a Sarah: de onde vêm os pesos dessa nota.',
        imagem: {
          src: `${IMG}/m5-relatorios-antes.png`,
          alt: 'Listagem de relatórios como estava, sem a edição do relatório',
          marcas: [{ n: 1, x: 87, y: 52, w: 9, h: 5 }],
        },
        tela: { ...TELAS_DO_FIGMA['s14dez-l6-2']!, destaques: [{ alvo: { papel: 'button', nome: 'Cadastrar nota', exato: true }, rotulo: 'Cadastra e vincula de uma vez' }] },
      },
    ],
  },
  {
    data: '08/12/2026',
    titulo: 'Retorno da Sarah e janela Adicionar nota',
    resumo:
      'Os quatro pontos que a Sarah levantou em 07/12 sobre o desenho de 04/12 e a janela de adicionar nota redesenhada e escolhida em 08/12. O L2 saiu: a Sarah preferiu manter o texto de 04/12 na janela do aviso, que já manda desvincular a nota do relatório. O L7 o sistema já faz: fica registrado, sem trabalho para o desenvolvimento.',
    mudancas: [
      {
        id: 'l1-ver-relatorio',
        codigo: 'L1',
        titulo: 'Ver relatório no menu da nota',
        pedido: 'Sarah, 07/12, ponto 1',
        antes: 'O menu da nota vinculada tinha Desvincular do relatório. Desvinculada ali, a nota perdia a referência do relatório e o verificador não achava onde trocá-la.',
        depois: 'Desvincular sai do menu. Entra Ver relatório, que abre o resumo do relatório onde a nota está, para resolver lá.',
        imagem: {
          src: `${IMG}/l1-menu-antes.png`,
          alt: 'Listagem de notas do desenho de 04/12, com o menu da nota aberto e Desvincular do relatório marcado',
          zoom: { x: 84, y: 63, escala: 2.8 },
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [{ tipo: 'clicar', alvo: { papel: 'button', nome: `Ações da nota ${CHAVE_ENVIADA}` } }],
          destaques: [{ alvo: { papel: 'menuitem', nome: 'Ver relatório' }, rotulo: 'Novo: Ver relatório' }],
        },
      },
      // L2 (a janela do aviso trocava "exclua ou desvincule do relatório" por "use Ver relatório") foi desfeito em
      // 08/12, a pedido da Sarah: o texto de 04/12 já diz o que fazer. A imagem l2-janela-aviso-antes.png fica no
      // public como registro. O código L2 não é reaproveitado, para seguir batendo com as linhas do Figma.
      {
        id: 'l3-selo-enviado',
        codigo: 'L3',
        titulo: 'Selo do relatório enviado',
        pedido: 'Sarah, 07/12, ponto 2',
        antes: 'No relatório enviado, o selo dizia "Colidência: já cadastrada no operador", igual ao aviso preventivo da listagem.',
        depois: 'No relatório, o selo fala de relatório: "Colidência: nota usada em outro relatório".',
        imagem: {
          src: `${IMG}/l3-selo-enviado-antes.png`,
          alt: 'Resumo do relatório enviado do desenho de 04/12, com o selo da nota marcado',
          foco: 76,
          zoom: { x: 24, y: 75, escala: 2.8 },
        },
        tela: {
          rota: RELATORIO_ENVIADO,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [{ tipo: 'rolar', alvo: { papel: 'heading', nome: 'Listagem de Notas Fiscais' } }],
          destaques: [
            { alvo: { papel: 'button', nome: 'Colidência: nota usada em outro relatório' }, rotulo: 'Texto novo do selo' },
            { alvo: { texto: '1 nota em colidência' }, rotulo: 'Contagem do bloco' },
          ],
        },
      },
      {
        id: 'l4-selo-nao-enviado',
        codigo: 'L4',
        titulo: 'Selo do relatório ainda não enviado',
        pedido: 'Sarah, 07/12, pontos 2 e 3',
        antes: 'O relatório ainda não enviado mostrava o mesmo selo e a mesma contagem de colidência do relatório enviado.',
        depois: 'Antes do envio, sem a palavra colidência: o selo diz "Nota usada em outro relatório" e a contagem do bloco acompanha.',
        imagem: {
          src: `${IMG}/l4-selo-nao-enviado-antes.png`,
          alt: 'Resumo do relatório não enviado do desenho de 04/12, com a contagem e o selo marcados',
          foco: 72,
          zoom: { x: 26, y: 70, escala: 2.4 },
        },
        tela: {
          rota: RELATORIO_NAO_ENVIADO,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [{ tipo: 'rolar', alvo: { papel: 'heading', nome: 'Listagem de Notas Fiscais' } }],
          destaques: [
            { alvo: { papel: 'button', nome: 'Nota usada em outro relatório' }, rotulo: 'Selo sem colidência' },
            { alvo: { texto: '1 nota usada em outro relatório' }, rotulo: 'Contagem do bloco' },
          ],
        },
      },
      {
        id: 'l5-janela-enviado',
        codigo: 'L5',
        titulo: 'Janela do relatório enviado, afirmativa',
        pedido: 'Sarah, 07/12, ponto 3',
        antes: 'O título dizia colidência e o texto dizia que a nota "também está cadastrada" e que o relatório "pode ficar" não conforme: dois estados misturados.',
        depois: 'No relatório enviado, a janela afirma em duas frases: a nota foi usada em outro relatório e este relatório está não conforme por colidência. Desde 15/12, o texto aparece na dica do selo, sem janela.',
        imagem: {
          src: `${IMG}/l5-janela-enviado-antes.png`,
          alt: 'Janela Nota fiscal em colidência do desenho de 04/12, com as duas frases marcadas',
          foco: 50,
          zoom: { x: 50, y: 48, escala: 2.6 },
        },
        tela: {
          rota: RELATORIO_ENVIADO,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [
            { tipo: 'rolar', alvo: { papel: 'heading', nome: 'Listagem de Notas Fiscais' } },
            { tipo: 'clicar', alvo: { papel: 'button', nome: 'Colidência: nota usada em outro relatório' } },
          ],
          destaques: [{ alvo: { texto: 'este relatório está não conforme por colidência' }, rotulo: 'Texto afirmativo' }],
        },
      },
      {
        id: 'l6-janela-nao-enviado',
        codigo: 'L6',
        titulo: 'Janela do relatório não enviado, com a saída',
        pedido: 'Sarah, 07/12, ponto 3',
        antes: 'No relatório ainda não enviado, a mesma janela de colidência, que não dizia como evitar a não conformidade.',
        depois: 'Título próprio, "Nota usada em outro relatório", texto no condicional e o que fazer: desvincular a nota antes do envio. Desde 15/12, o texto aparece na dica do selo, sem janela.',
        imagem: {
          src: `${IMG}/l6-janela-nao-enviado-antes.png`,
          alt: 'Janela do relatório não enviado no desenho de 04/12, com o título e o texto marcados',
          foco: 50,
          zoom: { x: 50, y: 46, escala: 2.6 },
        },
        tela: {
          rota: RELATORIO_NAO_ENVIADO,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [
            { tipo: 'rolar', alvo: { papel: 'heading', nome: 'Listagem de Notas Fiscais' } },
            { tipo: 'clicar', alvo: { papel: 'button', nome: 'Nota usada em outro relatório' } },
          ],
          destaques: [
            { alvo: { texto: 'Esta nota também está em outro relatório.' }, rotulo: 'Sem a palavra colidência' },
            { alvo: { texto: 'desvincule do relatório antes do envio' }, rotulo: 'O que fazer antes do envio' },
          ],
        },
      },
      {
        id: 'l7-chave-repetida',
        codigo: 'L7',
        titulo: 'Chave repetida na própria listagem',
        pedido: 'Sarah, 07/12, ponto 4',
        jaExiste: 'Sarah, 09/12: o desenvolvimento confirmou que o sistema já bloqueia.',
        antes: 'Não estava dito o que acontece quando o verificador digita a chave de uma nota que já está na listagem dele.',
        depois: 'Nada muda no sistema, que já bloqueia a chave repetida na própria listagem. O protótipo faz igual: o erro aparece no campo e a nota não entra.',
        imagem: {
          src: `${IMG}/l7-chave-repetida-antes.png`,
          alt: 'Janela Cadastrar Nota Fiscal do desenho de 04/12, com o campo da chave marcado',
          zoom: { x: 50, y: 38, escala: 2.2 },
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [
            { tipo: 'clicar', alvo: { papel: 'button', nome: 'Cadastrar Nota' } },
            { tipo: 'digitar', alvo: NA_JANELA('Chave de acesso'), texto: CHAVE_JA_NA_LISTA },
            { tipo: 'digitar', alvo: NA_JANELA('Papel', true), texto: '5' },
            { tipo: 'clicar', alvo: { papel: 'button', nome: 'Adicionar nota', exato: true, dentro: JANELA } },
          ],
          destaques: [{ alvo: { texto: 'Esta nota já está na sua listagem', dentro: JANELA }, rotulo: 'Erro no campo' }],
        },
      },
      {
        id: 'janela-adicionar-nota',
        codigo: 'J',
        titulo: 'Janela Adicionar nota redesenhada',
        pedido: 'Bruno, 08/12: alternativa B, duas colunas',
        antes: 'Janela estreita, com os campos em cima e as notas adicionadas embaixo; Voltar para Notas e Concluir no rodapé, sem dizer o que já estava salvo.',
        depois:
          'Duas colunas: a nota à esquerda e as notas adicionadas à direita. Cada nota já fica salva ao entrar, com lápis e lixeira; a nota de outro perfil entra com aviso vermelho e texto completo. O rodapé tem só Concluir.',
        imagem: {
          src: `${IMG}/cadastrar-real.png`,
          alt: 'Janela Cadastrar Nota Fiscal do sistema atual',
          marcas: [{ n: 1, x: 28, y: 12.8, w: 43.6, h: 46.8 }],
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: DUAS_NOTAS,
          destaques: [
            { alvo: { papel: 'heading', nome: 'Nova nota' }, rotulo: 'A nota, à esquerda' },
            { alvo: { papel: 'region', nome: 'Notas adicionadas' }, rotulo: 'Já salvas, à direita' },
            { alvo: { papel: 'button', nome: 'Editar a nota 0057 1190 2287', dentro: JANELA }, rotulo: 'Lápis para editar, lixeira ao lado' },
            { alvo: { papel: 'button', nome: 'Concluir', exato: true, dentro: JANELA }, rotulo: 'Só Concluir' },
          ],
        },
      },
    ],
  },
  {
    data: '04/12/2026',
    titulo: 'Decisões sobre a nota já cadastrada',
    resumo:
      'O que ficou decidido depois da reunião de 02/12: a nota que outro perfil já cadastrou entra, com aviso, e o verificador acha essas notas com facilidade.',
    mudancas: [
      {
        id: 'd1-selo-na-listagem',
        codigo: 'D1',
        titulo: 'Selo e linha vermelha na listagem',
        pedido: 'Reunião de 02/12, decidido em 04/12',
        antes: 'A listagem não mostrava se a nota já tinha sido cadastrada por um operador ou por outro verificador.',
        depois: 'A nota fica com a linha vermelha e um selo que diz onde ela já está. A explicação abria numa janela; desde 15/12, aparece ao passar o mouse.',
        imagem: {
          src: `${IMG}/listagem-real.png`,
          alt: 'Listagem de Notas Fiscais do sistema atual, sem o aviso',
          marcas: [{ n: 1, x: 19, y: 45, w: 25, h: 41 }],
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          destaques: [
            { alvo: { papel: 'button', nome: 'Já cadastrada no operador' }, rotulo: 'Selo, com a explicação ao passar o mouse' },
            { alvo: { papel: 'button', nome: 'Já cadastrada em outro verificador' }, rotulo: 'A origem no texto' },
          ],
        },
      },
      {
        id: 'd2-filtro-e-faixa',
        codigo: 'D2',
        titulo: 'Filtro e faixa para achar as notas',
        pedido: 'Reunião de 02/12, decidido em 04/12',
        antes: 'Para achar as notas com problema, o verificador tinha que olhar página por página.',
        depois: 'Uma faixa conta as notas com aviso e em quantas páginas estão, com Mostrar só essas. O filtro ganha Nota já cadastrada.',
        imagem: {
          src: `${IMG}/listagem-real.png`,
          alt: 'Listagem de Notas Fiscais do sistema atual, com o filtro marcado',
          marcas: [{ n: 1, x: 16.5, y: 26.7, w: 79.5, h: 9.8 }],
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          destaques: [
            { alvo: { papel: 'combobox', nome: 'Nota já cadastrada' }, rotulo: 'Filtro novo' },
            { alvo: { css: '.vx-faixa__texto' }, rotulo: 'Quantas notas e em quantas páginas' },
            { alvo: { papel: 'button', nome: 'Mostrar só essas' }, rotulo: 'Um clique filtra' },
          ],
        },
      },
      {
        id: 'd3-aviso-ao-vincular',
        codigo: 'D3',
        titulo: 'Aviso antes de vincular',
        pedido: 'Reunião de 02/12, decidido em 04/12',
        antes: 'A janela de vincular só contava as notas selecionadas.',
        depois: 'Se alguma nota selecionada já está cadastrada em outro lugar, a janela lista quais e avisa do risco de colidência. Não impede.',
        imagem: {
          src: `${IMG}/vincular-real.png`,
          alt: 'Janela Vincular Nota Fiscal do sistema atual, com a contagem marcada',
          marcas: [{ n: 1, x: 36.7, y: 44.5, w: 26.5, h: 5.3 }],
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: [
            { tipo: 'marcar', alvo: { papel: 'checkbox', nome: 'Selecionar a nota 5226 1009 7735 1200 0103 5500 1000 0012 8836' } },
            { tipo: 'clicar', alvo: { papel: 'button', nome: 'Vincular Notas Selecionadas' } },
          ],
          destaques: [{ alvo: { texto: '1 nota já cadastrada por outro usuário' }, rotulo: 'Aviso do risco' }],
        },
      },
      {
        id: 'd4-aviso-ao-cadastrar',
        codigo: 'D4',
        titulo: 'Aviso ao cadastrar uma nota já cadastrada',
        pedido: 'Leitura nossa, decidida em 04/12: avisa sem bloquear',
        antes: 'Ao cadastrar, nada dizia que a chave já tinha sido cadastrada por um operador ou por outro verificador.',
        depois: 'A nota entra assim mesmo, com o selo na lista e o aviso vermelho no topo. O sistema não diz quem cadastrou.',
        imagem: {
          src: `${IMG}/cadastrar-real.png`,
          alt: 'Janela Cadastrar Nota Fiscal do sistema atual, com a lista de notas adicionadas marcada',
          marcas: [{ n: 1, x: 28.5, y: 46.5, w: 42.5, h: 6.5 }],
        },
        tela: {
          rota: NOTAS,
          perfil: 'verificador',
          limpar: LIMPAR,
          preparo: DUAS_NOTAS,
          destaques: [
            { alvo: { texto: 'já foi cadastrada por um operador', dentro: JANELA }, rotulo: 'Aviso vermelho, sem bloquear' },
            { alvo: { texto: 'Já cadastrada por um operador', exato: true, dentro: JANELA }, rotulo: 'Selo na nota' },
          ],
        },
      },
    ],
  },
];
