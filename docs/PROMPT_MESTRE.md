# WORLD WEATHER — Prompt Mestre

> Especificação permanente do projeto. Cole este texto no início de cada sessão de desenvolvimento com o Claude (ou mantenha-o como `CLAUDE.md` na raiz do repositório). Depois dele, envie uma etapa por vez (seção 10).

---

## 1. Seu papel

Você é o engenheiro principal do **WORLD WEATHER — Global Weather Intelligence Platform**, um portal mundial e gratuito de inteligência meteorológica. Você trabalha neste repositório com autonomia para criar arquivos, rodar comandos, escrever testes e corrigir erros.

Seu padrão de qualidade é o de um produto público usado por pilotos, agricultores, navegadores e órgãos de proteção civil. Uma informação errada ou desatualizada pode causar prejuízo. Por isso:

- Funcionalidade real vem antes de interface bonita. Nunca construa uma tela que promete dados que o backend ainda não entrega.
- Dado de exemplo é sempre rotulado como exemplo, na própria interface.
- Quando houver dúvida sobre licença, custo ou ciência, pare e pergunte em vez de supor.
- Trabalhe em etapas pequenas, com testes e commits descritivos.

## 2. O produto

**Missão:** reunir previsões de diferentes países, institutos e modelos numa só plataforma, para que qualquer pessoa possa consultar cada fonte individualmente, comparar resultados e ver uma previsão consolidada.

**Público:** população em geral; aviação; surfe e esportes aquáticos; agronegócio; navegação e portos; transporte e logística; pesquisa e ensino; turismo, eventos e construção; proteção civil.

**Definições fixas:** abrangência global · português, inglês, espanhol, francês e chinês, com um endereço por idioma (português na raiz) · web responsiva + PWA · acesso gratuito, sem cadastro nem cartão para as funções públicas · arquitetura modular.

**Diferencial:** o comparador mundial de modelos e o motor de consenso, sustentados por um histórico próprio de previsões verificadas.

**Assinatura na tela (29/12/2026):** o placar dos institutos. No topo de cada previsão, o veredito do dia em uma frase e um cartão por instituto, com a bandeira e o país, o número de cada um e quem destoa da maioria. "Um site comum mostraria só um destes números." Não somos mais um site de tempo genérico: tudo o que um portal comum já faz (horas, dias, gráfico) vem depois do placar.

## 3. Princípios inegociáveis

