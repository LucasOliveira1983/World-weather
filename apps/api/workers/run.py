"""Executa uma tarefa de coleta sem Celery (usado pelo GitHub Actions).

    python -m workers.run metars      # METARs da última hora
    python -m workers.run forecasts   # previsões de todos os modelos para os pontos monitorados
    python -m workers.run verify      # verificação de ontem (ou: verify 2026-12-27)
    python -m workers.run models      # de onde sai o horário de cada modelo (diagnóstico; não grava nada)
"""
import sys

from workers.tasks import check_models, ingest_metars, ingest_watchlist, verify_day

TASKS = {"metars": ingest_metars, "forecasts": ingest_watchlist, "verify": verify_day, "models": check_models}

if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] not in TASKS:
        sys.exit(f"uso: python -m workers.run {{{'|'.join(TASKS)}}} [data]")
    result = TASKS[sys.argv[1]](*sys.argv[2:])
    print(f"{sys.argv[1]}: {result} linhas")
