# Documentos com Sim ou Não e justificativa (28/12/2026)

Pedido da Sarah, da homologação, no Teams em 28/12:

- **Cooperativa:** documentos não obrigatórios. Cada um pergunta "Possui o documento?". Em Sim, o arquivo e a data de validade (opcional). Em Não, a justificativa.
- **Operador privado:** sem Sim ou Não e sem justificativa. Todos os documentos são obrigatórios. Também tem a data de validade.

Leituras nossas, a confirmar com ela:

- Em Não, a justificativa é obrigatória para enviar.
- O campo único "Observações sobre os documentos" saiu, para os dois.

A justificativa e a validade aparecem na revisão antes do envio e na pré-análise. Antes, a observação do operador não chegava à tela do analista.

## Em aberto

A cooperativa que respondeu Não e teve o cadastro devolvido só consegue, na correção, anexar o arquivo. Ela não consegue manter o Não.

## Arquivos

- As seis imagens numeradas são o antes e depois, na mesma escala.
- `fotografar.mjs` tira as fotos, `montar.mjs` põe lado a lado.
- `para-o-figma.mjs` e `icones-em-svg.py` geram as telas que viraram camadas no Figma (página 05 · Rascunhos, seção "Dezembro 2026 · Recicla Operador Logístico · Documentos com Sim ou Não").
- A pasta `fotos` fica fora do git: basta rodar `fotografar.mjs` de novo.

Para repetir o teste: `pnpm robo documentos http://localhost:PORTA`.
Para abrir como operador privado: `/operador?perfil=operador&demo=pronto&tipo=empresa`.
