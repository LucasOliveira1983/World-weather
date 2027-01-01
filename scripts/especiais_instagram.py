"""Posts do Instagram que não são a previsão por região: cada série com a sua cor e o seu formato (1080 x 1350).

uso: python3 scripts/especiais_instagram.py <pasta de saída>
Os números vêm do site no ar (node scripts/numeros.mjs regioes 2027-01-02, em 1º/1/2027 às 17h24; ondas de /v1/marine) e de docs/CHUVA.md.
O Instagram corta a grade em 3:4: o que importa fica a 34 px ou mais das laterais.
"""
import asyncio, json, math, random, sys
from pathlib import Path
from playwright.async_api import async_playwright
from pecas_instagram import FONTS, LOGO, INK, MUTED, HOT, ARROW, burst, foot
AQUI=Path(__file__).resolve().parent; W,H=1080,1350
SOL,AREIA,MAR,FUNDO='#ffc531','#fff6e0','#0d8fa8','#062c40'
t=lambda x,y,w,txt,fonte,cor=INK,extra='':f'<div style="position:absolute;left:{x}px;top:{y}px;width:{w}px;font:{fonte};color:{cor};{extra}">{txt}</div>'
pontos=lambda ps:''.join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{c}" opacity="{o:.2f}"/>' for x,y,r,c,o in ps)
svg=lambda s:f'<svg class="bg" width="{W}" height="{H}">{s}</svg>'
NUVEM='M15 34c-6 0-10-4-10-9s4-9 9-9c1-7 7-11 13-11 7 0 12 5 13 11 6 0 9 4 9 9s-4 9-9 9z'
def icone(k,s=64):
    sol='<circle cx="36" cy="16" r="11" fill="#ffb01f"/>'
    return f'<svg width="{s}" height="{s*.82:.0f}" viewBox="0 0 52 42">{sol if k=="sol" else ""}<path d="{NUVEM}" fill="{"#9fb4c6" if k=="sol" else "#7f95a9"}"/></svg>'
def ondas(y0,linhas,cor='#fff',seed=3):
    r=random.Random(seed); return pontos([(x,y0+j*40+13*math.sin(x/92+j*.9),8.5-j*.55,cor,.62-.075*j) for j in range(linhas) for x in range(-10+(j%2)*17,W+20,34)])
def chuva(n,cor,seed=5,y1=H,o=.5,livre=lambda x,y:True):
    r=random.Random(seed); s=''
    for _ in range(n):
        x,y=r.uniform(0,W),r.uniform(-60,y1); k=r.uniform(.5,1); s+='' if not livre(x,y) else f'<line x1="{x:.0f}" y1="{y:.0f}" x2="{x-15*k:.0f}" y2="{y+64*k:.0f}" stroke="{cor}" stroke-width="{7*k:.1f}" stroke-linecap="round" opacity="{o*k:.2f}"/>'
    return s
GOTA='M20 2C20 2 4 22 4 33a16 16 0 0 0 32 0C36 22 20 2 20 2z'

# ---- Vai dar praia? ----
SIM=[('Rio de Janeiro','RJ',33,'sol','sol entre nuvens'),('Fortaleza','CE',31,'sol','sol entre nuvens'),('Porto Seguro','BA',31,'sol','sol entre nuvens'),('Natal','RN',31,'nuvem','céu nublado'),('Vitória','ES',30,'sol','sol entre nuvens'),('São Luís','MA',30,'sol','sol entre nuvens'),('Aracaju','SE',30,'sol','sol à tarde'),('Maceió','AL',30,'nuvem','céu nublado'),('Cabo Frio','RJ',29,'sol','sol entre nuvens')]
HORA=[('Santos','SP',29,'De manhã','À tarde e à noite pode chover.'),('Salvador','BA',29,'À tarde','De manhã, chuva provável.'),('Recife','PE',30,'À tarde','De manhã e à noite pode chover.'),('João Pessoa','PB',30,'À tarde','De manhã e à noite, chuva provável.')]
def praia1():
    return 'background:linear-gradient(180deg,#ffbf2b 0%,#ffd873 58%,#ffe7ae 76%)',svg(burst(842,236,372,('#ffffff','#ff8a1f'),28,2,1,'#ff8a1f')+f'<rect y="1046" width="{W}" height="304" fill="{MAR}"/>'+ondas(1066,4))+t(70,452,1000,'Vai dar<br>praia neste<br>sábado?','800 172px/.99 J',INK,'letter-spacing:-7px')+foot('14 praias'+ARROW,'#fff','#e6f8fb')
