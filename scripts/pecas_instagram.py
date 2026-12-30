"""Peças do Instagram: foto de perfil e o primeiro post, em 4 quadros (1080 x 1350).

uso: python3 scripts/pecas_instagram.py <pasta de saída>
O site é mundial: os exemplos são cidades de vários continentes, nunca a cidade de quem faz o post.
Os números (PARES e PLACAR) saem do site no ar: node scripts/numeros.mjs placar 2027-01-01 "Rio de Janeiro;Tóquio;Paris"
Estes são de 30/12/2026, 11h. Para um post novo, "diferencas" mostra onde os institutos mais discordam.
Usa as fontes (npm ci em apps/web), o logo e as bandeiras do site, e o mapa de pontos (scripts/mapa_pontos.txt,
feito com o contorno dos continentes da Natural Earth, de domínio público).
O Instagram corta a grade em 3:4: o que importa fica a 34 px ou mais das laterais.
Cada quadro sai também em quadrado (1080 x 1080, "-quadrado"): entra inteiro no corte com que o Instagram abre.
"""
import asyncio, base64, math, random, sys
from pathlib import Path
from playwright.async_api import async_playwright
W=str(Path(__file__).resolve().parent.parent/'apps/web')+'/'
b64=lambda p: base64.b64encode(open(p,'rb').read()).decode()
F=W+'node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin'
R=W+'node_modules/@fontsource/roboto/files/roboto-latin-'
FONTS=f'''@font-face{{font-family:J;src:url(data:font/woff2;base64,{b64(F+'-wght-normal.woff2')});font-weight:200 800}}'''+''.join(f'@font-face{{font-family:R;src:url(data:font/woff2;base64,{b64(f"{R}{w}-normal.woff2")});font-weight:{w}}}' for w in (400,500,700))
LOGO='data:image/svg+xml;base64,'+b64(W+'public/logo.svg')
flag=lambda c:'data:image/svg+xml;base64,'+b64(W+f'public/flags/{c}.svg')
INK,MUTED,PRIMARY,FROST,HOT='#0b1b2a','#52667a','#0b66bb','#3d7fb8','#d9443c'
def burst(cx,cy,r,colors,arms=20,seed=2,o=1,core='#fff'):
    """anéis de pontos, como as pétalas do logo: fogos à noite, sol de dia"""
    rnd=random.Random(seed); s=''
    for ring,(k,size) in enumerate(((.24,.030),(.42,.036),(.62,.044),(.82,.052),(1,.036))):
        for i in range(arms):
            a=2*math.pi*(i+(ring%2)/2)/arms+rnd.uniform(-.02,.02); d=r*k*rnd.uniform(.97,1.03)
            s+=f'<circle cx="{cx+d*math.cos(a):.1f}" cy="{cy+d*math.sin(a):.1f}" r="{r*size:.1f}" fill="{colors[(i+ring)%len(colors)]}" opacity="{o*(1-.12*ring if ring<4 else .4):.2f}"/>'
    return s+f'<circle cx="{cx}" cy="{cy}" r="{r*.12:.1f}" fill="{core}" opacity="{o}"/>'
SUN=('#f0a31a','#ffc24b'); DAY='background:linear-gradient(180deg,#cde6fa 0%,#e6f3fd 42%,#ffffff 100%)'
NIGHT='background:linear-gradient(180deg,#071320 0%,#0b1f36 45%,#0d3b6b 82%,#0f73d0 125%)'
foot=lambda right='',c=INK,m=MUTED:f'''<div style="position:absolute;left:76px;right:76px;bottom:62px;display:flex;align-items:center;gap:16px;color:{c}"><img width="56" height="56" src="{LOGO}" style="background:#fff;border-radius:14px;padding:6px"><b style="font:700 31px/1 J">worldweather.com.br</b><span style="margin-left:auto;font:500 29px/1 R;color:{m}">{right}</span></div>'''
ARROW='<svg width="38" height="24" viewBox="0 0 38 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-left:12px"><path d="M2 12h32M25 3l9 9-9 9"/></svg>'

