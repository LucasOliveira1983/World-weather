"""A previsão do dia em vídeo, um por região do Brasil, com mapa e narração (1080 x 1920, para Shorts, Reels e Status).

uso: python3 scripts/video_regioes.py <numeros.json> <pasta> [regiao ...]              os vídeos: previsao-sul.mp4 etc., cada um com a capa (.jpg) e a duração (.json)
     python3 scripts/video_regioes.py <numeros.json> <pasta> <regiao> quadros 0 3.5 9  só esses segundos, em JPG, para conferir

<numeros.json> é a saída de: node scripts/numeros.mjs regioes
O texto está em scripts/roteiro.py, a voz em scripts/voz.py, o desenho em scripts/video_regioes.js e as cidades em scripts/regioes.json.
Precisa de: npm ci em apps/web (fontes), pip install playwright numpy scipy soundfile kokoro-onnx, ffmpeg e um Chrome (WW_CHROME).
"""
import asyncio, base64, datetime as dt, json, os, subprocess, sys, wave
from pathlib import Path
import numpy as np
from playwright.async_api import async_playwright
HERE=Path(__file__).resolve().parent; sys.path.insert(0,str(HERE))
from arte_reveillon import FONTS, logo
from roteiro import data_longa, desde_agora, manchete, no_dia, partes, quando, roteiro
from video_reveillon import VIDEO
FPS=30; CURTO={'Cachoeiro de Itapemirim':'Cachoeiro','Campos dos Goytacazes':'Campos','Governador Valadares':'Gov. Valadares','Vitória da Conquista':'V. da Conquista','Barra do Garças':'B. do Garças','Presidente Prudente':'Pres. Prudente','Juazeiro do Norte':'Juazeiro','Laranjal do Jari':'Laranjal','Cruzeiro do Sul':'Cruzeiro do Sul'}
ROT={'dawn':'madrug.','morning':'manhã','afternoon':'tarde','evening':'noite'}
def frase(ps):
    """O que a linha da cidade diz sobre a chuva, com as mesmas palavras do site."""
    q=lambda *a:[p['key'] for p in ps if p['a'] in a]
    if q('likely','heavy'): return ('Pode chover forte ' if q('heavy') else 'Chuva provável ')+quando(q('heavy') or q('likely'),ps),'likely'
    if q('maybe'): return 'Pode chover '+quando(q('maybe'),ps,True),'maybe'
    return ('Pouca chance de chuva','slim') if q('slim') else ('Sem chuva','dry')
def ceu_do_dia(ps):
    """O desenho da etiqueta no mapa: a chuva do dia manda; sem chuva, o céu que mais aparece de dia."""
    v=[p['sky'] for p in ps]; pior=next((k for k in ('snow','rain','showers') if k in v),None); dia=[p['sky'] for p in ps if p['key'] in('morning','afternoon')] or v
    return pior or max(reversed(dia),key=dia.count)
def montar(r,date,when):
    from voz import SR, falar
    desde=desde_agora(when,date); vesp=date.endswith('12-31'); segs=[]; falas=[]; t=0.0
    for x in roteiro(r,date,desde,vesp):
        y=falar(x['texto']); a={'abertura':.1,'panorama':.45,'estado':.4,'fecho':.45}[x['tipo']]; d=a+len(y)/SR+{'abertura':.2,'fecho':1.6}.get(x['tipo'],.35); falas.append((t+a,y)); s={k:v for k,v in x.items() if k not in('texto','siga')}
        if x.get('siga'): y2=falar(x['siga']); ts=t+a+len(y)/SR+.3; falas.append((ts,y2)); d+=.3+len(y2)/SR; s['tsiga']=round(ts,3)
        segs.append({**s,'t0':round(t,3),'t1':round(t+d,3)}); t+=d
    st=[]
    for s in r['states']:
        cs=[]
        for c in s['cities']:
            ps=partes(c,desde); f,cor=frase(ps); cs.append({'name':c['name'],'short':CURTO.get(c['name'],c['name']),'lat':c['lat'],'lon':c['lon'],'max':c['max'],'min':c['min'],'frase':f,'cor':cor,'sky':ceu_do_dia(ps),'noite':all(p['key'] in('evening','dawn') for p in ps),'parts':[{'sky':p['sky'],'rot':ROT[p['key']],'noite':p['key'] in('evening','dawn')} for p in ps]})
        st.append({'uf':s['uf'],'name':s['name'],'cities':cs})
    todas=[c for s in r['states'] for c in s['cities']]; q=max(todas,key=lambda c:c['max']); f=min(todas,key=lambda c:c['min'])
    for x in segs:
        if x['tipo']=='panorama': x|={'manchete':manchete(r,desde),'quente':{'name':q['name'],'v':q['max']},'frio':{'name':f['name'],'v':f['min']}}
        if x['tipo']=='estado': cs=next(s for s in st if s['uf']==x['uf'])['cities']; x['chove']=sum(c['cor']=='likely' for c in cs)*2>len(cs)
    dl=data_longa(date); d=dt.date.fromisoformat(date); hoje=no_dia(when,date)
    return {'name':r['name'],'curto':r['name'].replace('Região ',''),'data':dl[0].upper()+dl[1:],'rotulo':'Previsão de hoje' if hoje else 'Previsão do tempo','rotuloCurto':('Previsão de hoje · ' if hoje else 'Previsão para ')+f"{'1º' if d.day==1 else d.day}/{d.month}",'when':when.replace(' às ',', '),'states':st,'segs':segs,'logo':'data:image/svg+xml;base64,'+logo,'chamada':['Vai chover','na virada?'] if vesp else ['E na sua','cidade?'],'site':'worldweather.com.br'+('/reveillon' if vesp else '')},falas,round(t,3)
