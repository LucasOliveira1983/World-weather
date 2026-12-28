# SegmentedControl

Escolha única entre poucas opções que mudam a mesma vista: o que ver (Temperatura, Chuva, Vento) e como combinar os modelos (Consenso, Mediana, Média, Ponderada).

## Regras
- Sempre com rótulo acima (`caption`, `muted`): "Ver", "Como combinar os modelos".
- Uma frase embaixo explica a opção escolhida em linguagem simples, e muda junto (`aria-live`).
- Trilho `surface-2` com padding `space-1`; opção `radius-sm`, altura 40px; selecionada em `primary` / `on-primary`, peso 600.
- Até 4 opções; quebra de linha permitida no celular. Mais que isso: use outro controle.
- Acessibilidade: `role="radiogroup"` com `aria-label`; cada opção `role="radio"` e `aria-checked`.
