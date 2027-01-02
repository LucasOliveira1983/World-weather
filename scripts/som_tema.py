"""Trilha dos vídeos de tema: muda de clima a cada capítulo, sempre bem baixa por trás da voz. Feita por conta, sem música de terceiros. Veio de som_elnino.py.
trilha(T, falas, dur, capitulos, efeitos): capitulos é [(fala, clima)], e efeitos(s) recebe os sons: s.som, s.golpe, s.toque, s.sopro, s.estalo e s.trovao."""
from types import SimpleNamespace
import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import fftconvolve, resample_poly
from som_previsao import SR, f, filtro, t_
B=.6  # 100 batidas por minuto, um acorde a cada 4
TETO=.80  # pico máximo antes do ajuste final de volume
DO=[[48,55,60,64,67],[45,52,57,60,64],[41,53,57,60,65],[43,55,59,62,67]]; GRAVE=[[45,52,57,60,64],[41,48,57,60,65],[48,55,60,64,67],[43,50,59,62,67]]; MEMORIA=[[41,53,57,60,65],[48,55,60,64,67],[38,50,57,62,65],[46,53,58,62,65]]; AR=[[38,50,57,62,65],[46,53,58,62,65],[41,53,57,60,65],[48,55,60,64,67]]; HIST=[[45,52,57,60,64],[40,52,55,59,64],[41,53,57,60,65],[43,50,55,59,62]]; LUZ=[[41,53,57,60,65],[43,55,59,62,67],[48,55,60,64,67],[45,52,57,60,64]]
# clima: acordes, pad, melodia (marimba), pulso grave, chiado, desenho das notas
CLIMA={'tenso':(GRAVE,1.0,.25,1.0,.5,[0,1,2,1]),'tema':(DO,1.0,1.0,0,1.0,[0,2,1,3,2,3,1,2]),'memoria':(MEMORIA,1.1,.55,0,0,[0,2,3,2]),'explica':(DO,.8,.85,.25,.6,[0,1,2,3,2,1]),'ar':(AR,1.25,.4,.15,.5,[0,2,1,3]),'historia':(HIST,1.15,.22,.55,0,[0,2]),'luz':(LUZ,1.0,.9,0,.9,[0,1,2,3,2,3,1,2]),'brinca':(DO,.7,1.0,.35,.8,[0,2,3,1,0,3,2,1])}
def trilha(T,falas,dur,capitulos,efeitos):
    r=np.random.default_rng(11); N=int(dur*SR); seco=np.zeros((2,N),'float32'); molhado=np.zeros((2,N),'float32')
    def poe(ini,x,g=1,pan=0,rev=.3):
        a=max(0,int(ini*SR)); x=x[:max(0,N-a)].astype('float32'); l,d=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
        for c,k in ((0,l),(1,d)): seco[c,a:a+len(x)]+=x*g*k; molhado[c,a:a+len(x)]+=x*g*k*rev
    cap=capitulos; ini=[0]+[T[k][0]-.5 for k,_ in cap[1:]]+[dur]
    for q,(_,nome) in enumerate(cap):
        AC,pad,mel,pulso,chia,des=CLIMA[nome]; a0,z0=ini[q],ini[q+1]; i=0
        while a0+i*4*B<z0-.2:
            a=a0+i*4*B; L=min(4*B,z0-a); notas=AC[i%4]; x=t_(L+.8); env=np.clip(x/.45,0,1)*np.clip((x[-1]-x)/.8,0,1)
            for n in notas:
                for lado in (-1,1): w=2*np.pi*f(n)*2**(lado*3/1200)*x+r.uniform(0,6.28); poe(a,sum(np.sin(h*w)/h**2 for h in range(1,5))*env,.02*pad,lado*.7,.35)
            ag=sorted(z+12 for z in notas[1:]); passos=8 if len(des)%4==0 and len(des)>4 or len(des)==6 else 8 if nome!='historia' else 4
            for k in range(passos):
                d=4*B/passos*k
                if d>=L-.05 or not mel: break
                n=ag[des[(k+(i%2)*(len(des)==6)*2)%len(des)]]; x=t_(.9 if nome in('memoria','historia') else .7); cai=.34 if nome in('memoria','historia') else .2
                poe(a+d,(np.sin(2*np.pi*f(n)*x)*np.exp(-x/cai)+.25*np.sin(2*np.pi*f(n)*(4.0 if nome=='memoria' else 3.93)*x)*np.exp(-x/.05))*np.clip(x/.003,0,1),(.085 if k%2==0 else .055)*mel,[-.5,.5][k%2],.5)
            for k in range(4):
                d=k*B
                if d>=L-.05: break
                if pulso: x=t_(.5); poe(a+d,np.sin(2*np.pi*(f(notas[0]-12 if notas[0]>43 else notas[0])*x+18*np.exp(-x/.03)*.03))*np.exp(-x/.16)*np.clip(x/.004,0,1),.15*pulso*(1 if k%2==0 else .55),0,.1)
                if chia: x=t_(.12); poe(a+d+B/2,filtro(r.standard_normal(len(x)),'high',6500)*np.exp(-x/.022),.016*chia,.25,.1)
            i+=1
    x=t_(1.5); ir=np.stack([filtro(r.standard_normal(len(x)),'low',5000)*np.exp(-x/.32)*np.clip(x/.01,0,1) for _ in (0,1)]); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
    y=seco+np.stack([fftconvolve(molhado[c],ir[c].astype('float32'))[:N] for c in (0,1)]); del molhado,seco; y=np.stack([filtro(v,'high',55) for v in y]).astype('float32'); y/=np.sqrt((y**2).mean())
    voz=np.zeros(N,'float32')
    for a,v in falas: v=resample_poly(v,2,1); a=int(a*SR); v=v[:max(0,N-a)]; voz[a:a+len(v)]+=v
    voz=filtro(voz,'high',85); fala=np.abs(voz)>.01; voz*=.16/np.sqrt((voz[fala]**2).mean()); voz=np.tanh(voz*1.05)/1.05
    ac=np.concatenate([[0],np.cumsum(fala.astype('float32'),dtype='float64')]); J=int(.25*SR); idx=np.arange(N); env=(ac[np.minimum(N,idx+J//2)]-ac[np.maximum(0,idx-J//2)])/J; env=np.clip(env*3,0,1).astype('float32')
    fim=voz[None].astype('float32')+y*(.016*(1-.35*env)+.010*(1-env))[None]; del y
    def som(a,z,banda,g,onda=0,sobe=.5,desce=.8):
        i,j=max(0,int((a-sobe)*SR)),min(N,int((z+desce)*SR)); n=j-i
        if n<=0: return
        q=i/SR+np.arange(n)/SR; e=np.clip((q-a+sobe)/sobe,0,1)*np.clip((z+desce-q)/desce,0,1)*g*((.3+.7*np.sin(np.pi*((q%onda)/onda))**2) if onda else 1)
        for c in (0,1): fim[c,i:j]+=(filtro(r.standard_normal(n),'band',banda)*e).astype('float32')
    def golpe(a,g=.10): x=t_(1.6); v=np.sin(2*np.pi*(46*x+6*(1-np.exp(-x/.05))))*np.exp(-x/.42)*np.clip(x/.004,0,1)*g; i=max(0,int(a*SR)); v=v[:max(0,N-i)]; fim[:,i:i+len(v)]+=v.astype('float32')[None]
    def toque(a,n,g=.030): x=t_(.9); v=(np.sin(2*np.pi*f(n)*x)*np.exp(-x/.25)+.22*np.sin(2*np.pi*f(n)*3.93*x)*np.exp(-x/.05))*np.clip(x/.003,0,1)*g; i=max(0,int(a*SR)); v=v[:max(0,N-i)]; fim[:,i:i+len(v)]+=v.astype('float32')[None]
    def sopro(c,g=.030):
        x=t_(.8); e=np.sin(np.pi*x/.8)**2; b=r.standard_normal(len(x)); v=(filtro(b,'band',[250,900])*(1-x/.8)+filtro(b,'band',[700,2400])*(x/.8))*e*g; i=max(0,int(c*SR)); v=v[:max(0,N-i)]; fim[:,i:i+len(v)]+=v.astype('float32')[None]
    def soma(a,v):
        i=max(0,int(a*SR)); v=v[:max(0,N-i)]; fim[:,i:i+len(v)]+=v.astype('float32')[None]
    def estalo(a,g=.03): x=t_(.16); soma(a,(filtro(r.standard_normal(len(x)),'band',[1800,9000])*np.exp(-x/.018)+.4*filtro(r.standard_normal(len(x)),'band',[500,1800])*np.exp(-x/.05))*np.clip(x/.0015,0,1)*g)
    def trovao(a,g=.12,perto=.5):
        """perto 1: estouro seco e grave; perto 0: só o rolar, longe."""
        x=t_(4.6); b=filtro(r.standard_normal(len(x)),'low',140+620*perto); e=np.zeros(len(x))
        for o,amp,tau in [(0.,1.,.34)]+[(float(r.uniform(.12,2.3)),float(r.uniform(.25,.8)),float(r.uniform(.18,.6))) for _ in range(7)]: e+=amp*np.where(x>=o,np.exp(-np.clip(x-o,0,None)/tau)*np.clip((x-o)/(.012+.05*(1-perto)),0,1),0)
        v=b/np.sqrt((b**2).mean())*e*g*np.clip((4.6-x)/1.2,0,1); soma(a,v)
        if perto>.55: estalo(a,g*.55*perto)
    efeitos(SimpleNamespace(som=som,golpe=golpe,toque=toque,sopro=sopro,estalo=estalo,trovao=trovao))
    fim*=np.clip((N-np.arange(N))/(1.6*SR),0,1).astype('float32')[None]
    # limitador: só os picos (trovão) descem, a voz fica no mesmo volume
    J=int(.014*SR); g=np.minimum(1,TETO/np.maximum(maximum_filter1d(np.abs(fim).max(0),J),1e-6)); g=uniform_filter1d(g,J); return fim*g[None].astype('float32')
