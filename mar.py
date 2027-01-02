import base64, gzip, io, sys, time, urllib.parse, urllib.request
import numpy as np
BASES=['https://coastwatch.pfeg.noaa.gov/erddap/griddap/','https://erddap.aoml.noaa.gov/hdb/erddap/griddap/','https://upwell.pfeg.noaa.gov/erddap/griddap/']
def pega(ds,a,z):
    q=f'anom[({a}T12:00:00Z):5:({z}T12:00:00Z)][(0.0)][(-59.875):8:(59.875)][(0.125):8:(359.875)]'
    erro=None
    for b in BASES:
        for k in range(3):
            try:
                with urllib.request.urlopen(urllib.request.Request(b+ds+'.csv0?'+urllib.parse.quote(q,safe='[]():,'),headers={'User-Agent':'world-weather/1.0'}),timeout=150) as r: return r.read().decode()
            except Exception as e: erro=e; print(ds,a,b.split('/')[2],repr(e)[:160],getattr(e,'read',lambda:b'')()[:200],file=sys.stderr); time.sleep(4)
    raise erro
meses=[(2025,12)]+[(2026,m) for m in range(1,13)]; out=[]
for y,m in meses:
    a,z=f'{y}-{m:02}-03',f'{y}-{m:02}-28'; t=None
    for ds in ('ncdcOisst21Agg','ncdcOisst21NrtAgg'):
        for fim in ((z,) if (y,m)!=(2026,12) else (z,f'{y}-{m:02}-18',f'{y}-{m:02}-13')):
            try: t=pega(ds,a,fim); break
            except Exception as e: print('falhou',ds,a,fim,repr(e)[:120],file=sys.stderr)
        if t: break
    g={}
    dias=set()
    for l in t.strip().split('\n'):
        d,_,la,lo,v=l.split(','); dias.add(d[:10])
        if v not in('NaN',''): g.setdefault((float(la),float(lo)),[]).append(float(v))
    las=np.arange(-59.875,60,2); los=np.arange(.125,360,2); M=np.full((len(las),len(los)),-128,np.int8)
    for i,la in enumerate(las):
        for j,lo in enumerate(los):
            x=g.get((round(float(la),3),round(float(lo),3)))
            if x: M[i,j]=int(np.clip(round(np.mean(x)*10),-120,120))
    n34=[np.mean(v) for (la,lo),v in g.items() if abs(la)<=5 and 190<=lo<=240]; n12=[np.mean(v) for (la,lo),v in g.items() if -10<=la<=0 and 270<=lo<=280]
    print(f'INFO {y}-{m:02} {ds} dias {sorted(dias)} forma {M.shape} Nino3.4 {np.mean(n34):.2f} Nino1+2 {np.mean(n12):.2f} max {M.max()/10}',flush=True); out.append(M)
print('MAR:'+base64.b64encode(gzip.compress(np.stack(out).tobytes(),9)).decode())
