# Como colocar o WORLD WEATHER no ar

Tudo nos planos gratuitos: **Supabase** (banco), **Vercel** (site e API) e **GitHub Actions** (coleta agendada).
Tempo estimado: 20–30 minutos. Nenhuma senha ou chave precisa ser colada no chat: elas vão direto nos painéis.

## 1. Banco de dados — Supabase

1. Crie uma conta em **supabase.com** e clique em **New project**.
   - Name: `world-weather` · Region: **South America (São Paulo)** · crie uma senha forte e guarde-a no seu gerenciador de senhas.
2. Com o projeto pronto, clique em **Connect** (topo da página) e escolha **Session pooler**.
3. Copie a string. Ela tem esta forma:
   `postgresql://postgres.<projeto>:[YOUR-PASSWORD]@aws-0-sa-east-1.pooler.supabase.com:5432/postgres`
   Troque `[YOUR-PASSWORD]` pela senha do passo 1. Esta é a sua **URL do banco**.

> Use o *Session pooler*, não a conexão direta: a direta só funciona por IPv6, e o GitHub Actions e o Vercel usam IPv4.

## 2. Segredos no GitHub

No repositório: **Settings → Secrets and variables → Actions → New repository secret**.

| Nome | Valor |
| --- | --- |
| `WW_DATABASE_URL` | a URL do banco (passo 1.3) |
| `WW_OPEN_METEO_API_KEY` | opcional — só se contratar o plano comercial do Open-Meteo |

## 3. Preparar o banco (uma vez)

Aba **Actions → Banco → Run workflow** (deixe 120 pontos) → **Run workflow**.
Isso cria as tabelas e os 120 pontos monitorados (grandes aeroportos, até 3 por país).

A partir daí a coleta roda sozinha (**Actions → Coleta**), marcada de meia em meia hora entre 5h e 21h de Brasília. O GitHub atrasa e pula horários, então cada execução faz só o que ainda falta no dia: as previsões do mapa (a partir das 5h30) e a verificação da véspera (a partir das 9h). Se não falta nada, termina em segundos.
Para rodar na hora: **Coleta → Run workflow → auto**. Para ver se as estações respondem: **stations**.

## 4. API — Vercel

1. Crie uma conta em **vercel.com** entrando com o GitHub.
2. **Add New → Project** → importe `World-weather`.
3. **Root Directory:** `apps/api` · Framework: detectado como FastAPI.
4. **Environment Variables:** `WW_DATABASE_URL` = a mesma URL do banco.
5. **Deploy.** Anote o endereço (ex.: `https://world-weather-api.vercel.app`) e teste `…/health` e `…/docs`.

## 5. Site — Vercel

1. **Add New → Project** → importe `World-weather` de novo.
2. **Root Directory:** `apps/web` · Framework: Next.js.
3. **Environment Variables:** `API_URL` = endereço da API do passo 4 (sem barra no fim).
4. **Deploy.** Esse é o endereço público do WORLD WEATHER.

Cada `git push` na branch `main` publica as duas partes automaticamente.
Para conferir de fora: **Actions → No ar → Run workflow** (situação, tempo de resposta e se as previsões estão guardadas na rede da Vercel).

## 6. Câmeras (Windy) — opcional, gratuito

1. Crie uma conta em **api.windy.com**, entre em **Keys** e gere uma chave do **Webcams API** no plano **Free**.
2. No Vercel, projeto **world-weather-api** → **Settings → Environment Variables**: `WW_WINDY_API_KEY` = a chave.
3. **Deployments → Redeploy** para valer.

Sem a chave, a seção de câmeras mostra um botão para o mapa de câmeras do Windy na região.

## 7. Câmeras ao vivo do YouTube — opcional, gratuito

1. Em **console.cloud.google.com**, crie um projeto (ex.: World Weather).
2. **APIs e serviços → Biblioteca → YouTube Data API v3 → Ativar**.
3. **APIs e serviços → Credenciais → Criar credenciais → Chave de API**. Em **Restrições de API**, escolha **Restringir chave → YouTube Data API v3**. Restrição de aplicativo: nenhuma (quem chama é o servidor no Vercel).
4. No Vercel, projeto **world-weather-api** → **Settings → Environment Variables**: `WW_YOUTUBE_API_KEY` = a chave. **Redeploy**.

Cota gratuita: 10.000 unidades/dia; cada cidade nova gasta ~101 e fica 6 h em cache (teto de 90 buscas/dia).

## Limites a acompanhar

- **Open-Meteo gratuito:** uso não comercial e até 10.000 chamadas/dia **por IP**. A coleta pede 10 pontos por vez, com pausa, e para quando é recusada, mas o GitHub Actions e o Vercel usam IPs compartilhados com outros usuários: se aparecer "Daily API request limit exceeded" em `ingestion_logs`, é hora do plano comercial (chave em `WW_OPEN_METEO_API_KEY`) ou de uma instância própria.
- **Supabase gratuito:** 500 MB por projeto. A coleta foi dimensionada para isso: uma rodada por modelo por dia, 5 dias a cada 3 h (~38 mil linhas/dia), previsões apagadas após a verificação e verificação guardada em totais diários (~2,5 MB/dia, medido em 30/12/2026: os dias antigos precisam ser resumidos até abril de 2027). Acompanhe em *Settings → Usage → Database Size*.
- **GitHub Actions:** em repositório público, agendamentos são desligados após 60 dias sem commits. Qualquer commit reativa.
- **Projetos gratuitos do Supabase pausam** após 7 dias com pouca atividade; a coleta diária mantém o banco ativo.
