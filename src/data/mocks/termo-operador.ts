/**
 * Termo de autodeclaração e responsabilidade do Operador Logístico, aceito antes de o cadastro ir para a análise.
 *
 * O texto é da SEMAD (documento "TERMO DE AUTODECLARAÇÃO E RESPONSABILIDADE - COOPERATIVAS_V01", enviado em
 * 14/12/2026) e está aqui palavra por palavra. Não corrigir nada aqui: ajuste de texto vem em versão nova da SEMAD.
 *
 * A abertura tem duas formas. Em 16/12 a SEMAD disse que a parte com os dados da organização podia sair, e ela saiu
 * (`abertura`). Em 17/12 o desenvolvimento sentiu falta dela e foi confirmar com a SIC: `aberturaComDados` é a frase
 * do documento, com os dados no lugar dos colchetes. Quem escolhe é `termoComDados`, na store `complemento`.
 *
 * Por enquanto só existe o termo das cooperativas e associações. O do operador privado, quando vier, é outro item
 * deste arquivo, escolhido pelo tipo de organização do pré-cadastro.
 */
import type { TipoOrganizacao } from './operador';

export interface TermoDoOperador {
  /** Guardada junto do aceite, para saber qual texto a pessoa leu. */
  versao: string;
  titulo: string;
  publico: string;
  abertura: string;
  /** A mesma abertura com a identificação de quem declara; os nomes entre chaves são os campos de `Declaracao`. */
  aberturaComDados: string;
  itens: string[];
  fecho: string;
}

/** Quem declara, e por qual organização. Razão social, CNPJ e endereço vêm do cadastro; nome e CPF, da própria janela. */
export interface Declaracao {
  nome: string;
  cpf: string;
  organizacao: string;
  cnpj: string;
  endereco: string;
}

const O_QUE_FALTA: Record<keyof Declaracao, string> = {
  nome: 'nome do representante legal',
  cpf: 'número',
  organizacao: 'nome da organização',
  cnpj: 'número',
  endereco: 'endereço',
};

/** A frase de abertura em pedaços, para a tela destacar o que é dado e mostrar o que ainda falta preencher. */
export function aberturaPreenchida(termo: TermoDoOperador, d: Declaracao) {
  return termo.aberturaComDados.split(/\{(\w+)\}/).map((parte, i) => {
    if (i % 2 === 0) return { texto: parte, dado: false, falta: false };
    const campo = parte as keyof Declaracao;
    const valor = d[campo].trim();
    return { texto: valor || O_QUE_FALTA[campo], dado: true, falta: !valor };
  });
}

export const TERMO_COOPERATIVAS: TermoDoOperador = {
  versao: 'V01',
  titulo: 'Termo de autodeclaração e responsabilidade',
  publico: 'Cooperativas e associações de catadores de materiais recicláveis',
  abertura: 'Declaro, para fins de cadastramento no Módulo Operador Logístico do Sistema RECICLA GOIÁS, que:',
  aberturaComDados:
    'Eu, {nome}, inscrito(a) no CPF nº {cpf}, na qualidade de representante da organização {organizacao}, inscrita no CNPJ nº {cnpj}, com sede em {endereco}, declaro, para fins de cadastramento no Módulo Operador Logístico do Sistema RECICLA GOIÁS, que:',
  itens: [
    'As informações fornecidas no cadastro são verdadeiras, completas e atualizadas, e os documentos apresentados são autênticos e válidos;',
    'Estou ciente de que, para obter a ativação do cadastro, a organização deverá estar regularmente constituída e possuir os registros, licenças, autorizações e demais documentos exigíveis pela legislação aplicável para o exercício de suas atividades;',
    'A empresa mantém sob sua guarda os documentos apresentados no cadastro e deverá, sempre que solicitada, apresentá-los ao Comitê Estadual de Logística Reversa de Goiás ou aos órgãos que o compõem;',
    'Eventuais alterações nas informações e nos documentos cadastrais, bem como mudanças nas condições de funcionamento e nas atividades desenvolvidas pela empresa serão comunicadas ao Comitê Estadual de Logística Reversa de Goiás por meio dos canais de atendimento do Sistema RECICLA GOIÁS;',
    'Reconheço que a ativação do cadastro não constitui licença, autorização, certificação ou atestado de regularidade jurídica, fiscal, trabalhista ou ambiental por parte do Comitê Estadual de Logística Reversa ou dos órgãos que o compõem;',
    'Tenho ciência de que a ativação do cadastro não dispensa as entidades gestoras, os responsáveis pelos sistemas individuais, os operadores logísticos e os demais agentes envolvidos na logística reversa do cumprimento das obrigações previstas no Decreto Estadual nº 10.255/2023 e nas demais normas aplicáveis.',
    'Tenho conhecimento de que as informações fornecidas no cadastro, independentemente de sua aprovação, serão utilizadas pelo Comitê Estadual de Logística Reversa de Goiás para fins de diagnóstico da situação das cooperativas e associações de catadores de materiais recicláveis no Estado e encaminhadas aos setores competentes para subsidiar o planejamento de ações de apoio à regularização e ao fortalecimento dessas organizações.',
  ],
  fecho:
    'Declaro, por fim, estar ciente de que o fornecimento de informações falsas, inexatas ou incompletas e a apresentação de documentos falsos ou adulterados, poderão ensejar a adoção das medidas administrativas e legais cabíveis, nos termos da legislação aplicável.',
};

/** O termo de cada tipo de organização. O do operador privado ainda não foi enviado pela SEMAD. */
export const termoDaOrganizacao = (tipo: TipoOrganizacao): TermoDoOperador | null =>
  tipo === 'cooperativa' ? TERMO_COOPERATIVAS : null;
