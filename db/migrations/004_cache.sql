-- Cache persistente e contador diário de chamadas a provedores com cota (YouTube).
-- A API também cria estas tabelas sozinha na primeira vez (app/store.py), se faltarem.
create table if not exists kv_cache (
  key text primary key,
  value jsonb not null,
  expires_at timestamptz not null
);
create index if not exists kv_cache_expires on kv_cache (expires_at);

create table if not exists provider_budget (
  source text not null,
  day date not null,
  used integer not null default 0,
  primary key (source, day)
);
