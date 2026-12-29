// Quem está preenchendo o complemento: a cooperativa do exemplo ou um operador privado. CAMADA DO PROTÓTIPO.
//
// `?demo=pronto&tipo=empresa` abre o mesmo cenário como operador privado, para mostrar a etapa Documentos dos dois
// (Sarah, 28/12/2026). Sem o `tipo`, vale a cooperativa. O tipo fica guardado na aba, para a recarga continuar igual;
// a chave começa com `rg:complemento:`, então toda jornada que limpa o complemento volta para a cooperativa.
import { PRE_CADASTRO, type PreCadastro } from '@/data/mocks/operador';
import { USUARIOS } from '@/data/mocks/sessao';

const CHAVE = 'rg:complemento:tipo';
const COOPERATIVA = { cadastro: { ...PRE_CADASTRO }, usuario: { ...USUARIOS.operador } };
const PRIVADO: { cadastro: PreCadastro; usuario: typeof USUARIOS.operador } = {
  cadastro: {
    razaoSocial: 'Planalto Central Reciclagem Ltda',
    nomeFantasia: 'Planalto Reciclagem',
    cnpj: '38.417.260/0001-14',
    cnae: '3831-9/99',
    cnaes: ['3831-9/99', '3811-4/00', '3839-4/99'],
    email: 'contato@planaltoreciclagem.com.br',
    tipoOrganizacao: 'empresa',
  },
  usuario: { nome: 'Planalto Reciclagem', iniciais: 'PR', identificacao: 'Operador logístico · CNPJ 38.417.260/0001-14' },
};

function aplicar(privado: boolean): void {
  const quem = privado ? PRIVADO : COOPERATIVA;
  Object.assign(PRE_CADASTRO, quem.cadastro);
  Object.assign(USUARIOS.operador, quem.usuario);
}

/** Na carga da página: o tipo que a aba já tinha. Chamar antes de qualquer store nascer. */
export function retomarTipo(): void {
  try {
    aplicar(window.sessionStorage.getItem(CHAVE) === 'empresa');
  } catch {
    /* sem armazenamento: fica a cooperativa */
  }
}

/** Ao aplicar um cenário: o tipo do endereço, ou a cooperativa. */
export function definirTipo(tipo: unknown): void {
  const privado = tipo === 'empresa';
  aplicar(privado);
  try {
    if (privado) window.sessionStorage.setItem(CHAVE, 'empresa');
    else window.sessionStorage.removeItem(CHAVE);
  } catch {
    /* sem armazenamento: vale até a recarga */
  }
}
