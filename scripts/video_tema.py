"""Um tema por dia, em dois vídeos: o longo (1920 x 1080, para o YouTube) e o curto (1080 x 1920, para o Instagram). Um convida para o outro.

uso: python3 scripts/video_tema.py <tema> longo|curto <arquivo.mp4>
     python3 scripts/video_tema.py <tema> longo|curto <pasta> quadros a1 b3+2 c2@.5     só esses momentos, em JPG, para conferir (+ segundos, @ fração da fala)
     python3 scripts/video_tema.py <tema> longo <arquivo.jpg> capa                      a capa do YouTube (1920 x 1080)
     python3 scripts/video_tema.py <tema> longo|curto <pasta> tempos                    o tempo de cada fala e a legenda (.srt)
Cada tema tem dois arquivos em scripts/temas: <tema>.py (texto, trilha e efeitos) e <tema>.js (desenho); as fontes ficam em docs/temas/<TEMA>.md.
O que é comum está em temas/base.js e som_tema.py. O primeiro da série, El Niño, é anterior e usa video_elnino.py.
"""
import asyncio, base64, importlib.util, json, os, subprocess, sys, wave
from pathlib import Path
from playwright.async_api import async_playwright
HERE=Path(__file__).resolve().parent; sys.path.insert(0,str(HERE))
import voz
from pecas_instagram import FONTS, LOGO, flag
from video_reveillon import VIDEO
FPS=30
def tema(nome):
    e=importlib.util.spec_from_file_location('tema_'+nome,HERE/'temas'/f'{nome}.py'); m=importlib.util.module_from_spec(e); e.loader.exec_module(m); m.nome=nome; return m
def montar(m,qual):
    t=0; T={}; falas=[]; ritmo=getattr(m,'RITMO',{'longo':1.0,'curto':1.05})[qual]
    for k,p,s in (m.LONGO if qual=='longo' else m.CURTO): voz.RITMO=getattr(m,'CALMA',{}).get(k,ritmo); y=voz.falar(s); t+=p; T[k]=[round(t,3),round(t+len(y)/voz.SR,3)]; falas.append((t,y)); t+=len(y)/voz.SR
    dur=round(t+(getattr(m,'FIM',6.0) if qual=='longo' else 1.8),2)
    return {'tam':[1920,1080] if qual=='longo' else [1080,1920],'T':T,'dur':dur,'estados':json.loads((HERE/'mapa_estados.json').read_text()),'extra':getattr(m,'EXTRA',{}),'img':{'logo':LOGO,**{c:flag(c) for c in ('us','eu','de','fr','gb','ca','jp','br')}}},falas,dur
async def pagina(p,D,m):
    b=await p.chromium.launch(executable_path=os.environ.get('WW_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']); pg=await b.new_page(); pg.on('pageerror',lambda e:print('erro na página:',e,flush=True))
    await pg.set_content(f'<html lang="pt-BR"><style>{FONTS}</style><body><p style="font:800 20px J">ação</p><p style="font:700 20px J">ação</p>'+''.join(f'<p style="font:{w} 20px R">ação</p>' for w in (400,500,700))+'</body></html>'); await pg.add_script_tag(content=(HERE/'temas'/'base.js').read_text()+'\n'+(HERE/'temas'/f'{m.nome}.js').read_text())
    await pg.evaluate('document.fonts.ready'); await pg.evaluate('d=>inicia(d)',D); return b,pg
async def trecho(p,D,m,a,z,out):
    b,pg=await pagina(p,D,m); tmp=out.with_name('tmp-'+out.name); f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-',*VIDEO,str(tmp)],stdin=subprocess.PIPE)
    for n in range(a,z): f.stdin.write(base64.b64decode((await pg.evaluate('t=>quadro(t)',n/FPS)).split(',')[1]))
    f.stdin.close(); await b.close()
    if f.wait()!=0: raise SystemExit('o ffmpeg parou em '+out.name)
    tmp.rename(out)
