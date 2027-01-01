"""Reel "Por que a previsão de chuva erra tanto?" (1080 x 1920, uns 40 segundos, com narração). Os números são os de docs/CHUVA.md.

uso: python3 scripts/video_chuva.py <arquivo.mp4>
     python3 scripts/video_chuva.py <pasta> quadros 0 a2 b1+4 c3+2     só esses momentos, em JPG, para conferir
O Instagram cobre o topo (uns 220 px) e o pé (uns 400 px) do vídeo, e a grade do perfil corta em 3:4: o que importa fica entre 260 e 1500.
"""
import asyncio, json, os, subprocess, sys, wave
from pathlib import Path
import numpy as np
from playwright.async_api import async_playwright
HERE=Path(__file__).resolve().parent; sys.path.insert(0,str(HERE))
import voz; voz.RITMO=1.07
from pecas_instagram import FONTS, LOGO, INK, MUTED, HOT, burst, flag
from som_previsao import SR, filtro, misturar
from video_reveillon import VIDEO
FPS=30
TEXTO=[('a1',.12,'Por que a previsão de chuva erra tanto?'),('a2',.3,'Conferimos vinte e sete mil previsões com o que aconteceu de verdade.'),
('b1',.5,'No Brasil, em dezembro, quando a maioria dos institutos previa chuva, só choveu em quarenta e quatro por cento das vezes.'),
('c1',.55,'O motivo é o calor.'),('c2',.3,'Em dia quente, o computador espalha garoa pela cidade inteira.'),('c3',.3,'Mas, na rua, a chuva cai em pancadas pequenas: molha um bairro e deixa o outro seco.'),
('d1',.6,'Agora, quando nenhum instituto prevê chuva, pode confiar.'),('d2',.25,'Em noventa e oito de cada cem vezes, não choveu mesmo.'),
('e1',.6,'Veja quantos institutos concordam com a previsão da sua cidade.'),('e2',.25,'É de graça, no uôrld uéder ponto com ponto bê erre.')]
GOTA='M20 2C20 2 4 22 4 33a16 16 0 0 0 32 0C36 22 20 2 20 2z'; NUVEM='M15 34c-6 0-10-4-10-9s4-9 9-9c1-7 7-11 13-11 7 0 12 5 13 11 6 0 9 4 9 9s-4 9-9 9z'
def html():
    l=lambda x,y,w,txt,fonte,cor=INK,extra='',i='':f'<div {f"id={i}" if i else ""} style="position:absolute;left:{x}px;top:{y}px;width:{w}px;font:{fonte};color:{cor};{extra}">{txt}</div>'
    linhas=lambda p,y,passo,ls,fonte,cor,extra:''.join(l(74,y+k*passo,980,s,fonte,cor,extra+';white-space:nowrap',f'{p}{k}') for k,s in enumerate(ls))
    gotas=''.join(f'<svg width="82" height="105" viewBox="0 0 40 51"><defs><clipPath id="g{i}"><rect id="gr{i}" x="0" y="0" width="0" height="51"/></clipPath></defs><path d="{GOTA}" fill="#dbe5ee"/><path d="{GOTA}" fill="#1b7fe0" clip-path="url(#g{i})"/></svg>' for i in range(10))
    bairros=''.join(f'<circle id="p{j}_{i}" cx="{118+i*105.5:.1f}" cy="{704+j*100}" r="33"/>' for j in range(8) for i in range(9))
    cem=''.join(f'<circle id="k{n}" cx="{98+(n%20)*46.5:.1f}" cy="{1146+(n//20)*50}" r="16"/>' for n in range(100))
    paises=''.join(f'<img id="f{i}" src="{flag(c)}" style="position:absolute;left:{76+(i%4)*240}px;top:{860+(i//4)*176}px;width:206px;height:142px;object-fit:cover;border-radius:22px;box-shadow:0 0 0 3px rgba(11,27,42,.1)">' for i,c in enumerate(('us','eu','de','fr','gb','ca','jp','br')))
    return f'''<html lang="pt-BR"><style>{FONTS}*{{box-sizing:border-box;margin:0}}body{{width:1080px;height:1920px;overflow:hidden;background:#071a2b}}section{{position:absolute;inset:0;width:1080px;height:1920px;overflow:hidden;will-change:clip-path}}svg.t{{position:absolute;inset:0}}</style><body>
    <section id="A" style="background:linear-gradient(200deg,#0f5896,#071a2b 74%)"><svg class="t" width="1080" height="1920" id="chuva"></svg>{linhas('a',420,186,('Por que a','previsão','de chuva','erra tanto?'),'800 186px/1 J','#fff','letter-spacing:-8px')}
      <div id="conta" style="position:absolute;left:76px;top:1230px;color:#fff"><b id="n27" style="font:800 118px/1 J;letter-spacing:-4px;color:#8fd0ff">0</b><p style="font:500 46px/1.3 R;color:#d5e6f5;margin-top:10px">previsões conferidas em 121 aeroportos</p></div></section>
    <section id="B" style="background:#fff">{l(76,300,930,'No Brasil, em dezembro, quando a maioria dos institutos previa chuva, só&nbsp;choveu&nbsp;em','700 78px/1.17 J',INK,'letter-spacing:-2.7px','b0')}<div id="n44" style="position:absolute;left:58px;top:748px;width:1010px;font:800 420px/1 J;color:{HOT};letter-spacing:-14px;white-space:nowrap">?%</div>{l(76,1196,900,'das vezes.','700 78px/1.17 J',INK,'letter-spacing:-2.7px','b1')}<div id="gotas" style="position:absolute;left:76px;top:1320px;width:928px;display:flex;justify-content:space-between">{gotas}</div>{l(76,1450,928,'64 aeroportos do país, previsão da véspera.','400 36px/1.3 R',MUTED,'','b2')}</section>
    <section id="C" style="background:#ffe3b8"><svg class="t" width="1080" height="1920"><g id="sol">{burst(880,404,190,('#ffb01f','#ff8a1f'),22,3,1,'#ff8a1f')}</g></svg>{linhas('c',290,140,('O motivo','é o calor.'),'800 148px/1 J',INK,'letter-spacing:-6px')}
      {l(76,300,900,'No computador','800 116px/1 J',INK,'letter-spacing:-4.6px;white-space:nowrap','d0')}{l(76,446,930,'Garoa na cidade inteira.','500 50px/1.3 R','#6b4f1e','','d1')}{l(76,300,900,'Na rua','800 116px/1 J',INK,'letter-spacing:-4.6px','d2')}{l(76,446,930,'Uma pancada aqui, e o resto seco.','500 50px/1.3 R','#6b4f1e','','d3')}
      <svg class="t" width="1080" height="1920">{bairros}<g id="pingos"></g><g id="nuvem"><path d="{NUVEM}" transform="scale(6.4)" fill="#5f7c96"/></g></svg>{l(76,1462,900,'Cada ponto é um bairro.','500 38px/1.3 R','#7a5a24','','d4')}</section>
    <section id="D" style="background:#0a7a5c">{l(76,300,930,'Quando nenhum instituto prevê chuva, pode confiar.','700 92px/1.12 J','#fff','letter-spacing:-3.4px','e0')}<div id="n98" style="position:absolute;left:58px;top:648px;font:800 430px/1 J;color:#ffd34d;letter-spacing:-18px">0</div>{l(620,866,420,'de cada<br>100 vezes','700 72px/1.1 J','#fff','letter-spacing:-2px','e1')}<svg class="t" width="1080" height="1920">{cem}</svg>{l(76,1404,930,'não choveu mesmo.','700 78px/1.17 J','#fff','letter-spacing:-1.9px','e2')}</section>
    <section id="E" style="background:#fff">{l(76,300,940,'Quantos institutos concordam com a previsão da sua cidade?','800 92px/1.1 J',INK,'letter-spacing:-3.6px','h0')}{paises}<div id="fim" style="position:absolute;left:76px;top:1262px;width:928px;height:190px;border-radius:46px;background:#0b66bb;color:#fff;display:flex;align-items:center;gap:30px;padding:0 40px"><img src="{LOGO}" width="112" height="112" style="background:#fff;border-radius:28px;padding:13px"><div><b style="font:800 59px/1 J;letter-spacing:-2px;white-space:nowrap">worldweather.com.br</b><p style="font:500 40px/1 R;margin-top:16px;color:#d8eafb">De graça, para qualquer cidade</p></div></div></section></body></html>'''
