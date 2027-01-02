# Estado do projeto

## Onde paramos (2/1/2027, tarde)

- **No ar:** https://www.worldweather.com.br (site) e https://world-weather-api.vercel.app (API). Cinco idiomas. Google Search Console verificado, sitemap com 891 endereços. Vercel Web Analytics ligado (grátis).
- **Documentos:** pasta [WORLD WEATHER — Referências](https://claude.ai/artifacts?folder=31a2ccac-10c4-4509-bccb-a30b8bad051d) nos artefatos do Claude, com cinco peças. Quando um arquivo de `docs/` muda, a peça correspondente muda junto:
  - [Alinhamentos gerais](https://claude.ai/artifact/BpgkGdVKQQQpR21N6FAidP): resumo, linha do tempo, decisões, fontes, contas, custos e próximos passos (vem deste arquivo e de `docs/CUSTOS.md`).
  - [Prompt Mestre](https://claude.ai/artifact/R9oZpnAw1CUgPoKiuSSQyJ): `docs/PROMPT_MESTRE.md` + `docs/REVISAO_CRITICA.md`.
  - [Design system](https://claude.ai/artifact/PaUVpjGHUrh3rF8JSAvDs6): `docs/design-system/project`.
  - [Protótipo](https://claude.ai/artifact/1Pm8hpZ5bgcFpRwxSzwUHc) de 27/12: `prototype/`, guardado como registro.
  - [WORLD WEATHER no Instagram](https://claude.ai/artifact/9Bvt2jAWSpbUinefz41EPU): prévia do perfil, foto, primeiro post em 4 quadros (editáveis) e os textos para colar.
- **Tema:** claro para todo mundo, mesmo com o aparelho no escuro. O escuro é só para quem toca na lua (a escolha fica no aparelho).
- **Idiomas:** português na raiz; `/en`, `/es`, `/fr` e `/zh` com endereços traduzidos (`/es/pronostico/madrid-espana`). Na primeira visita a página inicial abre no idioma do aparelho; a escolha no menu vale mais e fica guardada.
- **Réveillon:** https://www.worldweather.com.br/reveillon, "Vai chover na virada?" em 60 cidades: 10 pelo mundo, na ordem em que a virada acontece, e 50 do Brasil. O endereço serve para todos os anos: fora de 17 a 31 de dezembro ele diz quando a previsão volta. A faixa azul que leva até ela aparece de 26/12 às 3h de 1º/1, na página inicial e nas cidades do Brasil, só em português.
- **Página de previsão, de cima para baixo:** boas-vindas (1ª visita) · agora + frase + ações · avisos (geada, neve, mar) · placar dos institutos · próximas horas · gráfico (Combinada / Cada instituto) · próximos dias (tocar leva ao placar) · convite para instalar (celular) · mar (só litoral) · câmeras ao vivo e do Windy · "Por que comparar", "Detalhes de cada modelo", "Como ler esta página" · resumo escrito (páginas de cidade) · rodapé.
- **Chuva corrigida** (1º/1/2027; Lucas: "percebi que as previsões não acertaram muito"): a temperatura estava certa (erro médio de 1° na máxima), mas a "chuva provável" só se confirmava em 44% das vezes no Brasil em dezembro. Agora, em lugar quente, garoa não conta como chuva, e a "chuva provável" se confirma em 59%. Palavra nova, "pouca chance", para um instituto sozinho ou só garoa. Vale para o site, o mapa, a API e os vídeos. A medição e a regra estão em `docs/CHUVA.md`.
  - **Falta:** conferir a chuva todo dia. A verificação diária ainda só compara temperatura, vento e pressão; dá para usar o "choveu ou não" dos mesmos boletins dos aeroportos.
- **Combinado com o Lucas em 1º/1/2027:** "Hoje publicamos a previsão do amanhã. Sempre assim". Todo fim de tarde saem os vídeos do dia seguinte.
  - **Enquanto o Buffer não tiver as contas ligadas:** o YouTube é feito daqui, pelo navegador do app (precisa do computador do Lucas ligado), o primeiro na hora e os outros programados de hora em hora; o Instagram ele posta, com os vídeos e as legendas enviados na conversa. Depois de postar à mão, pôr a data em `scripts/postados_a_mao.json`, na rede certa, para o robô não repetir.
  - **Previsão de 2/1 no YouTube:** Sul às 17h; Sudeste, Nordeste, Centro-Oeste e Norte programados para 18h, 19h, 20h e 21h.
- **Instagram menos repetitivo** (Lucas, 1º/1, 17h23: "nosso Instagram está meio repetitivo. O que podemos postar para sair da mesmice?"): séries novas, cada uma com a sua cor, em `scripts/especiais_instagram.py`: Vai dar praia?, Placar da chuva, Onde vai fazer mais calor, No mesmo minuto (mundo), Mito ou verdade, Por que a previsão erra, e "Brasil amanhã" (as cinco regiões num post só). Às 18h09 ele postou "Vai dar praia neste sábado?".
  - **Não trocar os vídeos das regiões por um post só.** Às 18h46, os cinco de 1º/1 somavam 1.161 visualizações em 2 horas e meia (os cinco de 31/12, 1.271 desde a véspera), com 66 seguidores: quem vê é gente nova. O que deixa o perfil repetitivo é a grade: no Reel, três pontinhos → "Remover da grade do perfil"; ele continua na aba Reels.
  - **Especial em vídeo:** "Por que a previsão de chuva erra tanto?", 42 segundos com narração, `python3 scripts/video_chuva.py <arquivo.mp4>`. Entregue ao Lucas em 1º/1 para postar em 2/1. O post mais visto até hoje (1.887) também foi um Reel com pergunta.
  - **"Vai dar praia neste sábado?" em vídeo:** 23 segundos, `python3 scripts/video_praia.py <numeros.json> <arquivo.mp4>`; separa sozinho as praias em "vai, sim", "na hora certa" e "outro dia", com os números do dia.
  - **Shorts além da previsão** (Lucas, 1º/1, 20h34: "faça os posts no YouTube"): o da praia (`u4rvX2GShDA`) no ar às 20h40 de 1º/1; o da chuva (`G03IQ9Lsiqw`) programado para 2/1 às 12h. Somados aos cinco das 17h e aos três da véspera, fecham os 10 envios que o YouTube aceita em 24 horas.
  - **Capa do Short:** o YouTube escolhe um quadro qualquer, às vezes no meio de uma troca de cena. Depois de enviar: Detalhes do vídeo → Miniatura → "Selecionar no vídeo" → a tela com a pergunta → Salvar. Enviar capa própria pede telefone verificado.
  - **Falta o "sim" do Lucas** para fazer disso a rotina: por dia, um especial, o "Brasil amanhã" e os vídeos das regiões fora da grade.
- **El Niño em dois vídeos** (Lucas, 2/1, 3h45: "faça um vídeo de 5 minutos falando sobre o El Niño com nossa linguagem"): o de 5 min 8 s, deitado, para o YouTube, e o de 51 segundos, em pé, para o Instagram. Como refazer, por que são dois e a fonte de cada número: `docs/EL_NINO.md`. O Reel está no ar desde 2/1, às 10h40 (`DhsgeZpzKqQ`, postado pelo Lucas). O do YouTube (`1AH33jPIq04`, https://youtu.be/1AH33jPIq04) está no ar desde 2/1, às 10h47, com o "sim" do Lucas: estava programado para 3/1, mas a legenda do Reel já chamava para ele. O Reel da chuva, que seria hoje às 12h, ficou sugerido para 3/1 ao meio-dia. A NOAA atualiza em 14/1.
  - **Miniatura de vídeo comum:** sem telefone verificado, o YouTube só oferece três quadros; ficou "Um dos mais fortes já medidos". A capa própria (`video_elnino.py longo <arquivo.jpg> capa`) e o link clicável na descrição dependem dessa verificação, que só o Lucas faz.
- **Um tema por dia** (Lucas, 2/1, 13h39: "vamos pensar diariamente em temas... um curto para o Instagram e um mais longo para o YouTube"): além da previsão de amanhã, um assunto de tempo por dia, em dois vídeos que convidam um para o outro. O El Niño abriu a série.
  - **Como se faz:** cada tema são dois arquivos em `scripts/temas` (`<tema>.py` com o texto, a trilha e os efeitos; `<tema>.js` com o desenho) e um em `docs/temas` com a fonte de cada número. O que é comum está em `scripts/temas/base.js`, `scripts/som_tema.py` e `scripts/video_tema.py`; `scripts/ouvir_tema.py` confere a narração. Um tema novo leva de 30 a 50 minutos, quase tudo em pesquisa e desenho.
  - **3/1, raios:** "Por que o Brasil é o campeão mundial de raios", 3 min 57 s para o YouTube e 43 s para o Instagram (`docs/temas/RAIOS.md`). Entregue ao Lucas em 2/1; publicar no YouTube depende do "sim" dele.
  - **Próximos temas sugeridos:** 4/1 o que quer dizer "60% de chance de chuva"; 5/1 por que 35 graus parecem 42; 6/1 por que chove todo fim de tarde no verão; 7/1 por que chove no litoral e falta no sertão; 8/1 a corrente que puxa o banhista (repuxo); 9/1 granizo num dia de 35 graus; 10/1 os rios que voam da Amazônia.
  - **Limite do YouTube:** 10 envios em 24 horas. Cinco regiões e um tema por dia cabem.
- **Parcial de 2/1/2027, 13h35:** Instagram com 223 seguidores (66 na véspera às 18h46). Reels de 2/1: Nordeste 22,6 mil, Sudeste 2.114, Centro-Oeste 857, Sul 505, Norte 280; El Niño 265 e praia 464. YouTube com 27 inscritos.
- **Convite para seguir** (Lucas, 2/1, 13h36: "sim"): os cinco vídeos das regiões terminam com "E siga para ver, todo dia, a previsão de amanhã", na fala, na tela e na legenda. Vale a partir da previsão de 3/1.
- **Parcial de 2/1/2027, 10h45:** Instagram com 204 seguidores. O Nordeste de 2/1 chegou a 16,7 mil visualizações, o recorde; Sudeste 2.046, Centro-Oeste 757, Sul 382, Norte 237. No YouTube os de 2/1, postados de hora em hora das 17h às 21h, andaram pouco: Sudeste 380 e os outros abaixo de 10, contra 6.914 do Nordeste de 1º/1, que saiu às 22h. Rever o horário.
  - **Horários de 2/1 (previsão de 3/1), dito ao Lucas às 12h35:** às 17h05 fazer os vídeos e mandar com as legendas; Instagram às 20h, o horário em que o Nordeste de 2/1 bateu o recorde (18 mil); YouTube de hora em hora das 18h às 22h, nesta ordem: Sul, Centro-Oeste, Norte, Sudeste (21h) e Nordeste (22h), repetindo os horários que renderam em 31/12. É um teste: comparar em 3/1.
- **Parcial de 2/1/2027, 3h50:** Instagram com 150 seguidores (69 às 20h de 1º/1). O vídeo do Nordeste de 2/1, postado às 20h03, chegou a 8.627 visualizações, o recorde da conta; Sudeste 1.779, Centro-Oeste 482, Sul 229, Norte 175. No YouTube, o Nordeste de 1º/1 tem 6.380. **O Nordeste é o maior público nas duas redes.**
- **Conferência da chuva de 1º/1** (60 aeroportos, do meio-dia às 18h40): a regra nova dizia "chuva provável" em 14 cidades e choveu em 8 (em Londrina e Chapecó, só às 18h); de manhã, com a antiga, eram 24, e choveu em 10. "Sem chuva" em 18: não choveu em nenhuma. Choveu com "pouca chance" em Campinas, Porto Alegre e Porto Seguro. A máxima errou 1,2° em média, quase sempre para baixo (0,9°): acompanhar. Ferramenta: `scripts/conferir_chuva.py`.
- **Parcial de 1º/1/2027, 18h50:** YouTube 10,3 mil visualizações em 48 horas e 17 inscritos. Os três vídeos de 1º/1, postados na véspera, somam 3,9 mil (Nordeste 3,5 mil); os cinco de 31/12, 4,6 mil: postar na véspera rende mais por vídeo. De 2/1, Sul (17h) e Sudeste (18h) no ar; Nordeste, Centro-Oeste e Norte programados. Buffer ainda sem contas ligadas.
- **Parcial de 1º/1/2027, 16h47:** YouTube 9.294 visualizações e 16 inscritos (Nordeste de 1º/1 com 3,3 mil; dos três postados juntos na véspera, Sudeste ficou em 371 e Sul em 11). Instagram 63 seguidores e 3.496 visualizações no contador público; os cinco de hoje, postados pelo Lucas às 16h12, somavam 185 em meia hora. Site: 6 visitantes no Brasil (18 na véspera até a mesma hora), 87 desde 29/12.
  - **Google deu um salto:** 3.260 aparições e 4 cliques em 24 horas (988 e 1 de 28 a 30/12), com 160 páginas. Em "previsão do tempo", posição média 8,4 e 1.099 aparições, mas só 2 cliques. Próximo passo sugerido: melhorar o título e a descrição que aparecem na busca.
- **Regras fixas:** custo zero com aviso antes de qualquer cobrança; Don Norman e Krug; nada de "eletrocardiograma" nem gráfico de pontos como primeira leitura; o mesmo dia nunca aparece com dois números.
- **Plano proposto para ter mais visitantes** (30/12): 1) Réveillon, feito; 2) botão de compartilhar no WhatsApp, com a imagem do link mostrando a previsão da cidade; 3) "quem acertou ontem", em janeiro, e depois um ranking para oferecer à imprensa; 4) Google: mais cidades do mundo (hoje são 114 do Brasil e 60 capitais; há 248 prontas para entrar, com nomes nos 5 idiomas), depois cidades pequenas e praias; 5) Reddit e Hacker News por último. Sem anúncio pago.
- **O site é mundial** (Lucas, 30/12): exemplos, listas e artes usam cidades de vários continentes; Santos só aparece quando é o assunto. A página de previsão já abria na cidade de cada visitante.
- **Instagram:** https://www.instagram.com/worldweatherbrasil/, World Weather Brasil 🇧🇷 (Lucas mandou o @ em 31/12, às 16h52). Desde então ele e o canal do YouTube estão no rodapé, nos cinco idiomas (fora do português, com o aviso "em português"), em `/reveillon` e nos dados para o Google (`sameAs`); os endereços ficam em `SOCIAL`, em `apps/web/lib/site.ts`.
  - **Parcial de 31/12 às 16h52:** 58 seguidores e 3.677 visualizações em 7 Reels: virada 1.857 (a de 30/12) e 180 (a de 31/12), Sudeste 392, Nordeste 363, Centro-Oeste 308, Sul 307 e Norte 270. O institucional ainda não está lá.
  - **Os vídeos alcançam gente, mas quase ninguém passa para o site:** 5.813 visualizações nas duas redes e nenhuma visita de 31/12 identificada como vinda delas. No Instagram só abrem o link da bio e a figurinha Link dos Stories (que pode demorar a aparecer em conta nova).
- **Artes do Instagram** (30/12): peças em `scripts/pecas_instagram.py` e `scripts/arte_reveillon.py`, números em `scripts/numeros.mjs` (no GitHub, "Números para as artes"). Quem cuida da conta é o Lucas, no celular. Ordem: primeiro post (Rio, Tóquio e Paris em 1º/1, fixado), Réveillon pelo mundo, Réveillon no Brasil. A arte do litoral de SP é só para o perfil dele. **Vídeo para Reels** (30/12, 15h30): `python3 scripts/video_reveillon.py scripts/arte_reveillon.json <arquivo.mp4>` faz, em 1 minuto, 19 segundos em pé com a meia-noite de Sydney a Los Angeles (8 cidades; o som é feito por nós, em `scripts/som_reveillon.py`). Motivo: até as 15h do dia 30, só 2 dos 35 visitantes do Brasil vieram do Instagram, e perfil novo só chega a quem não segue por Reels ou por post em colaboração com o perfil pessoal. Cada arte sai também em quadrado (1080 × 1080), porque o Instagram abre com o corte quadrado e as de 1080 × 1350 apareciam cortadas.
- **Pendências técnicas:** apagar no GitHub as ramificações `temp-videos` e `temp/mundo` (daqui não dá; no site: Branches → lixeira); publicar qualquer mudança depois de 1º/1 (a página inicial é montada na publicação e ainda traz a faixa do Réveillon, que o navegador esconde); resumir por mês as verificações antigas até abril de 2027 (ver `docs/CUSTOS.md`); lista no lugar do mapa quando o aparelho não consegue desenhá-lo; cidades do mundo no mapa.
- **Vídeos da previsão do dia, um por região do Brasil** (Lucas, 31/12: "faça como fazem os canais de previsão do tempo"): 1080 × 1920, de 1 a 2 minutos, com mapa, narração e as principais cidades de cada estado (93 cidades em `scripts/regioes.json`).
  - **Toda noite, com a previsão de amanhã** (desde 1º/1/2027; antes, às 6h do próprio dia), em https://www.worldweather.com.br/videos (baixar o vídeo, copiar a legenda, copiar o título para o YouTube). Página de trabalho: só em português, fora do menu, do mapa do site e do Google.
  - O caminho: `node scripts/numeros.mjs regioes` (números, com as mesmas contas do site) → `scripts/roteiro.py` (texto do narrador, com as palavras do site) → `scripts/voz.py` (voz Kokoro, aberta, Apache 2.0, roda na própria máquina) → `scripts/video_regioes.py` e `.js` (desenho) → `scripts/legenda.py` (título, legenda e `videos.json`). De manhã, cada cidade mostra manhã, tarde e noite; à tarde, só o que falta do dia.
  - No GitHub: Actions → "Vídeos do dia" (`.github/workflows/videos.yml`), uns 9 minutos, sem custo. Os arquivos ficam em Releases → `videos-do-dia`, só os do dia, para não gastar a cota da Vercel.
  - **Horários:** o GitHub tenta a cada meia hora, das 13h11 às 22h41 (antes das 17h não faz nada), com a previsão de amanhã; se a noite inteira falhar, das 5h11 às 9h41, com a do dia. São muitos porque ele atrasa de 1 a 7 horas e pula a maioria. Hora certa, só com uma tarefa agendada no Claude mandando rodar. Quem chega depois de tudo pronto termina em segundos.
  - **Postagem automática no Instagram e no YouTube, pelo Buffer** (Lucas, 31/12: "faça na hora que der, mas precisa ser automático"): `scripts/postar.mjs`, última etapa do mesmo robô. Programa os cinco vídeos nas duas redes, um por hora (Sul, Sudeste, Nordeste, Centro-Oeste, Norte), a partir de uns 10 minutos depois de prontos. Lê no Buffer o que já foi e só completa o que falta; só aceita o @worldweatherbrasil e o canal `UCUKNN_1dTlph6r07YxJFcFg`. Falha vira erro vermelho no GitHub, que avisa por e-mail. Testes em `apps/web/tests/postar.test.mjs`.
  - **O que precisa do Lucas, uma vez só:** Instagram como conta profissional; Instagram e YouTube ligados no Buffer (https://publish.buffer.com/settings/channels); e a chave do Buffer (https://publish.buffer.com/settings/api, com todas as permissões) colada no segredo `BUFFER_API_KEY` do GitHub (Settings → Secrets and variables → Actions). Sem a chave, o robô faz os vídeos e não posta. A conta do Buffer foi criada e conectada ao Claude em 31/12, às 21h10. Ensaio do robô com a previsão de 2/1, sem publicar nem postar: os cinco vídeos saíram.
  - **Tarefas agendadas no Claude:** a das 5h30 perdeu a função com a mudança para a noite: em 1º/1 só conferir, avisar se a previsão mudou muito e não remarcar. Outra, em 1º/1 às 18h40, confere a primeira noite automática e, se a chave ainda não estiver no GitHub mas as contas estiverem ligadas, posta pelo conector do Buffer.
- **Vídeo institucional** (31/12): "O que é o World Weather Brasil", 50 segundos, em pé, com narração. A história: dois aplicativos que se contradizem → institutos do mundo todo, que nem sempre concordam → o logo abre e clareia a tela → os 8 lado a lado → concordam (churrasco) ou não (plano B) → os vídeos de toda manhã → endereço. `python3 scripts/video_institucional.py <video do Sudeste> <pasta das capas> <arquivo.mp4>` (texto e números de exemplo no próprio arquivo; som em `scripts/som_institucional.py`). Os números dos exemplos são reais, de 1º/1/2027.
- **YouTube** (31/12): canal **World Weather Brasil 🇧🇷**, https://www.youtube.com/@worldweatherbrasil (id `UCUKNN_1dTlph6r07YxJFcFg`). Era o canal vazio "Canal #Santosfc", que o Lucas renomeou; foto em `apps/web/public/marca/foto-de-perfil.png` e capa em `capa-youtube.jpg`. Não usar o "Quiz 013", o pessoal nem os outros canais dele. Seis vídeos publicados em 31/12, todos como Shorts: a virada (`mvNFTGbcbLY`), Sudeste (`pPsPXspEwDE`), Sul (`CljDAO5Gcq4`), Centro-Oeste (`4BH4v8rzHXI`), Nordeste (`8YOjIDWOCxI`) e Norte (`pvS2uzD_lZk`). Às 14h entrou o institucional, "O que é o World Weather Brasil?" (`SE2JEemGGL0`), aprovado pelo Lucas.
  - **Como foi postado:** pelo navegador do aplicativo do Claude no computador dele, já conectado à conta. O Studio só recebe o arquivo de um endereço que aceite leitura por outros sites; os de Releases não aceitam. Hoje foi por uma ramificação temporária (`temp-videos`), que pesa no repositório e não serve para todo dia. Para postar todo dia: ligar o GitHub Pages (grátis, Settings → Pages → Source: GitHub Actions) e publicar os vídeos lá também, ou usar o Buffer (grátis: 3 canais, 10 posts na fila por canal), que posta sozinho em Shorts e Reels.
  - **Primeiro dia, às 14h49:** 501 visualizações, 3 inscritos e 1 comentário. Virada 266, Sul 145, Sudeste 74; o institucional 6 em 47 minutos; Centro-Oeste, Nordeste e Norte, que entraram por último na mesma leva, de 1 a 4 cada. Pode ser a região ou o fato de terem entrado juntos: vale espaçar os horários e comparar. **Comparado em 1º/1, às 5h30: espaçar funciona.** O Nordeste de 31/12, no meio da leva, tinha 26 visualizações; o de 1º/1, sozinho às 22h, fez 431 em sete horas e meia, com 74% do vídeo assistido e 7 curtidas. Dos dois postados juntos às 21h, o Sudeste fez 161 e o Sul, 3. No total, 5.692 visualizações e 9 inscritos. **Às 16h54:** 2.136 visualizações e 6 inscritos; o Sul foi a 1,3 mil, a virada a 587, o Sudeste a 207, e as outras três regiões seguem abaixo de 10 cada.
  - **Nos Shorts, o endereço na descrição e nos comentários nunca vira link**, nem com o canal verificado (regra do YouTube, https://support.google.com/youtube/answer/13748639). O que dá para tocar é o link do perfil do canal, já configurado. Por isso o vídeo precisa mostrar e falar o endereço. A verificação (Studio → Configurações → Canal → Qualificação para recursos) só libera links em vídeos comuns, mais longos.
  - **Limite de envios por dia:** canal novo tem um teto em 24 horas. Em 31/12 o YouTube aceitou 10 e recusou o 11º ("O limite diário de envios foi alcançado"). Teto maior e comentário fixado pedem o acesso avançado, que só o Lucas libera: telefone e mais documento, vídeo ou uns dois meses de histórico (https://support.google.com/youtube/answer/9891124). Cinco por dia cabem no limite.
  - **Postar na véspera (31/12, pedido do Lucas):** no primeiro dia o YouTube levou umas 4 horas para entregar com força (primeiro vídeo às 12h, pico às 16h), e a previsão "de hoje" chegou ao pico com o dia no fim. Por isso os de 1º/1 saíram às 21h de 31/12: Sul (`3hsbXvTZj_8`) e Sudeste (`_-yLiAMM2As`) no ar, Nordeste (`B8vtVbA2hHc`) programado para as 22h. Centro-Oeste e Norte ficaram de fora pelo limite. Os cinco foram entregues ao Lucas para o Instagram. **Na manhã de 1º/1 não mandar de novo**: só avisar se a previsão mudar muito, e comparar o alcance com o de 31/12 para decidir se a rotina passa para a véspera.
  - Vídeo feito na véspera não diz "hoje" (`no_dia`, em `scripts/roteiro.py`): capa "Previsão do tempo", título "em 1º de janeiro". A descrição do YouTube ensina o caminho: tocar no nome do canal e abrir o link do perfil.
  - **Às 20h46 de 31/12:** 4.325 visualizações e 9 inscritos (Sul 2,5 mil, Sudeste 1 mil, virada 668; os outros abaixo de 15). Instagram: 62 seguidores. Os contadores que o Instagram mostra a quem não está na conta ficam abaixo dos do Lucas: para comparar, pedir print. Site: 23 pessoas no Brasil (40 na véspera até as 21h), 3 vindas do Google direto para páginas de cidade e 1 do Instagram direto para `/reveillon`.
- **Acessos do Brasil** (Vercel, medidos desde 29/12 às 11h): 17 visitantes em 29/12, 44 em 30/12 (33 na página do Réveillon; 5 vindos do Instagram e 1 da busca do Google, o primeiro) e 18 em 31/12 até as 16h53 (na véspera eram 36 até as 17h), nenhum identificado como vindo do YouTube ou do Instagram: quem digita o endereço ou vem do WhatsApp aparece sem origem. O horário de pico de um dia não se repetiu no outro: quem traz gente é o link circulando no WhatsApp.
- **Outros próximos passos:** resumo diário de acessos; neve e geada conferidas na primeira frente fria real; temperatura da água só se aparecer uma segunda fonte para comparar.

## 30/12/2026 (manhã) — A coleta não depende mais do horário do GitHub

- **O problema:** o GitHub atrasa e pula agendamentos. Em 36 horas rodou 5 das 36 coletas de estações; a previsão das 08h40 UTC saiu 8 horas depois, e a verificação do dia 28 teve só 492 comparações. Sem isso, não haveria "quem acertou ontem" nem ranking confiável.
- **Agora** existe uma tarefa só, `auto` (`catch_up` em `workers/tasks.py`), agendada de meia em meia hora, das 8h às 23h UTC. Cada execução faz o que ainda falta e, se não falta nada, termina em segundos. Bastam uma ou duas por dia:
  - **Verificação:** quando um dia termina no mundo inteiro (meio-dia UTC do dia seguinte), busca os boletins daquele dia em todas as estações, cada uma no seu fuso, e compara. Se o GitHub pular dias, a próxima execução verifica todos. Se menos da metade das estações responder, o dia espera.
  - **Previsões do mapa:** a partir das 8h30 UTC, só nos pontos que ainda não têm a rodada de hoje.
- **Primeira execução:** o dia 29 ficou com 5.026 comparações, com boletins de 110 das 120 estações, e os 232 pontos do mapa foram atualizados em 8 minutos (antes, 19).
- **Arte do Réveillon** no projeto: `scripts/arte_reveillon.py`, com os números em `scripts/arte_reveillon.json`. Refeita em 31/12 às 8h, cada linha conferida com a página no ar; às 10h25, com os números das 9h, o vídeo e a arte do litoral (Ilhabela e São Sebastião passaram a "pode chover").

## 30/12/2026 (madrugada) — "Vai chover na virada?", chuva no horário certo e preparo para mais gente

Lucas: "Como fazer termos mais visitantes?" O primeiro passo do plano foi a página do Réveillon.

**Página `/reveillon`** (`app/Virada.tsx`, `lib/virada.ts`, só em português)
- 50 cidades em 6 grupos (litoral de São Paulo primeiro). Cada linha tem a resposta em palavras, quantos dos 7 institutos preveem chuva das 21h às 3h e a temperatura da meia-noite. Tocar abre o número de cada instituto.
- Conta como chuva a partir dos mesmos limites do resto do site (desde 1º/1/2027 eles mudam com o calor: `docs/CHUVA.md`). "Pouca chance" é quando só 1 dos 7 prevê, ou quando é só garoa: "sem chuva" ali pareceria contradição.
- Buscar outra cidade, copiar o link e enviar no WhatsApp com a frase pronta. `/reveillon#santos-sp` abre direto na cidade. Imagem própria no link.
- Depois da meia-noite, a página mostra só o que falta (da meia-noite às 3h). Para que o Acre apareça, a consulta pede um dia a mais: lá ainda é a véspera.
- `GET /v1/forecast/many`: temperatura, chuva e nuvens de até 60 lugares numa consulta, guardadas no banco por 1 h 30. Se o provedor falhar, vale a última resposta de até 12 h.
- Arte para story e feed feita com os números da página. A previsão muda: refazer a arte antes de postar de novo.

**Chuva até 3 horas atrasada (corrigido)**
- O Open-Meteo escreve às 18h a chuva das 15h às 18h. O site lia "18h às 21h", então toda chuva e neve aparecia até 3 horas depois do certo, desde o começo do projeto. Conferido com dados reais: 23 de 24 pares de modelo e lugar (no outro não choveu).
- Agora a API entrega cada passo com o que cai dele até o próximo ("18h" é das 18h às 21h), no site, no mapa e no Réveillon (`SUMS` em `connectors/openmeteo.py`, com teste).

**Coleta diária do mapa**
- A de 29/12 foi interrompida aos 20 minutos, e o modelo alemão (DWD) nunca tinha entrado: o horário da rodada dele vem por um desvio que não seguíamos.
- Agora ela retoma de onde parou, para quando o provedor recusa (limite por hora ou por dia) e só completa o que faltou nas execuções seguintes.

**Preparo para muita gente ao mesmo tempo**
- A rede da Vercel passou a guardar as respostas da API: previsão por 10 min, mar por 30 min, busca por 1 dia. Quem abre a mesma cidade recebe a mesma cópia, sem rodar a API nem gastar a cota do Open-Meteo. Se o provedor recusar, a última cópia vale por mais 6 h. Erros e câmeras do Windy (links que vencem em 10 min) nunca são guardados (`share` em `app/main.py`).
- Como a cópia pode ter alguns minutos, o "agora" e o "hoje" são conferidos no aparelho (`lib/clock.ts`).
- **Conferir o site no ar:** GitHub → Actions → **No ar** → Run workflow (`scripts/no_ar.sh`). Mostra situação, tempo e se a resposta veio guardada (HIT).

## 30/12/2026 (madrugada) — Site em cinco idiomas

Lucas: "vamos fazer com as linguagens em português, inglês, francês e espanhol" e "chinês tb".

- **Um endereço por idioma**, para o Google mostrar cada um a quem fala aquela língua (hreflang, título, descrição, imagem do link e manifesto do aplicativo em cada idioma). Caminhos em `lib/paths.json`, textos em `lib/text/<idioma>.ts`. O navegador só baixa os textos do idioma da página.
- **Menu de idioma** no cabeçalho (`app/LangMenu.tsx`): cada opção escrita na própria língua, e a troca leva junto o lugar que está na tela.
- **Nomes de lugares** pelo número da GeoNames (`gid`): o mesmo lugar em qualquer idioma, na busca, nos favoritos e nas 174 páginas de cidade. A busca aceita chinês em qualquer idioma do site; o chinês é sempre o simplificado.
- **Câmeras e INMET** continuam procurando pelo nome em português, senão a mesma cidade gastaria uma busca da cota por idioma.
- **Sem pulo na tela:** enquanto a fonte do site não chega, entra uma substituta do mesmo tamanho ("WW Texto Provisorio" e "WW Titulo Provisorio" em `globals.css`). Em chinês, as letras são as do próprio aparelho.
- **Para acrescentar um idioma:** siga a lista no topo de `lib/lang.ts`.
- **Conferido:** 6 páginas × 5 idiomas × celular e computador × claro e escuro, 120 combinações sem problema; favoritos, busca em chinês, troca de idioma e uso sem internet nos cinco. No ar, ainda não vimos o mapa em espanhol, francês e chinês.

## 29/12/2026 (noite) — Site claro por padrão e revisão do design inteiro

Lucas: "Quero que a cor padrão do site seja a versão clara. Reveja todo o design para termos certeza de que tudo está correto."

**Como foi conferido:** 6 telas (cidade, índice, mapa, ao vivo, lugar frio, página não encontrada) em claro e escuro, português e inglês, computador e celular: 48 combinações com contraste, tamanho dos alvos, nomes, títulos, transbordo, salto da página e erros medidos, mais 8 larguras (320 a 1920 px), teclado, sem internet, esperando, com erro, sem nenhum instituto e vídeo aberto. No fim, 0 problemas nas 48.

**Conteúdo que estava errado**
- O mesmo dia com dois números na página (31° na lista, 30° no resumo do fim). O resumo (`CitySummary`) agora usa os números ao vivo do resto da página; o servidor só entrega a primeira versão, para o Google.
- "Chuva provável" na frase e "pode chover" no quadro. Um limite só para ícone, palavra e frase (`MAYBE` 0,25 e `LIKELY` 0,5 em `lib/outlook.ts`).
- À noite, "Hoje: pode chover" por causa da chuva da manhã. A linha de hoje conta só o que falta do dia (`withRestOfToday`); geada de hoje só até as 9h.
- "Agora" com lua antes do pôr do sol. O ícone segue a altura do sol no lugar (`isNight`) e o horário atual, não o período inteiro.
- Dia incerto: o placar mostra o selo "incerto" (o mesmo da lista) e a distância ("As previsões vão de 28° a 38°"), senão 33° parecia mais certo do que é.
- A frase do placar não batia com os cartões ("2 de 9 ficam em 32°" ao lado de quatro cartões com 31° e 32°): a conta usava decimais que ninguém vê. Agora usa os números inteiros da tela: até 1° do valor do meio é maioria, 2° ou mais destoa (`cluster` em `lib/outlook.ts`). Acontecia em 29 de 144 dias medidos em 36 cidades.
- "4 de 9 institutos": são 9 previsões de 8 institutos (o ECMWF tem duas). O texto diz "previsões".
- Temperatura da água **removida**: vinha de um modelo só e dizia 31° em Santos; outra fonte indicava perto de 26°.
- Cartão "Mar" em cidade sem mar (Petrópolis, Porto Alegre, Belém, Blumenau, Buenos Aires…). Agora exige 2 institutos, um deles ECMWF ou Météo-France, e exclui rios, lagos e lagunas (`NOT_SEA` em `connectors/marine.py`). Medido em 80 cidades.
- Busca: "sant" trazia primeiro um aeroporto argentino (código SANT). Cidade grande vem antes de código, a não ser em maiúsculas.
- Inglês: "Thu 31 Thu", resumo e índice em português, "Londres" no lugar de "London", IA/AI. As capitais têm `name_en` em `cities.json`.

**Tela**
- Tablet: a busca ficava espremida atrás de "Perto de mim". Até 1024 px ela tem uma linha própria.
- Celular: cabeçalho 60 px mais baixo (idioma num botão só; "Instalar app" virou convite depois dos dias) e a temperatura antes dos botões.
- O gráfico prendia a rolagem quando o dedo ou a roda do mouse passava por cima: tirado o zoom. Chuva em barras azuis, com legenda própria.
- Títulos de seção num tamanho só, seções na mesma largura, dias do gráfico ("Qui 31") sem "0h", "agora" na horizontal.
- Azul das ações um tom mais escuro no claro (#0B66BB): links passam de 4,5:1 em todos os fundos. Ícone de ao vivo com cor própria no escuro.
- Página não encontrada e tela de erro com a cara do site, nos dois idiomas. Erro de rede em linguagem comum. Sem instituto escolhido: botão "Usar todos os institutos".
- Vídeo em `<dialog>`: prende o foco, fecha com Esc e devolve o foco. Link "Pular para o conteúdo". Trocar o dia avisa o leitor de tela.
- A página abre 3 vezes mais leve (492 → 155 kB de código): o gráfico chega depois do texto, só com as peças usadas. Os espaços já nascem no tamanho certo e a página não pula (salto máximo 0,034; o limite recomendado é 0,1).

- Só o INMET escolhido: a página dizia "Veja em Próximos dias", mas essa parte não aparecia. Agora mostra os dias do INMET com a máxima, a mínima e o texto oficial.
- Aba "Ao vivo" quebrava em duas linhas em telas de 320 px; a legenda do mapa ficava embaixo dos créditos no celular.

**Código:** peças comuns em `app/ui.tsx` (título de seção, seletor, link externo); idioma em `lib/useLang.ts`; rolagem com foco em `lib/goTo.ts`. Cor nova `hot` no lugar de `low`, e `good`/`mid`, que ninguém usava, saíram. Testes novos das regras da tela: `cd apps/web && npm test` (também no CI).

**Documentação:** design system refeito com as peças de hoje (placar, próximas horas, dias, selo de concordância, mar, avisos, boas-vindas, seletor, menu, desenhos do tempo, bandeiras); Prompt Mestre, revisão crítica, custos e Alinhamentos gerais atualizados.

## 29/12/2026 — Placar dos institutos e boas-vindas

- Lucas: "não precisamos ser um Climatempo, podemos ser melhores". A peça central do topo agora é o placar (`apps/web/app/Scoreboard.tsx`): veredito do dia ("Amanhã: 33°, sol e sem chuva"), linha de concordância ("6 de 9 institutos preveem entre 32° e 34°…"), botões Hoje/Amanhã/Qui/Sex e um cartão por instituto com bandeira e país (EUA, Europa, Alemanha, França, Japão, Canadá, Reino Unido, Brasil), número e seta em quem destoa. Fecha com a promessa: "Um site comum mostraria só um destes números…".
- Bandeiras: 8 SVGs do pacote flag-icons (MIT) copiados para `public/flags` (licença junto).
- Faixa de boas-vindas só na primeira visita (`ww-welcome` no aparelho), com "Como funciona" que abre a seção do fim da página (`#como`).
- Próximos dias: a tabela por instituto saiu; tocar num dia leva ao placar daquele dia. O resumo do INMET aparece no placar.
- A frase do topo não repete mais o "Amanhã: …" (o placar diz).

## 29/12/2026 — Fim dos pontinhos

- Lucas não gostou dos pontinhos de concordância ("muito esquisito"). Ao abrir um dia agora aparecem uma frase ("A maioria prevê de 32° a 34°. Mais calor: ECCC (35°)…") e uma tabela curta por instituto (cor do gráfico, máxima, mínima, chuva), com seta ↑/↓ em quem destoa. No mar, a altura por instituto virou etiquetas simples. Não voltar a usar gráfico de pontos para o público geral.

## 29/12/2026 — Gráfico à vista, mas calmo

- O gráfico saiu do fim da página e fica logo depois de "Próximas horas" (`#grafico`). Abre calmo: só a previsão combinada e a faixa da maioria (`Chart` com `each=false`; a faixa aparece em texto no toque). O botão "Ver cada instituto" mostra as linhas de todos, a escolha dos institutos e o modo de combinar.
- O selo de concordância ("Os institutos concordam · ver gráfico") abre o gráfico com cada instituto e rola até ele.

## 29/12/2026 — Câmera ao vivo de Santos parada

- Defeito: a conferência de hora em hora olhava só as 5 primeiras candidatas da busca; a escolhida em Santos (TV Santa Cecília) era a 7ª, encerrou às 10h53 e continuou na tela. Agora confere todas (até 50 ids custam 1 unidade). Vale também para as capitais.
- Cidade passa a mostrar até 3 câmeras ao vivo (a mais parecida com câmera fixa primeiro).

## 29/12/2026 — Ícones e clareza (Norman e Krug)

- Ícones Lucide (`lucide-react`) no site todo, sempre com texto: abas, busca (lupa, mira, ícone por tipo de resultado), favoritos, copiar link, ver no mapa, seções, seta nos dias (clicáveis), selo de concordância, avisos, mar (seta das ondas), câmeras, rodapé, mapa (Agora, Máx. hoje, Chuva hoje) e ao vivo. Tabela de significados em `docs/design-system/project/README.md`.
- Textos de ajuda mais curtos (câmeras, mapa, ao vivo, localização). Temperatura da água = média do dia, com "~" e explicação ao passar o mouse.

## 29/12/2026 — Previsão em linguagem simples, mar, neve e geada

- A página de previsão abre com uma frase-resumo (`headline` em `apps/web/lib/outlook.ts`), o selo de concordância, avisos e as próximas horas em 4 períodos (madrugada, manhã, tarde, noite), com ícones próprios (`app/WxIcon.tsx`).
- Próximos dias: barra de mínima e máxima, chuva em palavras e, ao tocar no dia, os pontinhos com a máxima e a chuva de cada instituto (`app/Outlook.tsx`). O gráfico de linhas e a escolha de institutos ficaram em "Comparar os institutos em detalhe", fechado por padrão.
- (A temperatura da água saiu na revisão da noite de 29/12.)
- API: `/v1/forecast/compare` passa a trazer `cloud` (cloud_cover, %) e `snow` (snowfall, cm). Consenso: nuvens com escala 30; neve como a chuva (parte dos grupos acima do limiar). Espelhos atualizados (`lib/consensus.ts`, `prototype/consensus.js`).
- Mar: `GET /v1/marine` (`app/connectors/marine.py`), ondas de ECMWF WAM, Météo-France MFWAM, NOAA GFS Wave e DWD GWAM, mais temperatura da água (best match). O serviço acha a célula de mar mais próxima; acima de 40 km, ou sem dados, responde `available=false`. Célula com zero o tempo todo é descartada (máscara de terra). Estado do mar pela escala de Douglas simplificada.
- Geada: não há dado pronto. Regra em `frostRisk`: mínima até 3 °C com céu limpo (≤ 50%) e vento fraco (≤ 15 km/h) na madrugada, ou até 1 °C com qualquer céu; fraca até 3 °C, moderada até 1 °C, forte até −2 °C. Os dias com risco viram um aviso só. Neve: aviso quando ≥ 25% dos grupos preveem ≥ 0,5 cm no dia.
- Nada novo no banco; custo zero (ver `docs/CUSTOS.md`).

## 29/12/2026 — Medição de acessos

- Vercel Web Analytics ligado no projeto `world-weather`, opção grátis do plano Hobby (50 mil eventos por mês, histórico de 30 dias, sem cookies). Componente `<Analytics />` em `apps/web/app/layout.tsx`; o service worker ignora `/_vercel/` (versão ww-v8).
- Painel: Vercel → world-weather → Analytics.

## 29/12/2026 — Rodapé

- Rodapé novo em todas as páginas, exceto o mapa de tela cheia (`apps/web/app/SiteFooter.tsx`): marca e proposta, Explorar, Cidades mais buscadas (links para as páginas de cidade), De onde vêm os dados (institutos e créditos com licenças) e a faixa final "© <ano> WW Studio. Todos os direitos reservados." com o aviso de que previsão é estimativa e, em risco, valem os avisos do INMET e da Defesa Civil.

## 29/12/2026 — Páginas de previsão por cidade (SEO)

- 174 páginas `/previsao/<cidade>`: as 114 cidades do Brasil do mapa (`santos-sp`, `rio-de-janeiro-rj`…) e as 60 capitais do mundo (`londres-reino-unido`…). Lista em `apps/web/lib/cities.json`, gerada por `apps/api/scripts/build_city_pages.py`.
- Cada página tem título e descrição próprios ("Previsão do tempo em Santos (SP)"), canonical, o app de previsão já aberto na cidade e, embaixo, um resumo escrito montado no servidor (frase com a máxima/mínima/chuva, tabela de 7 dias, como fazemos, cidades próximas, breadcrumb em dados estruturados). É o texto que o Google lê.
- As páginas são geradas na primeira visita e guardadas por 6 h (ISR); não no build, para não gastar 174 consultas a cada publicação.
- `/previsao`: índice por estado e por região do mundo. Links para ela no rodapé; o mapa e a galeria "Ao vivo" passaram a levar às páginas de cidade. Sitemap com todas.
- O app (`app/ForecastApp.tsx`, antes `app/page.tsx`) aceita `initialPlace` e `below`; numa página de cidade, escolher outro lugar leva à página dele (ou à inicial com o lugar no endereço).

## 29/12/2026 — Google (Search Console)

- SEO no site: endereço oficial `https://www.worldweather.com.br` (`apps/web/lib/site.ts`, sobrescrevível por `NEXT_PUBLIC_SITE_URL`), título e descrição em português, canonical por página, Open Graph/Twitter com imagem gerada (`app/opengraph-image.tsx`), `robots.txt` e `sitemap.xml` (`app/robots.ts`, `app/sitemap.ts`), dados estruturados WebSite.
- Search Console (conta Google do Lucas): propriedade **prefixo de URL** `https://www.worldweather.com.br/`, verificada pelo arquivo `apps/web/public/google42b099d496b7844f.html` (**não apagar**, senão perde a verificação). Sitemap enviado e processado (3 páginas); indexação da página inicial solicitada.
- Próximo passo de SEO: páginas próprias por cidade (ex.: /previsao/santos-sp), que é o que as pessoas buscam.

## 29/12/2026 — Domínio worldweather.com.br

- Registrado no Registro.br em nome do Lucas (R$ 40/ano, até 29/12/2027), DNS do próprio Registro.br em modo avançado.
- Vercel (projeto `world-weather`): `www.worldweather.com.br` é o endereço principal (Production); `worldweather.com.br` redireciona (308) para o www, como a Vercel recomenda.
- Zona DNS: `A worldweather.com.br → 216.198.79.1` e `CNAME www → 8867456d898577d8.vercel-dns-017.com` (valores dados pela Vercel para este projeto). O certificado HTTPS a Vercel gera sozinha quando o DNS publica.
- No ar em 29/12/2026, por volta das 10h15: o Registro.br só publicou a zona quando terminou a transição para o modo avançado (~2 h depois de salvar); em seguida a Vercel gerou o certificado em ~2 min.
- O endereço antigo world-weather-livid.vercel.app continua funcionando.

## 29/12/2026 — Mais cidades do Brasil no mapa

- Os pontos do mapa vinham dos grandes aeroportos, no máximo 3 por país: o Brasil tinha 3. Agora entram as 27 capitais e as principais cidades de cada região (114 na lista `apps/api/app/data/cidades_br.json`, coordenadas e fuso da GeoNames), por `scripts/seed_cities.py`, que pula o que já existe. Roda no workflow **Banco** (passo "Cidades do Brasil").
- Custo: a coleta pede 25 pontos por chamada ao Open-Meteo, uma vez por dia; as previsões antigas são apagadas depois da verificação.
- Mapa cinza também no tema escuro (pedido do Lucas): o estilo "dark" do OpenFreeMap é recolorido em cinzas (`grayDark` em `apps/web/app/mapa/page.tsx`); no tema claro continua o "positron", cinza-claro.

## 29/12/2026 — Ao vivo nas principais capitais do mundo

- **Aba "Ao vivo"** (`/ao-vivo`): uma câmera do YouTube para cada uma de 61 capitais (`apps/api/app/capitals.py`), agrupadas por região com filtro (Américas, Europa, Ásia e Oceania, África e Oriente Médio). Toque na imagem abre o player; "Previsão" leva à cidade. Capitais sem transmissão ficam listadas com link para a previsão. Duas colunas no celular.
- **Nome certo na busca**: fora do Brasil a busca usa o nome em inglês (London, não Londres) e o filtro aceita qualquer grafia (Londres, London; Tóquio, Tokyo, 東京, Shibuya). Cada capital tem a lista do que enganaria (Panama City Beach, Paris Texas, Mount Washington, London Ontario). Para cidades fora da lista, o nome da GeoNames (em geral o inglês) entra como segunda grafia. O site manda lat/lon e o país (`cc` no link).
- **Cache permanente no banco** (`apps/api/app/store.py`, tabelas `kv_cache` e `provider_budget`, migração 004; a API cria sozinha se faltarem): na Vercel a memória de cada instância some, então a cota era gasta de novo. Agora a busca vale 7 dias quando há câmera no ar; de hora em hora só se confere se continua ao vivo (1 unidade para até 50 vídeos). Caiu: busca de novo em 3 h; nunca houve: em 24 h. Teto de 90 buscas/dia contado no banco. Guarda-se o resultado bruto da busca, então mudar o filtro não gasta cota.
- Filtro ampliado para títulos em inglês: notícias, culto, música lo-fi, jogos, esportes, guerra/ataques, cripto. Câmera fixa vale mais que caminhada ("walking tour").
- `/v1/livecams/capitals` (galeria; até 10 buscas novas por chamada, o site pede de novo enquanto houver pendentes) e `debug=1` em `/v1/livecams` e na galeria (mostra os títulos que a busca trouxe e o que o filtro aceitou).
- Câmeras do Windy contam como "da cidade" por qualquer grafia (o Windy usa "London").
- Filtro ajustado com os títulos reais das capitais (relógios "Reloj/Clock", igreja, música, guerra e ataques, desfiles, ninhos e zoológicos, painéis de voos, caminhadas e "tours pelo mundo", feeds de várias cidades, cidades vizinhas como Mar del Sud, IJmuiden, São Petersburgo e Little Havana).
- Cota: no primeiro dia a carga das 61 capitais rodou duas vezes (um erro na assinatura da busca) e a cota diária acabou ("429 rateLimitExceeded"). O contador do site agora vira o dia junto com o YouTube (meia-noite do Pacífico = 5h em Brasília), pausa 10 min depois de uma recusa e faz no máximo 3 buscas ao mesmo tempo. Capitais sem câmera: nova busca a cada 48 h.
- Workflow `Câmeras` (GitHub Actions, de hora em hora, sem segredo): chama a galeria para conferir as câmeras e completar as capitais que faltam, mesmo sem visitas.
- 29/12 manhã: 33 capitais com câmera ao vivo depois que a cota voltou. O contador diário passou a se chamar `youtube-busca` (o antigo misturou o dia UTC com o do Pacífico e travou em 90 cedo demais). Havana pegava um feed de "alertas" de várias regiões: filtrado. O agendamento do GitHub atrasa ou pula execuções; o workflow pode ser disparado à mão.

## 28/12/2026 (23h) — Design mais leve, escolha de institutos, INMET e 1 câmera por cidade

- **Escolha livre de institutos** logo acima do gráfico: tocar liga/desliga, "Todos" e "Nenhum" (isolar um = Nenhum + tocar nele), pode ficar com nenhum (a tela pede para escolher). Escolha salva no aparelho (`ww-off`). Com 1 instituto: "sem comparação".
- **INMET**: `/v1/inmet` (apiprevmet3, aberto; código IBGE pelo serviço de localidades do IBGE). Entra como instituto (só máx./mín. do dia, sem curva) nos resumos diários e com o resumo em texto em "Próximos dias". Dados medidos das estações do INMET agora exigem token (pedido por e-mail ao INMET): não integrados.
- **Mais leve**: topo com lugar, agora, máx/mín, chuva e concordância numa linha; Período e Combinação viram menus; explicação do modo só em "O que é?"; dias em linhas; "Por que comparar", "Detalhes de cada modelo" e "Como ler" recolhidos; frase da marca escondida no celular.
- **Câmeras ao vivo**: 1 por cidade (a que mais parece câmera); fora títulos automáticos "Fulano está ao vivo!" e pastor/padre/bispo.

## 28/12/2026 (noite) — Câmeras ao vivo do YouTube

- `/v1/livecams?city=&country=&lang=`: YouTube Data API v3 (busca ao vivo + checagem dos vídeos), cache de 6 h por cidade, teto de 90 buscas/dia. Curadoria: título com o nome da cidade, cara de câmera, sem noticiário/culto/jogo; só ao vivo e incorporável.
- No site: grupo "Ao vivo agora" (selo AO VIVO, pessoas assistindo, player oficial youtube-nocookie, sem som ao abrir) acima das imagens do Windy.
- Pesquisa em 28/12: Santos tem várias câmeras 24 h no YouTube (Janelas TV, Surfistafotografo, Olhar 013); Brasília quase nenhuma (só o aeroporto).
- Chave `WW_YOUTUBE_API_KEY` configurada no Vercel em 28/12 (19h40). Filtro ajustado com títulos reais: fora programas esportivos, relógios "horário de Brasília", jogos/roleplay, transmissões pessoais (Uber, IRL) e "em <outra cidade> - <estado>".

## 28/12/2026 (noite) — Mapa do mundo (/mapa)

- Página própria, em tela cheia, com abas **Previsão | Mapa** no cabeçalho (mostram onde a pessoa está). MapLibre GL 4.7.1 + mapas OpenFreeMap (positron no tema claro, dark no escuro), gratuitos e sem chave.
- Pontos = cidades monitoradas (watch_points), coloridos por **Agora / Máx. hoje / Chuva hoje**, com legenda. Dados de `/v1/map`: rodada mais recente de cada modelo no banco, combinada com o mesmo algoritmo (`app/mapdata.py`), cache 15 min; não gasta cota do Open-Meteo.
- Toque num ponto: painel com agora, máx/mín, chuva, concordância e "Ver previsão completa". Toque em qualquer outro lugar: cidade mais próxima (GeoNames) e "Ver a previsão deste ponto". Busca do cabeçalho leva o mapa ao lugar.
- Regras NN/g aplicadas: sem rolagem de página na tela do mapa (evita arrastar o mapa sem querer), botões + e −, "onde estou", toque de 14 px em volta do ponto, bottom sheet no celular sem esconder o ponto escolhido, lista das cidades da área como alternativa ao mapa.
- Câmeras: "na cidade" agora só pelo nome da cidade (antes uma câmera de Guarujá a 4,9 km contava como de Santos).

## 28/12/2026 (noite) — Previsão de até 15 dias

- Seletor **Período: 5 · 10 · 15 dias** (gráfico e cartões; escolha salva no aparelho). A API busca 15 dias de uma vez (`days` até 16).
- Alcance real dos modelos (Open-Meteo, 28/12): ECMWF IFS/AIFS ~15 d, GFS 16 d, JMA 11 d, GEM 10 d, ICON 8 d, UKMO 7 d, Météo-France 4 d. Dias com menos institutos mostram "N de 7 institutos"; com 1–2, "Poucos institutos: confiança menor" no lugar da concordância.
- Tabela "Modelo a modelo" ganhou a coluna "Prevê até".

## 28/12/2026 (noite) — Cidade inicial e localização automática

- Site abre em **Brasília** e já pede a localização. Permitida: troca para a cidade de quem acessa (coordenada arredondada a ~1 km). Recusada: fica em Brasília com uma dica. Link com lugar (?lat=…): abre o lugar do link, sem pedir localização.
- Nome da cidade: base **GeoNames cities1000** (CC BY 4.0) em `apps/api/app/data/cities.tsv` (`scripts/update_cities.py`); `/v1/nearby` devolve a cidade mais próxima (até 40 km), com nome acentuado, estado e país via geocodificador. Antes o nome vinha do aeroporto mais próximo e errava (Niterói → Rio, Santos → "perto de São Paulo").
- Logo do cabeçalho sobre quadrado `surface-2` com sombra leve, para o círculo branco aparecer no tema claro.


## 28/12/2026 (noite) — Nova identidade visual e design system

- **Logo:** o símbolo enviado pelo Lucas (seis círculos em degradê #00C8B3 → #0F74D0 ao redor de um círculo branco) recriado em vetor a partir das medidas do arquivo original (`docs/marca/gerar_logo.py`). Versões com sombra, sem sombra, ícone pequeno (favicon) e ícone de app. Logos anteriores em `docs/marca/v1` e `v2`.
- **Fontes:** Plus Jakarta Sans (alternativa gratuita à Gilroy, que é paga) para títulos e números; Roboto para texto. Servidas pelo próprio site.
- **Cores e temas:** tokens semânticos em `apps/web/app/globals.css` (`--ww-*`), tema claro e escuro; primeira visita segue o sistema, botão lua/sol no cabeçalho, escolha salva. Contraste AA medido nos dois temas. Gráfico lê as cores do tema.
- **Design system:** artifact "WORLD WEATHER" (Design System) em https://claude.ai/artifact/PaUVpjGHUrh3rF8JSAvDs6 — cópia em `docs/design-system/project/`.


## 28/12/2026 — Câmeras, explicação, favoritos e app

- **Câmeras por cidade:** `/v1/webcams` (Windy API v3, chave só no servidor, cache de 5 min porque os links das imagens expiram em 10). No site: até 8 câmeras num raio de 50 km, com "imagem de há X min", distância, link obrigatório para o Windy e timelapse do dia numa janela. Avisa que não é vídeo ao vivo. Sem chave: botão para o mapa de câmeras do Windy.
- **Por que comparar institutos?** Bloco em linguagem simples logo abaixo da previsão, com um exemplo calculado na hora ("hoje o modelo X prevê 32° e o Y, 29°"). Pode ser escondido.
- **Favoritos:** botão ☆ Salvar local; barra "Meus locais" no topo; guardados no próprio aparelho (até 12).
- **Aplicativo (PWA):** manifesto com ícones, ícone para iPhone/iPad, service worker com a última previsão disponível sem internet, botão "Instalar app" (Android, Chrome, Edge) e instrução para iPhone/iPad. Funciona em celulares e tablets de qualquer sistema, sem loja.
- Testado em 1280, 820 (tablet) e 375 px sem rolagem lateral. 37 testes na API.

**28/12, 17h30:** chave do Windy configurada no Vercel; câmeras reais funcionando (Santos: 5 câmeras em Guarujá e Mongaguá). Parâmetro `nearby` da v3 confirmado.

**Pendente:** apps nas lojas (Google Play / App Store) se desejado.


## 28/12/2026 — Revisão de UX (princípios de Don Norman)

**Problemas encontrados no site publicado**
- No celular a página ficava mais larga que a tela: texto, seletores e gráfico cortados.
- Oito linhas coloridas sem legenda: impossível saber qual linha era qual modelo.
- Termos sem explicação (consenso, ponderada, concordância 73/100, grupos independentes) e fuso/coordenadas crus.
- O modo "Ponderada" não mudava nada e não dizia por quê.
- Datas no formato "12-28 15:00"; nenhuma visão por dia (máx./mín., chance de chuva).
- Tabela sem cor do modelo, sem indicar atraso nem explicar o "–" do horário.

**O que mudou**
- Layout que cabe em 375 px; seletores com rótulo ("Ver", "Como combinar os modelos") e frase que explica o modo escolhido, inclusive que a ponderada ainda usa pesos iguais.
- "Agora · das 15h às 18h" + máx./mín. e chance de chuva do dia; concordância com palavra (alta/média/baixa), barra e frase.
- Legenda clicável com a mesma cor de cada modelo; esconder/mostrar modelos recalcula a combinação na hora (a tabela tem as mesmas caixas).
- Eixos e dicas do gráfico em linguagem comum ("seg 28 · 15h"), linha "agora" rotulada, chuva como barras da combinação sobre os modelos.
- Cartões dos próximos 5 dias; tabela com cor, selo IA, "atualizado há X h" e selo em dia/atrasado/sem horário, máx. de hoje por modelo.
- Seção "Como ler esta página"; estados de carregamento e de erro com "Tentar de novo"; botão "Perto de mim" com texto.
- Trocar o modo não refaz a chamada à API: o cálculo é feito na tela (espelho de `consensus.py`).


## 28/12/2026 — No ar

- Site: https://world-weather-livid.vercel.app
- API: https://world-weather-api.vercel.app (docs em /docs)
- Banco: Supabase (us-east-1), 120 pontos monitorados em 56 países
- Coleta: GitHub Actions (METAR de hora em hora, previsões às 08:40 UTC, verificação às 07:15 UTC)
- Correções: metadado do GEM lia versão antiga do modelo (agora `cmc_gem_gdps_15km`); metadado do ICON com nova tentativa.


## 28/12/2026 — Publicação

**Entregue**
- Guia passo a passo: `docs/PUBLICAR.md` (Supabase + Vercel + GitHub Actions, todos gratuitos).
- API pronta para o Vercel (`apps/api/index.py`); site já compatível.
- Coleta sem servidor: `.github/workflows/coleta.yml` (METAR de hora em hora, previsões 1×/dia às 08:40 UTC, verificação às 07:15 UTC) e `banco.yml` (migrações + pontos monitorados, manual).
- `scripts/migrate.py` com controle de migrações aplicadas; `workers/run.py` para rodar tarefas sem Celery.
- Coleta de previsões agrupa 25 pontos por requisição ao Open-Meteo.
- Dimensionado para 500 MB: 1 rodada/dia por modelo, 5 dias a cada 3 h, verificação agregada por dia (`forecast_verifications` com n/soma de erros), previsões apagadas após verificadas, observações mantidas por 30 dias.

**Pendente (ações do responsável)**
- Criar projeto no Supabase, segredos no GitHub e os dois projetos no Vercel (ver `docs/PUBLICAR.md`).


## 28/12/2026 — Observações reais (METAR) e verificação

**Entregue**
- Conector `awc` (NOAA Aviation Weather Center, domínio público): coleta horária pelo arquivo de cache com todos os METARs atuais do mundo (~5.200 estações, um único download por hora) e consulta pontual "observado agora" com cache de 10 min.
- Migração `003_observations_metar.sql`: colunas de boletim (horário real, ponto de orvalho, rajada, direção, tipo, texto bruto), fonte e licença do AWC.
- `scripts/seed_watchpoints.py`: cria os pontos monitorados a partir dos grandes aeroportos (padrão: 300 pontos, até 3 por país, fuso calculado offline com `timezonefinder`).
- Workers: `ingest_metars` (de hora em hora, METAR de rotina tem prioridade sobre SPECI, só boletins a até 20 min da hora cheia) e `verify` para temperatura, vento e pressão; atualiza a visão `model_skill`. (Ajustado na publicação: verificação agregada por dia.)
- API: `/v1/observations/latest` (só estação representativa: até 25 km e até 150 m de diferença de altitude) e `/v1/skill` (ranking, precisa do banco). `/v1/forecast/compare` passa a devolver a altitude do local.
- Site: "Observado: 28° · GRU · há 25 min · consenso +0,3°" quando há estação representativa.
- Teste de integração completo (METAR → observations → forecast_verifications) rodando no CI com PostGIS. 33 testes.

**Decisões**
- Pressão: só a pressão ao nível do mar (SLP, publicada quase só nos EUA) é verificada. O QNH do altímetro não é comparável à `pressure_msl` dos modelos em aeroportos altos.
- Chuva ainda não é verificada: o METAR só traz acumulado em poucos países (sobretudo EUA). Próxima fonte para isso: INMET e SYNOP.

**Para ligar em produção**
1. `docker compose up -d db redis`
2. `python scripts/seed_watchpoints.py --limit 300`
3. `docker compose up -d worker` (coleta a cada 3 h, METAR a cada hora, verificação às 04:00)
4. Ranking confiável após ~90 dias de dados.


## 27/12/2026 — Etapa 02 (busca global e geolocalização)

**Entregue**
- Busca unificada em `/v1/geocode`: cidades (Open-Meteo), aeroportos por código ICAO/IATA ou nome (base OurAirports, domínio público, ~3.300 aeroportos com voos regulares) e coordenadas em decimal ou graus-minutos (`23°57'S 46°20'W`, aceita L/O em português). Se o geocodificador cair, aeroportos e coordenadas continuam funcionando.
- `/v1/nearby`: aeroporto mais próximo de uma posição de GPS (até 60 km), para dar contexto sem outro provedor.
- `/v1/forecast/compare` devolve `now_index`, calculado no fuso do local.
- Site: botão "minha localização", sugestões com tipo (cidade/aeroporto/coordenada/GPS), navegação por teclado, buscas recentes, link compartilhável (`?lat=&lon=&name=`), botão "copiar link", "agora" correto no número principal e marcado no gráfico, idioma lembrado.
- 28 testes na API.

**Pendente**
- Geocodificação reversa com nome de bairro/cidade (hoje: "perto de <cidade do aeroporto>").
- Aeroportos sem voos regulares (útil para METAR na Etapa 07) — `scripts/update_airports.py` controla o filtro.


## 27/12/2026 — Etapa 01 (fundação) + protótipo

**Entregue**
- `apps/api`: FastAPI com `/v1/geocode`, `/v1/forecast/compare`, `/v1/models`, `/v1/sources`, `/v1/alerts`; conectores Open-Meteo e NWS; motor de consenso com grupos de independência; cache e orçamento diário por provedor; 12 testes (pytest, sem rede).
- `apps/api/workers`: coleta de previsões para `watch_points` e verificação diária contra observações.
- `db/migrations`: schema completo (15 tabelas + visão `model_skill`), sementes de fontes, licenças e modelos. Validado em PostgreSQL 16 (tipos PostGIS validados no CI com a imagem `postgis/postgis`).
- `apps/web`: Next.js com busca, comparação por variável e modo, gráfico multi-modelo com faixa de dispersão, tabela de modelos, PT/EN. Build e typecheck passando.
- `prototype/`: página estática completa (consenso, viés por modelo, explicação de divergência, previsão diária, mapa de concordância), com instantâneo real de 27/12/2026 e modo ao vivo.
- CI no GitHub Actions: testes da API, build do web e aplicação do schema em PostGIS.

**Pendente / próximos passos**
- Fonte de observações (METAR/INMET) para a verificação.
- Monitor de execuções desatualizadas no backend (o protótipo já faz).
- Camadas MapLibre e provedor de tiles.
- Decidir: plano comercial do Open-Meteo ou instância própria.
