// Fluxos guiados: CAMADA DO PROTÓTIPO, FORA DO PRODUTO. Portado do protótipo do SISLOG (entrega 14, 03/11/2026)
// em 04/11/2026; a especificação de origem está em SEAD/sislog-prototipo/docs/ARQUITETURA.md §23 e o que mudou aqui
// em docs/sistema/FLUXOS-GUIADOS.md.
//
// Contrato entre os dados (src/fluxos/dados/*.ts) e o motor que executa no navegador (src/fluxos/motor.ts). Um fluxo
// começa de um estado conhecido (rota e perfil) e tem passos; cada passo é um gesto ("Clique em Entrar.") com as
// ações que o executam.
//
// Dois modos usam os mesmos dados:
//   manual     o painel diz o gesto, o alvo fica destacado e o passo avança quando a pessoa faz o gesto;
//   automático o cursor virtual vai até o alvo, devagar, e faz o gesto; quem apresenta só narra.
//
// Os arquivos de dados importam só tipos (import type).
import type { PerfilId } from '@/data/mocks/sessao';

/** Os blocos da página /fluxos, na ordem em que aparecem (a lista mora em dados/index.ts). */
export type BlocoId =
  | 'operador' | 'admin' | 'ajustes-13nov' | 'validade-19nov' | 'verificador-dez'
  | 'sim-verificador' | 'sim-operador' | 'sim-admin' | 'sim-gestora';
export type TipoDeFluxo = 'principal' | 'alternativo' | 'excecao';

export interface BlocoDeFluxos {
  id: BlocoId;
  titulo: string;
  /** Uma linha abaixo do título do bloco na página /fluxos (opcional). */
  resumo?: string;
  /**
   * O bloco é de uma entrega (src/prototipo/entregas): os fluxos dele aparecem na página da entrega, e não na lista
   * dos fluxos anteriores.
   */
  entrega?: string;
  /**
   * O bloco é o dia a dia de uma pessoa no simulador (/simulador, 08/12/2026): os fluxos dele são as tarefas dela, sem
   * nada de documentação (decisão, reunião, o que mudou). A página do simulador mostra a pessoa e as tarefas; o
   * painel volta para lá e encadeia só com as tarefas da mesma pessoa.
   */
  simulador?: PessoaDoSimulador;
}

/** Quem a pessoa é no simulador: o perfil em que ela entra e uma linha do que ela faz no sistema. */
export interface PessoaDoSimulador {
  perfil: PerfilId;
  /** O nome que aparece na tela (o mesmo da TopBar daquele perfil). */
  nome: string;
  /** O papel dela, curto: "Verificador de resultados". */
  papel: string;
  /** O papel em uma palavra, para o seletor compacto (sem ele, vai o papel inteiro). */
  curto?: string;
  /** O que ela faz no sistema, numa frase. */
  rotina: string;
  /** A tela em que ela começa quando quer explorar livre, sem tarefa. */
  inicio: string;
}

/** Papéis que o motor sabe achar (os mesmos nomes do getByRole do Playwright). */
export type Papel =
  | 'button' | 'link' | 'tab' | 'textbox' | 'searchbox' | 'combobox' | 'option' | 'listbox' | 'checkbox' | 'radio'
  | 'switch' | 'menuitem' | 'menuitemradio' | 'row' | 'cell' | 'columnheader' | 'heading' | 'dialog' | 'region'
  | 'tabpanel' | 'img' | 'listitem' | 'group' | 'navigation' | 'status' | 'alert';

/**
 * Como achar o elemento. Preferir papel + nome acessível (sobrevive a mudança de estilo e não pede marcação na tela);
 * texto visível para o que não é controle (um número, um título de cartão); CSS só em último caso.
 * - nome e texto: casam por trecho, sem diferença de maiúscula e com espaços normalizados; `exato` exige o texto todo.
 * - dentro: procura só dentro de outro alvo (ex.: o botão Enviar dentro da janela).
 * - n: o enésimo que casar, a partir de 0 (padrão 0, o primeiro visível).
 */
export type Alvo =
  | { papel: Papel; nome: string; exato?: boolean; dentro?: Alvo; n?: number }
  | { texto: string; exato?: boolean; dentro?: Alvo; n?: number }
  | { css: string; dentro?: Alvo; n?: number };

/**
 * Uma ação executável. `rotulo` é a pílula que aparece junto do destaque ("Clique em Entrar"); sem ele, o motor
 * monta um a partir do tipo e do nome do alvo.
 */
