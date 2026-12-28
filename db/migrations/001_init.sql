-- WORLD WEATHER — schema inicial (PostgreSQL 16 + PostGIS 3)
-- Separa dados brutos (object storage, referenciados em ingestion_logs.raw_uri)
-- de dados normalizados (tabelas abaixo).

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- ---------- Catálogo ----------
create table sources (
  id            text primary key,                 -- 'open-meteo', 'ecmwf-open-data', 'nws-api'
  name          text not null,
  kind          text not null check (kind in ('forecast','observation','satellite','radar','alerts','camera','marine','aviation')),
  base_url      text,
  enabled       boolean not null default true,
  api_key_ref   text,                             -- nome do segredo no cofre; nunca a chave em si
  daily_budget  integer,                          -- limite de chamadas/dia que o portal se impõe
  created_at    timestamptz not null default now()
);

create table source_licenses (
  id               bigserial primary key,
  source_id        text not null references sources(id),
  license          text not null,                 -- 'CC BY 4.0', 'public domain', 'proprietary'
  commercial_use   text not null check (commercial_use in ('allowed','paid_plan','forbidden','unknown')),
  redistribution   boolean not null,
  attribution_text text,
  terms_url        text,
  reviewed_on      date not null,
  notes            text
);

create table models (
  id               text primary key,              -- 'ecmwf_ifs025'
  source_id        text not null references sources(id),
  institute        text not null,
  name             text not null,
  independence_group text not null,               -- mesma análise inicial = mesmo grupo
  kind             text not null default 'physics' check (kind in ('physics','ai','ensemble','blend')),
  resolution_km    numeric,
  horizon_hours    integer,
  update_interval_hours integer,
  coverage         geometry(MultiPolygon, 4326),  -- null = global
  enabled          boolean not null default true
);

create table model_runs (
  id           bigserial primary key,
  model_id     text not null references models(id),
  run_time     timestamptz not null,              -- início da execução (UTC)
  source_id    text not null references sources(id),
  available_at timestamptz,
  fetched_at   timestamptz not null default now(),
  unique (model_id, run_time)
);

-- ---------- Locais ----------
create table watch_points (                       -- pontos com histórico próprio de previsões
  id       bigserial primary key,
  name     text not null,
  country  char(2),
  geom     geography(Point, 4326) not null,
  tz       text not null,
  active   boolean not null default true,
  reason   text                                   -- 'capital', 'airport', 'beach', 'farm', 'user_popular'
);
create index on watch_points using gist (geom);

create table airports (
  icao     char(4) primary key,
  iata     char(3),
  name     text not null,
  country  char(2),
  geom     geography(Point, 4326) not null,
  elevation_m integer,
  point_id bigint references watch_points(id)
);
create index on airports (iata);
create index on airports using gist (geom);

create table marine_locations (
  id       bigserial primary key,
  name     text not null,
  kind     text not null check (kind in ('beach','port','buoy','offshore')),
  country  char(2),
  geom     geography(Point, 4326) not null,
  facing_deg smallint,                            -- orientação da praia, para swell
  point_id bigint references watch_points(id)
);
create index on marine_locations using gist (geom);

create table farms (                              -- propriedades cadastradas por usuários
  id        uuid primary key default gen_random_uuid(),
  owner_id  uuid,                                 -- auth.users no Supabase
  name      text not null,
  area      geography(MultiPolygon, 4326) not null,
  crops     text[],
  created_at timestamptz not null default now()
);
create index on farms using gist (area);

-- ---------- Previsões e observações ----------
create table forecast_points (
  run_id       bigint not null references model_runs(id) on delete cascade,
  point_id     bigint not null references watch_points(id),
  valid_local  timestamp not null,                -- horário local do ponto
  tz           text not null,
  temp_c       real,
  precip_mm    real,
  wind_kmh     real,
  gust_kmh     real,
  wind_dir_deg smallint,
  pressure_hpa real,
  humidity_pct smallint,
  cloud_pct    smallint,
  primary key (run_id, point_id, valid_local)
);
create index on forecast_points (point_id, valid_local);

create table observations (
  point_id       bigint not null references watch_points(id),
  observed_local timestamp not null,
  source_id      text not null references sources(id),
  station_id     text,                            -- ex.: código METAR/SYNOP
  temp_c         real,
  precip_mm      real,
  wind_kmh       real,
  pressure_hpa   real,
  quality        text not null default 'raw' check (quality in ('raw','qc_passed','qc_failed')),
  primary key (point_id, observed_local, source_id)
);

create table consensus_forecasts (
  point_id     bigint not null references watch_points(id),
  issued_at    timestamptz not null,
  valid_local  timestamp not null,
  variable     text not null,
  mode         text not null check (mode in ('mean','weighted','median','consensus')),
  value        real not null,
  p10          real,
  p90          real,
  spread       real,
  agreement    smallint check (agreement between 0 and 100),
  n_models     smallint not null,
  n_groups     smallint not null,
  model_runs   bigint[] not null,                 -- auditoria: quais execuções entraram no cálculo
  weights      jsonb,                             -- auditoria: pesos usados
  primary key (point_id, issued_at, valid_local, variable, mode)
);

-- Verificação agregada por dia (cabe no plano gratuito): uma linha por
-- modelo × ponto × variável × dia de antecedência × data verificada.
create table forecast_verifications (
  model_id    text not null references models(id),
  point_id    bigint not null references watch_points(id),
  variable    text not null,
  lead_day    smallint not null,                  -- antecedência em dias inteiros: 0 = até 24 h após a execução
  valid_date  date not null,
  n           integer not null,
  sum_abs     real not null,                      -- soma dos erros absolutos
  sum_bias    real not null,                      -- soma dos vieses (previsto − observado)
  primary key (model_id, point_id, variable, lead_day, valid_date)
);
create index on forecast_verifications (variable, lead_day);

