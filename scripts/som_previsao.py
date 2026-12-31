"""Fundo dos vídeos de previsão: acordes e marimba bem baixos por trás da voz, com um sopro leve a cada troca de lugar. Feito por conta, sem música de terceiros."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly
SR=48000
f=lambda n:440*2**((n-69)/12)
t_=lambda d:np.arange(int(d*SR))/SR
def filtro(x,tipo,hz,o=2): return sosfilt(butter(o,hz,tipo,fs=SR,output='sos'),x)
def fundo(dur,cortes):
    r=np.random.default_rng(4); N=int(dur*SR); seco=np.zeros((2,N)); molhado=np.zeros((2,N))
    def poe(ini,x,g=1,pan=0,rev=.3):
        a=max(0,int(ini*SR)); x=x[:max(0,N-a)]; l,d=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
        for c,k in ((0,l),(1,d)): seco[c,a:a+len(x)]+=x*g*k; molhado[c,a:a+len(x)]+=x*g*k*rev
    # dó, lá menor, fá, sol: 100 batidas por minuto, um acorde a cada 4
    B=.6; AC=[[48,55,60,64,67],[45,52,57,60,64],[41,53,57,60,65],[43,55,59,62,67]]
    for i in range(int(dur/(4*B))+1):
        ini=i*4*B; notas=AC[i%4]; x=t_(4*B+.7); env=np.clip(x/.4,0,1)*np.clip((x[-1]-x)/.7,0,1)
        for k,n in enumerate(notas):
            for lado in (-1,1): w=2*np.pi*f(n)*2**(lado*3/1200)*x+r.uniform(0,6.28); poe(ini,sum(np.sin(h*w)/h**2 for h in range(1,5))*env,.02,lado*.7,.35)
        for k in range(8):
            n=sorted(z+12 for z in notas[1:])[[0,2,1,3,2,3,1,2][k]]; x=t_(.7); poe(ini+k*B/2,(np.sin(2*np.pi*f(n)*x)*np.exp(-x/.2)+.25*np.sin(2*np.pi*f(n)*3.93*x)*np.exp(-x/.045))*np.clip(x/.003,0,1),.085 if k%2==0 else .055,[-.5,.5][k%2],.45)
        for k in range(4): x=t_(.12); poe(ini+(k+.5)*B,filtro(r.standard_normal(len(x)),'high',6500)*np.exp(-x/.022),.016,.25,.1)
    for c in cortes: x=t_(.8); e=np.sin(np.pi*x/.8)**2; b=r.standard_normal(len(x)); poe(c,(filtro(b,'band',[250,900])*(1-x/.8)+filtro(b,'band',[700,2400])*(x/.8))*e,.09,0,.3)
    x=t_(1.3); ir=np.stack([filtro(r.standard_normal(len(x)),'low',5000)*np.exp(-x/.28)*np.clip(x/.01,0,1) for _ in (0,1)]); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
    y=seco+np.stack([fftconvolve(molhado[c],ir[c])[:N] for c in (0,1)]); y=np.stack([filtro(v,'high',60) for v in y]); return y/np.sqrt((y**2).mean())
def misturar(falas,dur,cortes):
    """falas = [(início em segundos, onda mono a 24 kHz)]. A voz manda: o fundo fica 24 dB abaixo dela e baixa mais um pouco enquanto se fala."""
    N=int(dur*SR); voz=np.zeros(N)
    for ini,y in falas: y=resample_poly(y,2,1); a=int(ini*SR); y=y[:max(0,N-a)]; voz[a:a+len(y)]+=y
    voz=filtro(voz,'high',85); fala=np.abs(voz)>.01; rms=np.sqrt((voz[fala]**2).mean()); voz*=.16/rms; voz=np.tanh(voz*1.05)/1.05
    env=np.convolve(fala.astype(float),np.ones(int(.25*SR))/(.25*SR),'same'); env=np.clip(env*3,0,1); g=.016*(1-.35*env)+.010*(1-env)
    y=voz[None]+fundo(dur,cortes)[:,:N]*g[None]; y*=np.clip((N-np.arange(N))/(.8*SR),0,1); return y*min(1,.89/np.abs(y).max())
