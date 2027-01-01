# WORLD WEATHER

O mundo inteiro. Todas as previsões. Uma única plataforma.

O WORLD WEATHER compara, lado a lado, as previsões de vários institutos de meteorologia (Europa, EUA, Alemanha, França, Japão, Canadá, Reino Unido e, nas cidades do Brasil, o INMET) e mostra o quanto eles concordam. Este design system é a fonte de verdade da marca e da interface do site em https://www.worldweather.com.br e do app instalável. O código do site lê os mesmos valores em `apps/web/app/globals.css`.

## Princípios

1. **O placar dos institutos é a nossa assinatura.** Nenhum site de previsão comum mostra o número de cada instituto, com a bandeira do país, e diz se eles concordam. Ele fica no topo, logo depois do "agora". Horas, gráfico, dias e mar vêm depois.
2. **Mostrar a divergência, não escondê-la.** A previsão combinada aparece em destaque, e os números de cada instituto ficam logo abaixo. Dia em que eles discordam muito leva o selo "incerto" e a distância entre a menor e a maior previsão.
3. **Um número só.** O mesmo dia nunca aparece com dois valores na página. Ícone, palavra e frase usam o mesmo limite: 1 em cada 4 institutos é "pode chover"; metade ou mais é "chuva provável"; menos que isso, ou só garoa, é "pouca chance".
4. **Só mostramos o que dá para comparar.** Dado de um modelo só, sem ninguém para conferir, fica de fora. Foi o caso da temperatura da água.
5. **Linguagem de quem não é meteorologista.** "Previsão combinada", não "ensemble". "Os institutos concordam", não um índice de 0 a 100. Todo termo técnico tem uma explicação a um toque de distância.
6. **Cada cor tem um significado fixo.** Um modelo tem a mesma cor no gráfico, na legenda e na tabela. Azul de `primary` é sempre ação. `rain` é sempre chuva. Âmbar é "agora" ou atenção. Vermelho de `live` é só "ao vivo". Turquesa da marca nunca é texto.
7. **Não me faça pensar (Steve Krug).** A resposta vem antes do gráfico: frase-resumo, placar, períodos do dia e dias com barra de mínima e máxima. Palavras desnecessárias saem; cada tela diz onde a pessoa está (aba marcada, trilha "Início › Previsão por cidade"); o que é clicável parece clicável; convenções de sempre (lupa na busca, alfinete para lugar, estrela para favorito).
8. **Sinais claros e retorno imediato (Don Norman).** Cada controle mostra o que faz (ícone e texto), responde na hora ("Link copiado", com um visto) e imita o mundo real: a seta das ondas aponta para onde elas vão; a barra do dia vai do frio ao quente. O gráfico abre calmo, com uma linha só, e as linhas de cada instituto vêm quando a pessoa pede.
9. **Todo estado é desenhado.** Esperando (blocos no tamanho certo, para a página não pular), erro (com "Tentar de novo"), sem internet, sem nenhum instituto escolhido, previsão atrasada, câmera indisponível, página não encontrada.
10. **Feito para o polegar.** Botões e campos têm 44px de altura ou mais (`tap-min`); opções dentro de um grupo e links, 40px no celular. Funciona de 320 a 1920px sem rolagem lateral, e nada prende a rolagem da página.
11. **Claro por padrão.** O site abre claro para todo mundo. O escuro é escolha de quem toca na lua, e tudo funciona igual nele.

## Logo

O símbolo são **seis círculos em degradê ao redor de um círculo branco**. Cada círculo é um instituto; o centro é a previsão que nasce da comparação. O lado turquesa de cada círculo aponta, em geral, para o centro: as fontes convergem.

**Construção** (arquivo do Figma, `docs/marca/original-figma.svg`, 1583 × 1657):

