# Instruções para o Claude

Leia e siga `docs/PROMPT_MESTRE.md` (especificação permanente), `docs/REVISAO_CRITICA.md` (riscos e decisões) e `docs/ESTADO.md` (onde paramos) antes de qualquer tarefa.

Custo zero: antes de adicionar qualquer serviço, plano ou recurso que possa gerar cobrança, avise o Lucas, diga quanto custa e espere o "sim" dele. Veja `docs/CUSTOS.md`.

Comandos:
- API: `cd apps/api && pytest -q` · `uvicorn app.main:app --reload`
- Web: `cd apps/web && npm run typecheck && npm test && npm run build`
- O algoritmo de consenso vive em `apps/api/app/consensus.py`; `prototype/consensus.js` é espelho.
