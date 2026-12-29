# WORLD WEATHER

O mundo inteiro. Todas as previsões. Uma única plataforma.

O WORLD WEATHER compara lado a lado as previsões de vários institutos de meteorologia (Europa, EUA, Alemanha, França, Japão, Canadá e Reino Unido) e mostra o quanto eles concordam. Este design system é a fonte de verdade da marca e da interface do site em https://world-weather-livid.vercel.app e do app instalável. O código do site lê os mesmos valores em `apps/web/app/globals.css`.

## Princípios

1. **O placar dos institutos é a nossa assinatura.** Nenhum site de previsão comum mostra o número de cada instituto, com a bandeira do país, e diz se eles concordam. Ele fica no topo, logo depois do "agora". O que não for o placar (horas, gráfico, dias, mar) vem depois.
2. **Mostrar a divergência, não escondê-la.** O diferencial do produto é ver vários institutos ao mesmo tempo. A previsão combinada aparece em destaque, mas os modelos ficam sempre visíveis atrás dela, com a faixa de incerteza.
3. **Linguagem de quem não é meteorologista.** "Previsão combinada", não "ensemble". "Concordância média", não "σ = 2,1". Todo termo técnico tem uma explicação a um toque de distância.
4. **Cada cor tem um significado fixo.** Um modelo tem a mesma cor no gráfico, na legenda e na tabela. Azul é sempre ação. Âmbar é sempre tempo ("agora") ou atenção. Turquesa da marca nunca é texto.
5. **Todo estado é desenhado.** Carregando (esqueleto), erro (com "Tentar de novo"), sem dados, sem internet, modelo atrasado, câmera indisponível.
6. **Feito para o polegar.** Nenhum controle tem menos de 44px de altura (`tap-min`). Funciona de 375px a 1240px sem rolagem lateral.
7. **Não me faça pensar (Steve Krug).** A resposta vem antes do gráfico: frase-resumo, períodos do dia e dias com barra de mínima e máxima. Palavras desnecessárias saem; cada tela diz onde a pessoa está (aba marcada, trilha "Início › Previsão por cidade"); o que é clicável parece clicável (seta em cada dia, botão com ícone); convenções de sempre (lupa na busca, alfinete para lugar, estrela para favorito).
8. **Sinais claros e retorno imediato (Don Norman).** Cada controle mostra o que faz (ícone + texto, nunca ícone sozinho), responde na hora ("✓ Link copiado", seta que gira ao abrir) e mapeia o mundo real (a seta das ondas aponta para onde elas vão; a barra do dia vai do frio ao quente). O detalhe fica a um toque, recolhido ("Comparar os institutos em detalhe").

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
| `logo.svg` | Padrão: cabeçalho do site (44px; 40px no celular), apresentações, redes sociais, impressos. Com a sombra discreta. |
| `logo-sem-sombra.svg` | Quando a sombra não pode ser usada (bordados, gravações, uma cor só de fundo escuro). |
| `logo-icone-pequeno.svg` | Abaixo de 48px: favicon e aba do navegador. Sem sombra e com margem menor. |
| `icone-app-512.png` | Ícone do app (Android, iPhone, iPad), sobre `surface-2` (#EEF3F7) para o centro branco aparecer, com margem de segurança. |
| `logo-1024.png` | Quando só se aceita imagem rasterizada. |

**Regras de uso**

- Área de proteção: metade do diâmetro de um círculo em volta do símbolo.
- Tamanho mínimo: 16px (com `logo-icone-pequeno.svg`).
- Não recolorir, não trocar o degradê, não girar, não esticar, não pôr texto dentro do círculo central, não aplicar sobre fotos agitadas, não reforçar a sombra.
- Em tamanho pequeno sobre fundo claro (cabeçalho do site), o símbolo fica num quadrado de cantos `radius-lg` em `surface-2`, com sombra leve, para o círculo branco do centro aparecer. No tema escuro o centro branco já se destaca: o quadrado continua em `surface-2`, sem sombra.

**Nome**: `WORLD WEATHER`, em caixa alta, Plus Jakarta Sans 800, em uma só cor (`ink`), à direita do símbolo, estilo `wordmark`. A frase "O mundo inteiro. Todas as previsões. Uma única plataforma." vai embaixo, em Roboto 12px, `muted`.

## Cores

A paleta vem do logo: o degradê **turquesa → azul** é a marca; o resto é um azul-marinho profundo para texto e fundos escuros, cinzas azulados para superfícies, e poucos sinais.

**Marca** (iguais nos dois temas): `brand-teal` #00C8B3 e `brand-blue` #0F73D0. O degradê aparece no logo e no filete de 3px no topo da página, e em nenhum outro lugar. Turquesa nunca é texto (2:1 sobre branco).

**Semânticas** (mudam com o tema):

| Token | Claro | Escuro | Para quê |
| --- | --- | --- | --- |
| `bg` | #F5F8FB | #071521 | Fundo da página |
| `hero` | #FFFFFF | #0A1C2C | Cabeçalho e área principal |
| `surface` | #FFFFFF | #0E2335 | Cartões, campos, tabelas |
| `surface-2` | #EEF3F7 | #142D42 | Trilhos, caixas, esqueletos |
| `line` | #DCE4EB | #213B52 | Bordas de cartões |
| `line-strong` | #8396A8 | #56748F | Bordas de controles (3:1) |
| `ink` | #0B1B2A | #EAF2F8 | Texto principal |
| `muted` | #52667A | #9BB0C2 | Texto secundário |
| `primary` | #0F73D0 | #4FA8F5 | Ações, seleção, links, foco |
| `on-primary` | #FFFFFF | #06182A | Texto sobre `primary` |

**Sinais**: concordância alta, média e baixa (`good`, `mid`, `low`); selos "em dia" (`success` sobre `success-bg`) e "atrasado" (`warning` sobre `warning-bg`); `now` para a linha "agora" do gráfico; `star` para favoritos; `warning-solid` para a faixa "sem internet". A cor nunca carrega a informação sozinha: a concordância sempre vem com número e palavra ("65/100 · média"), e os selos têm texto.

**Modelos**: oito tons médios, um por modelo (`model-*`), escolhidos para ter 3:1 ou mais contra o fundo nos dois temas. Os dois modelos do ECMWF são dois azuis da mesma família.

## Tipografia

- **Plus Jakarta Sans** (títulos, números e o nome da marca). É a alternativa gratuita escolhida para a **Gilroy**, que é paga: geométrica, "O" redondo, "a" de dois andares e algarismos que ficam bem em tamanho grande. Se a Gilroy for licenciada, troca-se só a família `display` (no site, `--font-display` em `globals.css`).
- **Roboto** (texto, controles, tabelas, gráfico).

As duas fontes são servidas pelo próprio site, sem chamar o Google Fonts.

| Estilo | Fonte | Tamanho / entrelinha / peso | Uso |
| --- | --- | --- | --- |
| `temp-display` | Plus Jakarta | 96 / 1 / 800 | Temperatura de agora |
| `title-1` | Plus Jakarta | 48 / 1,1 / 800 (36 no celular) | Nome do lugar |
| `title-2` | Plus Jakarta | 24 / 1,25 / 800 | Título de seção |
| `number-md` | Plus Jakarta | 30 / 1,2 / 800 | Máxima no cartão do dia |
| `wordmark` | Plus Jakarta | 24 / 1 / 800 | Nome da marca |
| `body` | Roboto | 16 / 1,5 / 400 | Texto corrido |
| `body-strong` | Roboto | 16 / 1,5 / 700 | Valores no meio do texto |
| `small` | Roboto | 14 / 1,43 / 400 | Controles, cartões, tabela |
| `label` | Roboto | 14 / 1,43 / 500 | Rótulos de botões |
| `caption` | Roboto | 12 / 1,33 / 400 | Notas e legendas |

Números de tabela usam algarismos tabulares (`font-variant-numeric: tabular-nums`).

## Espaço, cantos e sombra

- Espaço em passos de 4px: `space-1` (4) a `space-12` (48). Denso dentro dos cartões, generoso entre seções (`space-10`, `space-12`).
- Cantos: `radius-sm` 6 (opções do seletor, selos), `radius-md` 8 (botões, campos, caixas), `radius-lg` 12 (cartões), `radius-full` (chips, pontos, barras). Os círculos do logo justificam os chips em pílula.
- Sombra: `shadow-card` só no tema claro. No escuro, a separação vem da borda `line`.
- Largura máxima do conteúdo: 1240px (`content-max`). Margem lateral 16px no celular, 20px a partir de 640px.

## Temas claro e escuro

- Na primeira visita o site segue o tema do sistema (celular ou computador). O botão com lua/sol no cabeçalho troca o tema, e a escolha fica salva no aparelho.
- O tema é aplicado antes da primeira pintura (`data-theme` no `<html>`), sem piscar.
- Todas as cores da interface e do gráfico vêm dos tokens: nada de cor fixa nos componentes. A linha combinada do gráfico é `chart-main` (escura no claro, branca no escuro).

## Componentes

`Button` · `SegmentedControl` · `ModelChip` · `StatusBadge` · `AgreementMeter` · `DayCard`. Cada um tem guia de uso e prévia viva nos dois temas.

## Conteúdo e voz

- Português do dia a dia, frases curtas, voz ativa. Inglês completo como segunda língua (PT | EN no cabeçalho).
- Mostrar com números de hoje sempre que possível: "Hoje em Santos, o UK Met Office prevê 32° e o NOAA, 29°. Um app comum mostraria só um desses números."
- Tempo relativo para atualizações ("há 9 h", "imagem de há 5 min"); horários locais do lugar pesquisado.
- Unidades sempre junto ao número (°, mm, km/h, %). Decimais com vírgula em português.
- Câmeras: deixar claro que são imagens atualizadas de tempos em tempos, não vídeo ao vivo, e creditar o Windy.

## Ícones

Ícones de linha da biblioteca **Lucide** (`lucide-react`, licença ISC, grátis), traço 2px, 16–24px, na cor do texto (`currentColor`), sempre ao lado de um texto e com `aria-hidden`. Mapa fixo de significados:

| Ícone | Significa |
|---|---|
| Sol com nuvem (`CloudSun`) | Previsão |
| Mapa (`Map`) | Mapa |
| Câmera de vídeo (`Video`), em vermelho | Ao vivo |
| Lista (`List`) | Previsão por cidade |
| Lupa / mira / alfinete / avião | Busca / perto de mim / cidade / aeroporto |
| Estrela (cheia quando salva) | Favoritos |
| Relógio / calendário / ondas / câmera | Próximas horas / próximos dias / mar / câmeras |
| Gota | Chuva; floco de neve: geada; nuvem com neve: neve |
| Círculo com visto / alerta / triângulo | Institutos concordam / em parte / divergem |
| Seta para fora (`ExternalLink`) | Abre outro site |

Os desenhos do tempo (sol, lua, nuvens, chuva, neve) são próprios, coloridos e planos (`apps/web/app/WxIcon.tsx`). Sem emoji na interface.

## Acessibilidade

- Contraste medido nos dois temas: texto 4,5:1 ou mais; bordas de controles, foco e linhas de modelo 3:1 ou mais.
- Foco visível: contorno de 2px em `primary`, afastado 2px.
- Alvos de toque de 44px; seletores são `radiogroup`; a barra de concordância é `meter` com valor.
- Cor nunca é o único sinal (número, palavra, texto do selo, tracejado na linha "agora").

## No código do site

`apps/web/app/globals.css` declara cada token como `--ww-<nome>` (`--ww-primary`, `--ww-surface-2`…) com os valores do tema claro em `:root` e os do escuro em `[data-theme="dark"]`. O Tailwind expõe as mesmas cores como classes: `bg-surface`, `text-muted`, `border-line-strong`, `bg-primary text-on-primary`. Cores fixas (hex) não entram nos componentes.
