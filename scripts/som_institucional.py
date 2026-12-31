"""O som do vídeo institucional: música feita por conta (nada de terceiros), efeitos nas entradas e a narração por cima.

Antes do logo, só um acorde escuro e um tique-taque; quando ele abre, entram o baixo, a batida leve e a marimba.
"""
import numpy as np
from scipy.signal import fftconvolve, resample_poly
from som_previsao import SR, f, filtro, t_
B=.6  # 100 batidas por minuto
def som(falas,dur,T,OF):
    """falas = [(início em segundos, onda mono a 24 kHz)]; T = tempos de cada frase; OF = quando cada país é dito dentro de T['o2']."""
    r=np.random.default_rng(12); N=int(dur*SR); seco=np.zeros((2,N)); molhado=np.zeros((2,N)); tr=T['o1'][0]+.25
    def poe(ini,x,g=1,pan=0,rev=.3):
        a=int(ini*SR)
        if a<0: x=x[-a:]; a=0
        x=x[:max(0,N-a)]; l,d=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
        for c,k in ((0,l),(1,d)): seco[c,a:a+len(x)]+=x*g*k; molhado[c,a:a+len(x)]+=x*g*k*rev
    def acorde(ini,d,notas,g,ataque=.35):
        x=t_(d+.6); env=np.clip(x/ataque,0,1)*np.clip((d+.6-x)/.6,0,1)
        for n in notas:
            for lado in (-1,1): w=2*np.pi*f(n)*2**(lado*3.2/1200)*x+r.uniform(0,6.28); poe(ini,sum(np.sin(h*w)/h**1.9 for h in range(1,5))*env,g,lado*.7,.35)
    def marimba(n,d=.7): x=t_(d); return (np.sin(2*np.pi*f(n)*x)*np.exp(-x/.2)+.28*np.sin(2*np.pi*f(n)*3.93*x)*np.exp(-x/.045))*np.clip(x/.003,0,1)
    def sino(n,d=2.2): x=t_(d); return np.sin(2*np.pi*f(n)*x+1.1*np.exp(-x/.22)*np.sin(2*np.pi*f(n)*3.5*x))*np.exp(-x/.6)*np.clip(x/.004,0,1)
    def bumbo(ini,g=.3): x=t_(.32); poe(ini,np.sin(2*np.pi*(50*x+48*.045*(1-np.exp(-x/.045))))*np.exp(-x/.11)*np.clip(x/.002,0,1),g,0,.05)
    def palma(ini,g=.05): x=t_(.16); poe(ini,filtro(r.standard_normal(len(x)),'band',[1100,5200])*np.exp(-x/.04),g,0,.5)
    def chiado(ini,g=.018): x=t_(.07); poe(ini,filtro(r.standard_normal(len(x)),'high',7000)*np.exp(-x/.016),g,.3,.1)
    def baixo(ini,n,d,g=.13): x=t_(d); poe(ini,(np.sin(2*np.pi*f(n)*x)+.35*np.sin(4*np.pi*f(n)*x)+.12*np.sin(6*np.pi*f(n)*x))*np.clip(x/.01,0,1)*np.clip((d-x)/.08,0,1)*np.exp(-x/.9),g,0,.05)
    def sopro(ini,d,g,sobe=True): x=t_(d); e=np.sin(np.pi*x/d)**2 if not sobe else (x/d)**2.2*np.clip((d-x)/.05,0,1); b=r.standard_normal(len(x)); u=x/d; poe(ini,(filtro(b,'band',[250,900])*(1-u)+filtro(b,'band',[800,3000])*u)*e,g,0,.35)
    # a dúvida: lá menor e fá, sem batida
    k=0; ini=tr-4*B*int(tr/(4*B)+1)
    while ini<tr-.1:
        d=min(4*B,tr-ini); acorde(ini,d-.2,[[45,52,57,60,64],[41,48,53,60,64]][k%2],.03)
        for j in range(8):
            q=ini+j*B/2
            if 0<=q<tr-.3: x=t_(.09); poe(q,np.sin(2*np.pi*(1500 if j%2 else 2000)*x)*np.exp(-x/.012),.085 if j%2==0 else .05,(-.35,.35)[j%2],.6); poe(q,marimba([57,60,64,60][j%4]),.07,(-.4,.4)[j%2],.5)
        ini+=4*B; k+=1
    sopro(tr-1.5,1.5,.12)
    # o logo abre
    x=t_(1.1); poe(tr,np.sin(2*np.pi*(42*x+40*.07*(1-np.exp(-x/.07))))*np.exp(-x/.3)*np.clip(x/.003,0,1),.42,0,.2)
    for j,n in enumerate((60,64,67,72,76,79)): poe(tr+.09+j*.066,sino(n),.075,(j-2.5)/4,.7)
    # dó, sol, lá menor, fá
    AC=[[48,55,60,64,67],[43,55,59,62,67],[45,57,60,64,69],[41,53,57,60,65]]; fim=T['f2'][1]+.1; k=0; ini=tr; calma=(T['c3'][0]-.25,T['v1'][0]-.3)
    while ini<fim-.3:
        n=AC[k%4]; d=min(4*B,fim-ini); acorde(ini,d-.1,n,.019,.2); arp=sorted(z+12 for z in n[1:])
        for j in range(16):
            q=ini+j*B/4
            if q>=fim-.05: break
            quieto=calma[0]<=q<calma[1]
            if j%2==0: poe(q,marimba(arp[[0,2,1,3,2,3,1,2][j//2]]),(.085 if j%4==0 else .058)*(.55 if quieto else 1),[-.5,.5][(j//2)%2],.45)
            if quieto: continue
            if j in (0,8): bumbo(q)
            if j in (4,12): palma(q)
            if j%4==2: chiado(q)
            if j in (0,6,8,14): baixo(q,n[0]-12 if n[0]>43 else n[0],B*(.9 if j in (0,8) else .4))
        ini+=4*B; k+=1
    for z in [T['m1'][0]-.35,T['o2'][0]-.5,T['p1'][0]-.3,T['v1'][0]-.55,T['v2'][0]-.25,T['f1'][0]-.5]: sopro(z,.8,.075,False)
    for j,o in enumerate(OF): poe(T['o2'][0]+o,marimba([72,74,76,79,81,84,86,88][j],.9),.15,(-.4,.4)[j%2],.5)          # um cartão por país
    for j in range(8): poe(T['m2'][0]+.12+j*.075,marimba([69,71,66,72,68,73,70,67][j],.4),.06,(-.5,.5)[j%2],.4)           # números que não combinam
    for a in (T['p1'][0]+2.25,T['c1'][0]+.25): poe(a,sino(76),.05,.2,.6); poe(a+.1,sino(79),.05,-.2,.6)                    # concordam
    x=t_(1.5); chia=filtro(r.standard_normal(len(x)),'band',[2600,9000])*np.clip(x/.15,0,1)*np.exp(-x/.7); est=(r.random(len(x))>.9993)*r.uniform(.5,1.6,len(x)); poe(T['c2'][0]+.1,chia*.5+filtro(np.convolve(est,np.exp(-np.arange(240)/40.),'same'),'high',1800)*1.6,.05,.35,.15)  # a carne na brasa
    for _ in range(26): y=t_(.035); poe(T['c4'][0]+.15+r.uniform(0,1.3),np.sin(2*np.pi*r.uniform(1500,3300)*y)*np.exp(-y/.007),r.uniform(.02,.06),r.uniform(-.8,.8),.5)                                        # pingos no guarda-chuva
    for j in range(5): poe(T['v2'][0]+.72+j*.2,marimba([72,76,79,84,88][j],.8),.12,(j-2)/3,.5)                              # as cinco regiões
    for a,n in ((T['f1'][0]+.12,76),(T['f1'][0]+.8,79),(T['f1'][0]+1.78,84)): poe(a,marimba(n,.8),.12,0,.5)
    acorde(fim,dur-fim-.5,[36,48,55,60,64,67],.024,.03); bumbo(fim,.3)
    for j,n in enumerate((60,64,67,72,79)): poe(fim+j*.02,sino(n,3),.07,(j-2)/4,.7)
    x=t_(1.6); ir=np.stack([filtro(r.standard_normal(len(x)),'low',5200)*np.exp(-x/.33)*np.clip(x/.01,0,1) for _ in (0,1)]); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
    m=seco+np.stack([fftconvolve(molhado[c],ir[c])[:N] for c in (0,1)]); m=np.stack([filtro(v,'high',38) for v in m])
    # a voz manda: a música fica bem abaixo e abaixa mais um pouco enquanto se fala
    voz=np.zeros(N)
    for ini,y in falas: y=resample_poly(y,2,1); a=int(ini*SR); y=y[:max(0,N-a)]; voz[a:a+len(y)]+=y
    voz=filtro(voz,'high',85); fala=np.abs(voz)>.01; voz*=.16/np.sqrt((voz[fala]**2).mean()); voz=np.tanh(voz*1.05)/1.05
    env=np.clip(np.convolve(fala.astype(float),np.ones(int(.3*SR))/(.3*SR),'same')*3,0,1); g=.74*(1-.5*env)
    y=voz[None]+m*g[None]; y*=np.clip(np.arange(N)/(.02*SR),0,1)*np.clip((N-np.arange(N))/(.9*SR),0,1); return y*min(1,.89/np.abs(y).max())
