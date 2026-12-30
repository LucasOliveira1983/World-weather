"""Executa uma tarefa de coleta sem Celery (usado pelo GitHub Actions).

    python -m workers.run auto        # o que ainda falta hoje: verificar os dias que terminaram e coletar as previsões
    python -m workers.run forecasts   # previsões de todos os modelos para os pontos monitorados
    python -m workers.run verify      # só a verificação (ou de um dia: verify 2026-12-27)
    python -m workers.run metars      # METARs de agora
    python -m workers.run stations    # o que o AWC devolve para as últimas 24 h de algumas estações (diagnóstico)
    python -m workers.run models      # de onde sai o horário de cada modelo (diagnóstico; não grava nada)
    python -m workers.run steps       # como o Open-Meteo rotula a chuva de 3 em 3 horas (diagnóstico)
"""
import sys

from workers.tasks import catch_up, check_models, check_rain_steps, check_stations, ingest_metars, ingest_watchlist, verify_day

TASKS = {"auto": catch_up, "forecasts": ingest_watchlist, "verify": verify_day, "metars": ingest_metars,
         "models": check_models, "steps": check_rain_steps, "stations": check_stations}

if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] not in TASKS:
        sys.exit(f"uso: python -m workers.run {{{'|'.join(TASKS)}}} [data]")
    result = TASKS[sys.argv[1]](*sys.argv[2:])
    print(f"{sys.argv[1]}: {result} linhas")