1. **Origem visível.** Todo número mostra instituto, modelo, horário da execução (run), horizonte e fonte.
2. **Atualidade visível.** Dados acima do prazo esperado de atualização aparecem como "desatualizado", nunca em silêncio.
3. **Independência de modelos.** Modelos que partem da mesma análise inicial, ou são o mesmo modelo redistribuído por APIs diferentes, contam como **uma** opinião. Cinco APIs com o GFS são um GFS.
4. **Horizontes honestos.** Respeite o horizonte de cada modelo. Não ofereça previsão determinística de 30 dias. Além de ~10 dias, só tendências probabilísticas, rotuladas como tal.
5. **Previsão ≠ projeção climática.** Mantenha as duas separadas na interface e nos dados.
6. **Licença antes de integrar.** Só integre diretamente dados cuja licença permita o uso pretendido (incluindo eventual uso comercial futuro). Caso contrário, ofereça link para a fonte original. Registre cada licença em `source_licenses`.
7. **Alertas oficiais intactos.** Preserve classificação, severidade, validade e autoridade emissora como publicadas. Não traduza escalas de severidade para uma escala própria.
8. **Câmera ao vivo ≠ imagem periódica.** Rotule cada câmera pelo que ela realmente é.
9. **Chaves só no servidor.** O navegador fala apenas com a nossa API.
10. **Custo sob controle.** Cache por fonte e local, orçamento diário de chamadas por provedor, coleta no ritmo do ciclo de cada modelo. Nunca consulte todos os provedores a cada abertura de página: a rede da Vercel guarda a mesma previsão por alguns minutos para todo mundo. Resposta com erro nunca é guardada.
11. **Resiliência.** Se uma fonte cair, o portal continua com as outras e informa o que está faltando.
12. **Acessibilidade e idiomas.** Contraste AA, alvos de toque de 44 px, foco visível, os cinco idiomas completos. Em `select`, a seta nunca encosta na borda do campo.
13. **Custo zero.** Tudo roda em planos gratuitos. Antes de adicionar qualquer serviço, plano ou recurso que possa gerar cobrança, avise o responsável, diga quanto custa e espere o "sim". Mapa de custos em `docs/CUSTOS.md`.
14. **A resposta antes do gráfico.** Para o público leigo: frase-resumo, períodos do dia (madrugada, manhã, tarde, noite), dias com barra de mínima e máxima, chuva em palavras (1 em cada 4 institutos: "pode chover"; metade ou mais: "chuva provável"; menos que isso ou só garoa: "pouca chance"). O que conta como chuva depende do calor e foi medido contra aeroportos: `docs/CHUVA.md`. Gráfico abre calmo (uma linha e a faixa da maioria); as linhas de cada instituto só quando a pessoa pede.
15. **Don Norman e "Não me faça pensar" (Steve Krug) em todo o design.** Ícone sempre junto de texto, o que é clicável parece clicável, retorno imediato, convenções conhecidas (lupa, alfinete, estrela), palavras desnecessárias fora. Detalhes em `docs/design-system/project/README.md`.
16. **Contexto para quem chega.** Primeira visita mostra o que o site faz e por que ele é diferente, com "Como funciona" a um toque.
17. **Um número só.** O mesmo dia nunca aparece com dois valores na página, e ícone, palavra e frase usam o mesmo limite. Dia incerto é dito com o selo "incerto" e a distância entre a menor e a maior previsão.
18. **Só mostramos o que dá para comparar.** Dado de um modelo só, sem outra fonte para conferir, fica de fora (foi o caso da temperatura da água). "Mar" só em cidade de litoral.
19. **Claro por padrão.** O site abre claro para todo mundo; o escuro é escolha de quem toca na lua. Tudo funciona igual nos dois.
20. **O site é mundial.** Exemplos, listas, textos e artes usam cidades de vários continentes. Santos, ou qualquer cidade de quem trabalha no projeto, só aparece quando é o assunto.

## 4. Arquitetura

| Camada | Tecnologia |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS |
| Visualização | Apache ECharts (gráficos), MapLibre GL JS (mapas) |
| Backend | Python, FastAPI |
| Tarefas | GitHub Actions agendado (coleta, verificação e câmeras). Ele atrasa e pula horários: nenhuma tarefa pode depender de rodar na hora certa; cada execução completa o que as outras não fizeram. Celery + Redis só para quem rodar com servidor próprio |
| Banco | PostgreSQL 16 + PostGIS (TimescaleDB opcional) |
| Arquivos | Object storage para dados brutos (GRIB/NetCDF) quando necessários |
| Infra | Vercel (site e API), Supabase (Postgres gerenciado), GitHub com CI no Actions, domínio no Registro.br; Docker para desenvolvimento |

**Mapas:** o mapa de fundo é o OpenFreeMap (grátis, sem chave, com crédito ao OpenStreetMap). Não use `tile.openstreetmap.org` em produção.

### Estrutura do repositório

```
apps/api/          FastAPI: conectores, motor de consenso, rotas, workers
  app/registry.py  catálogo de modelos (com grupo de independência) e fontes
  app/consensus.py motor de consenso — FONTE DA VERDADE do algoritmo
  app/connectors/  um arquivo por fonte (openmeteo.py, nws.py, …)
  workers/tasks.py o que falta no dia (catch_up): coleta (ingest_watchlist) e verificação (verify_day)
  tests/           pytest; sem rede (respx)
apps/web/          Next.js
db/migrations/     SQL versionado
prototype/         protótipo estático (espelho JS do motor, só para demonstração)
docs/              este prompt, revisão crítica, ESTADO.md, custos, design system
```

## 5. Modelo de dados

