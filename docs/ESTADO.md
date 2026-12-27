# Estado do projeto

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
- Tirar a lógica de "agora" do frontend Next (hoje mostra o primeiro passo da série; o protótipo já usa a hora local).
- Monitor de execuções desatualizadas no backend (o protótipo já faz).
- Camadas MapLibre e provedor de tiles.
- Decidir: plano comercial do Open-Meteo ou instância própria.
