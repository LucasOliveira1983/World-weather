# El Niño: os dois vídeos e de onde vem cada número

Pedido do Lucas em 2/1/2027, 3h45: "Faça um vídeo de 5 minutos falando sobre o El Niño com nossa linguagem. Me fala se isso pode funcionar no Instagram. Talvez seja um vídeo menor pro Instagram e um mais bem detalhado no YouTube".

| Vídeo | Para onde | Como refazer |
|---|---|---|
| Longo, 5 min 8 s, deitado (1920 x 1080) | YouTube, vídeo normal | `python3 scripts/video_elnino.py longo <arquivo.mp4>` |
| Curto, 51 s, em pé (1080 x 1920) | Instagram (Reels) e Shorts | `python3 scripts/video_elnino.py curto <arquivo.mp4>` |
| Capa do YouTube | Miniatura | `python3 scripts/video_elnino.py longo <arquivo.jpg> capa` |

O longo sai com uns 110 MB; para caber no envio pelo navegador (até 100 MB), comprimir: `ffmpeg -i longo.mp4 -c:v libx264 -preset medium -crf 22 -maxrate 9M -bufsize 18M -c:a copy -movflags +faststart menor.mp4`.

A narração foi conferida com um transcritor (`scripts/ouvir_elnino.py`). Ele mostrou duas frases difíceis de entender, já trocadas: a abertura, agora mais devagar e com menos chuva por trás, e a do Norte no vídeo curto.

O texto está em `scripts/elnino_texto.py`, o desenho em `scripts/elnino.js`, a trilha em `scripts/som_elnino.py` e o mar em `scripts/elnino_mar.json`.

## Por que dois vídeos

- Reel com mais de 3 minutos não é recomendado a quem não segue o perfil; a faixa de 45 a 60 segundos é a de maior mediana de visualizações (Socialinsider, 2026).
- No nosso perfil, às 3h50 de 2/1: o vídeo do Nordeste (1 min 46 s, postado às 20h03 de 1º/1) tinha 8.627 visualizações, o recorde; o do Sudeste, 1.779. Seguidores: 69 às 20h, 150 às 3h50.

## Fontes, fala por fala (consultadas em 2/1/2027)

| O que o vídeo diz | Fonte |
|---|---|
| É o mais forte desde 1950 | [OMM, 3/12/2026](https://wmo.int/media/press-release/record-breaking-el-nino-set-continue-until-least-march-2027) |
| Meio grau acima do normal já conta, se durar | [INMET](https://portal.inmet.gov.br/noticias/el-nino-em-2026) |
| Um ano atrás a faixa estava mais fria que o normal; em novembro, mais de 2 °C acima e 5 °C perto do Peru | [NOAA, 10/12/2026](https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso_advisory/ensodisc.shtml): Niño-3.4 +2,3 °C, Niño-1+2 +5,0 °C em novembro. [Índice RONI](https://www.cpc.ncep.noaa.gov/data/indices/RONI.ascii.txt): -0,91 em dez-jan-fev de 2025-26 |
| El Niño confirmado em junho de 2026 | [Painel El Niño, INPE, INMET e ANA](https://dataserver.cptec.inpe.br/dataserver_diptc/web/Painel-Elnino/2026-2027/Painel-El-Ni%C3%B1o-06-novembro-2026.pdf) |
| Uns 10 mil km de água quente, mais que o dobro de Oiapoque a Chuí | Conta nossa: de 170° O a 80° O no Equador são 10.018 km; Oiapoque a Chuí, cerca de 4,2 mil km em linha reta |
| Pescadores, século 17, Natal; a cada 2 a 7 anos; o vento enfraquece, a água quente volta e a fria sobe menos | [NOAA Ocean Service](https://oceanservice.noaa.gov/facts/ninonina.html) |
| O ar desce sobre a Amazônia e o Nordeste e atrapalha as nuvens | [Portal Amazônia](https://portalamazonia.com/meio-ambiente/el-nino-seca-norte-chuvas-sul-br/) e [Pesquisa FAPESP](https://revistapesquisa.fapesp.br/lacunas-em-radares-desafiam-monitoramento-dos-efeitos-do-el-nino/) |
| No Sul, o vento lá do alto fica mais forte | [Estudo de INPA e Unifesp](https://core.ac.uk/download/385006488.pdf) (jato subtropical) |
| Efeitos por região | [INMET](https://portal.inmet.gov.br/noticias/el-nino-em-2026), [Climatempo](https://www.climatempo.com.br/noticia/el-nino/el-nino-principais-impactos-em-cada-regiao-do-brasil) e [CNN Brasil](https://www.cnnbrasil.com.br/nacional/brasil/boletim-aponta-el-nino-muito-forte-e-maior-risco-de-desastres-no-brasil/) |
| 1983, 1998, 2015 e 2024 | [Pesquisa FAPESP, agosto de 2026](https://revistapesquisa.fapesp.br/wp-content/uploads/2026/08/Pesquisa-FAPESP-365-El-Nino.pdf). Em 1983, as fontes falam em "quase" e em "mais de" 200 mil: dizemos "cerca de" |
| Força de cada um: 2,4°, 2,3°, 2,3°, 1,4° e 2,2° (até novembro) | [Índice RONI da NOAA](https://www.cpc.ncep.noaa.gov/data/indices/RONI.ascii.txt): 2,40; 2,28; 2,25; 1,42; 2,15 |
| Para a NOAA, ele empata com os maiores | NOAA, 10/12/2026: já rivaliza com os mais fortes; 1 chance em 4 de passar do recorde. O RONI desconta o aquecimento médio dos mares tropicais |
| Mais de 400 mm no oeste gaúcho em dezembro; Uruguaiana, Itaqui e São Borja alagadas; 114 de 415 açudes com menos de 20%; seca extrema no Norte | [ANA, 7º boletim do Painel El Niño](https://agenciagov.ebc.com.br/noticias/202612/painel-el-nino-de-dezembro-indica-reducao-gradual-na-forca-do-fenomeno-no-comeco-de-2027-e-reservatorios-do-sin-no-maior-nivel-desde-2015) |
| Previsão de janeiro a março e volta ao normal a partir de abril, maio e junho | [INMET, 30/12/2026](https://portal.inmet.gov.br/noticias/painel-el-ni%C3%B1o-boletim-de-dezembro-%C3%A9-divulgado) |
| O mapa do mar, mês a mês | NOAA OISST v2.1, diferença para a média de 1971 a 2000, de dezembro de 2025 a dezembro de 2026 (até o dia 13) |

O gráfico "Ele deve perder força aos poucos" é ilustrativo, e o vídeo avisa.

## Quando atualizar

A NOAA publica a próxima análise em 14/1/2027. Se o El Niño passar do recorde também na conta dela, a fala `i2` ("ele empata com os maiores") precisa mudar.