def praia2():
    li=''.join(f'''<div style="display:flex;align-items:center;height:97px;border-top:2px solid #f0dfb8">{icone(k,66)}<b style="font:700 43px/1 J;letter-spacing:-.8px;margin-left:24px">{n}</b><span style="font:500 28px/1 R;color:{MUTED};margin-left:14px">{uf}</span>
      <span style="margin-left:auto;font:400 31px/1 R;color:{MUTED}">{d}</span><b style="font:800 56px/1 J;letter-spacing:-2px;width:118px;text-align:right">{g}°</b></div>''' for n,uf,g,k,d in SIM)
    return f'background:{AREIA}',t(76,76,928,'Vai, sim.','800 128px/1 J',INK,'letter-spacing:-5px')+t(76,222,928,'Pouca ou nenhuma chance de chuva. Sábado, 2 de janeiro.','400 34px/1.3 R',MUTED)+f'<div style="position:absolute;left:76px;right:76px;top:300px;border-bottom:2px solid #f0dfb8">{li}</div>'+foot('Tem mais'+ARROW)
def praia3():
    li=''.join(f'''<div style="background:#fff;border-radius:30px;padding:38px 36px;margin-bottom:22px;display:flex;align-items:center"><div><b style="font:700 46px/1 J;letter-spacing:-1px">{n}</b><span style="font:500 28px/1 R;color:{MUTED};margin-left:12px">{uf} · {g}°</span><p style="font:400 33px/1 R;color:{MUTED};margin-top:20px">{d}</p></div>
      <b style="margin-left:auto;background:{MAR};color:#fff;border-radius:99px;padding:20px 32px;font:700 36px/1 J;white-space:nowrap">{q}</b></div>''' for n,uf,g,q,d in HORA)
    return 'background:#d9f1f4',t(76,76,940,'Vai, mas tem<br>hora certa.','800 112px/1.02 J',INK,'letter-spacing:-4.5px')+f'<div style="position:absolute;left:76px;right:76px;top:366px">{li}</div>'+foot('E onde não vai dar?'+ARROW)
def praia4():
    return f'background:linear-gradient(180deg,#0a4a6b,{FUNDO})',svg(chuva(150,'#6cc4ff',8,900,.6,lambda x,y:y<205 or (x>930 and y<640)))+t(76,300,940,'Florianópolis,<br>fica para<br>outro dia.','800 128px/1.02 J','#fff','letter-spacing:-5px')+t(76,730,900,'Chuva provável de manhã, à tarde e à noite. Máxima de 26°.','400 42px/1.35 R','#d6e9f5')+f'''<div style="position:absolute;left:76px;right:76px;top:930px;background:rgba(255,255,255,.1);border-radius:28px;padding:34px 36px;color:#fff"><b style="font:700 38px/1.2 J">No mar, ondas de até 1 metro nas 14 praias.</b><p style="font:400 32px/1.4 R;color:#d6e9f5;margin-top:14px">É a média dos institutos. Antes de entrar, olhe a bandeira do guarda-vidas.</p></div>'''+foot('A sua praia? Link na bio','#fff','#d6e9f5')

# ---- Por que a previsão de chuva erra tanto? ----
def erra1():
    return 'background:linear-gradient(200deg,#0e4f86,#071a2b 72%)',svg(chuva(230,'#63b8ff',4,1250,.55,lambda x,y:y<120 or x>960 or 1120<y<1160))+t(70,206,1000,'Por que a<br>previsão<br>de chuva<br>erra tanto?','800 176px/.98 J','#fff','letter-spacing:-7.5px')+t(76,962,880,'Conferimos 27 mil previsões com o que aconteceu de verdade em 121 aeroportos.','400 42px/1.36 R','#d5e6f5')+foot('Arraste'+ARROW,'#fff','#d5e6f5')
