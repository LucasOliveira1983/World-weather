# Revisão crítica da especificação (27/12/2026)

A especificação é sólida: acerta ao priorizar o comparador e o motor de consenso, ao exigir política de licenças e ao proibir contar redistribuições como modelos independentes. Os pontos abaixo são os que mais podem quebrar o projeto se não forem tratados cedo, em ordem de impacto.

## 1. O Open-Meteo gratuito não sustenta um portal público

- A API gratuita é só para uso **não comercial**, com limite de **10.000 chamadas/dia** (5.000/h, 600/min).
- Um portal mundial ultrapassa isso rápido. Se um dia houver anúncio ou patrocínio, passa a ser uso comercial.
- Achado prático: ao coletar dados para o protótipo hoje, um IP de nuvem compartilhado recebeu "Daily API request limit exceeded". Limites são por IP: servidores compartilhados podem chegar bloqueados.

**Situação em 30/12/2026:** o site segue gratuito e sem anúncios, dentro do uso não comercial. Os custos de mudar isso estão em `docs/CUSTOS.md`. A rede da Vercel guarda cada previsão por 10 minutos para todo mundo e, se o Open-Meteo recusar, entrega a última por até 6 horas. O limite passa a pesar pelo número de cidades diferentes abertas no dia, não pelo de visitantes.

**Decisão recomendada:** chamadas só pelo backend, com cache e orçamento diário (já implementado, com margem em 8.000). Antes do lançamento, escolher entre o plano comercial do Open-Meteo ou uma instância própria (código AGPLv3: se o código for modificado e oferecido como serviço, o código modificado precisa ser publicado). No médio prazo, ingerir o ECMWF direto da fonte.

## 2. ECMWF virou a fonte mais estratégica

- Os dados do IFS e do AIFS são CC BY 4.0, com **uso comercial permitido** mediante atribuição.
- Desde 20/10/2026 o IFS também sai em 0,1° (~9 km), com 2 h de atraso; o AIFS segue em 0,25°.
- Custo: exige ler GRIB2 e processar grade global. Começar extraindo só os pontos monitorados (`watch_points`), sem guardar arquivos inteiros.

## 3. Independência de modelos vai além do que a especificação lista

- **IFS e AIFS** partem da mesma análise IFS: contam como um grupo. O protótipo mostra 8 modelos e 7 grupos.
- Produtos *seamless* misturam modelo regional e global do mesmo instituto: um grupo por instituto.
- O próprio Open-Meteo é redistribuidor: "GFS via Open-Meteo" + "GFS via NOAA" = um GFS. O `independence_group` no banco resolve isso.

## 4. Monitorar a atualidade de cada modelo

Correção (28/12/2026): o "GEM parado em maio/2026" apontado na primeira versão desta revisão era erro nosso: líamos o metadado de uma versão antiga do modelo (`cmc_gem_gdps`). O arquivo atual (`cmc_gem_gdps_15km`) está em dia. A lição continua valendo: o metadado de execução de cada modelo precisa ser monitorado (Módulo 12), e o caminho de cada um conferido quando o provedor muda de versão. Também vimos o metadado do ICON falhar de forma passageira; agora há nova tentativa e a falha não fica em cache.

## 5. Resoluções temporais diferentes distorcem a comparação de chuva

JMA e AIFS saem a cada 6 h. Ao pedir dados a cada 3 h, o acumulado de 6 h é dividido igualmente entre dois intervalos, o que inventa uma distribuição horária. Regra adotada: chuva consolidada em janelas ≥ 6 h ou diárias.

## 6. O modo ponderado precisa de histórico, e o histórico precisa de observações

- Sem verificação, peso é opinião. O protótipo usa pesos iguais e permite ajuste manual, dizendo isso na tela.
- O worker `ingest_watchlist` começa a guardar previsões desde o primeiro dia. Falta a fonte de **observações**: METAR (aeroportos) é a mais limpa globalmente; INMET para o Brasil; verificar a licença do OGIMET antes de usar.
- Um ranking confiável precisa de ~90 dias de dados por região e horizonte. Vale começar a coletar antes mesmo do lançamento.

**Situação em 30/12/2026:** resolvido para temperatura, vento e pressão. Verificação diária desde 28/12/2026 e, desde o dia 29, com os boletins do dia inteiro de cada estação (ver o item 15); os ~90 dias se completam no fim de março de 2027. Chuva ainda depende das estações do INMET.

## 7. "Câmeras ao vivo" quase sempre serão imagens periódicas

No plano gratuito da Windy, as imagens são pequenas, as URLs expiram em 10 minutos (é preciso consultar a API a cada carregamento) e cada imagem precisa de link para a Windy. Vídeo ao vivo com API gratuita praticamente não existe. Sugestão: chamar o módulo de "Câmeras e imagens recentes" e marcar as poucas que são vídeo real.

**Situação em 29/12/2026:** o vídeo ao vivo veio do YouTube, que deixa incorporar as transmissões de graça dentro de uma cota diária: 61 capitais procuradas e até 3 câmeras por cidade, com o selo AO VIVO. As do Windy aparecem como imagens recentes, com o horário.

