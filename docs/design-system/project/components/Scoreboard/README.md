# Scoreboard

O placar dos institutos: o número de cada um, com a bandeira do país, e se eles concordam. É a assinatura do WORLD WEATHER e fica logo depois do "agora".

## O que mostra, de cima para baixo
1. **O dia em uma frase** (30px, 24px no celular): "Amanhã: 32°, sol e sem chuva". O número é a previsão combinada.
2. **O quanto concordam.** Dia firme: "6 de 9 previsões ficam entre 28° e 30°. 2 esperam mais calor." Dia incerto: o selo "incerto" e a distância, "As previsões vão de 29° a 38°. 4 de 9 ficam entre 31° e 32°."
3. **Botões de dia**: Hoje, Amanhã e os dois seguintes. Antes das 15h abre em Hoje; depois, em Amanhã. Um dia escolhido na lista de baixo entra como quinto botão.
4. **Um cartão por previsão**: bandeira e país em `caption`, instituto em peso 600, máxima em `number-md`.
5. **O resumo do INMET**, no Brasil, e a promessa: "Um site comum mostraria só um destes números. Aqui você vê todos e sabe quando confiar."

## Regras
- Quem fica a 2° ou mais do valor do meio ganha borda, número e seta: `hot` ↑ (mais calor) ou `frost` ↓ (menos calor). A seta diz o mesmo que a cor. A conta usa os números inteiros dos cartões, para a frase bater com o que a pessoa vê.
- Diga "previsões", não "institutos", na contagem: o ECMWF tem duas (a tradicional e a de IA).
- No celular, duas colunas, com o número à direita. Do tablet para cima, quantos couberem na linha (todos, no computador), com o número embaixo.
- Bandeiras em `assets/Bandeiras`, 18 × 13px, cantos de 2px, sempre com o nome do país ao lado.
- Trocar o dia muda a frase e os cartões na hora, e o leitor de tela é avisado (`aria-live`).
