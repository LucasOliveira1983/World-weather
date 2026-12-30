"""Arte do Réveillon para Instagram e WhatsApp: story (1080x1920), feed (1080x1350) e quadrado (1080x1080), e a imagem do link (1200x630).

Uso:  python3 scripts/arte_reveillon.py scripts/arte_reveillon.json <pasta>     as artes, uma dupla por grupo do arquivo
      python3 scripts/arte_reveillon.py link <pasta>                            a imagem do link (public/og/reveillon.png)

O arquivo com os números sai pronto do site no ar: node scripts/numeros.mjs virada > scripts/arte_reveillon.json
(ou, no GitHub, Actions → "Números para as artes" → tarefa "virada"). O que cada campo quer dizer:
  a    resposta: dry (sem chuva), slim (pouca chance), maybe (pode chover), likely (chuva provável), heavy (chuva forte)
  sky  desenho:  clear, partly, cloudy, showers (pode chover), rain (chuva provável ou forte)
  t    temperatura da meia-noite; "when" é a hora da previsão que aparece no rodapé.
  h    só nas cidades do mundo: a hora de Brasília em que é a virada lá.
Precisa de: npm ci em apps/web (fontes), pip install playwright e um Chrome (WW_CHROME aponta para outro caminho).
"""
import asyncio, base64, json, math, os, random, sys
from pathlib import Path
from playwright.async_api import async_playwright
W=str(Path(__file__).resolve().parent.parent/'apps/web')+'/'
b64=lambda p: base64.b64encode(open(p,'rb').read()).decode()
F=W+'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin'
jak=b64(F+'-wght-normal.woff2'); jax=b64(F+'-ext-wght-normal.woff2')
R=W+'node_modules/@fontsource/roboto/files/roboto-latin-'; rob={w:b64(f'{R}{w}-normal.woff2') for w in (400,500,700)}
logo=b64(W+'public/logo.svg')
FONTS=f'''@font-face{{font-family:J;src:url(data:font/woff2;base64,{jak});font-weight:200 800;unicode-range:U+0000-00FF,U+2019}}@font-face{{font-family:J;src:url(data:font/woff2;base64,{jax});font-weight:200 800;unicode-range:U+0100-02FF}}'''+''.join(f'@font-face{{font-family:R;src:url(data:font/woff2;base64,{rob[w]});font-weight:{w}}}' for w in rob)
def burst(cx,cy,r,colors,arms=18,seed=1,o=1):
    """fogo de artifício feito de pontos, como as pétalas do logo: anéis que crescem para fora"""
    rnd=random.Random(seed); s=''
    for ring,(k,size) in enumerate(((.24,.030),(.42,.036),(.62,.044),(.82,.052),(1,.036))):
        for i in range(arms):
            a=2*math.pi*(i+(ring%2)/2)/arms+rnd.uniform(-.02,.02); d=r*k*rnd.uniform(.97,1.03)
            s+=f'<circle cx="{cx+d*math.cos(a):.1f}" cy="{cy+d*math.sin(a):.1f}" r="{r*size:.1f}" fill="{colors[(i+ring)%len(colors)]}" opacity="{o*(.35+.16*ring if ring<4 else .5):.2f}"/>'
    return s+f'<circle cx="{cx}" cy="{cy}" r="{r*.07:.1f}" fill="#fff" opacity="{o}"/>'
