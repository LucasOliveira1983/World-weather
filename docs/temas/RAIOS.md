# Raios: os dois vídeos e de onde vem cada número

Tema de domingo, 3/1/2027. Pedido do Lucas em 2/1, 13h39: "Vamos pensar diariamente em temas. Já crie o de amanhã. No mesmo formato... Um curto para o Instagram e um mais longo para o YouTube. O vídeo do Instagram convida para o YouTube e o do YouTube convida para o Instagram".

| Vídeo | Para onde | Como refazer |
|---|---|---|
| Longo, 3 min 57 s, deitado (1920 x 1080) | YouTube, vídeo normal | `python3 scripts/video_tema.py raios longo <arquivo.mp4>` |
| Curto, 43 s, em pé (1080 x 1920) | Instagram (Reels) | `python3 scripts/video_tema.py raios curto <arquivo.mp4>` |
| Capa do YouTube | Miniatura (pede telefone verificado) | `python3 scripts/video_tema.py raios longo <arquivo.jpg> capa` |

Texto, trilha e efeitos em `scripts/temas/raios.py`; desenho em `scripts/temas/raios.js`.

**O fio dos dois vídeos é o contador de raios.** Ele conta de verdade: a média do Inpe (77,8 milhões por ano) dá 2,47 raios por segundo, e o número na tela é quantos caíram, em média, desde o play. Os lugares dos raios no mapa são sorteados, e o vídeo avisa.

**O treino do vídeo longo:** um clarão, seis segundos de silêncio, o trovão. Quem assiste conta junto. Está em `ESPERA`, no texto.

A narração foi conferida com o transcritor (`scripts/ouvir_tema.py`). Ele mostrou quatro frases difíceis, já trocadas: "Ouviu trovão?" virou "Se você ouviu o trovão"; "Viu o clarão?" virou "Veja o clarão"; e "quiosque e árvore" soava como "que os que", então a árvore passou para o começo da lista.

## Fontes, fala por fala (consultadas em 2/1/2027)

| O que o vídeo diz | Fonte |
|---|---|
| 77,8 milhões de raios por ano chegam ao chão no Brasil | Inpe, em [O Povo](https://www.opovo.com.br/trends/?p=26918) e [Agência Brasil](https://www.tnh1.com.br/noticia/nid/media-anual-de-raios-deve-subir-de-778-para-100-milhoes-no-brasil/) |
| O dobro do Congo e o triplo dos Estados Unidos | Inpe, em [Gazeta de S.Paulo](https://www.gazetasp.com.br/brasil/brasil-foi-campeao-de-incidencia-de-raios-no-mundo-com-835-mortes-em/), 2023. Uma conta mais antiga do próprio Inpe dá 43,2 e 35 milhões ([Canal Rural](https://www.canalrural.com.br/previsao-do-tempo/raios-brasil-100-milhoes-ano/)): por isso a tela diz "metade" e "um terço", sem número |
| Por que aqui: o maior país da região tropical, a mais quente | Inpe, em [Mais Goiás](https://www.maisgoias.com.br/brasil/especialistas-alertam-para-alta-incidencia-de-raios-durante-primavera/) e [TecMundo](https://www.tecmundo.com.br/ciencia/235487-brasil-o-pais-maior-incidencia-raios-mundo.htm) |
| A umidade vem também da Amazônia | [Gazeta de S.Paulo](https://www.gazetasp.com.br/estilo-de-vida/brasil-registra-aumento-na-incidencia-de-raios-e-pode-atingir-200/) |
| Amazonas, Pará, Mato Grosso e Minas Gerais têm mais raios (média de 2018 a 2022) | Inpe, em TNH1 |
| A nuvem passa dos 10 km e chega a 18; no topo, menos de 50 graus abaixo de zero | Climatempo e Atlas de Nuvens da OMM (cumulonimbus) |
| Gelo que se bate e deixa carga elétrica; leve em cima, pesado embaixo | [Canaltech](https://canaltech.com.br/meio-ambiente/o-que-e-um-raio-entenda-as-descargas-eletricas-atmosfericas/) e [Pesquisa FAPESP](https://revistapesquisa.fapesp.br/wp-content/uploads/2016/05/056_Raios_243.pdf) |
| De cada cinco, um chega ao chão; 30 mil graus, cinco vezes a superfície do Sol | Marcelo Saba, do Inpe, na [Agência FAPESP](https://agencia.fapesp.br/40693) |
| O trovão é o ar que se expande de uma vez | [Olhar Digital](https://olhardigital.com.br/2025/06/04/ciencia-e-espaco/10-curiosidades-sobre-relampagos-e-trovoes-inclusive-como-calcular-a-distancia-de-um-raio/) |
| Três segundos para cada quilômetro; só voltar 30 minutos depois do último trovão | NOAA, no Correio Braziliense (CB Radar) |
| Um raio pode cair a mais de 10 km da chuva | Serviço de emergência da Filadélfia (até 10 milhas, 16 km) |
| Árvore, guarda-sol, quiosque e água não protegem; casa, longe da tomada e do chuveiro | Cartilha [Proteção contra raios, do Elat/Inpe](https://www.folhavitoria.com.br/download/documents/f3408b70-7e06-013b-d9e0-0a58a9feac02.pdf) |
| Carro fechado protege; avião leva um raio por ano, em média | O Imparcial; Canaltech, com o Elat |
| O Cristo Redentor recebe uns seis por ano | Olhar Digital e CNN Brasil |
| Distrito Federal: 36.720 raios em novembro de 2026, 112% a mais que um ano antes; o El Niño traz mais frentes frias | Kleber Naccarato, do Inpe, no [Correio Braziliense](https://www.correiobraziliense.com.br/cidades-df/2026/12/7556230-perigo-que-vem-do-ceu-incidencia-de-raios-aumenta-112.html). No ano até 15/12, outra conta, da Neoenergia, dá 34% a mais ([Jornal de Brasília](https://jornaldebrasilia.com.br/brasilia/raios-deixam-mais-de-378-mil-consumidores-sem-energia-no-df-em-2026/)): a fala é só sobre novembro |
| 2.194 mortes de 2000 a 2019, 43% no verão | Inpe, em [O Povo](https://www.opovo.com.br/trends/?p=26918) e na cartilha do Elat |
| Pode tocar na pessoa; 192; massagem no peito se ela não respirar | CDC e Manual MSD |

**Ficou de fora de propósito:** a notícia de que os raios triplicaram no Sudeste. Ela vem de uma empresa privada, e Osmar Pinto Júnior, do Inpe, diz que isso foge do que se espera num ano de El Niño.

## Quando atualizar

Se o Inpe publicar média nova (os anos de 2020 e 2021 passaram de 120 milhões), mudar `POR_SEGUNDO`, as falas `a2`, `b1`, `v1` e `v2`, e a capa.