- Seis círculos de raio ~232 em hexágono, a ~520 do centro (794,8; 788,4).
- Degradê linear de `brand-teal` #00C8B3 a `brand-blue` #0F73D0, de borda a borda, com um ângulo próprio em cada círculo (o do arquivo).
- Círculo central do mesmo tamanho, branco, sem contorno.
- Sombra discreta: azul-marinho (#0B1B2A) a 20%, 12 para baixo, desfoque 10. É ela que desenha o círculo branco sobre fundo branco.

**Versões** (grupo de assets Logos):

| Arquivo | Quando usar |
| --- | --- |
| `logo.svg` | Padrão: cabeçalho e rodapé do site, apresentações, redes sociais, impressos. Com a sombra discreta. |
| `logo-sem-sombra.svg` | Quando a sombra não pode ser usada (bordados, gravações, uma cor só de fundo escuro). |
| `logo-icone-pequeno.svg` | Abaixo de 48px: favicon e aba do navegador. Sem sombra e com margem menor. |
| `icone-app-512.png` | Ícone do app (Android, iPhone, iPad), sobre `surface-2` (#EEF3F7) para o centro branco aparecer, com margem de segurança. |
| `logo-1024.png` | Quando só se aceita imagem rasterizada. |

**Regras de uso**

- Área de proteção: metade do diâmetro de um círculo em volta do símbolo.
- Tamanho mínimo: 16px (com `logo-icone-pequeno.svg`).
- Não recolorir, não trocar o degradê, não girar, não esticar, não pôr texto dentro do círculo central, não aplicar sobre fotos agitadas, não reforçar a sombra.
- No cabeçalho do site, o símbolo fica num quadrado de 48px (44px no celular), com cantos `radius-lg`, em `surface-2` e com sombra leve, para o círculo branco do centro aparecer. No tema escuro o centro branco já se destaca: o quadrado continua, sem sombra.

**Nome**: `WORLD WEATHER`, em caixa alta, Plus Jakarta Sans 800, em uma só cor (`ink`), à direita do símbolo, estilo `wordmark`. A frase "O mundo inteiro. Todas as previsões. Uma única plataforma." vai embaixo, em Roboto 12px, `muted`, quando há espaço.

**Assinatura do rodapé**: "© 2026 WW Studio. Todos os direitos reservados."

## Cores

A paleta vem do logo: o degradê **turquesa → azul** é a marca; o resto é um azul-marinho profundo para texto e fundos escuros, cinzas azulados para superfícies, e poucos sinais.

**Marca** (iguais nos dois temas): `brand-teal` #00C8B3 e `brand-blue` #0F73D0. O degradê aparece no logo e no filete de 3px no topo da página, e em nenhum outro lugar. Turquesa nunca é texto (2:1 sobre branco).

**Semânticas** (mudam com o tema):

| Token | Claro | Escuro | Para quê |
| --- | --- | --- | --- |
| `bg` | #F5F8FB | #071521 | Fundo da página |
| `hero` | #FFFFFF | #0A1C2C | Cabeçalho e área principal |
| `surface` | #FFFFFF | #0E2335 | Cartões, campos, tabelas |
| `surface-2` | #EEF3F7 | #142D42 | Trilhos, quadros das horas, blocos de espera |
| `line` | #DCE4EB | #213B52 | Bordas de cartões, divisórias |
| `line-strong` | #8396A8 | #56748F | Bordas de controles (3:1) |
| `ink` | #0B1B2A | #EAF2F8 | Texto principal |
| `muted` | #52667A | #9BB0C2 | Texto secundário |
| `primary` | #0B66BB | #4FA8F5 | Ações, seleção, links, foco |
| `primary-hover` | #094F92 | #7DBFF8 | `primary` com o mouse em cima |
| `on-primary` | #FFFFFF | #06182A | Texto sobre `primary` |

No tema claro, `primary` é um tom mais escuro que o azul da marca, para os links passarem de 4,5:1 em todos os fundos.

**Tempo**: as cores dos desenhos do tempo e da chuva.

| Token | Claro | Escuro | Para quê |
| --- | --- | --- | --- |
| `rain` | #1769C4 | #6CB6FF | Chuva em palavras, gotas, barras do gráfico, ondas |
| `hot` | #D9443C | #F0716A | Placar: espera mais calor que a maioria |
| `frost` | #3D7FB8 | #8CC4F2 | Placar: espera menos calor que a maioria |
| `sun`, `moon` | #F0A31A, #8A9BB0 | #F5B942, #C9D6E3 | Sol e lua |
| `cloud`, `cloud-2` | #B9C7D4, #8FA2B4 | #9FB3C6, #6F88A0 | Nuvem clara, nuvem de chuva |
| `snow` | #6FA8DC | #B9DCFF | Flocos |

**Sinais**: "em dia" e "Os institutos concordam" (`success` sobre `success-bg`); "incerto", "atrasado", os avisos e "Os institutos divergem" (`warning` sobre `warning-bg`); `now` para a linha "agora" do gráfico; `star` para favoritos; `live` e `live-ink` só para ao vivo; `warning-solid` para a faixa "sem internet". A cor nunca carrega a informação sozinha: sempre há uma palavra ou uma seta junto.

**Modelos**: oito tons médios, um por modelo (`model-*`), escolhidos para ter 3:1 ou mais contra o fundo nos dois temas. Os dois modelos do ECMWF são dois azuis da mesma família. O INMET, que só tem máxima e mínima do dia, usa `model-inmet`, um verde-oliva.

**Barra do dia**: a cor vem da máxima. Até 2° azul-gelo #8FB8E8, de 3° a 11° azul #5B9BD5, de 12° a 19° verde-água #6CC4B0, de 20° a 26° amarelo #F2C14E, de 27° a 31° laranja #F0A23B, de 32° para cima laranja escuro #E2673A. O número fica sempre ao lado.

**Pontos do mapa**: a cor também segue o número, em transição suave. Temperatura: −20° #3B4CC0, −5° #5E8FEA, 5° #3FB2D6, 15° #2FAE7E, 22° #D9B72E, 28° #EC8A32, 34° #D9443C, 40° #9E1A3A. Chance de chuva: 0% #9BB0C2, 50% #4FA8F5, 100% #0F73D0.

A barra do dia e os pontos do mapa são as únicas cores fora dos tokens: valem igual nos dois temas.

## Tipografia

- **Plus Jakarta Sans** (títulos, números e o nome da marca). É a alternativa gratuita escolhida para a **Gilroy**, que é paga: geométrica, "O" redondo, "a" de dois andares e algarismos que ficam bem em tamanho grande. Se a Gilroy for licenciada, troca-se só a família `display` (no site, `--font-display` em `globals.css`).
- **Roboto** (texto, controles, tabelas, gráfico).

As duas fontes são servidas pelo próprio site, sem chamar o Google Fonts. Enquanto não chegam, entra uma substituta com as mesmas medidas, para o texto não pular.

**Chinês:** as letras são as do próprio aparelho (PingFang, Microsoft YaHei ou Noto Sans SC), porque uma fonte chinesa completa pesa megabytes. Números e letras latinas continuam em Plus Jakarta Sans e Roboto. Sem espaçamento apertado entre as letras.

| Estilo | Fonte | Tamanho / entrelinha / peso | Uso |
| --- | --- | --- | --- |
| `temp-display` | Plus Jakarta | 96 / 1 / 800 (72 no celular) | Temperatura de agora |
| `title-1` | Plus Jakarta | 48 / 1,1 / 800 (36 no celular) | Nome do lugar |
| `verdict` | Plus Jakarta | 30 / 1,25 / 800 (24 no celular) | O dia em uma frase, no placar |
| `title-2` | Plus Jakarta | 24 / 1,25 / 800 (20 no celular) | Título de seção, um tamanho só no site |
| `number-md` | Plus Jakarta | 24 / 1,33 / 800 | Número de cada instituto e das próximas horas |
| `number-sm` | Plus Jakarta | 18 / 1,33 / 800 | Máxima na lista de dias |
| `wordmark` | Plus Jakarta | 24 / 1 / 800 (20 a 14 no celular) | Nome da marca |
| `body` | Roboto | 16 / 1,5 / 400 | Texto corrido |
| `body-strong` | Roboto | 16 / 1,5 / 700 | Valores no meio do texto |
| `small` | Roboto | 14 / 1,43 / 400 | Controles, cartões, tabela |
| `label` | Roboto | 14 / 1,43 / 500 | Rótulos de botões |
| `caption` | Roboto | 12 / 1,33 / 400 | Notas e legendas |

Números que mudam ou se comparam usam algarismos tabulares (`font-variant-numeric: tabular-nums`). O sinal de menos é "−", não hífen, e nunca há "−0°".

## Espaço, cantos e sombra

- Espaço em passos de 4px: `space-1` (4) a `space-12` (48). Denso dentro dos cartões, generoso entre seções (`space-10`, `space-12`).
- Cantos: `radius-sm` 6 (opções do seletor, selos), `radius-md` 8 (botões, campos, avisos), `radius-lg` 12 (cartões), `radius-full` (chips, pontos, barras). Os círculos do logo justificam os chips em pílula.
- Sombra: `shadow-card` só no tema claro. No escuro, a separação vem da borda `line`.
- Largura máxima do conteúdo: 1240px (`content-max`). Margem lateral 16px no celular, 20px a partir de 640px. Todas as seções têm a mesma largura.

## Temas claro e escuro

- O site abre claro para todo mundo, mesmo com o aparelho no modo escuro. O botão com a lua no cabeçalho muda para o escuro, e a escolha fica salva no aparelho.
- O tema é aplicado antes da primeira pintura (`data-theme` no `<html>`), sem piscar.
- As cores da interface e do gráfico vêm dos tokens. A linha combinada do gráfico é `chart-main` (escura no claro, branca no escuro).
- O mapa é cinza nos dois temas (claro no claro, médio no escuro, nunca preto). Só os pontos com os números têm cor.

## Menu de idioma

- Botão no cabeçalho com o idioma de agora: nome por extenso no computador, sigla no celular (PT, EN, ES, FR, 中文), sempre com a seta.
- A lista mostra cada idioma escrito na própria língua (Português, English, Español, Français, 中文), sem bandeiras: bandeira é de país, não de língua. O atual tem um visto.
- Cada opção é um link para a mesma página no outro idioma. O lugar que está na tela vai junto.
- No celular, a lista alinha com a margem da tela.

## Página de data (Réveillon)

- Uma pergunta no título ("Vai chover na virada do ano?") e a resposta logo abaixo, em uma frase com a contagem das cidades.
- Lista por região, começando por "Pelo mundo", na ordem em que a virada acontece, com a hora de Brasília ao lado do nome ("Sydney às 10h"; depois, "já é 2027"). Cada linha: desenho do tempo, cidade, resposta em palavras, quantos institutos preveem e a temperatura. Tocar abre o número de cada instituto.
- Chuva em `rain`; sem chuva em `ink`. A palavra vem sempre com a contagem ("6 de 7 preveem").
- Uma faixa em `primary`, logo abaixo do cabeçalho, leva até ela só nos dias em volta da data.
- Arte para redes sociais: fundo azul-marinho em degradê, fogos feitos de pontos como os círculos do logo, no máximo 9 cidades, a hora da previsão e o endereço da página.

## Instagram

- Foto: o símbolo sobre `surface-2`, para o círculo branco do centro aparecer.
- Posts de 1080 × 1350, com o que importa a 34 px ou mais das laterais (a grade corta em 3:4). Stories de 1080 × 1920.
- Desenho feito de pontos, como os círculos do logo: sol de dia, fogos à noite e o mapa do mundo.
- Cidades de vários continentes, com números lidos do site na hora (`scripts/numeros.mjs`) e a hora da previsão escrita. Azul para quem espera menos calor, vermelho para quem espera mais.
- Legenda curta: a pergunta, o que o site faz de diferente e o link da bio.

## A página de previsão, de cima para baixo

Boas-vindas (na primeira visita) · agora, com a frase e as ações · avisos · placar dos institutos · próximas horas · gráfico · próximos dias · mar (só litoral) · câmeras · explicações recolhidas · rodapé. No celular, a temperatura vem antes dos botões, e o convite para instalar o app fica depois dos dias.

## Componentes

| Grupo | Peças |
| --- | --- |
| Previsão | `Scoreboard` (placar) · `AgreementBadge` · `PeriodTile` · `DayRow` · `SeaCard` · `WeatherAlert` · `WeatherIcon` |
| Estrutura | `Welcome` · `SectionTitle` |
| Entrada | `SegmentedControl` · `Select` |
| Ações | `Button` |
| Dados | `ModelChip` · `StatusBadge` |

Cada um tem guia de uso e prévia viva nos dois temas.

## Conteúdo e voz

- Linguagem do dia a dia, frases curtas, voz ativa, nos cinco idiomas: português, inglês, espanhol, francês e chinês. Nenhum é tradução ao pé da letra: "eles concordam" vira a frase que alguém daquele país diria.
- Marca, siglas dos institutos e nomes dos modelos não se traduzem. "WORLD WEATHER" é igual em todos.
- Mostrar com números de hoje sempre que possível: "Em Tóquio, no dia 1º, o JMA prevê 15° e a IA do ECMWF, 8°. Um app comum mostraria só um desses números." O site é mundial: os exemplos são cidades de vários continentes.
- Na contagem, "previsões": são 9 previsões de 8 institutos, porque o ECMWF tem duas.
- Dias por extenso curto ("Qui 31"); períodos com nome (madrugada, manhã, tarde, noite). Tempo relativo para atualizações ("há 9 h", "imagem de há 5 min"); horários locais do lugar pesquisado.
- Unidades sempre junto ao número (°, mm, km/h, %, m). Decimais, datas e dias da semana no formato de cada idioma (3,5 mm em português; 3.5 mm em inglês).
- Erros em linguagem comum: o que aconteceu e o que fazer. Sem código nem nome de sistema.
- Câmeras: transmissão ao vivo do YouTube leva o selo AO VIVO. As do Windy são imagens atualizadas de tempos em tempos, e o texto diz isso, com crédito.
- Previsão é estimativa: o rodapé lembra de seguir os avisos do INMET e da Defesa Civil em situação de risco.

## Ícones

Ícones de linha da biblioteca **Lucide** (`lucide-react`, licença ISC, grátis), traço 2px, 16–24px, na cor do texto (`currentColor`), ao lado de um texto e com `aria-hidden`. Só três botões têm ícone sozinho, por serem convenções conhecidas, e dizem o que fazem em voz alta: lua ou sol (tema), X (fechar ou tirar dos favoritos) e, no celular, a mira de "perto de mim". Mapa fixo de significados:

| Ícone | Significa |
|---|---|
| Sol com nuvem (`CloudSun`) | Previsão |
| Mapa (`Map`) | Mapa |
| Câmera de vídeo (`Video`), em `live-ink` | Ao vivo |
| Lista (`List`) | Previsão por cidade |
| Lupa / mira / alfinete / avião | Busca / perto de mim / cidade / aeroporto |
| Estrela (cheia quando salva) | Favoritos |
| Relógio / calendário / ondas / câmera | Próximas horas / próximos dias / mar / câmeras |
| Pessoas (`Users`) | O que cada instituto prevê |
| Linha de gráfico (`ChartLine`) | Gráfico |
| Gota | Chuva; floco de neve: geada; nuvem com neve: neve |
| Círculo com visto / alerta / triângulo | Institutos concordam / em parte / divergem |
| Seta para cima / para baixo | Espera mais / menos calor que a maioria |
| Seta para fora (`ExternalLink`) | Abre outro site |

Os desenhos do tempo (sol, lua, nuvens, chuva, neve) são próprios, coloridos e planos (`WeatherIcon`). As bandeiras do placar estão no grupo de assets Bandeiras. Sem emoji na interface.

## Acessibilidade

- Contraste medido nos dois temas: texto 4,5:1 ou mais; números grandes, bordas de controles, foco e linhas de modelo 3:1 ou mais.
- Foco visível: contorno de 2px em `primary`, afastado 2px. "Pular para o conteúdo" é o primeiro item do teclado.
- Seletores são grupos com nome e `aria-pressed`; chips de instituto são `checkbox`; a janela de vídeo prende o foco, fecha com Esc e devolve o foco a quem a abriu.
- Trocar o dia do placar avisa o leitor de tela. Desenhos do tempo e setas têm nome.
- Quem pede menos movimento no aparelho não vê animação nem rolagem suave.
- Cor nunca é o único sinal (número, palavra, seta, texto do selo, tracejado na linha "agora").

## No código do site

`apps/web/app/globals.css` declara cada token como `--ww-<nome>` (`--ww-primary`, `--ww-surface-2`…; as duas cores da marca são `--ww-teal` e `--ww-blue`) com os valores do tema claro em `:root` e os do escuro em `[data-theme="dark"]`. O Tailwind expõe as mesmas cores como classes: `bg-surface`, `text-muted`, `border-line-strong`, `bg-primary text-on-primary`. Fora a barra do dia e os pontos do mapa, cores fixas (hex) não entram nos componentes. Peças repetidas (título de seção, seletor, link para outro site) ficam em `apps/web/app/ui.tsx`.
