"""O som do vídeo do Réveillon, feito por conta (nenhuma música de terceiros): acordes suaves, uma nota por cidade, estouro onde a noite é seca e chuva onde chove.

Usado por scripts/video_reveillon.py. Precisa de numpy e scipy.
"""
import wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR=48000; HOOK,STEP=3.0,1.5
f=lambda n:440*2**((n-69)/12)  # nota MIDI
t_=lambda d:np.arange(int(d*SR))/SR
def filtro(x,tipo,hz,o=2): return sosfilt(butter(o,hz,tipo,fs=SR,output='sos'),x)
def som(cidades,dur,saida):
    r=np.random.default_rng(5); N=int(dur*SR); seco=np.zeros((2,N)); molhado=np.zeros((2,N))
    def poe(ini,x,g=1,pan=0,rev=.3):
        a=int(ini*SR); 
        if a<0: x=x[-a:]; a=0
        x=x[:max(0,N-a)]; l,d=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
        for c,k in ((0,l),(1,d)): seco[c,a:a+len(x)]+=x*g*k; molhado[c,a:a+len(x)]+=x*g*k*rev
    fim=HOOK+STEP*len(cidades)
    # acordes: ré, si menor, sol, lá, sol, ré
    D=[50,57,62,64,66]; ACORDES=[D,[47,54,57,62,66],[43,55,59,62,69],[45,57,61,64,69],[43,55,59,62,69]]; blocos=[(3.0*i,3.0,ACORDES[i]) for i in range(5)]+[(fim,dur-fim,[38]+D)]
    for ini,d,notas in blocos:
        x=t_(d+.9); env=np.clip(x/.55,0,1)*np.clip((d+.9-x)/.9,0,1); env=env*env*(3-2*env)
        for k,n in enumerate(notas):
            for lado in (-1,1):
                w=2*np.pi*f(n)*2**(lado*3.5/1200)*x+r.uniform(0,6.28); y=sum(np.sin(h*w)/h**1.9 for h in range(1,6)); poe(ini-(.25 if ini else 0),y*env*(1+.06*np.sin(2*np.pi*.35*x+k)),.017,lado*.7,.35)
    # marimba de fundo: colcheias com as notas do acorde
    def marimba(n,d=.8,b=1): x=t_(d); return (np.sin(2*np.pi*f(n)*x)*np.exp(-x/.24)+.30*b*np.sin(2*np.pi*f(n)*3.93*x)*np.exp(-x/.05)+.08*b*np.sin(2*np.pi*f(n)*9.2*x)*np.exp(-x/.018))*np.clip(x/.003,0,1)
    for ini,d,notas in blocos:
        a=sorted(n+12 for n in notas[-4:]); 
        for k in range(int(round(min(d,3.0)/.375))):
            n=a[[0,2,1,3,2,3,1,2][k%8]]; poe(ini+k*.375,marimba(n),(.105 if k%2==0 else .07)*(1 if ini<fim else .8*(1-k/9)),[-.45,.45][k%2],.45)
    # um sino por cidade, subindo até o Rio; no fecho, o acorde inteiro
    def sino(n,d=1.8): x=t_(d); return np.sin(2*np.pi*f(n)*x+1.1*np.exp(-x/.22)*np.sin(2*np.pi*f(n)*3.5*x))*np.exp(-x/.5)*np.clip(x/.004,0,1)
    MEL=[78,81,83,86,85,88,86,83]
    def grave(ini,g): x=t_(.7); poe(ini,np.sin(2*np.pi*(46*x+34*.06*(1-np.exp(-x/.06))))*np.exp(-x/.17)*np.clip(x/.004,0,1),g,0,.1)
    def estouro(ini,g,pan):
        x=t_(.5); poe(ini,filtro(r.standard_normal(len(x)),'low',900)*np.exp(-x/.07)*np.clip(x/.002,0,1),g*.8,pan,.9)
        for _ in range(46):
            q=r.exponential(.22)+.1
            if q<1.1: y=t_(.02); poe(ini+q,filtro(r.standard_normal(len(y)),'band',[2200,6500])*np.exp(-y/.0035),g*.85*np.exp(-q/.5)*r.uniform(.3,1),np.clip(pan+r.uniform(-.5,.5),-1,1),.6)
    def chuva(ini,d,g):
        x=t_(d); env=np.clip(x/.3,0,1)*np.clip((d-x)/.45,0,1)
        for lado in (-1,1): poe(ini,filtro(filtro(r.standard_normal(len(x)),'high',900),'low',7000)*env,g,lado*.8,.15)
        for _ in range(int(26*d)): y=t_(.03); poe(ini+r.uniform(.1,max(.2,d-.3)),np.sin(2*np.pi*r.uniform(1500,3400)*y)*np.exp(-y/.006),g*r.uniform(.15,.7),r.uniform(-.9,.9),.5)
    def sopro(ini,d,g): x=t_(d); e=np.sin(np.pi*x/d)**2; b=r.standard_normal(len(x)); y=filtro(b,'band',[250,900])*(1-x/d)+filtro(b,'band',[700,2200])*(x/d); poe(ini,y*e,g,0,.3)
    sopro(1.6,1.45,.10); estouro(0,.16,.4); estouro(.35,.13,-.4)
    for i,c in enumerate(cidades):
        h=HOOK+i*STEP; grave(h,.24); poe(h,sino(MEL[i%8]-12),.15,0,.55); poe(h+.01,sino(MEL[i%8]),.075,.2,.6)
        if i: sopro(h-.72,.74,.085)
        if c['a'] in ('likely','heavy'): chuva(h-.2,1.35,.06)
        elif c['a']=='maybe': chuva(h-.2,1.35,.024); estouro(h+.02,.10,-.4)
        else: estouro(h,.20,0); estouro(h+.16,.12,-.6); estouro(h+.3,.13,.6)
    sopro(fim-.45,1.1,.10); grave(fim,.27)
    for n in (62,66,69,74,78): poe(fim+.012*(n-62)/4,sino(n,3.2),.085,(n-70)/12,.6)
    for q,pan in ((.35,.8),(.55,.1),(.75,.4),(.95,-.3),(1.35,0),(1.55,.6),(1.9,-.2),(2.2,.2),(2.75,-.6)): estouro(fim+q,.10,pan)
    x=t_(1.7); ir=np.stack([filtro(r.standard_normal(len(x)),'low',5200)*np.exp(-x/.36)*np.clip(x/.012,0,1) for _ in (0,1)]); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
    y=seco+np.stack([fftconvolve(molhado[c],ir[c])[:N] for c in (0,1)]); y=np.stack([filtro(v,'high',38) for v in y])
    y*=np.clip(np.arange(N)/(.01*SR),0,1)*np.clip((N-np.arange(N))/(.7*SR),0,1); y*=.75/np.abs(y).max(); y=np.tanh(1.25*y)/np.tanh(1.25)*.84
    with wave.open(str(saida),'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y.T*32767).astype('<i2').tobytes())
    return y