-- Ranking: erro médio por modelo, variável, país e faixa de horizonte (90 dias)
create materialized view model_skill as
select v.model_id, v.variable, wp.country,
       case when v.lead_day < 2 then '0-48h' when v.lead_day < 5 then '48-120h' else '120h+' end as lead_band,
       sum(v.sum_abs) / sum(v.n) as mae, sum(v.sum_bias) / sum(v.n) as bias, sum(v.n) as n
  from forecast_verifications v join watch_points wp on wp.id = v.point_id
 where v.valid_date > current_date - 90
 group by 1, 2, 3, 4;

-- ---------- Alertas e câmeras ----------
create table weather_alerts (
  id           text primary key,                  -- id oficial do emissor
  source_id    text not null references sources(id),
  issuer       text not null,                     -- autoridade emissora, como publicada
  event        text not null,
  severity     text,                              -- classificação original, sem traduzir a escala
  urgency      text,
  certainty    text,
  headline     text,
  description  text,
  onset        timestamptz,
  expires      timestamptz,
  area_desc    text,
  area         geometry(MultiPolygon, 4326),
  raw          jsonb not null,
  fetched_at   timestamptz not null default now()
);
create index on weather_alerts using gist (area);
create index on weather_alerts (expires);

create table cameras (
  id           text primary key,                  -- 'windy:1234567'
  source_id    text not null references sources(id),
  name         text not null,
  country      char(2),
  city         text,
  category     text,
  geom         geography(Point, 4326) not null,
  original_url text not null,                     -- link obrigatório para a fonte
  player_url   text,                              -- só quando a licença permite incorporar
  is_live_video boolean not null default false,   -- não confundir vídeo ao vivo com imagem periódica
  last_image_at timestamptz,
  status       text not null default 'unknown' check (status in ('online','offline','unknown')),
  license_id   bigint references source_licenses(id),
  updated_at   timestamptz not null default now()
);
create index on cameras using gist (geom);

-- ---------- Operação ----------
create table ingestion_logs (
  id         bigserial primary key,
  source_id  text not null references sources(id),
  started_at timestamptz not null default now(),
  status     text not null check (status in ('ok','partial','error','skipped')),
  rows       integer,
  calls      integer,
  raw_uri    text,                                -- arquivo bruto no object storage, se guardado
  message    text
);
create index on ingestion_logs (source_id, started_at desc);

-- Fontes e licenças iniciais (revisadas em 27/12/2026)
insert into sources (id, name, kind, base_url, daily_budget) values
  ('open-meteo', 'Open-Meteo', 'forecast', 'https://api.open-meteo.com', 8000),
  ('ecmwf-open-data', 'ECMWF Open Data', 'forecast', 'https://data.ecmwf.int/forecasts', null),
  ('nws-api', 'NOAA/NWS API', 'alerts', 'https://api.weather.gov', null),
  ('windy-webcams', 'Windy Webcams API', 'camera', 'https://api.windy.com/webcams', null);

insert into source_licenses (source_id, license, commercial_use, redistribution, attribution_text, terms_url, reviewed_on, notes) values
  ('open-meteo', 'CC BY 4.0', 'paid_plan', true, 'Weather data by Open-Meteo.com', 'https://open-meteo.com/en/terms', '2026-12-27', 'API gratuita: não comercial, <10.000 chamadas/dia, <5.000/h, <600/min'),
  ('ecmwf-open-data', 'CC BY 4.0', 'allowed', true, '© ECMWF, CC BY 4.0', 'https://www.ecmwf.int/en/forecasts/datasets/open-data', '2026-12-27', 'IFS 0,25° e 0,1° (desde 20/10/2026); AIFS 0,25°'),
  ('nws-api', 'public domain', 'allowed', true, 'NOAA/National Weather Service', 'https://www.weather.gov/documentation/services-web-api', '2026-12-27', 'Exige User-Agent identificável'),
  ('windy-webcams', 'proprietary', 'paid_plan', false, 'Webcams provided by windy.com', 'https://api.windy.com/webcams/terms', '2026-12-27', 'Gratuito: só imagens pequenas, tokens expiram em 10 min, link obrigatório');

insert into models (id, source_id, institute, name, independence_group, kind, resolution_km, horizon_hours, update_interval_hours) values
  ('ecmwf_ifs025', 'open-meteo', 'ECMWF', 'IFS HRES', 'ecmwf', 'physics', 25, 360, 6),
  ('ecmwf_aifs025_single', 'open-meteo', 'ECMWF', 'AIFS Single', 'ecmwf', 'ai', 25, 360, 6),
  ('gfs_seamless', 'open-meteo', 'NOAA', 'GFS + HRRR', 'noaa', 'blend', 25, 384, 6),
  ('icon_seamless', 'open-meteo', 'DWD', 'ICON global/EU/D2', 'dwd', 'blend', 13, 180, 6),
  ('meteofrance_seamless', 'open-meteo', 'Météo-France', 'ARPEGE + AROME', 'meteofrance', 'blend', 25, 102, 6),
  ('jma_seamless', 'open-meteo', 'JMA', 'GSM + MSM', 'jma', 'blend', 55, 264, 6),
  ('gem_seamless', 'open-meteo', 'ECCC', 'GEM global/regional', 'eccc', 'blend', 15, 240, 12),
  ('ukmo_seamless', 'open-meteo', 'UK Met Office', 'UM global + UKV', 'ukmo', 'blend', 10, 168, 6);