export type Acao =
  /** Clica no alvo. */
  | { tipo: 'clicar'; alvo: Alvo; rotulo?: string }
  /** Passa o mouse e fica sobre o alvo (abre dica, hover), por `ms` (padrão 1600). */
  | { tipo: 'passar'; alvo: Alvo; rotulo?: string; ms?: number }
  /** Digita no campo, letra a letra no automático. `limpar` apaga o que havia antes (padrão true). */
  | { tipo: 'digitar'; alvo: Alvo; texto: string; rotulo?: string; limpar?: boolean }
  /** Abre um select ou combobox (o alvo) e escolhe a opção pelo nome. */
  | { tipo: 'escolher'; alvo: Alvo; opcao: string; rotulo?: string }
  /** Marca ou desmarca uma caixa, um rádio ou uma chave. */
  | { tipo: 'marcar'; alvo: Alvo; rotulo?: string }
  /** Tecla no elemento com foco: 'Enter', 'Escape', 'Tab', 'ArrowDown'... */
  | { tipo: 'tecla'; tecla: string; rotulo?: string }
  /** Rola até o alvo ficar à vista. */
  | { tipo: 'rolar'; alvo: Alvo; rotulo?: string }
  /** Destaca o alvo sem agir: o que quem apresenta mostra e comenta (padrão 3200 ms, o tempo de uma frase). */
  | { tipo: 'olhar'; alvo: Alvo; rotulo: string; ms?: number }
  /** Pausa (ex.: esperar uma lista carregar). */
  | { tipo: 'esperar'; ms: number }
  /**
   * Leva o protótipo a outra rota, com o cenário no endereço (`?demo=`). Para o que a pessoa não faz na tela: o
   * tempo que passa (30 dias depois, o documento venceu), a troca de perfil. Nos dois modos acontece sozinho.
   */
  | { tipo: 'ir'; rota: string; rotulo: string };

/** O estado de partida do fluxo: a rota, o perfil e o que limpar antes. */
export interface Inicio {
  /** Rota do protótipo, sem o ?perfil= (ex.: '/entrar', '/operador', '/admin/cadastros'). */
  rota: string;
  /** O perfil da sessão (src/stores/sessao.ts). Em /entrar ele não entra na store: só pré-seleciona a opção. */
  perfil: PerfilId;
  /**
   * Chaves do armazenamento apagadas antes de começar (fluxo que muda o estado do protótipo), com o nome completo
   * (ex.: 'rg:complemento:rascunho'). Saem do sessionStorage e do localStorage. Um `*` no fim apaga pelo prefixo
   * (ex.: 'rg:complemento:*').
   */
  limpar?: string[];
  /**
   * O fluxo que precisa ter acontecido antes. Ao começar, o motor parte do início DESSE fluxo (rota, perfil, limpar)
   * e executa os passos dele rápido, sem animação, atrás da cortina; depois segue com os passos deste. Pode encadear
   * (o anterior também pode ter depoisDe).
   */
  depoisDe?: string;
}

export interface PassoDoFluxo {
  /**
   * Abre um capítulo (opcional): o título dele, no primeiro passo. Uma jornada com capítulos é uma apresentação: o
   * painel mostra o capítulo em que está e o botão principal reproduz o capítulo inteiro e para no fim dele, para
   * quem apresenta falar antes do seguinte (26/11/2026).
   */
  capitulo?: string;
  /** O gesto, curto e imperativo: "Clique em Enviar cadastro." */
  fazer: string;
  /** O que observar depois do gesto, numa linha (opcional). */
  observar?: string;
  /** O que executa o gesto. O manual avança quando a pessoa faz a última ação que age (clicar, digitar...). */
  acoes: Acao[];
}

export interface Fluxo {
  /** Identificador único, em minúsculas e com hífen (ex.: 'operador-envio'). Vai no endereço (?fluxo=). */
  id: string;
  bloco: BlocoId;
  tipo: TipoDeFluxo;
  titulo: string;
  /** A abertura falada antes de iniciar: o que o fluxo mostra, em uma ou duas frases. */
  apresentacao: string;
  /** As regras que o fluxo demonstra (pode ser vazio). No simulador, sempre vazio: tarefa não cita documentação. */
  regras: { ref: string; texto: string }[];
  /** O que a pessoa tem no fim da tarefa, numa frase (o cartão do simulador mostra). */
  resultado?: string;
  inicio: Inicio;
  passos: PassoDoFluxo[];
}

export const ROTULO_DO_TIPO_DE_FLUXO: Readonly<Record<TipoDeFluxo, string>> = {
  principal: 'Fluxo principal',
  alternativo: 'Fluxo alternativo',
  excecao: 'Fluxo de exceção',
};
