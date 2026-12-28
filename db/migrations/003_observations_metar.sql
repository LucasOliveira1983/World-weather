-- Etapa: observações METAR para verificação das previsões.

alter table observations
  add column if not exists observed_utc  timestamptz,      -- horário real do boletim
  add column if not exists dewpoint_c    real,
  add column if not exists gust_kmh      real,
  add column if not exists wind_dir_deg  smallint,
  add column if not exists report_type   text,             -- METAR | SPECI
  add column if not exists raw_text      text;

-- observed_local guarda a HORA CHEIA local que o boletim representa (±20 min),
-- para casar com forecast_points.valid_local.
comment on column observations.observed_local is 'Hora cheia local representada pelo boletim (±20 min)';

insert into sources (id, name, kind, base_url, daily_budget) values
  ('awc', 'NOAA Aviation Weather Center', 'observation', 'https://aviationweather.gov', 2000)
on conflict (id) do nothing;

insert into source_licenses (source_id, license, commercial_use, redistribution, attribution_text, terms_url, reviewed_on, notes) values
  ('awc', 'public domain', 'allowed', true, 'NOAA Aviation Weather Center', 'https://aviationweather.gov/data/api/', '2026-12-28',
   'Sem chave; ~100 req/min por IP; para volumes grandes usar /data/cache/metars.cache.csv.gz (atualizado a cada minuto)');

create index if not exists observations_point_utc on observations (point_id, observed_utc desc);
