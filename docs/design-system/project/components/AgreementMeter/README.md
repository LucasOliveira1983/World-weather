# AgreementMeter

Mostra o quanto os modelos concordam, de 0 a 100, para as próximas 48 h ou para um dia.

## Regras
- Sempre três camadas juntas: o número ("65/100"), a palavra ("alta", "média", "baixa") e uma frase que explica ("Os 8 modelos (7 grupos independentes) têm concordância média para as próximas 48 h.").
- Barra de 8px, `radius-full`, trilho `line`; preenchimento `good` (75+), `mid` (50–74) ou `low` (abaixo de 50).
- Caixa `surface-2`, cantos `radius-md`, padding `space-3`.
- Acessibilidade: `role="meter"` com `aria-valuemin`, `aria-valuemax`, `aria-valuenow` e `aria-label`.