JS=r'''
const $=i=>document.getElementById(i), R=(a,d=.5)=>{const x=Math.min(1,Math.max(0,(now-a)/d));return 1-Math.pow(1-x,3)}; let now=0,T,DUR;
const azar=n=>{let x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const entra=(i,a,d=.5,dy=46)=>{const k=R(a,d),e=$(i);e.style.opacity=k;e.style.transform=`translateY(${(1-k)*dy}px)`}; const some=(i,a,d=.25)=>{const x=Math.min(1,Math.max(0,(now-a)/d));if(x>0)$(i).style.opacity=(+$(i).style.opacity)*(1-x)};
const mil=n=>n.toLocaleString('pt-BR'); const cor=(a,b,k)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return `rgb(${x.map((v,i)=>Math.round(v+(y[i]-v)*k))})`};
function inicia(t,d){T=t;DUR=d}
function quadro(t){ now=t; const s={A:-9,B:T.b1[0]-.42,C:T.c1[0]-.45,D:T.d1[0]-.45,E:T.e1[0]-.45}, ks=Object.keys(s);
  ks.forEach((k,i)=>{const q=(t-s[k])/.55,e=$(k),prox=ks[i+1];e.style.display=q<=0||(prox&&t>s[prox]+.6)?'none':'block';const z=q>=1?1:q<0?0:1-Math.pow(1-q,2.4);e.style.clipPath=q>=1?'none':`circle(${z*1260}px at 540px 1000px)`});
  // A: chuva caindo, pergunta inteira desde o primeiro quadro
  if($('A').style.display!='none'){let c='';for(let n=0;n<150;n++){const k=.5+.5*azar(n),x=azar(n+500)*1240-60,v=1150*k+500,y=((azar(n+900)*2100+t*v)%2100)-120,dentro=y>400&&y<1480&&x<1010;c+=`<line x1="${(x-y*.12).toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x-y*.12-15*k).toFixed(0)}" y2="${(y+84*k).toFixed(0)}" stroke="#63b8ff" stroke-width="${(7*k).toFixed(1)}" stroke-linecap="round" opacity="${((dentro?.13:.5)*k).toFixed(2)}"/>`}$('chuva').innerHTML=c;
    for(let k=0;k<4;k++){const z=1+.012*Math.sin(t*1.4+k*.5);$('a'+k).style.transform=`scale(${z})`;$('a'+k).style.transformOrigin='left center'} const a=T.a2[0];$('conta').style.opacity=R(a-.05,.35);$('conta').style.transform=`translateY(${(1-R(a-.05,.45))*40}px)`;$('n27').textContent=mil(Math.round(27737*Math.min(1,R(a,1.7))))}
  if($('B').style.display!='none'){const [i,f]=T.b1,d=f-i,a=i+d*.655; entra('b0',i-.25);entra('b2',i);const k=R(a,1.15);if(t<a){$('n44').textContent='?%';$('n44').style.color='#dbe5ee';$('n44').style.opacity=R(i,.4);$('n44').style.transform=`scale(${1+.015*Math.sin(t*4)})`}else{$('n44').textContent=Math.round(44*k)+'%';$('n44').style.color='#d9443c';$('n44').style.opacity=1;$('n44').style.transform=`scale(${.9+.1*k})`}$('n44').style.transformOrigin='left center';entra('b1',i+d*.86,.35);entra('gotas',i-.05,.5);for(let n=0;n<10;n++){const q=Math.min(1,Math.max(0,4.4*k-n));$('gr'+n).setAttribute('width',q?4+32*q:0)}}
  if($('C').style.display!='none'){const c=T.c1[0],m=T.c2[0]-.12,r=T.c3[0]-.05,w=T.c2[0]+(T.c2[1]-T.c2[0])*.42,g=T.c3[0]+(T.c3[1]-T.c3[0])*.38;
    entra('c0',c-.3);entra('c1',c-.18);some('c0',m-.2);some('c1',m-.2);{const k=R(c-.3,.7),f=Math.min(1,Math.max(0,(t-m+.25)/.3)),z=(.4+.6*k)*(1+.03*Math.sin(t*5));$('sol').style.opacity=k*(1-f);$('sol').setAttribute('transform',`translate(880 404) rotate(${(t*9).toFixed(1)}) scale(${z.toFixed(3)}) translate(-880 -404)`)}entra('d0',m,.4);entra('d1',m+.12,.4);some('d0',r-.2);some('d1',r-.2);entra('d2',r,.4);entra('d3',r+.9,.4);entra('d4',c+.1);
    for(let j=0;j<8;j++)for(let i=0;i<9;i++){const e=$(`p${j}_${i}`),on=R(w+(i+j*.55)*.085+azar(i*9+j)*.12,.35),off=R(r+.05+azar(i+j*13)*.3,.4),d=Math.hypot((i-5.9)/1.62,(j-3.2)/1.35),cl=d<1?R(g+.12+d*.45,.45):0,b=R(c-.2+(i+j)*.03,.4);let f=cor('#f3c98b','#6fb2ee',on*(1-off));if(cl)f=cor('#f3c98b','#1b7fe0',cl);e.setAttribute('fill',f);e.setAttribute('r',(33*b*(1+.16*cl+.10*Math.sin(Math.PI*Math.min(1,on))*(on<1))).toFixed(1))}
    const nx=R(g-.75,1.1),ny=t>g-.75;$('nuvem').style.opacity=ny?1:0;$('nuvem').setAttribute('transform',`translate(${(-380+nx*960+8*Math.sin(t*1.6)).toFixed(1)} 640)`);let p='';if(t>g){for(let n=0;n<26;n++){const x=640+azar(n)*210,y=(azar(n+40)*260+t*760)%260;p+=`<line x1="${x.toFixed(0)}" y1="${(868+y).toFixed(0)}" x2="${(x-7).toFixed(0)}" y2="${(868+y+34).toFixed(0)}" stroke="#0b57ad" stroke-width="7" stroke-linecap="round" opacity="${(.7*R(g,.3)*(1-y/300)).toFixed(2)}"/>`}}$('pingos').innerHTML=p}
  if($('D').style.display!='none'){const a=T.d2[0];entra('e0',T.d1[0]-.25);$('n98').style.opacity=R(a-.1,.25);const k=R(a,1.3);$('n98').textContent=Math.round(98*k);entra('e1',a+.45,.4);entra('e2',a+(T.d2[1]-a)*.6,.4);for(let n=0;n<100;n++){const q=R(a-.1+n*.012,.3);$('k'+n).setAttribute('fill',n<98?cor('#2c8f74','#ffd34d',q):'#2c8f74');$('k'+n).setAttribute('opacity',R(T.d1[0]-.1+(n%20)*.02,.3))}}
  if($('E').style.display!='none'){const a=T.e1[0];entra('h0',a-.3);for(let n=0;n<8;n++){const k=R(a+.35+n*.13,.45),e=$('f'+n);e.style.opacity=k;e.style.transform=`scale(${.7+.3*k})`}const k=R(T.e2[0]-.05,.5),f=$('fim');f.style.opacity=k;f.style.transform=`translateY(${(1-k)*60}px) scale(${1+.012*Math.max(0,Math.sin((t-T.e2[0]-.6)*3.2))})`}
}'''
def montar():
    t=0; T={}; falas=[]
    for k,pausa,s in TEXTO: y=voz.falar(s); t+=pausa; T[k]=[round(t,3),round(t+len(y)/voz.SR,3)]; falas.append((t,y)); t+=len(y)/voz.SR
    return T,falas,round(t+1.5,2)
