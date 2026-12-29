# ModelChip

Item da legenda do gráfico que mostra e esconde um modelo. É a cor do modelo ligada ao nome do instituto.

## Regras
- Pílula (`radius-full`), altura 36px, borda `line-strong`, texto `caption` em `ink`: "Instituto · Modelo".
- Ponto de 10px na cor `model-*` do modelo, a mesma do gráfico e da tabela.
- Escondido: ponto vazado (só a borda colorida), borda tracejada, texto `muted`, opacidade 60%. Recalcula a previsão combinada na hora.
- Fica numa linha "Institutos (N/M)" acima do gráfico, com os botões de texto **Todos** e **Nenhum**. Isolar um instituto: Nenhum e depois tocar nele. Pode ficar sem nenhum: o gráfico dá lugar a uma frase pedindo para escolher.
- Fontes que só têm máxima e mínima do dia (INMET) aparecem com a etiqueta "só máx./mín." e entram só nos resumos diários.
- A escolha fica salva no aparelho.
- Acessibilidade: `role="checkbox"` com `aria-checked`; o grupo tem rótulo.
