# Button

Botão de ação. Primário para a ação mais importante da área; contornado para as demais.

## Quando usar
- **Primário** (`primary` / `on-primary`): Instalar app, Tentar de novo, Ver previsão completa, Usar todos os institutos. No máximo um por área.
- **Contornado** (borda `line-strong`, texto `ink`): Salvar local, Perto de mim, Fechar, tema claro/escuro (só ícone, 44 × 44) e o menu de idioma (nome no computador, sigla no celular, sempre com a seta).
- **Salvo** (favorito ativo): borda e texto `star`, estrela cheia.
- **Link de ação** (texto `muted`, sublinhado, ícone ao lado): Copiar link, Ver no mapa. 44px de altura para o dedo.
- **Link para outro site** (`primary`, sublinhado, seta para fora): Abrir no YouTube, Abrir no Windy.

## Medidas
Altura mínima 44px (`tap-min`; 40px só dentro de cartões), cantos `radius-md`, padding lateral `space-3`, texto `label`. Ícone 16–20px com `space-2` até o texto.

## Estados
Hover: primário vai para `primary-hover`; contornado ganha fundo `surface-2`. Foco: contorno 2px `primary`. Desativado: opacidade 50%, sem hover.

## Texto
Verbo no infinitivo e curto: "Salvar local", "Tentar de novo". Botão só com ícone tem `aria-label` que diz o que acontece ("Mudar para tema escuro").
