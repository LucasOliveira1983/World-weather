# DayRow

Um dia em uma linha: nome, chuva em palavras, desenho do tempo, mínima, barra e máxima. Tocar leva ao placar daquele dia.

## Regras
- A linha inteira é o botão (56px de altura ou mais). O ícone de pessoas no fim avisa que ali há o número de cada instituto; a frase embaixo da lista diz isso com palavras.
- A barra fica na mesma escala em todos os dias, para comparar de relance. A cor vem da máxima: azul no frio, verde no fresco, amarelo e laranja no quente.
- "incerto" (`warning` sobre `warning-bg`) quando a concordância do dia fica abaixo de 50. É o mesmo selo do placar.
- Hoje conta só o que falta do dia: a chuva da manhã não aparece à noite, e depois das 18h o desenho é o da noite.
- Lista de 5, 10 ou 15 dias (a escolha fica no aparelho), da largura do conteúdo. No celular, a quantidade de chuva sai e fica a palavra. Em telas menores que 360px a barra também sai.
