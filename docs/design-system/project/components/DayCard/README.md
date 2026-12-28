# DayCard

Resumo de um dia: máxima, mínima, chuva, vento e concordância, já combinando todos os modelos.

## Regras
- Cartão `surface`, borda `line`, `radius-lg`, padding `space-4`, `shadow-card`. O dia de hoje tem borda `primary`.
- Título: "Hoje 27" ou "Seg 28" (dia da semana em `label`, data em `muted`).
- Máxima em `number-md`; mínima ao lado, 18px peso 600, `muted`.
- Linhas em `small`: "Chuva: 29% · 1,0 mm", "vento máx. 11 km/h" (`muted`); concordância em `caption` com a palavra.
- Grade: 2 colunas no celular, 3 no tablet, 5 no computador, espaço `space-3`.