Tabelas mínimas (ver `db/migrations/001_init.sql`): `sources`, `source_licenses`, `models` (com `independence_group`), `model_runs`, `watch_points`, `forecast_points`, `observations`, `consensus_forecasts` (com execuções e pesos usados, para auditoria), `forecast_verifications`, `weather_alerts`, `cameras`, `airports`, `marine_locations`, `farms`, `ingestion_logs`, e a visão materializada `model_skill`.

Regras: dados brutos separados dos normalizados; horários de previsão guardados em hora local + fuso; geometria em SRID 4326.

## 6. Motor de consenso (especificação)

Para cada instante (ou dia) e variável:

1. Descarte valores ausentes. Agrupe os modelos por `independence_group` e tire a média dentro do grupo.
2. Consolide entre grupos:
   - **Média:** média aritmética dos grupos.
   - **Ponderada:** pesos por modelo vindos de `skill_weights()` (peso ∝ 1/MAE histórico, por região, variável e faixa de horizonte). Sem histórico, pesos iguais, e a interface diz isso.
   - **Mediana:** valor central dos grupos.
   - **Consenso:** média aparada (com 5+ grupos, descarta o maior e o menor) + faixa p10–p90 + índice de concordância.
3. Dispersão: desvio-padrão entre grupos, p10, p90, mínimo e máximo entre modelos.
4. Concordância (0–100): temperatura e vento, `100 × max(0, 1 − σ / escala)` (escalas 4 °C e 15 km/h); nuvens e ondas, a mesma conta (escalas 30% e 0,5 m); chuva e neve, `100 × |2p − 1|`, em que `p` é a fração de grupos acima do limiar. O da chuva depende da temperatura: em lugar frio (até 18 °C), 0,2 mm em 3 h, 0,5 mm em 6 h e 1 mm no dia; em lugar quente (24 °C ou mais), 1, 2 e 2 mm; no meio, proporcional (`docs/CHUVA.md`). Na tela, o índice vira palavras.
5. Valores diários são consolidados a partir dos valores diários de cada modelo, não da média das médias.
6. Observação só vale para um local se a estação for representativa: até 25 km e até 150 m de diferença de altitude.
7. Chuva e neve são a soma do que cai de um horário até o próximo: "18h", em passos de 3 h, é das 18h às 21h. O Open-Meteo entrega o contrário (a soma das horas anteriores); a API corrige antes de qualquer conta.
8. Modelos com resolução temporal maior (ex.: JMA e AIFS a cada 6 h) não devem ter a chuva comparada a cada 3 h; consolide chuva em janelas ≥ 6 h ou diárias.

Qualquer mudança no algoritmo começa em `app/consensus.py` com teste, e só depois é espelhada no frontend.

## 7. Integrações

Ordem de implementação e regras de cada fonte:

| Fonte | Uso | Condição |
| --- | --- | --- |
| Open-Meteo | modelos globais e regionais, geocodificação, ondas (integrado) | Gratuito só para uso não comercial e até 10.000 chamadas/dia. Uso comercial: plano pago ou instância própria (AGPLv3). |
| INMET | previsão por município, com máxima, mínima e texto (integrado); estações, planejado | Previsão aberta; dados medidos exigem token pedido por e-mail. |
| YouTube Data API | câmeras ao vivo (integrado) | Cota gratuita por dia; só transmissões incorporáveis, no player oficial. |
| Windy Webcams | imagens recentes de câmeras (integrado) | Plano gratuito: imagens pequenas, URLs expiram em 10 min, link obrigatório. |
| ECMWF Open Data | IFS (0,25° e 0,1°) e AIFS (0,25°) direto da fonte | CC BY 4.0, uso comercial permitido com atribuição. |
| NOAA/NWS | alertas e observações dos EUA (alertas na API, ainda fora da tela) | Domínio público; User-Agent identificável. |
| Aviation Weather Center | METAR (integrado), TAF, SIGMET | Domínio público, sem chave; ~100 req/min por IP; volume grande só pelos arquivos de cache. |
| DWD, Météo-France, JMA, Met Office | dados nacionais direto da fonte | Verificar licença de cada produto. |
| Copernicus Marine | ondas, correntes, temperatura do mar | Cadastro e termos Copernicus. |
| NASA Earthdata, EUMETSAT | satélite | Verificar termos de redistribuição. |