async def pagina(p,T,dur):
    b=await p.chromium.launch(executable_path=os.environ.get('WW_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox']); pg=await b.new_page(viewport={'width':1080,'height':1920}); pg.on('pageerror',lambda e:print('erro na página:',e,flush=True))
    await pg.set_content(html()); await pg.add_script_tag(content=JS); await pg.evaluate('([t,d])=>{inicia(t,d);quadro(0)}',[T,dur]); await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(300); return b,pg
async def trecho(p,T,dur,a,z,out):
    b,pg=await pagina(p,T,dur); tmp=out.with_name('tmp-'+out.name); f=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',str(FPS),'-i','-',*VIDEO,str(tmp)],stdin=subprocess.PIPE)
    for n in range(a,z): await pg.evaluate('t=>quadro(t)',n/FPS); f.stdin.write(await pg.screenshot(type='jpeg',quality=92))
    f.stdin.close(); await b.close()
    if f.wait()!=0: raise SystemExit('o ffmpeg parou em '+out.name)
    tmp.rename(out)
def som(T,falas,dur):
    y=misturar(falas,dur,[T[k][0]-.45 for k in ('b1','c1','d1','e1')]); N=y.shape[1]; x=np.arange(N)/SR; r=np.random.default_rng(7)
    def agua(a,z,g): b=np.stack([filtro(r.standard_normal(N),'band',[900,7000]) for _ in (0,1)]); return b*np.clip((x-a)/.5,0,1)*np.clip((z-x)/.7,0,1)*g
    g=T['c3'][0]+(T['c3'][1]-T['c3'][0])*.38; return np.clip(y+agua(-1,T['b1'][0]-.1,.016)+agua(g,T['d1'][0]-.1,.014),-.97,.97)
