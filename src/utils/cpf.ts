/** CPF digitado: só os números, com a máscara 000.000.000-00, e a conferência dos dois dígitos finais. */
export function mascararCpf(valor: string): string {
  const n = valor.replace(/\D/g, '').slice(0, 11);
  return n
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2');
}

export function cpfValido(valor: string): boolean {
  const n = valor.replace(/\D/g, '');
  if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false;
  const digito = (ate: number) => {
    let soma = 0;
    for (let i = 0; i < ate; i++) soma += Number(n[i]) * (ate + 1 - i);
    return ((soma * 10) % 11) % 10;
  };
  return digito(9) === Number(n[9]) && digito(10) === Number(n[10]);
}
