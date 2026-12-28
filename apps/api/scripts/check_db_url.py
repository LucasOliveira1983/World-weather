"""Diagnóstico do WW_DATABASE_URL sem revelar a senha."""
import os
import sys
from urllib.parse import unquote, urlsplit

raw = os.environ.get("WW_DATABASE_URL", "")
problems = []
if not raw:
    sys.exit("WW_DATABASE_URL vazio: o segredo não chegou ao workflow.")
if raw != raw.strip():
    problems.append("há espaço ou quebra de linha no começo/fim do segredo")
if "[" in raw or "]" in raw:
    problems.append("o endereço ainda contém colchetes [ ] (troque [YOUR-PASSWORD] pela senha, sem colchetes)")
    raw = raw.replace("[", "").replace("]", "")
u = urlsplit(raw.strip())
pw = u.password or ""
print(f"esquema: {u.scheme}")
print(f"usuário: {u.username}")
print(f"servidor: {u.hostname}  porta: {u.port}  banco: {u.path.lstrip('/')}")
print(f"senha: {len(pw)} caracteres")
if u.scheme not in ("postgresql", "postgres"):
    problems.append("não começa com postgresql://")
if not (u.username or "").startswith("postgres."):
    problems.append("usuário deveria ser postgres.<id-do-projeto> (Session pooler)")
if "pooler.supabase.com" not in (u.hostname or ""):
    problems.append("servidor não é o Session pooler (…pooler.supabase.com)")
if u.port != 5432:
    problems.append("porta deveria ser 5432 (Session pooler)")
if "YOUR" in pw.upper() and "PASSWORD" in pw.upper():
    problems.append("a senha ainda é o texto YOUR-PASSWORD")
if pw != unquote(pw):
    print("aviso: senha tem caracteres codificados com %")
if any(c in pw for c in " @#/?:"):
    problems.append("a senha tem símbolos que quebram o endereço (@ # / ? : espaço)")
if not pw:
    problems.append("senha vazia")
print("PROBLEMAS: " + "; ".join(problems) if problems else "Formato OK — se a conexão falhar, a senha não é a atual do banco.")
sys.exit(1 if problems else 0)