def erra2():
    g=''
    for i in range(10):
        f=min(1,max(0,4.4-i)); g+=f'<svg width="80" height="102" viewBox="0 0 40 51"><defs><clipPath id="c{i}"><rect x="0" y="0" width="{4+32*f:.1f}" height="51"/></clipPath></defs><path d="{GOTA}" fill="#dbe5ee"/>'+(f'<path d="{GOTA}" fill="#1b7fe0" clip-path="url(#c{i})"/>' if f else '')+'</svg>'
    return 'background:#fff',t(76,84,930,'No Brasil, em dezembro, quando a maioria dos institutos previa chuva, só choveu em','700 56px/1.24 J',INK,'letter-spacing:-1.6px')+t(62,380,1000,'44%','800 408px/.98 J',HOT,'letter-spacing:-12px')+t(76,836,900,'das vezes.','700 56px/1.2 J',INK,'letter-spacing:-1.6px')+f'<div style="position:absolute;left:76px;top:950px;width:928px;display:flex;justify-content:space-between">{g}</div>'+t(76,1106,928,'64 aeroportos do país, previsão da véspera, de 6 em 6 horas.','400 30px/1.4 R',MUTED)+foot('Por quê?'+ARROW)
def erra3():
    r=random.Random(4); ps=[]
    for j in range(8):
        for i in range(14):
            x,y=103+i*67.2,556+j*62; d=math.hypot((i-8.6)/2.1,(j-3.1)/1.55); ps.append((x,y,21 if d<1 else 17,'#1b7fe0' if d<1 else '#f3c98b',1))
    return 'background:#ffe3b8',svg(pontos(ps))+t(76,84,940,'O motivo<br>é o calor.','800 146px/1 J',INK,'letter-spacing:-6px')+t(76,420,900,'No verão, a chuva cai em pancadas pequenas.','500 42px/1.35 R',INK)+t(76,1076,928,'Molha um bairro e deixa o outro seco.','700 52px/1.2 J',INK,'letter-spacing:-1.4px')+foot('Tem outro motivo'+ARROW,INK,'#7a5a24')
def erra4():
    def painel(x,titulo,f):
        r=random.Random(9); s=''.join(f'<circle cx="{x+44+i*53}" cy="{640+j*53}" r="17" fill="{f(i,j)}"/>' for j in range(8) for i in range(7)); return s+f'<text x="{x+22}" y="584" font-family="J" font-weight="700" font-size="42" fill="{INK}">{titulo}</text>'
    rua={(2,2),(3,2),(2,3),(5,6)}
    return 'background:#e3effa',svg(painel(54,'No computador',lambda i,j:'#6fb2ee')+painel(600,'Na rua',lambda i,j:'#1b7fe0' if (i,j) in rua else '#c9d6e2'))+t(76,84,960,'E os<br>computadores<br>exageram na garoa.','800 100px/1.04 J',INK,'letter-spacing:-4px')+t(76,1076,928,'Em dia quente, eles espalham chuvinha fraca por áreas enormes.','500 42px/1.35 R',INK)+foot('Dá para confiar?'+ARROW,INK,MUTED)
def erra5():
    return 'background:#0a7a5c',t(76,84,930,'Quando nenhum instituto prevê chuva, pode confiar.','700 64px/1.2 J','#fff','letter-spacing:-2px')+t(60,356,1010,'98%','800 436px/.98 J','#ffd34d','letter-spacing:-20px')+t(76,842,900,'Em 98 de cada 100 vezes, não choveu mesmo.','700 56px/1.22 J','#fff','letter-spacing:-1.6px')+t(76,1060,900,'Brasil, dezembro de 2026, nos mesmos aeroportos.','400 32px/1.4 R','#cdeee2')+foot('E o que a gente fez?'+ARROW,'#fff','#cdeee2')