async def main(saida,*q):
    T,falas,dur=montar(); saida=Path(saida); print('duração',dur,json.dumps(T),flush=True)
    async with async_playwright() as p:
        if q:
            saida.mkdir(parents=True,exist_ok=True); b,pg=await pagina(p,T,dur)
            for i,z in enumerate(q[1:]):
                k,_,m=z.partition('+'); t=T[k][0]+float(m or 0) if k in T else float(z); await pg.evaluate('t=>quadro(t)',t); await pg.screenshot(path=str(saida/f'q{i:02}.jpg'),type='jpeg',quality=90)
            await b.close(); return
        pt=saida.parent/'_partes-chuva'; pt.mkdir(parents=True,exist_ok=True); y=som(T,falas,dur)
        with wave.open(str(pt/'som.wav'),'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y.T*32767).astype('<i2').tobytes())
        n=int(os.environ.get('WW_NUCLEOS','2')); total=round(dur*FPS); c=[round(total*i/n) for i in range(n+1)]; await asyncio.gather(*(trecho(p,T,dur,c[i],c[i+1],pt/f'{i}.mp4') for i in range(n)))
    (pt/'lista.txt').write_text(''.join(f"file '{(pt/f'{i}.mp4').resolve()}'\n" for i in range(n)))
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',str(pt/'lista.txt'),'-i',str(pt/'som.wav'),'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-15:TP=-1.5:LRA=11:linear=true','-ar','48000','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',str(saida)],check=True); print(saida)
if __name__=='__main__':
    if len(sys.argv)<2: sys.exit(__doc__)
    asyncio.run(main(*sys.argv[1:]))
