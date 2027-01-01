# A chuva: o que medimos e a regra que saiu daí

Medido em 1º/1/2027, depois que o Lucas percebeu que "as previsões não acertaram muito".

## O problema

O site e os vídeos usam os mesmos números. A temperatura ia bem: em 31/12, o erro médio da máxima foi de 1° em 60 cidades do Brasil. A chuva não: dizíamos "chuva provável" e, na maioria das vezes, não chovia.

O motivo está nos modelos. Em lugar quente, eles espalham garoa por áreas enormes, todo dia, porque não conseguem desenhar cada pancada. A regra antiga contava qualquer 0,5 mm em 6 horas como chuva, no mundo todo. No frio isso funciona, porque a chuva de lá é larga e contínua. No calor, não.

## Como medimos

- **Previsão:** a de cada um dos 8 modelos do site, feita na véspera, em períodos de 6 horas.
- **O que aconteceu:** os boletins (METAR) de 121 aeroportos, 64 no Brasil e 57 no resto do mundo. "Choveu" é o aeroporto registrar chuva, chuvisco ou neve em algum boletim do período. "Choveu ou passou perto" inclui trovoada e pancada na vizinhança.
- **Quando:** julho e dezembro de 2026, inverno e verão nos dois hemisférios. São 27.737 períodos.
- As previsões antigas vieram do arquivo público do Open-Meteo e os boletins, do Iowa Environmental Mesonet. Foi uma consulta única, grátis; o site não passou a depender de nada novo.

## O resultado

Em quantas vezes choveu no aeroporto (entre parênteses, choveu ou passou perto):

| O que dizemos | Brasil, dezembro: antes | agora | Brasil, julho: antes | agora | Mundo, dezembro: antes | agora | Mundo, julho: antes | agora |
|---|---|---|---|---|---|---|---|---|
| Chuva provável | 44% (56%) | **59% (68%)** | 54% (63%) | **76% (81%)** | 82% (85%) | **87% (89%)** | 66% (70%) | **79% (82%)** |
| Pode chover | 17% (29%) | 31% (44%) | 21% (32%) | 37% (48%) | 40% (44%) | 49% (54%) | 34% (39%) | 47% (52%) |
| Pouca chance | 7% (14%) | 13% (23%) | 10% (16%) | 15% (25%) | 29% (30%) | 29% (32%) | 19% (23%) | 23% (28%) |
| Sem chuva | 2% (4%) | 2% (4%) | 2% (3%) | 2% (3%) | 7% (7%) | 7% (7%) | 4% (4%) | 4% (4%) |

A melhora apareceu nas quatro semanas de dezembro, uma a uma (45 → 59, 49 → 62, 37 → 53 e 41 → 59%).

## A regra

A partir de quantos mm um trecho do dia conta como chuva, para cada instituto:

| Trecho | Lugar frio (até 18 °C) | Lugar quente (24 °C ou mais) |
|---|---|---|
| 3 horas | 0,2 mm | 1 mm |
| 6 horas | 0,5 mm | 2 mm |
| O dia todo | 1 mm | 2 mm |

Entre 18 e 24 °C, o limite sobe aos poucos. A temperatura é a média prevista para aquele trecho.

Com isso, os votos:

- **Chuva provável:** metade dos institutos ou mais. Com 20 mm ou mais, **chuva forte**.
- **Pode chover:** pelo menos 1 em cada 4.
- **Pouca chance:** menos que isso, ou só garoa (acima do limite do frio).
- **Sem chuva:** ninguém prevê nem garoa.

A chance em porcentagem é a parte dos institutos que prevê chuva. Quando sobra só garoa, mostra 10%, e não 0%.

No código: `rain_limit` em `apps/api/app/consensus.py` (fonte da verdade), `rainLimit` em `apps/web/lib/consensus.ts` e em `prototype/consensus.js`.

## O que isso não resolve

- **Pancada de verão é pequena.** Pode chover forte num bairro e nada no outro. Nenhuma regra acerta todas: "chuva provável" quer dizer 6 ou 7 em cada 10, não "vai chover".
- **Um aeroporto é um ponto da cidade.** Parte do que parece erro foi chuva que caiu em outro bairro.
- **Lugar muito quente (27 °C ou mais, Norte e Nordeste)** ainda é o mais difícil: 52% (67%) em dezembro. Subir mais o limite não ajudou.

## Conferência, dia a dia

Com `scripts/conferir_chuva.py`, nos 60 aeroportos do Brasil que têm cidade nos vídeos.

| Dia e período | "Chuva provável" | "Sem chuva" |
|---|---|---|
| 1º/1/2027, do meio-dia às 18h40, previsão das 13h (regra nova) | 14 cidades, choveu em 8 | 18 cidades, choveu em 0 |
| O mesmo período, previsão das 5h (regra antiga) | 24 cidades, choveu em 10 | 19 cidades, choveu em 1 |