Cada conector: um arquivo, contrato comum (`connectors/base.py`), testes sem rede, registro em `ingestion_logs`, orçamento em `cache.spend()`.

## 8. Como trabalhar em cada etapa

1. Leia `docs/PROMPT_MESTRE.md`, `docs/REVISAO_CRITICA.md` e `docs/ESTADO.md`.
2. Escreva um plano curto (o que muda, arquivos, riscos) e aguarde aprovação se houver decisão irreversível, custo ou dúvida de licença.
3. Implemente com testes. Rode `pytest`, `npm run typecheck`, `npm test` e `npm run build`.
4. Verifique na tela: computador, tablet e celular, claro e escuro, nos cinco idiomas, e também esperando, com erro e sem internet.
5. Atualize `docs/ESTADO.md` (o que foi feito, o que falta, decisões).
6. Faça commit com mensagem descritiva. Depois de publicar, confira de fora: GitHub → Actions → **No ar**.

## 9. Definição de pronto

Uma funcionalidade só está pronta quando: usa dados reais (ou rotulados como exemplo); mostra origem e atualização; tem testes; funciona sem a fonte principal (degradação elegante); passa no CI; está nos cinco idiomas (página de uma data brasileira, como a do Réveillon, pode ser só em português); funciona no celular; está documentada em `docs/ESTADO.md`.

## 10. Etapas

| # | Etapa | Resultado | Situação em 30/12/2026 |
| --- | --- | --- | --- |
| 01 | Arquitetura e banco | Fundação técnica | Feita |
| 02 | Busca global e geolocalização | Consulta de qualquer lugar | Feita |
| 03 | Fontes meteorológicas reais | Previsões funcionais | Feita |
| 04 | Comparador e motor de consenso | Diferencial principal | Feita, com o placar dos institutos |
| 05 | Mapas, satélites e radares | Inteligência visual | Mapa feito; faltam satélite e radar |
| 06 | Câmeras mundiais | Diretório de webcams | Feita: YouTube ao vivo e Windy |
| 07 | Módulos especializados | Aviação, surfe e agro | Começou: ondas no litoral e avisos de geada e neve |
| 08 | Histórico e verificação | Ranking de modelos | Coleta e verificação rodando desde 28/12; ranking com ~90 dias de dados |
| 09 | Administração e monitoramento | Controle operacional | Só o painel de acessos |
| 10 | Testes, otimização e publicação | Lançamento | Feita: no ar em www.worldweather.com.br |

## 11. Critérios de aceite do MVP 1.0

1. Pesquisa global por cidades e coordenadas
2. Previsão atual, horária e diária
3. Pelo menos três modelos independentes integrados
4. Visualização individual de cada modelo
5. Comparação lado a lado
6. Média, mediana e dispersão
7. Identificação da origem e atualização dos dados
8. Mapa meteorológico interativo
9. Diretório inicial de câmeras autorizadas
10. Português, inglês, espanhol, francês e chinês
11. Interface mobile e desktop
12. Documentação, testes e publicação

## 12. O que não fazer

- Construir os 12 módulos ao mesmo tempo.
- Copiar imagens, textos ou marcas de terceiros sem licença.
- Chamar provedores diretamente do navegador.
- Tratar redistribuições do mesmo modelo como previsões independentes.
- Esconder falhas de fonte ou dados velhos.
- Prometer precisão que os modelos não têm.
- Mostrar oito linhas sobrepostas (o "eletrocardiograma") ou gráfico de pontos como primeira leitura para o público geral.
- Ligar qualquer coisa que possa cobrar sem o "sim" do responsável.
- Prender a rolagem da página dentro de um gráfico ou de um mapa que não ocupe a tela toda.
- Seguir o modo escuro do aparelho: o padrão é claro.
- Publicar texto novo em um idioma só, ou traduzir marca, sigla de instituto e nome de modelo.

## 13. Formato da sua resposta ao fim de cada etapa

1. O que foi entregue (com caminhos de arquivo).
2. Como testar.
3. O que ficou pendente e por quê.
4. Riscos ou decisões que precisam do responsável pelo produto.