def erra6():
    barra=lambda y,w,c,n,r,cc:f'<div style="position:absolute;left:76px;top:{y}px;width:{w}px;height:128px;border-radius:24px;background:{c};display:flex;align-items:center;padding:0 32px;color:{cc}"><b style="font:800 74px/1 J;letter-spacing:-3px">{n}</b><span style="font:500 34px/1 R;margin-left:22px;white-space:nowrap">{r}</span></div>'
    return 'background:#fff',t(76,84,940,'Mudamos<br>a conta.','800 146px/1 J',INK,'letter-spacing:-6px')+t(76,412,920,'Garoa em dia quente não vale mais como chuva. O acerto da “chuva provável” subiu:','400 42px/1.36 R',INK)+barra(574,int(928*.44/.62),'#e6edf3','44%','antes',INK)+barra(720,int(928*.59/.62),'#1b7fe0','59%','agora','#fff')+t(76,908,920,'Ainda não é perfeito. Por isso o site mostra quantos institutos concordam com a previsão da sua cidade.','400 42px/1.36 R',INK)+t(76,1120,920,'De graça, no link da bio.','700 46px/1.2 J','#0b66bb','letter-spacing:-1.2px')+foot()

# ---- as outras séries ----
def placar():
    lado=lambda x,n,r,c:t(x,470,540,n,'800 560px/.96 J',c,'letter-spacing:-26px;text-align:center')+t(x,1024,540,r,'800 54px/1 J',c,'text-align:center;letter-spacing:-1px')
    return 'background:linear-gradient(90deg,#0b57ad 50%,#ffc531 50%)',svg(chuva(40,'#7cc2ff',11,1350,.4).replace('<line','<line clip-path="url(#e)"')+'<defs><clipPath id="e"><rect width="540" height="1350"/></clipPath></defs>')+f'<div style="position:absolute;left:0;top:0;width:100%;height:330px;background:{INK}"></div>'+t(76,76,930,'Vai chover em<br>Belo Horizonte?','800 92px/1.04 J','#fff','letter-spacing:-3.6px')+lado(0,'3','CHOVE','#fff')+lado(540,'4','NÃO CHOVE',INK)+f'<div style="position:absolute;left:466px;top:676px;width:148px;height:148px;border-radius:50%;background:#fff;display:grid;place-items:center;font:800 124px/1 J;color:{INK}">×</div>'+f'<div style="position:absolute;left:0;bottom:0;width:100%;height:196px;background:{INK}"></div>'+foot('Sábado à tarde · 7 institutos','#fff','#c9d8e6')
def quentes():
    li=''.join(f'<div style="display:flex;align-items:baseline;border-top:2px solid rgba(255,255,255,.35);padding:23px 0 21px"><b style="font:700 50px/1 J;letter-spacing:-1.2px">{n}</b><span style="font:500 31px/1 R;margin-left:14px;opacity:.9">{u}</span><b style="margin-left:auto;font:800 60px/1 J;letter-spacing:-2px">{g}°</b></div>' for n,u,g in (('Petrolina','PE',37),('Barreiras','BA',37),('Laranjal do Jari','AP',37),('Picos','PI',36),('Caicó','RN',36),('Ribeirão Preto','SP',36)))
    return 'background:linear-gradient(180deg,#ff8a1f,#e2492f 78%)',svg(burst(1000,64,262,('#ffe08a','#ffc531'),24,6,.95,'#ffe9ad'))+t(76,112,900,'Onde vai<br>fazer mais<br>calor amanhã','800 128px/1 J','#fff','letter-spacing:-5.5px')+f'<div style="position:absolute;left:76px;right:76px;top:566px;color:#fff;border-bottom:2px solid rgba(255,255,255,.35)">{li}</div>'+foot('Entre 93 cidades','#fff','#ffe9d6')
