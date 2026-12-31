"""Vídeo institucional: o que é o World Weather Brasil (1080 x 1920, cerca de 50 segundos, com narração), para Shorts, Reels e Status.

uso: python3 scripts/video_institucional.py <video da regiao.mp4> <pasta das capas> <arquivo.mp4>
     python3 scripts/video_institucional.py <video da regiao.mp4> <pasta das capas> <pasta> quadros 0 3.5 9     só esses segundos, em JPG, para conferir

O vídeo da região (o do Sudeste) e as cinco capas (previsao-norte*.jpg etc.) são os do dia: https://www.worldweather.com.br/videos.
O texto está em TEXTO; o desenho em scripts/video_institucional.js; o som em scripts/som_institucional.py. Os números dos exemplos são
reais (node scripts/numeros.mjs placar 2027-01-01 "Brasília;Belo Horizonte;Rio de Janeiro"), na ordem EUA, Europa, Alemanha, França, Reino Unido, Canadá, Japão, Brasil.
"""
import asyncio, base64, json, os, subprocess, sys, tempfile, wave
from pathlib import Path
from playwright.async_api import async_playwright
HERE=Path(__file__).resolve().parent; sys.path.insert(0,str(HERE))
import voz; voz.RITMO=1.05
from arte_reveillon import FONTS, W as WEB, logo
from video_reveillon import VIDEO
FPS=30; WW='uôrld uéder'
# (chave, pausa antes, frase)
TEXTO=[('g1',.3,'Vai chover amanhã?'),('g2',.25,'Um aplicativo diz que sim.'),('g3',.12,'Outro diz que não.'),('g4',.32,'Em quem acreditar?'),
('m1',.5,'A previsão do tempo é calculada por institutos do mundo todo.'),('m2',.2,'E eles nem sempre concordam.'),
('o1',.45,f'O {WW} é o site que coloca oito deles lado a lado.'),('o2',.3,'Estados Unidos, Europa, Alemanha, França, Reino Unido, Canadá, Japão e Brasil.'),
('p1',.35,'Em segundos, você vê o que é mais provável, e o quanto eles concordam.'),
('c1',.6,'Todos concordam?'),('c2',.12,'Pode marcar o churrasco!'),('c3',.45,'Não concordam?'),('c4',.15,'Melhor ter um plano bê.'),
('v1',.6,f'E no canal {WW} Brasil, você assiste à previsão do dia em vídeo.'),('v2',.12,'Toda manhã, para as cinco regiões do país.'),
('f1',.55,'É de graça, sem anúncio, e vale para qualquer cidade do mundo.'),('f2',.3,f'Acesse {WW} ponto com ponto bê erre.')]
N={'brasilia':[28,29,31,31,29,30,28,30],'bh':[32,33,33,34,32,32,32,33],'rio':[35,33,35,28,34,35,29,36]}
PAISES=[.03,.9,1.4,1.93,2.5,3.15,3.58,4.1]  # quando cada país é dito, dentro da frase o2 (medido na onda)
url=lambda p,m: f'data:{m};base64,'+base64.b64encode(Path(p).read_bytes()).decode()
def montar(regiao,capas):
    t=0; T={}; falas=[]
    for k,pausa,s in TEXTO: y=voz.falar(s); t+=pausa; T[k]=[round(t,3),round(t+len(y)/voz.SR,3)]; falas.append((t,y)); t+=len(y)/voz.SR
    dur=round(t+2.6,2); tmp=tempfile.mkdtemp(); subprocess.run(['ffmpeg','-y','-loglevel','error','-ss','14.6','-t','4.6','-i',str(regiao),'-vf','scale=460:-2','-q:v','3',f'{tmp}/%03d.jpg'],check=True)
    cap=[next(Path(capas).glob(f'previsao-{r}*.jpg')) for r in ('norte','nordeste','centro-oeste','sudeste','sul')]
    D={'T':T,'fim':dur,'n':N,'logo':'data:image/svg+xml;base64,'+logo,'flags':[url(f'{WEB}public/flags/{f}.svg','image/svg+xml') for f in ('us','eu','de','fr','gb','ca','jp','br')],'clip':[url(p,'image/jpeg') for p in sorted(Path(tmp).glob('*.jpg'))],'capas':[url(p,'image/jpeg') for p in cap]}
    return D,falas,dur
async def pagina(p,D):
    b=await p.chromium.launch(executable_path=os.environ.get('WW_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']); pg=await b.new_page(); pg.on('pageerror',lambda e:print('erro na página:',e,flush=True))
    await pg.set_content(f'<html lang="pt-BR"><style>{FONTS}</style><body><p style="font-family:J">.</p><p style="font-family:R">.</p></body></html>'); await pg.add_script_tag(path=str(HERE/'video_institucional.js'))
    await pg.evaluate('([d,e,m])=>inicia(d,e,m)',[D,json.loads((HERE/'mapa_estados.json').read_text()),(HERE/'mapa_pontos_fino.txt').read_text()]); return b,pg
async def trecho(p,D,a,z,out):
    b,pg=await pagina(p,D); tmp=out.with_name('tmp-'+out.name); f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-',*VIDEO,str(tmp)],stdin=subprocess.PIPE)
    for n in range(a,z): f.stdin.write(base64.b64decode((await pg.evaluate('t=>quadro(t)',n/FPS)).split(',')[1]))
    f.stdin.close(); await b.close()
    if f.wait()!=0: raise SystemExit('o ffmpeg parou em '+out.name)
    tmp.rename(out)
async def main(regiao,capas,saida,*q):
    D,falas,dur=montar(regiao,capas); saida=Path(saida); print('duração',dur,json.dumps(D['T']),flush=True)
    async with async_playwright() as p:
        if q:
            saida.mkdir(parents=True,exist_ok=True); b,pg=await pagina(p,D)
            for x in q[1:]:
                t=D['T'][x[:2]][0]+float(x[2:] or 0) if x[:2] in D['T'] else dur+float(x) if x.startswith('-') else float(x); (saida/f'q-{t:06.2f}.jpg').write_bytes(base64.b64decode((await pg.evaluate('t=>quadro(t,.92)',t)).split(',')[1]))
            await b.close(); return
        from som_institucional import som
        from som_previsao import SR
        pt=saida.parent/'_partes-institucional'; pt.mkdir(parents=True,exist_ok=True); y=som(falas,dur,D['T'],PAISES)
        with wave.open(str(pt/'som.wav'),'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y.T*32767).astype('<i2').tobytes())
        n=int(os.environ.get('WW_NUCLEOS','2')); total=round(dur*FPS); c=[round(total*i/n) for i in range(n+1)]; await asyncio.gather(*(trecho(p,D,c[i],c[i+1],pt/f'{i}.mp4') for i in range(n)))
    (pt/'lista.txt').write_text(''.join(f"file '{(pt/f'{i}.mp4').resolve()}'\n" for i in range(n)))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',str(pt/'lista.txt'),'-i',str(pt/'som.wav'),'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-15:TP=-1.5:LRA=11:linear=true','-ar','48000','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',str(saida)],check=True); print(saida)
if __name__=='__main__':
    if len(sys.argv)<4: sys.exit(__doc__)
    asyncio.run(main(*sys.argv[1:]))