MAPA=(Path(__file__).resolve().parent/'mapa_pontos.txt').read_text().split()
def mundo(x,y,w,cor,o=1,cor2=None):
    """o mundo em pontos, como os círculos do logo: x e y do canto, w da largura; cor de cima e cor de baixo"""
    s=w/len(MAPA[0]); s2=''.join(f'<circle cx="{x+(i+.5)*s:.1f}" cy="{y+(j+.5)*s:.1f}" r="{s*.36:.2f}"/>' for j,l in enumerate(MAPA) for i,c in enumerate(l) if c=='#')
    return f'<defs><linearGradient id="m" gradientUnits="userSpaceOnUse" x1="0" y1="{y}" x2="0" y2="{y+len(MAPA)*s:.0f}"><stop offset="0" stop-color="{cor}"/><stop offset="1" stop-color="{cor2 or cor}"/></linearGradient></defs><g fill="url(#m)" opacity="{o}">{s2}</g>'
PARES=[('Rio de Janeiro',28,37),('Tóquio',8,15),('Paris',6,11)]
def s1():
    linhas=''.join(f'''<p style="position:absolute;left:76px;top:{170+i*288}px;font:700 54px/1 J;letter-spacing:-1.2px;color:{INK}">{c}</p>
    <p style="position:absolute;left:68px;top:{228+i*288}px;display:flex;align-items:baseline;font:800 206px/190px J;letter-spacing:-11px;white-space:nowrap"><span style="width:366px;color:{FROST}">{a}°</span><span style="width:142px;font:700 84px/1 J;letter-spacing:-2px;color:{INK}">ou</span><span style="color:{HOT}">{b}°?</span></p>''' for i,(c,a,b) in enumerate(PARES))
    return DAY,f'''<svg class="bg" width="1080" height="1350">{burst(986,72,158,SUN,20,2,1,'#f0a31a')}</svg>
    <p style="position:absolute;left:76px;top:84px;font:700 32px/1 R;color:{PRIMARY};letter-spacing:.4px">1º DE JANEIRO DE 2027</p>{linhas}
    <p style="position:absolute;left:76px;right:76px;top:1052px;font:500 41px/1.32 R;color:{INK}">A máxima do mesmo dia, na mesma cidade,<br>segundo dois institutos de meteorologia.</p>
    {foot('Veja os outros'+ARROW)}'''
PLACAR=[('eu','Europa','ECMWF IA',8,-1),('gb','Reino Unido','UK Met Office',10,-1),('eu','Europa','ECMWF',12,0),('fr','França','Météo-France',12,0),('ca','Canadá','ECCC',13,0),('us','EUA','NOAA',14,0),('de','Alemanha','DWD',14,0),('jp','Japão','JMA',15,1)]
def s2():
    li=''
    for c,p,n,t,k in PLACAR:
        col={-1:FROST,0:INK,1:HOT}[k]
        li+=f'''<div style="display:flex;align-items:center;height:104px;border-top:2px solid #dce4eb"><img width="58" height="41" src="{flag(c)}" style="border-radius:5px;object-fit:cover;box-shadow:0 0 0 1.5px rgba(11,27,42,.12)">
        <b style="font:700 39px/1 J;margin-left:24px;letter-spacing:-.4px;color:{INK};white-space:nowrap">{n}</b><span style="font:400 31px/1 R;color:{MUTED};margin-left:16px;white-space:nowrap">{p}</span>
        <b style="margin-left:auto;font:800 62px/1 J;letter-spacing:-2px;color:{col}">{t}°</b></div>'''
    return 'background:#fff',f'''<h1 style="position:absolute;left:76px;right:76px;top:80px;font:800 82px/1.05 J;letter-spacing:-2.6px;color:{INK}">Tóquio, no dia 1º:<br>8 previsões.</h1>
    <p style="position:absolute;left:76px;top:272px;font:400 33px/1 R;color:{MUTED}">Máxima em 1º/1/2027, na previsão de 30/12 às 11h</p>
    <div style="position:absolute;left:76px;right:76px;top:336px;border-bottom:2px solid #dce4eb">{li}</div>{foot('Qual está certa?'+ARROW)}'''