def srt(D,m,qual):
    f=lambda t:f'{int(t//3600):02}:{int(t//60%60):02}:{int(t%60):02},{int(t*1000%1000):03}'; troca=[('uôrld uéder ponto com ponto bê erre','worldweather.com.br'),('uôrld uéder','World Weather'),('El Ninho','El Niño'),*getattr(m,'TROCA',[])]; out=[]; n=0
    for k,_,s in (m.LONGO if qual=='longo' else m.CURTO):
        for a,b in troca: s=s.replace(a,b)
        ps=s.split(' '); blocos=[]; l=''
        for w in ps:
            if l and len(l)+1+len(w)>78: blocos.append(l); l=w
            else: l=(l+' '+w).strip()
            if l and l[-1] in '.?!' and len(l)>34: blocos.append(l); l=''
        if l: blocos.append(l)
        i,f1=D['T'][k]; tot=sum(map(len,blocos)); c=0
        for bl in blocos: n+=1; a=i+(f1-i)*c/tot; c+=len(bl); out.append(f'{n}\n{f(a)} --> {f(i+(f1-i)*c/tot)}\n{bl}\n')
    return '\n'.join(out)
async def main(nome,qual,saida,*q):
    m=tema(nome); D,falas,dur=montar(m,qual); saida=Path(saida); print(qual,'duração',dur,flush=True)
    if q and q[0]=='tempos': saida.mkdir(parents=True,exist_ok=True); (saida/f'{qual}.srt').write_text(srt(D,m,qual),encoding='utf-8'); print(json.dumps(D['T'])); return
    async with async_playwright() as p:
        if q and q[0]=='capa': b,pg=await pagina(p,D,m); saida.write_bytes(base64.b64decode((await pg.evaluate('quadroCapa()')).split(',')[1])); await b.close(); return
        if q:
            saida.mkdir(parents=True,exist_ok=True); b,pg=await pagina(p,D,m)
            for i,z in enumerate(q[1:]):
                k=z[:2]; i0,i1=D['T'].get(k,(0,0)); t=i0+(float(z[3:])*(i1-i0) if z[2:3]=='@' else float(z[2:] or 0)) if k in D['T'] else float(z); (saida/f'q{i:02}.jpg').write_bytes(base64.b64decode((await pg.evaluate('t=>quadro(t,.9)',t)).split(',')[1]))
            await b.close(); return
        from som_tema import SR, trilha
        pt=saida.parent/f'_partes-{nome}-{qual}'; pt.mkdir(parents=True,exist_ok=True); y=trilha(D['T'],falas,dur,m.TRILHA[qual],lambda s:m.efeitos(s,D['T'],qual,dur))
        with wave.open(str(pt/'som.wav'),'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y.T*32767).astype('<i2').tobytes())
        n=int(os.environ.get('WW_NUCLEOS','2')); np_=int(os.environ.get('WW_PARTES','8' if qual=='longo' else '2')); total=round(dur*FPS); c=[round(total*i/np_) for i in range(np_+1)]; vez=asyncio.Semaphore(n)
        async def faz(i):
            async with vez:
                if not (pt/f'{i}.mp4').exists() or not os.environ.get('WW_CONTINUA'): await trecho(p,D,m,c[i],c[i+1],pt/f'{i}.mp4'); print('parte',i+1,'de',np_,flush=True)
        await asyncio.gather(*(faz(i) for i in range(np_)))
    (pt/'lista.txt').write_text(''.join(f"file '{(pt/f'{i}.mp4').resolve()}'\n" for i in range(np_)))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',str(pt/'lista.txt'),'-i',str(pt/'som.wav'),'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-15:TP=-1.5:LRA=11:linear=true','-ar','48000','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',str(saida)],check=True); (saida.parent/f'{saida.stem}.srt').write_text(srt(D,m,qual),encoding='utf-8'); print(saida,flush=True)
if __name__=='__main__':
    if len(sys.argv)<4: sys.exit(__doc__)
    asyncio.run(main(*sys.argv[1:]))
