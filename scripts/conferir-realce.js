// Robô do "O que mudou": rodar no console (ou pelo chrome-devtools) numa tela aberta com ?mudanca=<id>.
// Espera o realce terminar o preparo e devolve o que ele achou: os destaques desenhados e a falha, se houver.
async () => {
  const t0 = performance.now();
  const realce = () => document.querySelector('[data-prototipo="realce-da-mudanca"]');
  while (performance.now() - t0 < 12000) {
    const c = realce();
    if (c && (c.querySelector('.rx__estado--falha') || c.querySelector('.rx__lista'))) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  await new Promise((r) => setTimeout(r, 600));
  const c = realce();
  return {
    endereco: location.pathname + location.search,
    titulo: c?.querySelector('.rx__titulo')?.textContent.trim(),
    falha: c?.querySelector('.rx__estado--falha')?.textContent.trim() ?? null,
    desenhados: [...(c?.querySelectorAll('.rx__caixa') ?? [])].map((b) => b.textContent.trim()),
    foraDaTela: [...(c?.querySelectorAll('.rx__lista--fora') ?? [])].map((l) => l.textContent.trim()),
    erros: window.__errosDoRealce ?? [],
  };
};
