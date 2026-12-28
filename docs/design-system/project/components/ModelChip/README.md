# ModelChip

Item da legenda do gráfico que mostra e esconde um modelo. É a cor do modelo ligada ao nome do instituto.

## Regras
- Pílula (`radius-full`), altura 36px, borda `line-strong`, texto `caption` em `ink`: "Instituto · Modelo".
- Ponto de 10px na cor `model-*` do modelo, a mesma do gráfico e da tabela.
- Escondido: ponto vazado (só a borda colorida), borda tracejada, texto `muted`, opacidade 60%. Recalcula a previsão combinada na hora.
- Nunca permite esconder o último modelo visível. Com algum escondido, aparece o link "Mostrar todos".
- Acessibilidade: botão com `aria-pressed`.
