# Estado do projeto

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