async def pagina(p,D):
    b=await p.chromium.launch(executable_path=os.environ.get('WW_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']); pg=await b.new_page()
    await pg.set_content(f'<html lang="pt-BR"><style>{FONTS}</style><body><p style="font-family:J">.</p><p style="font-family:R">.</p></body></html>'); await pg.add_script_tag(path=str(HERE/'video_regioes.js'))
    await pg.evaluate('([d,m])=>inicia(d,m)',[D,json.loads((HERE/'mapa_estados.json').read_text())]); return b,pg
async def trecho(p,D,a,z,out):
    b,pg=await pagina(p,D); tmp=out.with_name('tmp-'+out.name); f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-',*VIDEO,str(tmp)],stdin=subprocess.PIPE)
    for n in range(a,z): f.stdin.write(base64.b64decode((await pg.evaluate('t=>quadro(t)',n/FPS)).split(',')[1]))
    f.stdin.close(); await b.close()
    if f.wait()!=0: raise SystemExit('o ffmpeg parou em '+out.name)
    tmp.rename(out)
async def video(r,date,when,pasta,nucleos=2):
    from som_previsao import SR, misturar
    D,falas,dur=montar(r,date,when); total=round(dur*FPS); pt=pasta/f"_partes-{r['id']}"; pt.mkdir(parents=True,exist_ok=True)
    y=misturar(falas,dur,[s['t0']-.1 for s in D['segs'][1:]])
    with wave.open(str(pt/'som.wav'),'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y.T*32767).astype('<i2').tobytes())
    async with async_playwright() as p:
        cortes=[round(total*i/nucleos) for i in range(nucleos+1)]; await asyncio.gather(*(trecho(p,D,cortes[i],cortes[i+1],pt/f'{i}.mp4') for i in range(nucleos)))
    (pt/'lista.txt').write_text(''.join(f"file '{(pt/f'{i}.mp4').resolve()}'\n" for i in range(nucleos))); saida=pasta/f"previsao-{r['id']}.mp4"
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',str(pt/'lista.txt'),'-i',str(pt/'som.wav'),'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-15:TP=-1.5:LRA=11:linear=true','-ar','48000','-c:a','aac','-b:a','160k','-shortest','-movflags','+faststart',str(saida)],check=True); print(saida,f'{dur:.1f} s',flush=True)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-ss','1','-i',str(saida),'-frames:v','1','-vf','scale=360:-2','-q:v','4',str(saida.with_suffix('.jpg'))],check=True); saida.with_suffix('.json').write_text(json.dumps({'seconds':round(dur)}))
async def main(a):
    d=json.load(open(a[0],encoding='utf-8')); pasta=Path(a[1]); pasta.mkdir(parents=True,exist_ok=True); ids=a[2:]
    if 'quadros' in ids:
        r=next(r for r in d['regions'] if r['id']==ids[0]); D,_,dur=montar(r,d['date'],d['when']); print(r['id'],dur,[(s['tipo'],s.get('uf',''),s['t0']) for s in D['segs']])
        async with async_playwright() as p:
            b,pg=await pagina(p,D)
            for t in ids[2:]:
                x=dur+float(t) if t.startswith('-') else next(s['t0'] for s in D['segs'] if s.get('uf')==t[:2])+float(t[2:] or 3) if t[:2].isalpha() else float(t); (pasta/f"{r['id']}-{x:06.2f}.jpg").write_bytes(base64.b64decode((await pg.evaluate('t=>quadro(t,.92)',x)).split(',')[1]))
            await b.close(); return
    for r in d['regions']:
        if not ids or r['id'] in ids: await video(r,d['date'],d['when'],pasta,int(os.environ.get('WW_NUCLEOS','2')))
if __name__=='__main__':
    if len(sys.argv)<3: sys.exit(__doc__)
    asyncio.run(main(sys.argv[1:]))