def mundo():
    return 'background:linear-gradient(180deg,#ff8a1f 0%,#ffb13d 50%,#cfe9ff 50%,#8cc3f2 100%)',svg(burst(930,150,250,('#fff1c9','#ffd873'),22,3,.9,'#fff1c9')+pontos([(random.Random(i).uniform(0,W),y,random.Random(i+7).uniform(5,13),'#fff',.85) for i in range(95) for y in [random.Random(i+99).uniform(700,H)] if y<745 or (y<1150 and random.Random(i).uniform(0,W)>880)]))+t(60,96,900,'38°','800 400px/.96 J','#fff','letter-spacing:-20px')+t(76,500,900,'Teresina, Brasil','700 62px/1 J','#fff','letter-spacing:-1.6px')+f'<div style="position:absolute;left:76px;top:630px;background:{INK};color:#fff;border-radius:99px;padding:24px 40px;font:700 44px/1 J;letter-spacing:-1px">No mesmo minuto</div>'+t(60,716,980,'−18°','800 380px/.96 J','#0a3f6e','letter-spacing:-20px')+t(76,1092,900,'Hohhot, China','700 62px/1 J','#0a3f6e','letter-spacing:-1.6px')+foot('1º/1, às 17h','#0a3f6e','#0a3f6e')
def mito():
    sel=lambda x,s,b,c:f'<div style="position:absolute;left:{x}px;top:1008px;width:452px;height:150px;border-radius:30px;background:{b};color:{c};display:grid;place-items:center;font:800 62px/1 J;letter-spacing:-1.6px">{s}</div>'
    return 'background:#ff6b57',t(76,112,930,'Mito ou verdade?','700 50px/1 J','#4a0f07','letter-spacing:-1.2px')+t(76,226,950,'“30% de chance de chuva” quer dizer que chove em 30% da cidade?','800 112px/1.07 J','#fff','letter-spacing:-4.4px')+sel(76,'Mito','#fff','#c0321f')+sel(552,'Verdade','#4a0f07','#fff')+foot('Responda nos comentários','#fff','#ffe3de')
ESTADOS=json.loads((AQUI/'mapa_estados.json').read_text())['estados']
def brasil(dia='Sábado, 2 de janeiro'):
    k=20.8; X=lambda lon:(lon+74.1)*k+132; Y=lambda lat:(5.4-lat)*k*1.03+346
    m=''.join('<path d="'+''.join('M'+'L'.join(f'{X(a):.1f} {Y(b):.1f}' for a,b in pol)+'Z' for pol in e['p'])+'"/>' for e in ESTADOS.values())
    return 'background:linear-gradient(180deg,#0b4f93,#1d84d8 70%,#2f9be8)',svg(f'<g fill="#0fc59a" stroke="#eafff8" stroke-width="2.4" stroke-linejoin="round">{m}</g>')+t(76,92,900,'Previsão de amanhã','700 46px/1 J','#ffe08a','letter-spacing:-.8px')+t(70,158,960,'Brasil','800 176px/1 J','#fff','letter-spacing:-7px')+t(560,262,450,dia,'500 38px/1 R','#dcecfb','text-align:right')+foot('As 5 regiões'+ARROW,'#fff','#dcecfb')
PECAS={'praia-1':praia1,'praia-2':praia2,'praia-3':praia3,'praia-4':praia4,'chuva-1':erra1,'chuva-2':erra2,'chuva-3':erra3,'chuva-4':erra4,'chuva-5':erra5,'chuva-6':erra6,'placar':placar,'calor':quentes,'mundo':mundo,'mito':mito,'brasil':brasil}
async def main(out,so=None):
    out=Path(out); out.mkdir(parents=True,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); pg=await b.new_page(viewport={'width':W,'height':H})
        for n,f in PECAS.items():
            if so and n not in so: continue
            bg,html=f(); await pg.set_content(f'<html lang="pt-BR"><style>{FONTS}*{{box-sizing:border-box;margin:0}}body{{width:{W}px;height:{H}px;overflow:hidden;position:relative;{bg};font-family:R;color:{INK}}}svg.bg{{position:absolute;inset:0}}</style><body>{html}</body></html>')
            await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(200)
            fora=await pg.evaluate("[...document.querySelectorAll('div,b,span,p')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>1062||r.bottom>1352||r.left<30)&&getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)'&&e.textContent.trim()&&!e.closest('svg')}).map(e=>e.textContent.trim().slice(0,30)).slice(0,4)")
            await pg.screenshot(path=str(out/f'{n}.png')); print(n,fora or '')
        await b.close()
if __name__=='__main__': asyncio.run(main(sys.argv[1],sys.argv[2:]))
