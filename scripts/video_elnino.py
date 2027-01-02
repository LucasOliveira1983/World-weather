"""Os dois vídeos sobre o El Niño: o longo (1920 x 1080, 5 minutos, para o YouTube) e o curto (1080 x 1920, 50 segundos, para o Instagram).

uso: python3 scripts/video_elnino.py longo|curto <arquivo.mp4>
     python3 scripts/video_elnino.py longo|curto <pasta> quadros a1 b3+2 c2@.5     só esses momentos, em JPG, para conferir (+ segundos, @ fração da fala)
     python3 scripts/video_elnino.py longo <arquivo.jpg> capa                      a capa do YouTube (1920 x 1080)
     python3 scripts/video_elnino.py longo|curto <pasta> tempos                    o tempo de cada fala e a legenda (.srt)
Texto em elnino_texto.py, desenho em elnino.js, mar em elnino_mar.json (NOAA), trilha em som_elnino.py, fontes em docs/EL_NINO.md.
"""
import asyncio, base64, json, os, random, subprocess, sys, wave
from pathlib import Path
from playwright.async_api import async_playwright
HERE=Path(__file__).resolve().parent; sys.path.insert(0,str(HERE))
import voz
from elnino_texto import CALMA, CURTO, LONGO
from pecas_instagram import FONTS, LOGO, flag
from video_reveillon import VIDEO
FPS=30
def montar(qual):
    t=0; T={}; falas=[]
    for k,p,s in (LONGO if qual=='longo' else CURTO): voz.RITMO=CALMA.get(k,1.0 if qual=='longo' else 1.05); y=voz.falar(s); t+=p; T[k]=[round(t,3),round(t+len(y)/voz.SR,3)]; falas.append((t,y)); t+=len(y)/voz.SR
    dur=round(t+(6.5 if qual=='longo' else 1.6),2); secos=[1]*114+[0]*301; random.Random(7).shuffle(secos)
    return {'tam':[1920,1080] if qual=='longo' else [1080,1920],'T':T,'dur':dur,'mar':json.loads((HERE/'elnino_mar.json').read_text()),'estados':json.loads((HERE/'mapa_estados.json').read_text()),'secos':secos,'img':{'logo':LOGO,**{c:flag(c) for c in ('us','eu','de','fr','gb','ca','jp','br')}}},falas,dur
async def pagina(p,D):
    b=await p.chromium.launch(executable_path=os.environ.get('WW_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']); pg=await b.new_page(); pg.on('pageerror',lambda e:print('erro na página:',e,flush=True))
    await pg.set_content(f'<html lang="pt-BR"><style>{FONTS}</style><body><p style="font:800 20px J">ação</p><p style="font:700 20px J">ação</p>'+''.join(f'<p style="font:{w} 20px R">ação</p>' for w in (400,500,700))+'</body></html>'); await pg.add_script_tag(path=str(HERE/'elnino.js'))
    await pg.evaluate('document.fonts.ready'); await pg.evaluate('d=>inicia(d)',D); return b,pg
async def trecho(p,D,a,z,out):
    b,pg=await pagina(p,D); tmp=out.with_name('tmp-'+out.name); f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-',*VIDEO,str(tmp)],stdin=subprocess.PIPE)
    for n in range(a,z): f.stdin.write(base64.b64decode((await pg.evaluate('t=>quadro(t)',n/FPS)).split(',')[1]))
    f.stdin.close(); await b.close()
    if f.wait()!=0: raise SystemExit('o ffmpeg parou em '+out.name)
    tmp.rename(out)
def srt(D,qual):
    f=lambda t:f'{int(t//3600):02}:{int(t//60%60):02}:{int(t%60):02},{int(t*1000%1000):03}'; troca=[('El Ninho','El Niño'),('uôrld uéder ponto com ponto bê erre','worldweather.com.br'),('uôrld uéder','World Weather'),('mil novecentos e cinquenta','1950'),('mil novecentos e oitenta e três','1983'),('mil novecentos e noventa e oito','1998'),('dois mil e quinze','2015'),('dois mil e vinte e quatro','2024'),('dois mil e vinte e seis','2026'),('duzentas mil','200 mil'),('quatrocentos milímetros','400 milímetros'),('Cento e catorze','114'),('cento e catorze','114'),('vinte por cento','20%'),('dez mil quilômetros','10 mil quilômetros')]; out=[]; n=0
    for k,_,s in (LONGO if qual=='longo' else CURTO):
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
async def main(qual,saida,*q):
    D,falas,dur=montar(qual); saida=Path(saida); print(qual,'duração',dur,flush=True)
    if q and q[0]=='tempos': saida.mkdir(parents=True,exist_ok=True); (saida/f'{qual}.srt').write_text(srt(D,qual),encoding='utf-8'); print(json.dumps(D['T'])); return
    async with async_playwright() as p:
        if q and q[0]=='capa': b,pg=await pagina(p,D); saida.write_bytes(base64.b64decode((await pg.evaluate('capa()')).split(',')[1])); await b.close(); return
        if q:
            saida.mkdir(parents=True,exist_ok=True); b,pg=await pagina(p,D)
            for i,z in enumerate(q[1:]):
                k=z[:2]; i0,i1=D['T'].get(k,(0,0)); t=i0+(float(z[3:])*(i1-i0) if z[2:3]=='@' else float(z[2:] or 0)) if k in D['T'] else float(z); (saida/f'q{i:02}.jpg').write_bytes(base64.b64decode((await pg.evaluate('t=>quadro(t,.9)',t)).split(',')[1]))
            await b.close(); return
        from som_elnino import SR, trilha
        pt=saida.parent/f'_partes-elnino-{qual}'; pt.mkdir(parents=True,exist_ok=True); y=trilha(D['T'],falas,dur,qual)
        with wave.open(str(pt/'som.wav'),'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y.T*32767).astype('<i2').tobytes())
        n=int(os.environ.get('WW_NUCLEOS','2')); m=int(os.environ.get('WW_PARTES','8' if qual=='longo' else '2')); total=round(dur*FPS); c=[round(total*i/m) for i in range(m+1)]; vez=asyncio.Semaphore(n)
        async def faz(i):
            async with vez:
                if not (pt/f'{i}.mp4').exists() or not os.environ.get('WW_CONTINUA'): await trecho(p,D,c[i],c[i+1],pt/f'{i}.mp4'); print('parte',i+1,'de',m,flush=True)
        await asyncio.gather(*(faz(i) for i in range(m)))
    (pt/'lista.txt').write_text(''.join(f"file '{(pt/f'{i}.mp4').resolve()}'\n" for i in range(m)))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',str(pt/'lista.txt'),'-i',str(pt/'som.wav'),'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-15:TP=-1.5:LRA=11:linear=true','-ar','48000','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',str(saida)],check=True); (saida.parent/f'{saida.stem}.srt').write_text(srt(D,qual),encoding='utf-8'); print(saida,flush=True)
if __name__=='__main__':
    if len(sys.argv)<3: sys.exit(__doc__)
    asyncio.run(main(*sys.argv[1:]))
