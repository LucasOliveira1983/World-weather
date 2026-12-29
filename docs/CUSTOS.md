# Custos do WORLD WEATHER

Regra: o projeto roda em custo zero. Antes de adicionar qualquer serviço, plano, recurso ou mudança que possa gerar cobrança, avise o Lucas, diga quanto custa e espere o "sim" dele.

## Situação atual (29/12/2026)

Nada é cobrado automaticamente. Nenhum serviço tem cartão cadastrado.

| Serviço | Plano | Ao passar do limite |
|---|---|---|
| Vercel (site e API) | Hobby, grátis, uso não comercial | Fica fora do ar até o mês virar |
| Supabase (banco) | Free | Pausa; a coleta diária evita a pausa por inatividade |
| Open-Meteo (previsões) | Grátis, uso não comercial | Recusa consultas até o dia virar |
| Open-Meteo Marine (ondas e água) | Grátis, uso não comercial | Recusa consultas até o dia virar |
| YouTube Data API (câmeras) | Cota gratuita, sem plano pago | O próprio site para de buscar no teto diário |
| Windy Webcams | Free | Recusa |
| Vercel Web Analytics (acessos) | Hobby, grátis, 50 mil eventos/mês, histórico de 30 dias | Conta por mais 3 dias e pausa; não cobra |
| GitHub (código e coletas) | Repositório público | Grátis |
| INMET, METAR, GeoNames, OpenFreeMap | Dados abertos | Grátis |

Único gasto: o domínio worldweather.com.br no Registro.br, cerca de R$ 40 por ano. A renovação não é automática: se não for paga, o domínio expira e o site sai do endereço.

Previsão, nebulosidade, neve e mar são buscados na hora em que alguém abre a página e ficam só na memória da API (30 a 60 minutos). Nada disso é gravado no banco, então o banco não cresce com essas novidades.

## O que geraria cobrança

- Ganhar dinheiro com o site (anúncio, patrocínio, venda): Open-Meteo Standard, cerca de US$ 29 por mês, e Vercel Pro, US$ 20 por mês.
- Banco maior que o limite grátis: Supabase Pro, US$ 25 por mês.
- Câmeras Windy sem limite: plano Profissional, € 9.990 por ano. Não é necessário.
- Qualquer serviço novo que peça cartão, mesmo com teste grátis.

Os créditos das fontes no rodapé não geram cobrança. São exigidos pelas licenças gratuitas.
