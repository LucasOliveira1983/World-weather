# WeatherIcon

Os desenhos do tempo: próprios, planos, com as cores do tema. No código, `apps/web/app/WxIcon.tsx`.

## Quando cada um aparece
- Neve e chuva mandam no céu: **Chuva** quando metade ou mais dos institutos prevê; **Pode chover** a partir de 1 em cada 4.
- Sem chuva, vale a nebulosidade: **Sol** até 30% do céu coberto, **Sol entre nuvens** até 70%, **Nublado** acima disso.
- À noite a lua entra no lugar do sol. No "agora", quem decide é a altura do sol no lugar, não o relógio.

## Regras
Tamanhos de 28 a 64px, sempre com a palavra ao lado ou lida em voz alta (`aria-label`). Cores: `sun`, `moon`, `cloud`, `cloud-2`, `rain`, `snow`.
