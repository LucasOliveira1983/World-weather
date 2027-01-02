"""Trilha dos vídeos sobre o El Niño: muda de clima a cada capítulo, sempre bem baixa por trás da voz, com chuva, mar e vento nas cenas que pedem. Feita por conta, sem música de terceiros."""
import numpy as np
from scipy.signal import fftconvolve, resample_poly
from som_previsao import SR, f, filtro, t_
B=.6  # 100 batidas por minuto, um acorde a cada 4
DO=[[48,55,60,64,67],[45,52,57,60,64],[41,53,57,60,65],[43,55,59,62,67]]; GRAVE=[[45,52,57,60,64],[41,48,57,60,65],[48,55,60,64,67],[43,50,59,62,67]]; MEMORIA=[[41,53,57,60,65],[48,55,60,64,67],[38,50,57,62,65],[46,53,58,62,65]]; AR=[[38,50,57,62,65],[46,53,58,62,65],[41,53,57,60,65],[48,55,60,64,67]]; HIST=[[45,52,57,60,64],[40,52,55,59,64],[41,53,57,60,65],[43,50,55,59,62]]; LUZ=[[41,53,57,60,65],[43,55,59,62,67],[48,55,60,64,67],[45,52,57,60,64]]
# clima: acordes, pad, melodia (marimba), pulso grave, chiado, desenho das notas
CLIMA={'tenso':(GRAVE,1.0,.25,1.0,.5,[0,1,2,1]),'tema':(DO,1.0,1.0,0,1.0,[0,2,1,3,2,3,1,2]),'memoria':(MEMORIA,1.1,.55,0,0,[0,2,3,2]),'explica':(DO,.8,.85,.25,.6,[0,1,2,3,2,1]),'ar':(AR,1.25,.4,.15,.5,[0,2,1,3]),'historia':(HIST,1.15,.22,.55,0,[0,2]),'luz':(LUZ,1.0,.9,0,.9,[0,1,2,3,2,3,1,2]),'brinca':(DO,.7,1.0,.35,.8,[0,2,3,1,0,3,2,1])}
LONGO=[('a1','tenso'),('b1','tema'),('c1','memoria'),('d1','explica'),('f1','ar'),('g0','tema'),('h0','historia'),('i1','tenso'),('j1','luz'),('k1','brinca'),('l1','tema')]; CURTO=[('v1','tenso'),('v2','explica'),('v4','historia'),('v7','tenso'),('v8','luz')]
def trilha(T,falas,dur,qual):
    r=np.random.default_rng(11); N=int(dur*SR); seco=np.zeros((2,N),'float32'); molhado=np.zeros((2,N),'float32')
    def poe(ini,x,g=1,pan=0,rev=.3):
        a=max(0,int(ini*SR)); x=x[:max(0,N-a)].astype('float32'); l,d=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
        for c,k in ((0,l),(1,d)): seco[c,a:a+len(x)]+=x*g*k; molhado[c,a:a+len(x)]+=x*g*k*rev
    cap=LONGO if qual=='longo' else CURTO; ini=[0]+[T[k][0]-.5 for k,_ in cap[1:]]+[dur]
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
    em=lambda k,q:T[k][0]+(T[k][1]-T[k][0])*q; AGUA,MAR,VENTO=[900,7000],[220,2400],[250,1100]
    if qual=='longo':
        som(0,T['a2'][0]-.3,AGUA,.011,sobe=.05); som(T['a4'][0],T['a5'][0],MAR,.010,4.2); golpe(T['a5'][0]-.1,.13); golpe(em('a5',.30),.07)
        som(T['c1'][0]-.4,T['c3'][1],MAR,.016,4.0); som(T['d1'][0],em('e1',.35),VENTO,.016,desce=2.2); som(T['d4'][0]+.5,T['e4'][0],AGUA,.008); som(T['f4'][0],T['f4'][1],VENTO,.014); som(em('f4',.72),T['f4'][1],AGUA,.015); som(T['g1'][0],T['g1'][1],AGUA,.012); som(T['i4'][0]-.2,T['i4'][1],AGUA,.018)
        for k,n in (('g1',67),('g2',69),('g3',71),('g4',72)): toque(T[k][0]-.15,n)
        for k in ('h1','h2','h3','h4'): golpe(T[k][0]-.1,.085)
        golpe(em('i1',.55),.08); golpe(em('i5',.28),.08); toque(em('j2',.18),72); toque(em('j3',.1),69); toque(T['j4'][0]-.1,76)
        for i in range(8): toque(T['k2'][0]+.15+.72*i+.40,[64,64,76,64,64,64,76,64][i],.026)
        for i in range(8): toque(em('k4',.34)+i*.12,60+[0,4,7,12,7,12,16,19][i],.018)
        for c in ('a2','a3','a4','b1','c1','d1','f1','f4','g0','h0','i4','i5','i6','j1','k1','k4','l1'): sopro(T[c][0]-.6)
        sopro(T['l2'][0]-.5)
    else:
        golpe(.02,.14); sopro(.2,.02); som(T['v2'][0],T['v2'][1],MAR,.010,4.0); som(T['v3'][0],T['v3'][1],VENTO,.016); som(T['v6'][0]-.2,T['v6'][1],AGUA,.020)
        for k in ('v4','v5','v6','v7'): golpe(T[k][0]-.1,.085)
        for i in range(8): toque(em('v9',.36)+i*.12,60+[0,4,7,12,7,12,16,19][i],.020)
        for c in ('v2','v3','v4','v5','v6','v7','v8','v9'): sopro(T[c][0]-.5)
    fim*=np.clip((N-np.arange(N))/(1.6*SR),0,1).astype('float32')[None]; return fim*min(1,.89/np.abs(fim).max())
