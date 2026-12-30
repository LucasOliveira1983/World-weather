# WORLD WEATHER

**Global Weather Intelligence Platform** — *O mundo inteiro. Todas as previsões. Uma única plataforma.*

**No ar:** https://www.worldweather.com.br (também em https://world-weather-livid.vercel.app)

Portal mundial e gratuito que mostra lado a lado as previsões dos principais institutos (ECMWF, NOAA, DWD, Météo-France, JMA, ECCC, UK Met Office…) e calcula uma previsão consolidada que respeita a independência entre modelos.

Na tela: o **placar dos institutos** (o número de cada um, com a bandeira do país, e se concordam), a previsão em linguagem simples, gráfico calmo, próximos dias, **mar** (ondas) no litoral, avisos de **geada e neve**, câmeras ao vivo, mapa do mundo e 174 páginas de cidade para o Google. Em **português, inglês, espanhol, francês e chinês**. Em dezembro, [`/reveillon`](https://www.worldweather.com.br/reveillon) responde se vai chover na virada em 50 cidades. Sem anúncios e com custo zero (`docs/CUSTOS.md`).

## Estrutura

```
apps/api/        FastAPI · conectores · motor de consenso · workers (Python)
apps/web/        Next.js · React · TypeScript · Tailwind · ECharts
db/migrations/   PostgreSQL 16 + PostGIS
prototype/       protótipo estático com dados reais (abre sem backend)
docs/            Prompt Mestre, revisão crítica, estado do projeto, custos, design system
scripts/         no_ar.sh confere o site publicado (GitHub → Actions → No ar)
```

## Publicar

Passo a passo com Supabase, Vercel e GitHub Actions (tudo gratuito): [`docs/PUBLICAR.md`](docs/PUBLICAR.md).

## Rodar

**Tudo com Docker**

```bash
cp .env.example .env
docker compose up --build
# web: http://localhost:3000   api: http://localhost:8000/docs
```

**Só a API**

```bash
cd apps/api
python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt   # requirements.txt = só a API (Vercel)
pytest -q
uvicorn app.main:app --reload
```

**Só o web** (com a API rodando em :8000)

```bash
cd apps/web && npm install && npm run dev
npm run typecheck && npm test && npm run build   # antes de publicar
```

**Protótipo** (busca ao vivo no Open-Meteo; sem rede, usa o instantâneo)

```bash
cd prototype && python -m http.server 8080
```

## O motor de consenso em uma frase

Modelos que partem da mesma análise inicial contam como uma única opinião; o consolidado é calculado entre esses grupos em quatro modos (média, ponderada, mediana, consenso) e vem sempre com dispersão e índice de concordância. Detalhes em [`docs/PROMPT_MESTRE.md`](docs/PROMPT_MESTRE.md#6-motor-de-consenso-especificação).

## Licenças dos dados

Dados meteorológicos por [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0; API gratuita apenas para uso não comercial). Dados ECMWF sob CC BY 4.0. Contorno dos continentes: Natural Earth (domínio público). Veja `docs/REVISAO_CRITICA.md` antes de qualquer uso comercial.
