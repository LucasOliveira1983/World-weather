# StatusBadge

Selo curto que diz o estado de um dado, como a atualização de cada modelo na tabela "Modelo a modelo".

## Variantes
- **em dia** (`success` sobre `success-bg`): rodada com menos de 30 h.
- **atrasado** (`warning` sobre `warning-bg`): rodada com mais de 30 h.
- **incerto** (`warning` sobre `warning-bg`): dia em que os institutos discordam muito. Na lista de dias e no placar.
- **AO VIVO** (branco sobre `live`): transmissão ao vivo do YouTube.
- **sem horário** e **IA** (`muted` sobre `surface-2`): informação neutra.

## Regras
Texto de uma ou duas palavras, 11px peso 600, cantos `radius-sm`, padding 2px 6px. Fica depois do valor que qualifica ("há 9 h · em dia"). O texto já diz o estado; a cor só reforça.
