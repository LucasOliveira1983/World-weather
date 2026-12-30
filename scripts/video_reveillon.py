"""Vídeo do Réveillon pelo mundo, em pé (1080 x 1920, 30 quadros por segundo), para Reels, Stories, Status do WhatsApp e Shorts.

uso: python3 scripts/video_reveillon.py scripts/arte_reveillon.json <arquivo.mp4>
     python3 scripts/video_reveillon.py scripts/arte_reveillon.json <pasta> 0 3.4 9.6      só os quadros desses segundos, em PNG, para conferir

Os números são os do grupo "mundo" do arquivo das artes (veja scripts/arte_reveillon.py). O desenho está em scripts/video_reveillon.js.
O que importa fica fora das áreas que os botões e a legenda do Reels cobrem: do topo até 230, de 1500 para baixo, e a coluna da direita.
Precisa de: npm ci em apps/web (fontes), pip install playwright numpy scipy, ffmpeg e um Chrome (WW_CHROME aponta para outro caminho).
"""
import asyncio, base64, json, os, subprocess, sys
from pathlib import Path
from playwright.async_api import async_playwright
sys.path.insert(0,str(Path(__file__).resolve().parent))
from arte_reveillon import FONTS, logo
HERE=Path(__file__).resolve().parent; FPS=30
LUGAR={'Sydney':(151.21,-33.87),'Tóquio':(139.69,35.69),'Dubai':(55.27,25.2),'Cidade do Cabo':(18.42,-33.92),'Paris':(2.35,48.86),'Londres':(-.13,51.51),'Rio de Janeiro':(-43.2,-22.91),'Nova York':(-74.0,40.71),'Los Angeles':(-118.24,34.05)}
FORA={'Londres'}  # fica ao lado de Paris: no vídeo, o mapa quase não andaria
PREP={'Cidade do Cabo':'na','Rio de Janeiro':'no'}
def dados(fonte):
    d=next(x for x in json.load(open(fonte,encoding='utf-8')) if x['id']=='mundo'); cid=[]
    for r in d['rows']:
        if r['name'] in FORA: continue
        h=int(r['h'].rstrip('h')); h+=24 if cid and h<cid[-1]['bsb'] else 0; lon,lat=LUGAR[r['name']]
        cid.append({**{k:r[k] for k in ('name','a','sky','t','votes')},'bsb':h,'lon':lon,'lat':lat,'prep':PREP.get(r['name'],'em')})
    return {'when':d['when'],'cities':cid,'logo':'data:image/svg+xml;base64,'+logo}
async def pagina(p,d):
    b=await p.chromium.launch(executable_path=os.environ.get('WW_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']); pg=await b.new_page()
    await pg.set_content(f'<html lang="pt-BR"><style>{FONTS}</style><body><p style="font-family:J">.</p><p style="font-family:R">.</p></body></html>'); await pg.add_script_tag(path=str(HERE/'video_reveillon.js'))
    return b,pg,await pg.evaluate('([d,m])=>inicia(d,m)',[d,(HERE/'mapa_pontos_fino.txt').read_text()])
VIDEO=['-vf','scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','18','-maxrate','14M','-bufsize','20M','-profile:v','high','-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv']
async def trecho(p,d,a,b_,out):
    b,pg,_=await pagina(p,d); tmp=out.with_name('tmp-'+out.name)
    f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-',*VIDEO,str(tmp)],stdin=subprocess.PIPE)
    for n in range(a,b_): f.stdin.write(base64.b64decode((await pg.evaluate('t=>quadro(t)',n/FPS)).split(',')[1]))
    f.stdin.close(); await b.close()
    if f.wait()!=0: raise SystemExit('o ffmpeg parou no trecho '+out.name)
    tmp.rename(out)
async def main(fonte,saida,ts):
    d=dados(fonte); saida=Path(saida)
    async with async_playwright() as p:
        if ts:
            saida.mkdir(parents=True,exist_ok=True); b,pg,_=await pagina(p,d)
            for t in ts: (saida/f'quadro-{float(t):05.2f}.jpg').write_bytes(base64.b64decode((await pg.evaluate('t=>quadro(t,.92)',float(t))).split(',')[1]))
            await b.close(); return
        b,_,dur=await pagina(p,d); await b.close(); total=round(dur*FPS); meio=total//2; pasta=saida.parent/'_partes'; pasta.mkdir(parents=True,exist_ok=True)
        partes=[pasta/'1.mp4',pasta/'2.mp4']; await asyncio.gather(trecho(p,d,0,meio,partes[0]),trecho(p,d,meio,total,partes[1]))
    (pasta/'lista.txt').write_text(''.join(f"file '{x.resolve()}'\n" for x in partes)); from som_reveillon import som; som(d['cities'],dur,pasta/'som.wav')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',str(pasta/'lista.txt'),'-i',str(pasta/'som.wav'),'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',str(saida)],check=True)
    print(saida,f'{dur:.1f} s')
if __name__=='__main__':
    if len(sys.argv)<3: sys.exit(__doc__)
    asyncio.run(main(sys.argv[1],sys.argv[2],sys.argv[3:]))