def s3():
    ok='<path d="M8 17l6 6 12-13"/>'; mid='<path d="M8 17h18"/>'; no='<path d="M17 8v11M17 25.5v.1"/>'
    card=lambda bg,c,i,t,d:f'''<div style="display:flex;gap:30px;align-items:center;background:{bg};border-radius:30px;padding:40px 38px;margin-top:24px"><svg width="86" height="86" viewBox="0 0 34 34" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" style="flex:none;background:{c};border-radius:50%">{i}</svg>
    <div><b style="display:block;font:700 45px/1.15 J;letter-spacing:-.8px;color:{INK}">{t}</b><p style="font:400 35px/1.3 R;color:{INK};margin-top:8px">{d}</p></div></div>'''
    return 'background:#fff',f'''<h1 style="position:absolute;left:76px;right:60px;top:80px;font:800 80px/1.07 J;letter-spacing:-2.8px;color:{INK};white-space:nowrap">A gente mostra todas.<br>E avisa quando confiar.</h1>
    <div style="position:absolute;left:76px;right:76px;top:300px">{card('#e3f8f5','#066359',ok,'Eles concordam','A previsão é mais confiável.')}{card('#eef3f7','#52667a',mid,'Concordam em parte','O número pode variar um pouco.')}{card('#fef1d6','#8a5300',no,'Eles divergem','Ainda é incerto. Olhe de novo perto do dia.')}
    <p style="margin-top:52px;font:400 37px/1.4 R;color:{INK}">E Tóquio, no dia 1º? O mais provável é <b style="font:800 46px/1 J;letter-spacing:-1px">12°</b>:<br>5 das 8 previsões ficam entre 12° e 14°.</p></div>{foot('E na sua cidade?'+ARROW)}'''
def s4():
    return NIGHT,f'''<svg class="bg" width="1080" height="1350">{mundo(-46,66,1172,'#5fe6d6',.92,'#2f8fe6')}</svg>
    <h1 style="position:absolute;left:76px;top:566px;font:800 138px/1.02 J;letter-spacing:-4.6px;color:#fff">E na sua<br>cidade?</h1>
    <div style="position:absolute;left:76px;right:76px;top:894px;height:118px;background:#fff;border-radius:26px;display:flex;align-items:center;gap:24px;padding:0 36px"><svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="{MUTED}" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg><span style="font:400 40px/1 R;color:{MUTED}">Busque qualquer cidade do mundo</span></div>
    <div style="position:absolute;left:76px;top:1072px;display:flex;align-items:center;gap:24px"><img width="84" height="84" src="{LOGO}" style="background:#fff;border-radius:20px;padding:8px"><b style="font:700 56px/1 J;letter-spacing:-1.4px;color:#fff">worldweather.com.br</b></div>
    <p style="position:absolute;left:76px;top:1190px;font:400 36px/1.35 R;color:#d5e3f1">Grátis, sem anúncios e em 5 idiomas.<br>O link está na bio.</p>'''
def avatar(): return 'background:#eef3f7',f'<img width="740" height="740" src="{LOGO}" style="position:absolute;left:170px;top:170px">'  # surface-2, como no ícone do app: o círculo branco do centro aparece
PIECES={'perfil-foto':(1080,1080,avatar),'post1-1':(1080,1350,s1),'post1-2':(1080,1350,s2),'post1-3':(1080,1350,s3),'post1-4':(1080,1350,s4)}
async def main(out):
    out=Path(out); out.mkdir(parents=True,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for n,(w,h,f) in PIECES.items():
            bg,html=f(); pg=await b.new_page(viewport={'width':w,'height':h})
            await pg.set_content(f'<html lang="pt-BR"><style>{FONTS}*{{box-sizing:border-box;margin:0}}body{{width:{w}px;height:{h}px;overflow:hidden;position:relative;{bg};font-family:R}}svg.bg{{position:absolute;inset:0}}</style><body>{html}</body></html>')
            await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(250); await pg.screenshot(path=str(out/f'{n}.png')); await pg.close()
            if w==h: continue
            pg=await b.new_page(viewport={'width':h,'height':h},device_scale_factor=1080/h)
            await pg.set_content(f'<html lang="pt-BR"><style>{FONTS}*{{box-sizing:border-box;margin:0}}body{{width:{h}px;height:{h}px;overflow:hidden;position:relative;{bg};font-family:R}}main{{position:absolute;left:{(h-w)//2}px;top:0;width:{w}px;height:{h}px}}svg.bg{{position:absolute;inset:0;overflow:visible}}</style><body><main>{html}</main></body></html>')
            await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(250); await pg.screenshot(path=str(out/f'{n}-quadrado.png')); await pg.close()
        await b.close()
if __name__=='__main__': asyncio.run(main(sys.argv[1]))
