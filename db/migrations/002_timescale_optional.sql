-- Opcional: só rode se a extensão TimescaleDB estiver disponível no servidor.
-- Converte as tabelas que mais crescem em hypertables e comprime dados antigos.
create extension if not exists timescaledb;

select create_hypertable('observations', 'observed_local', migrate_data => true, if_not_exists => true);
select create_hypertable('consensus_forecasts', 'valid_local', migrate_data => true, if_not_exists => true);

alter table observations set (timescaledb.compress, timescaledb.compress_segmentby = 'point_id');
select add_compression_policy('observations', interval '30 days');

-- forecast_points não vira hypertable porque a chave começa por run_id;
-- em vez disso, apague previsões brutas depois de verificadas.
-- delete from forecast_points f using model_runs r
--  where r.id = f.run_id and r.run_time < now() - interval '120 days';