## 8. Mapas: tiles do OpenStreetMap não podem ser a base de produção

A política da OSMF proíbe uso pesado sem autorização e pode bloquear sem aviso. Opções: provedor de tiles com plano gratuito/pago (MapTiler, Stadia, entre outros) ou tiles vetoriais próprios em PMTiles servidos de object storage, geralmente a opção mais barata em escala.

**Situação em 29/12/2026:** o mapa usa o OpenFreeMap, gratuito e sem chave, com crédito ao OpenStreetMap.

## 9. Escopo: 12 módulos são vários produtos

Para o MVP, manter o checklist de 12 itens e adiar radar, satélite e câmeras para depois do comparador estar estável. Radar global não existe como fonte única aberta; satélite exige processamento pesado. Avaliar camadas prontas (por exemplo, serviços WMTS da NASA) antes de processar imagens próprias.

## 10. Simplificações de stack

- **Supabase ou Postgres próprio, não os dois.** O Supabase já oferece Postgres com PostGIS; use-o como banco gerenciado.
- **Celery pode esperar.** No começo, um agendador simples (cron/APScheduler) basta; a interface `workers/tasks.py` já está isolada para trocar depois. Hoje a coleta roda no GitHub Actions, sem servidor.
- **Uma fonte da verdade para o algoritmo:** `apps/api/app/consensus.py`. O JavaScript do protótipo é espelho para demonstração.

## 11. Cuidados de publicação e privacidade

- O documento original usa imagens de terceiros e links com `utm_source=chatgpt.com`. Remover antes de qualquer publicação.
- Polígonos de propriedades rurais (`farms`) ligados a usuários são dados pessoais pela LGPD: consentimento explícito, finalidade clara e opção de exclusão.

## 12. Visão de longo prazo: "por que os modelos divergem?"

O protótipo já gera essa explicação por regras: onde a divergência é maior, se cresce com o horizonte, quais modelos puxam para cima ou para baixo, onde a chuva está dividida e quais modelos não cobrem o período. Um assistente de IA pode vir depois, sempre ancorado nesses números calculados, nunca inventando a explicação.

## 13. O banco grátis enche em cerca de seis meses (medido em 30/12/2026)

As verificações diárias, que vão alimentar o ranking dos institutos, ocupam perto de 2,5 MB por dia. Nesse ritmo, os 500 MB do Supabase grátis acabam por volta de junho de 2027. Nada seria cobrado, mas o banco deixaria de aceitar dados novos. **Decisão recomendada:** até abril, guardar o detalhe dos últimos 100 dias (o ranking usa 90) e resumir o resto em totais por mês, para não perder o histórico.

## 14. A hora da chuva depende de como cada fonte conta (corrigido em 30/12/2026)

O Open-Meteo escreve em cada horário a chuva das horas **anteriores**. Lida como "a partir daquele horário", ela aparecia até 3 horas atrasada no site inteiro. A API agora corrige isso, com teste. Vale para toda fonte nova: confira se a soma é do período anterior ou do seguinte antes de integrar.

## 15. O agendador do GitHub não é pontual (corrigido em 30/12/2026)

Ele atrasa e pula horários: em 36 horas, rodou 5 das 36 coletas marcadas de hora em hora, e a previsão diária saiu 8 horas depois. Servidor próprio resolveria, mas custa. **Decisão:** muitos horários marcados e uma tarefa única que faz o que ainda falta no dia; bastam uma ou duas execuções. Toda tarefa agendada nova segue essa regra.

## Status do MVP 1.0 (atualizado em 30/12/2026)

| # | Critério | Status |
| --- | --- | --- |
| 1 | Pesquisa global por cidades e coordenadas | Feito: cidades, aeroportos (ICAO/IATA), coordenadas e GPS |
| 2 | Previsão atual, horária e diária | Feito: até 15 dias, "agora" no fuso local e observação METAR quando há estação representativa |
| 3 | Três ou mais modelos independentes | Feito: 8 modelos de 7 institutos, mais o INMET no Brasil |
| 4 | Visualização individual | Feito: placar dos institutos e gráfico "Cada instituto" |
| 5 | Comparação lado a lado | Feito |
| 6 | Média, mediana e dispersão | Feito (+ ponderada e consenso) |
| 7 | Origem e atualização dos dados | Feito, com alerta de desatualização |
| 8 | Mapa meteorológico interativo | Feito: `/mapa`, com temperatura e chuva de mais de 200 cidades |
| 9 | Diretório de câmeras | Feito: ao vivo (YouTube) nas capitais e por cidade; imagens do Windy |
| 10 | Idiomas | Feito: português, inglês, espanhol, francês e chinês, com um endereço por idioma |
| 11 | Mobile e desktop | Feito: 320 a 1920 px, claro e escuro, app instalável |
| 12 | Documentação, testes e publicação | Feito: no ar em www.worldweather.com.br, mais de 120 testes automáticos a cada mudança |
