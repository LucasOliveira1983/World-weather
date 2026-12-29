# SegmentedControl

Escolha única entre poucas opções que mudam a mesma vista: Temperatura, Chuva ou Vento; Combinada ou Cada instituto; no mapa, Agora, Máx. hoje ou Chuva hoje.

## Regras
- As opções ficam à vista e a atual vem marcada em `primary` / `on-primary`, peso 600. Não use um botão só que troca de nome: a pessoa não sabe se ele diz o que está ou o que vai acontecer.
- Trilho `surface-2` com padding `space-1`; opção `radius-sm`, altura 40px.
- Até 4 opções, com quebra de linha permitida no celular. Mais que isso, use um menu.
- Acessibilidade: `role="group"` com nome (`aria-label`) e `aria-pressed` em cada opção. O nome do grupo é lido em voz alta e não ocupa a tela.