TEAL,BLUE,GOLD=('#00c8b3','#5fe6d6'),('#2f8fe6','#8fc7ff'),('#ffc24b','#ffe2a3')
def stars(w,h,n,seed=3,clear=None):
    r=random.Random(seed); pts=[(r.uniform(0,w),r.uniform(0,h),r.uniform(.8,2.2),r.uniform(.15,.6)) for _ in range(n)]
    if clear: x0,y0,x1,y1=clear; pts=[q for q in pts if not (x0<q[0]<x1 and y0<q[1]<y1)]
    return ''.join(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{a:.1f}" fill="#fff" opacity="{o:.2f}"/>' for x,y,a,o in pts)
BG='background:linear-gradient(180deg,#071320 0%,#0b1f36 45%,#0d3b6b 82%,#0f73d0 125%)'
CLOUD="M9.6 24h13.6a4.6 4.6 0 0 0 .6-9.15 6.6 6.6 0 0 0-12.55-1.6A5.4 5.4 0 0 0 9.6 24z"
MOON="M20.5 6.2a9.6 9.6 0 1 0 5.3 15.6A8.2 8.2 0 0 1 20.5 6.2z"
def icon(sky,s):
    m=lambda sc=1,x=0,y=0:f'<path transform="translate({x} {y}) scale({sc})" fill="#ffe2a3" d="{MOON}"/>'
    c=lambda y=0,t="#c4d4e4":f'<path transform="translate(0 {y})" fill="{t}" d="{CLOUD}"/>'
    d=lambda n:'<g stroke="#4fb0ff" stroke-width="2.4" stroke-linecap="round">'+''.join(f'<line x1="{x}" y1="24.5" x2="{x-1.4}" y2="28.5"/>' for x in (11,16,21)[:n])+'</g>'
    body={'clear':m(),'partly':m(.62,9,-1.5)+c(1.5),'cloudy':c(-3.5,'#8ea4ba')+c(1.5),'showers':c(-2)+d(2),'rain':c(-2,'#a9bdd1')+d(3)}[sky]
    return f'<svg width="{s}" height="{s}" viewBox="0 0 32 32">{body}</svg>'
async def shot(b,html,w,h,out,side=None):
    """side: a mesma arte no meio de um quadrado desse lado, reduzida para 1080"""
    W_=side or w; pg=await b.new_page(viewport={'width':W_,'height':h},device_scale_factor=1080/side if side else 1)
    lados=f'<svg class="bg" width="{side}" height="{h}">{stars(side,h,60,9,((side-w)/2,0,(side+w)/2,h))}</svg>' if side else ''
    await pg.set_content(f'<html lang="pt-BR"><style>{FONTS}*{{box-sizing:border-box;margin:0}}body{{width:{W_}px;height:{h}px;overflow:hidden;position:relative;{BG};color:#fff;font-family:R}}main{{position:absolute;left:{(W_-w)//2}px;top:0;width:{w}px;height:{h}px}}svg.bg{{position:absolute;inset:0;overflow:visible}}</style><body>{lados}<main>{html}</main></body></html>')
    await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(250); await pg.screenshot(path=out); await pg.close()
ANS={'dry':('Sem chuva','#6ff0df'),'slim':('Pouca chance','#d5e3f1'),'maybe':('Pode chover','#8fc7ff'),'likely':('Chuva provável','#5db4ff'),'heavy':('Chuva forte','#5db4ff')}
def og():
    return f'''<svg class="bg" width="1200" height="630">{stars(1200,630,90,3,(60,60,860,600))}{burst(985,215,205,TEAL,20,2)}{burst(1120,470,120,GOLD,16,5,.9)}{burst(800,96,86,BLUE,14,7,.85)}</svg>
    <div style="position:absolute;left:76px;top:74px;width:760px"><p style="font:700 30px/1 R;color:#5fe6d6">RÉVEILLON 2027</p>
    <h1 style="font:800 104px/1.02 J;letter-spacing:-3px;margin-top:22px">Vai chover<br>na virada?</h1>
    <p style="font:400 33px/1.35 R;color:#d5e3f1;margin-top:26px;width:640px">Compare o que 7 institutos de meteorologia preveem para a sua cidade.</p></div>
    <div style="position:absolute;left:76px;bottom:56px;display:flex;align-items:center;gap:18px"><img width="58" height="58" style="background:#fff;border-radius:14px;padding:6px" src="data:image/svg+xml;base64,{logo}"><b style="font:700 32px/1 J">worldweather.com.br/reveillon</b></div>'''
def arte(d,h):
    story=h==1920; top=214 if story else 74; rows=d['rows']; rh=(94 if story else 82) if len(rows)<=8 else (84 if story else 70 if 'h' in rows[0] else 73); fs=44 if story else 38
    sky=stars(1080,h,150,3,(50,top-30,1030,h-(270 if story else 40)))+(burst(890,300,190,TEAL,20,2)+burst(1010,565,92,GOLD,16,5,.9)+burst(690,140,84,BLUE,14,7,.85) if story else burst(905,165,165,TEAL,20,2)+burst(1010,370,80,GOLD,16,5,.9)+burst(700,60,70,BLUE,14,7,.8))
    world='h' in rows[0]; hour=lambda r: f'''<span style="font:700 {fs-9}px/1 R;color:#5fe6d6;width:{fs*2.15:.0f}px;white-space:nowrap">{r['h']}</span>''' if world else ''
    li=''.join(f'''<div style="display:flex;align-items:center;height:{rh}px;border-top:1.5px solid rgba(255,255,255,.16)">{hour(r)}{icon(r['sky'],58 if story else 50)}<b style="font:700 {fs}px/1 J;margin-left:22px;flex:1;white-space:nowrap;letter-spacing:-.5px">{r['name']}</b>
      <span style="font:700 {fs-8}px/1 R;color:{ANS[r['a']][1]};margin-right:30px;white-space:nowrap">{ANS[r['a']][0]}</span><b style="font:800 {fs+4}px/1 J;width:{fs*2.1}px;text-align:right">{r['t']}°</b></div>''' for r in rows)
    return f'''<svg class="bg" width="1080" height="{h}">{sky}</svg>
    <div style="position:absolute;left:72px;right:72px;top:{top}px"><p style="font:700 {34 if story else 30}px/1 R;color:#5fe6d6;letter-spacing:.5px">{d['kicker']}</p>
    <h1 style="font:800 {114 if story else 100}px/1.02 J;letter-spacing:-3.5px;margin-top:20px">Vai chover<br>na virada?</h1>
    <p style="font:400 {36 if story else 32}px/1.35 R;color:#d5e3f1;margin-top:{24 if story else 18}px">O que 7 institutos de meteorologia preveem<br>para 31/12, das 21h às 3h{' de cada lugar' if world else ''}.</p>
    <div style="margin-top:{44 if story else 30}px;border-bottom:1.5px solid rgba(255,255,255,.16)">{li}</div>
    <p style="font:400 {27 if story else 25}px/1.3 R;color:#b9cce0;margin-top:20px">{'À esquerda, a hora de Brasília em que é a virada lá.<br>' if world else ''}Temperatura à meia-noite. Previsão de {d['when']}; pode mudar.</p></div>
    <div style="position:absolute;left:72px;right:72px;bottom:{300 if story else 58}px;display:flex;align-items:center;gap:20px"><img width="{76 if story else 66}" height="{76 if story else 66}" style="background:#fff;border-radius:18px;padding:8px" src="data:image/svg+xml;base64,{logo}">
    <div><p style="font:400 {30 if story else 27}px/1.2 R;color:#d5e3f1">Veja a sua cidade em</p><b style="font:700 {42 if story else 38}px/1.2 J">worldweather.com.br/reveillon</b></div></div>'''
async def main(source,folder):
    out=Path(folder); out.mkdir(parents=True,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=os.environ.get('WW_CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
        if source=='link': await shot(b,og(),1200,630,str(out/'reveillon.png'))
        else:
            for d in json.load(open(source,encoding='utf-8')):
                for n,h in (('story',1920),('feed',1350)): await shot(b,arte(d,h),1080,h,str(out/f"reveillon-{d['id']}-{n}.png"))
                await shot(b,arte(d,1350),1080,1350,str(out/f"reveillon-{d['id']}-quadrado.png"),side=1350)
        await b.close()

if __name__=='__main__':
    if len(sys.argv)!=3: sys.exit(__doc__)
    asyncio.run(main(sys.argv[1],sys.argv[2]))
