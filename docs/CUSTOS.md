# Custos do WORLD WEATHER

Regra: o projeto roda em custo zero. Antes de adicionar qualquer serviço, plano, recurso ou mudança que possa gerar cobrança, avise o Lucas, diga quanto custa e espere o "sim" dele.

## Situação atual (31/12/2026)

Nada é cobrado automaticamente. Nenhum serviço tem cartão cadastrado.

| Serviço | Plano | Ao passar do limite |
|---|---|---|
| Vercel (site e API) | Hobby, grátis, uso não comercial | Fica fora do ar até o mês virar |
| Supabase (banco) | Free, 500 MB | Para de aceitar dados novos; a coleta diária evita a pausa por inatividade |
| Open-Meteo (previsões) | Grátis, uso não comercial, 10 mil consultas/dia | Recusa consultas até o dia virar; o site mostra a última previsão por até 6 h |
| Open-Meteo Marine (ondas) | Grátis, uso não comercial | Recusa consultas até o dia virar |
| YouTube Data API (câmeras) | Cota gratuita, sem plano pago | O próprio site para de buscar no teto diário |
| Windy Webcams | Free | Recusa |
| Vercel Web Analytics (acessos) | Hobby, grátis, 50 mil eventos/mês, histórico de 30 dias | Conta por mais 3 dias e pausa; não cobra |
| GitHub (código, coletas e vídeos do dia) | Repositório público | Grátis. Os vídeos ficam em Releases, que não tem limite de tráfego |
| YouTube (canal World Weather Brasil) | Grátis | Não cobra |
| Buffer (posta no Instagram e no YouTube) | Free, sem cartão: 3 contas, 10 posts na fila de cada uma, 1.000 pedidos por conta a cada 30 dias | Recusa posts novos até a fila andar. Só cobra se alguém comprar créditos ou mudar de plano |
| INMET, METAR, GeoNames, OpenFreeMap | Dados abertos | Grátis |

Único gasto: o domínio worldweather.com.br no Registro.br, cerca de R$ 40 por ano. A renovação não é automática: se não for paga, o domínio expira e o site sai do endereço.

Previsão, nebulosidade, neve e mar são buscados quando alguém abre a página e ficam guardados por alguns minutos na rede da Vercel (incluído no plano grátis): quem abre a mesma cidade recebe a mesma cópia, sem nova consulta. Nada disso vai para o banco. A página do Réveillon guarda uma resposta só.

## O que acompanhar

- **Banco:** as verificações diárias somam perto de 2,5 MB por dia. Os 500 MB grátis duram até junho de 2027, mais ou menos. Não há cobrança, mas é preciso resumir os dias antigos até abril.
- **Open-Meteo:** cada cidade diferente aberta no dia gasta algumas das 10 mil consultas. Muita gente na mesma cidade quase não pesa. Antes de divulgar para o mundo todo (Reddit, Hacker News), rever esse limite.

## O que geraria cobrança

- Ganhar dinheiro com o site (anúncio, patrocínio, venda): Open-Meteo Standard, cerca de US$ 29 por mês, e Vercel Pro, US$ 20 por mês.
- Banco maior que o limite grátis: Supabase Pro, US$ 25 por mês.
- Câmeras Windy sem limite: plano Profissional, € 9.990 por ano. Não é necessário.
- Qualquer serviço novo que peça cartão, mesmo com teste grátis.

Os créditos das fontes no rodapé não geram cobrança. São exigidos pelas licenças gratuitas.
