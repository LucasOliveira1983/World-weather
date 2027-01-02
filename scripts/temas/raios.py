"""Tema de 3/1/2027: por que o Brasil é o campeão mundial de raios. Texto dos dois vídeos, trilha e efeitos.
Cada linha: chave, silêncio antes (s), fala. Na fala, "uôrld uéder" está escrito como se lê. As fontes de cada número estão em docs/temas/RAIOS.md."""
POR_SEGUNDO=77_800_000/(365.25*86400)  # média do Inpe: 77,8 milhões de raios por ano no Brasil
ESPERA=6.0  # o treino: segundos entre o clarão e o trovão
LONGO=[
('a1',.5,'Enquanto você vê este vídeo, mais de quinhentos raios vão cair no Brasil.'),
('a2',.4,'Olhe o contador. É a média: mais de dois por segundo, dia e noite, o ano inteiro.'),
('a3',.4,'Nenhum país do mundo tem mais raios do que o nosso.'),
('a4',.5,'Hoje você vai entender por que isso acontece aqui, como nasce um raio, e o que fazer quando o céu escurece. Essa última parte pode salvar a sua vida.'),
('b1',1.0,'São setenta e oito milhões de raios por ano, segundo o Inpe.'),
('b2',.4,'É o dobro do segundo colocado, o Congo. E o triplo dos Estados Unidos.'),
('b3',.7,'A receita é simples: calor, umidade e muito espaço.'),
('b4',.5,'O Brasil é o maior país da zona tropical, a faixa mais quente do planeta.'),
('b5',.4,'E a umidade chega do mar e da Amazônia.'),
('b6',.4,'Os estados com mais raios são Amazonas, Pará e Mato Grosso. Minas Gerais vem logo atrás.'),
('c1',1.0,'Agora, como nasce um raio. Tudo começa no chão.'),
('c2',.4,'O sol esquenta a terra. O ar quente e úmido sobe, e vira nuvem.'),
('c3',.4,'Num dia abafado, ela cresce tanto que passa da altura em que voam os aviões.'),
('c4',.4,'Lá em cima faz mais de cinquenta graus abaixo de zero. Então, a água vira gelo. Isso mesmo: dentro da nuvem de um dia de calor, tem gelo.'),
('c5',.4,'O vento joga esse gelo para cima e para baixo, e as pedrinhas se batem sem parar.'),
('c6',.4,'Cada batida deixa um pouco de eletricidade. É como esfregar o pente no cabelo.'),
('c7',.4,'O gelo mais leve sobe, com carga positiva. O mais pesado fica embaixo, com carga negativa.'),
('c8',.4,'A nuvem vira uma pilha gigante. Até que a faísca escapa.'),
('d1',1.0,'Essa faísca é o relâmpago. De cada cinco, quatro ficam lá no alto.'),
('d2',.4,'A que chega ao chão é o raio.'),
('d3',.5,'Ele esquenta o ar a trinta mil graus. É cinco vezes a temperatura da superfície do Sol.'),
('d4',.4,'O ar se expande de uma vez, como uma explosão. Esse estouro é o trovão.'),
('e1',1.0,'E dá para saber a que distância o raio caiu. A luz chega na hora. Já o som é lento: leva três segundos para andar um quilômetro.'),
('e2',.5,'Vamos treinar? Quando vier o clarão, comece a contar.'),
('e3',8.4,'Seis segundos. Dois quilômetros.'),
('e4',.6,'Mas não espere ele chegar perto. Um raio pode cair a mais de dez quilômetros da chuva. Se você ouviu o trovão, é hora de entrar.'),
('f1',1.0,'Entrar onde? Árvore, guarda-sol e quiosque não protegem. E saia da água.'),
('f2',.4,'Casa e prédio protegem. Mas fique longe da tomada e do chuveiro elétrico.'),
('f3',.4,'Carro com os vidros fechados também protege: a lataria leva a descarga para o chão.'),
('f4',.4,'Avião também: cada um leva um raio por ano, em média, e segue viagem.'),
('f5',.5,'E só volte trinta minutos depois do último trovão.'),
('g1',1.0,'E aquela história de que raio não cai duas vezes no mesmo lugar? É mentira. O Cristo Redentor recebe uns seis por ano.'),
('g2',.5,'E o celular? Ele não atrai raio. O perigo é usar na tomada.'),
('h1',1.0,'E esta temporada está mais forte. No Distrito Federal, novembro teve o dobro de raios do ano anterior.'),
('h2',.4,'Para um pesquisador do Inpe, o El Ninho ajuda: ele traz mais frentes frias, e mais tempestade.'),
('h3',.6,'O perigo é de verdade. Em vinte anos, mais de duas mil pessoas morreram atingidas por raio no Brasil. Quase metade, no verão.'),
('h4',.5,'Se acontecer perto de você, pode tocar na pessoa: o corpo não guarda a descarga. Ligue para um nove dois. E, se ela não respirar, comece a massagem no peito.'),
('i1',1.0,'E dá para se planejar: antes de sair, veja a que horas a chuva deve chegar.'),
('i2',.4,'No uôrld uéder, você compara oito institutos, de graça, para qualquer cidade.'),
('j1',1.0,'Olhe o contador de novo. Tudo isso, desde que você deu o play.'),
('j2',.4,'Qual foi o raio mais perto que você já viu? Me conta nos comentários.'),
('j3',.5,'E siga a gente no Instagram: uôrld uéder Brasil. Todo dia tem a previsão de amanhã e um tema novo. Até lá!')]
CURTO=[
('v1',.15,'Enquanto você vê este vídeo, uns cem raios vão cair no Brasil.'),
('v2',.35,'Nenhum país tem mais. São setenta e oito milhões por ano.'),
('v3',.4,'O motivo: calor, umidade e muito espaço.'),
('v4',.5,'Dentro da nuvem tem gelo. As pedrinhas se batem, e a nuvem vira uma pilha gigante. O raio é a faísca.'),
('v5',.5,'Veja o clarão, e conte até o trovão. Cada três segundos, um quilômetro.'),
('v6',.45,'Mas não espere. Se você ouviu o trovão, entre: o raio pode cair a mais de dez quilômetros da chuva.'),
('v7',.45,'Árvore, guarda-sol e quiosque não protegem. Casa e carro fechado, sim.'),
('v8',.45,'E só volte trinta minutos depois do último trovão.'),
('v9',.5,'Quer ver como nasce um raio? O vídeo completo está no nosso YouTube: uôrld uéder Brasil.')]
CALMA={'a1':.95,'v1':.98}
EXTRA={'porSegundo':POR_SEGUNDO,'espera':ESPERA}
TROCA=[('setenta e oito milhões','78 milhões'),('um nove dois','192'),('trinta mil graus','30 mil graus'),('trinta minutos','30 minutos'),('dez quilômetros','10 quilômetros')]
TRILHA={'longo':[('a1','tenso'),('b1','tema'),('c1','explica'),('d1','tenso'),('e1','brinca'),('f1','luz'),('g1','tema'),('h1','historia'),('i1','luz'),('j1','tema')],'curto':[('v1','tenso'),('v3','explica'),('v5','brinca'),('v7','luz'),('v9','tema')]}
def efeitos(s,T,qual,dur):
    em=lambda k,q:T[k][0]+(T[k][1]-T[k][0])*q; AGUA,VENTO,MAR=[900,7000],[250,1100],[220,2400]
    if qual=='longo':
        s.som(0,T['a4'][0]-.4,AGUA,.007,sobe=.05); s.trovao(.05,.11,.9); s.trovao(em('a2',.62),.05,.2); s.trovao(em('a3',.2),.055,.3); s.golpe(T['b1'][0]-.1,.09)
        for i in range(3): s.toque(em('b3',(.44,.62,.80)[i]),(64,67,72)[i])
        s.som(T['c2'][0],T['c3'][1],VENTO,.010); s.som(T['c5'][0],T['c6'][1],VENTO,.013,2.2)
        for i in range(14): s.estalo(em('c5',.45)+i*.27,.010)
        s.trovao(em('c8',.72),.15,1); s.estalo(em('c8',.72),.05)
        for i in range(4): s.estalo(em('d1',.55)+i*.22,.02)
        s.trovao(em('d2',.55),.10,.8); s.golpe(em('d3',.30),.10); s.trovao(em('d4',.30),.13,.9)
        s.estalo(em('e1',.30),.02); tf=T['e2'][1]+.6; s.sopro(tf-.35,.02)
        for i in range(int(ESPERA)): s.toque(tf+1+i,(60,60,60,60,60,67)[i],.030)
        s.trovao(tf+ESPERA,.12,.35); s.trovao(em('e4',.50),.11,.8)
        for k,f in (('f1',.28),('f1',.42),('f1',.56),('f1',.90)): s.toque(em(k,f),52,.030)
        for k,f in (('f2',.05),('f3',.05),('f4',.05)): s.toque(em(k,f),72)
        for i in range(6): s.estalo(em('g1',.66)+i*.28,.03); s.trovao(em('g1',.66)+i*.28,.035,.6)
        s.golpe(T['h3'][0]-.1,.08); s.toque(em('h4',.2),64); s.toque(em('h4',.58),67); s.toque(em('h4',.84),71)
        for i in range(8): s.toque(em('i2',.30)+i*.12,60+[0,4,7,12,7,12,16,19][i],.018)
        for c in ('a4','b1','c1','d1','e1','e4','f1','f5','g1','h1','h3','i1','j1'): s.sopro(T[c][0]-.6)
    else:
        s.trovao(.02,.13,1); s.trovao(em('v2',.1),.05,.3)
        for i in range(3): s.toque(em('v3',(.42,.62,.84)[i]),(64,67,72)[i])
        for i in range(10): s.estalo(em('v4',.22)+i*.2,.012)
        s.trovao(em('v4',.90),.13,1); s.estalo(em('v5',.05),.03); s.trovao(em('v5',.42),.06,.35); s.trovao(em('v6',.60),.10,.8)
        for f in (.05,.22,.38): s.toque(em('v7',f),52,.030)
        for f in (.66,.80): s.toque(em('v7',f),72)
        for i in range(8): s.toque(em('v9',.45)+i*.12,60+[0,4,7,12,7,12,16,19][i],.020)
        for c in ('v3','v4','v5','v6','v7','v8','v9'): s.sopro(T[c][0]-.5)
