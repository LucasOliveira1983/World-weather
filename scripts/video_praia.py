"""Reel e Short "Vai dar praia neste sábado?" (1080 x 1920, uns 25 segundos, com narração), com os números do dia.

uso: python3 scripts/video_praia.py <numeros.json> <arquivo.mp4>
     python3 scripts/video_praia.py <numeros.json> <pasta> quadros 0 p2+1 p4+1     só esses momentos, em JPG, para conferir
numeros.json: node scripts/numeros.mjs regioes AAAA-MM-DD. Conta o dia das 6h às 18h: sem chuva ou pouca chance de manhã e à tarde = vai dar praia.
"""
import asyncio, datetime as dt, json, sys
import numpy as np
import video_chuva as base
from especiais_instagram import MAR, icone
from pecas_instagram import FONTS, LOGO, INK, MUTED, burst
from roteiro import MES, SEMANA, SITE, lista
from som_previsao import SR, filtro, misturar
PRAIAS=['Rio de Janeiro','Fortaleza','Porto Seguro','Natal','Vitória','São Luís','Aracaju','Maceió','Cabo Frio','Santos','Salvador','Recife','João Pessoa','Florianópolis']
U='zero um dois três quatro cinco seis sete oito nove dez onze doze treze catorze quinze dezesseis dezessete dezoito dezenove vinte'.split(); D={2:'vinte',3:'trinta',4:'quarenta'}
n_=lambda n:U[n] if n<=20 else D[n//10]+(' e '+U[n%10] if n%10 else ''); praias=lambda n:{1:'uma',2:'duas'}.get(n,n_(n))
DIZ={'heavy':'Chuva forte','likely':'Chuva provável','maybe':'Pode chover'}
def ler(f):
    d=json.load(open(f,encoding='utf-8')); cs={c['name']:dict(c,uf=s['uf']) for r in d['regions'] for s in r['states'] for c in s['cities']}; g={'sim':[],'hora':[],'nao':[]}
    for c in (cs[n] for n in PRAIAS):
        p={x['key']:x for x in c['parts']}; m,a=p['morning'],p['afternoon']; molha=[x['a'] in DIZ for x in (m,a)]; sol=[x['sky'] in ('clear','partly') for x in (m,a)]
        c['ceu']='céu nublado' if not any(sol) else 'sol entre nuvens' if all(sol) else 'sol à tarde' if sol[1] else 'sol de manhã'; c['sol']=any(sol)
        if not any(molha): g['sim'].append(c)
        elif all(molha): c['diz']=DIZ[max((m,a),key=lambda x:x['yes'])['a']]; g['nao'].append(c)
        else: c['ir']='De manhã' if molha[1] else 'À tarde'; c['diz']=DIZ[(a if molha[1] else m)['a']]+(' à tarde' if molha[1] else ' de manhã'); g['hora'].append(c)
    for k in g: g[k].sort(key=lambda c:-c['max'])
    return d,g
def preparar(f):
    d,g=ler(f); dia=dt.date.fromisoformat(d['date']); sem=SEMANA[dia.weekday()]; neste=('neste ' if sem in ('sábado','domingo') else 'nesta ')+sem; total=sum(map(len,g.values())); q=g['sim'][0]; no=lambda c:('no ' if c['name']=='Rio de Janeiro' else 'em ')+c['name']
    T=[('p1',.12,f'Vai dar praia {neste}?'),('p2',.35,f"Em {praias(len(g['sim']))} das {praias(total)} praias que conferimos, vai, sim."),('p3',.25,f"Faz mais calor {no(q)}: {n_(q['max'])} graus.")]
    for ir,fala in (('De manhã','é melhor ir de manhã.'),('À tarde','é melhor ir à tarde.')):
        x=[c['name'] for c in g['hora'] if c['ir']==ir]
        if x: T.append(('p4' if ir=='À tarde' or not any(k=='p4' for k,_,_ in T) else 'p4b',.5,f'Em {lista(x)}, {fala}'))
    if g['nao']: T.append(('p5',.5,f"Em {lista(c['name'] for c in g['nao'])}, fica para outro dia: {g['nao'][0]['diz'].lower()} o dia todo."))
    T.append(('p6',.5,f'E a sua praia? Veja de graça no {SITE}.')); return d,g,T,neste,dia
def html(d,g,neste,dia):
    l=lambda x,y,w,txt,fonte,cor=INK,extra='',i='':f'<div {f"id={i}" if i else ""} style="position:absolute;left:{x}px;top:{y}px;width:{w}px;font:{fonte};color:{cor};{extra}">{txt}</div>'
    h=min(104,1030//max(1,len(g['sim']))); um=len({c['ir'] for c in g['hora']})==1; sem=neste.split(' ')[1].split('-')[0]
    li=''.join(f'''<div id="s{i}" style="display:flex;align-items:center;height:{h}px;border-top:2px solid #f0dfb8">{icone('sol' if c['sol'] else 'nuvem',66)}<b style="font:700 45px/1 J;letter-spacing:-.9px;margin-left:22px;white-space:nowrap">{c['name']}</b><span style="font:500 29px/1 R;color:{MUTED};margin-left:12px">{c['uf']}</span><span style="margin-left:auto;font:400 31px/1 R;color:{MUTED};white-space:nowrap">{c['ceu']}</span><b style="font:800 62px/1 J;letter-spacing:-2.4px;width:126px;text-align:right">{c['max']}°</b></div>''' for i,c in enumerate(g['sim']))
    ho=''.join(f'''<div id="h{i}" style="background:#fff;border-radius:34px;padding:42px 38px;margin-bottom:26px;display:flex;align-items:center"><div><b style="font:700 54px/1 J;letter-spacing:-1.4px">{c['name']}</b><span style="font:500 31px/1 R;color:{MUTED};margin-left:14px">{c['uf']} · {c['max']}°</span><p style="font:400 38px/1 R;color:{MUTED};margin-top:22px">{c['diz']}</p></div><b style="margin-left:auto;background:{MAR};color:#fff;border-radius:99px;padding:22px 34px;font:700 40px/1 J;white-space:nowrap">{c['ir']}</b></div>''' for i,c in enumerate(g['hora']))
    nao=g['nao']; nomes='<br>'.join(c['name'] for c in nao)+(',' if nao else ''); mar=f'<svg class="t" width="1080" height="1920"><g class="sol">{burst(820,420,380,("#ffffff","#ff8a1f"),28,2,1,"#ff8a1f")}</g><rect y="1420" width="1080" height="500" fill="{MAR}"/><g class="ondas"></g></svg>'
    return f'''<html lang="pt-BR"><style>{FONTS}*{{box-sizing:border-box;margin:0}}body{{width:1080px;height:1920px;overflow:hidden;background:#ffbf2b}}section{{position:absolute;inset:0;width:1080px;height:1920px;overflow:hidden;color:{INK}}}svg.t{{position:absolute;inset:0}}</style><body>
    <section id="A" style="background:linear-gradient(180deg,#ffbf2b 0%,#ffd873 55%,#ffe7ae 74%)">{mar}{l(70,790,1000,f'Vai dar<br>praia {neste.split(" ")[0]}<br>{sem}?','800 180px/1 J',INK,'letter-spacing:-7.6px;white-space:nowrap','a0')}</section>
    <section id="B" style="background:#fff6e0">{l(72,262,940,'Vai, sim.','800 150px/1 J',INK,'letter-spacing:-6px','b0')}<div style="position:absolute;left:76px;right:76px;top:448px;border-bottom:2px solid #f0dfb8">{li}</div></section>
    <section id="C" style="background:#d9f1f4">{l(72,270,960,('Vai, mas<br>'+g['hora'][0]['ir'].lower()+'.') if g['hora'] and um else 'Vai, mas tem<br>hora certa.','800 150px/1.02 J',INK,'letter-spacing:-6px','c0')}<div style="position:absolute;left:76px;right:76px;top:640px">{ho}</div></section>
    <section id="D" style="background:linear-gradient(180deg,#0a4a6b,#062c40)"><svg class="t" width="1080" height="1920" id="chuva"></svg>{l(72,420,980,nomes+'<br>fica para<br>outro dia.',f'800 {140 if len(nao)<3 else 104}px/1.03 J','#fff','letter-spacing:-5.6px','d0')}{l(76,980 if len(nao)<3 else 1080,900,f"{nao[0]['diz']} de manhã e à tarde. Máxima de {nao[0]['max']}°." if len(nao)==1 else 'Chuva de manhã e à tarde.','500 54px/1.32 R','#d6e9f5','','d1')}</section>
    <section id="E" style="background:linear-gradient(180deg,#ffbf2b 0%,#ffd873 55%,#ffe7ae 74%)">{mar}{l(70,640,1000,'E a sua<br>praia?','800 204px/.99 J',INK,'letter-spacing:-8.6px','e0')}<div id="fim" style="position:absolute;left:76px;top:1096px;width:928px;height:190px;border-radius:46px;background:#0b66bb;color:#fff;display:flex;align-items:center;gap:30px;padding:0 40px"><img src="{LOGO}" width="112" height="112" style="background:#fff;border-radius:28px;padding:13px"><div><b style="font:800 59px/1 J;letter-spacing:-2px;white-space:nowrap">worldweather.com.br</b><p style="font:500 40px/1 R;margin-top:16px;color:#d8eafb">De graça, para qualquer cidade</p></div></div>{l(76,1316,930,f"Previsão de {d['when'].replace('1/','1º/',1) if d['when'].startswith('1/') else d['when']}. Pode mudar.",'500 36px/1.3 R','#6b4f1e','','e1')}</section></body></html>'''
JS=base.JS.split('function quadro')[0]+r'''
const mar=()=>{let c='';for(let j=0;j<11;j++)for(let i=0;i<33;i++){const x=-20+(j%2)*17+i*34,y=1446+j*44+14*Math.sin(x/92+j*.9+now*1.9);c+=`<circle cx="${x}" cy="${y.toFixed(1)}" r="${(9-j*.28).toFixed(1)}" fill="#fff" opacity="${(.62-.045*j).toFixed(2)}"/>`}document.querySelectorAll('.ondas').forEach(e=>e.innerHTML=c);document.querySelectorAll('.sol').forEach(e=>e.setAttribute('transform',`translate(820 420) rotate(${(now*7).toFixed(2)}) scale(${(1+.02*Math.sin(now*2.2)).toFixed(3)}) translate(-820 -420)`))};
function quadro(t){ now=t; const s={A:-9}; s.B=T.p2[0]-.4; if(T.p4)s.C=T.p4[0]-.45; if(T.p5)s.D=T.p5[0]-.45; s.E=T.p6[0]-.45; const ks=Object.keys(s);
  ['B','C','D','E'].forEach(k=>{if(!(k in s))$(k).style.display='none'});
  ks.forEach((k,i)=>{const q=(t-s[k])/.55,e=$(k),prox=ks[i+1];e.style.display=q<=0||(prox&&t>s[prox]+.6)?'none':'block';const z=q>=1?1:q<0?0:1-Math.pow(1-q,2.4);e.style.clipPath=q>=1?'none':`circle(${z*1260}px at 540px 1000px)`});
  mar(); $('a0').style.transform=`scale(${1+.01*Math.sin(t*1.6)})`; $('a0').style.transformOrigin='left center';
  if('B' in s){const a=T.p2[0],f=T.p3;entra('b0',a-.3);const n=document.querySelectorAll('[id^=s]').length;for(let i=0;i<n;i++){const e=$('s'+i);if(!e)continue;const k=R(a+.05+i*.17,.4);e.style.opacity=k;e.style.transform=`translateX(${(1-k)*-70}px)`}const u=$('s0');if(u){const k=R(f[0]-.1,.4)*(1-R((T.p4||T.p5||T.p6)[0]-.3,.3));u.style.background=`rgba(255,177,31,${(.42*k).toFixed(2)})`;u.style.boxShadow=`0 0 0 ${(14*k).toFixed(1)}px rgba(255,177,31,${(.42*k).toFixed(2)})`;u.style.borderRadius='10px'}}
  if(s.C){const a=T.p4[0];entra('c0',a-.3);for(let i=0;i<8;i++)if($('h'+i))entra('h'+i,a-.05+i*.3,.45,70)}
  if(s.D){entra('d0',T.p5[0]-.3);entra('d1',T.p5[0]+(T.p5[1]-T.p5[0])*.5,.4);let c='';for(let n=0;n<150;n++){const k=.5+.5*azar(n),x=azar(n+500)*1240-60,v=1150*k+500,y=((azar(n+900)*2100+t*v)%2100)-120,d=y>360&&y<1180&&x<1010;c+=`<line x1="${(x-y*.12).toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x-y*.12-15*k).toFixed(0)}" y2="${(y+84*k).toFixed(0)}" stroke="#6cc4ff" stroke-width="${(7*k).toFixed(1)}" stroke-linecap="round" opacity="${((d?.14:.55)*k).toFixed(2)}"/>`}$('chuva').innerHTML=c}
  {const a=T.p6[0];entra('e0',a-.3);const k=R(a+(T.p6[1]-a)*.28,.5);$('fim').style.opacity=k;$('fim').style.transform=`translateY(${(1-k)*60}px)`;entra('e1',a+(T.p6[1]-a)*.4,.4)}
}'''
def som(T,falas,dur):
    y=misturar(falas,dur,[T[k][0]-.45 for k in ('p2','p4','p5','p6') if k in T]); N=y.shape[1]; x=np.arange(N)/SR; r=np.random.default_rng(5); ruido=lambda b:np.stack([filtro(r.standard_normal(N),'band',b) for _ in (0,1)]); faixa=lambda a,z:np.clip((x-a)/.5,0,1)*np.clip((z-x)/.7,0,1)
    onda=ruido([250,2600])*(.35+.65*np.sin(np.pi*((x+.4)%3.4)/3.4)**2)*(faixa(-1,T['p2'][0])+faixa(T['p6'][0]-.3,dur+1))*.03
    return np.clip(y+onda+(ruido([900,7000])*faixa(T['p5'][0]-.3,T['p6'][0]-.1)*.016 if 'p5' in T else 0),-.97,.97)
if __name__=='__main__':
    if len(sys.argv)<3: sys.exit(__doc__)
    d,g,texto,neste,dia=preparar(sys.argv[1]); print({k:[(c['name'],c['max'],c.get('ir') or c.get('diz') or c['ceu']) for c in v] for k,v in g.items()}); print(*(s for _,_,s in texto),sep='\n')
    base.TEXTO=texto; base.html=lambda:html(d,g,neste,dia); base.JS=JS; base.som=som; asyncio.run(base.main(*sys.argv[2:]))
