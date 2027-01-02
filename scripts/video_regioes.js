// Desenha um quadro do vídeo da previsão por região (1080 x 1920). O mesmo instante dá sempre o mesmo desenho.
// Azul-petróleo é sempre o lugar de que se está falando. O mapa vem de scripts/mapa_estados.json (Natural Earth, domínio público).
const W=1080,H=1920,CX=40,CW=890,BASE=1560,TOPO=322
const INK='#0b1b2a',MUTED='#52667a',LINE='#dce4eb',BLUE='#0b66bb',TEAL='#00b3a1'
const {sin,cos,PI,pow,min,max,round,abs,hypot}=Math
const clamp=v=>max(0,min(1,v)),lerp=(a,b,k)=>a+(b-a)*k,seg=(t,a,b)=>clamp((t-a)/(b-a)),io=k=>k<.5?4*k*k*k:1-pow(2-2*k,3)/2,out=k=>1-pow(1-k,3),sm=k=>k*k*(3-2*k),back=k=>1+2.2*pow(k-1,3)+1.2*pow(k-1,2)
const Y=f=>Math.log(Math.tan(PI/4+f*PI/360))*180/PI
let D,S,cv,g,logo,est,viz,fundo,mask,mg,drops
const path=aneis=>{const p=new Path2D();for(const r of aneis){r.forEach(([x,y],i)=>i?p.lineTo(x,-Y(y)):p.moveTo(x,-Y(y)));p.closePath()}return p}
async function init(d,mapa){
  D=d; S=d.segs; est=Object.fromEntries(Object.entries(mapa.estados).map(([k,e])=>[k,{b:e.b,p:path(e.p)}])); viz=path(mapa.vizinhos)
  await Promise.all(['800 100px J','700 50px J','400 40px R','500 40px R','700 40px R'].map(f=>document.fonts.load(f,'Vãoéçà°0')))
  logo=new Image(); logo.src=D.logo; await logo.decode(); const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c}
  cv=mk(); g=cv.getContext('2d',{willReadFrequently:true}); mask=mk(); mg=mask.getContext('2d',{willReadFrequently:true}); fundo=mk(); const f=fundo.getContext('2d'),G=f.createLinearGradient(0,0,0,H); [[0,'#0a4f94'],[.3,'#0f73d0'],[.72,'#2f97e6'],[1,'#0f73d0']].forEach(x=>G.addColorStop(...x)); f.fillStyle=G; f.fillRect(0,0,W,H)
  const n=f.getImageData(0,0,W,H); let s=7; for(let i=0;i<n.data.length;i+=4){s=s*16807%2147483647;const v=(s%5)-2;n.data[i]+=v;n.data[i+1]+=v;n.data[i+2]+=v} f.putImageData(n,0,0)
  s=11; const r=()=>(s=s*16807%2147483647)/2147483647; drops=Array.from({length:150},()=>({x:r()*W,p:r(),v:.95+r()*.5,l:26+r()*30,w:2.4+r()*2,a:.35+r()*.5}))
  const uni=l=>l.reduce((a,b)=>[min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3])]),rb=uni(D.states.map(x=>est[x.uf].b))
  S.forEach(x=>{
    if(x.tipo=='panorama'){font('800 60px J',-2);x.px=60;x.l=linhas(x.manchete,CW-76);if(x.l.length>2){font('800 52px J',-1.6);x.px=52;x.l=linhas(x.manchete,CW-76)}}
    x.st=D.states.find(q=>q.uf==x.uf); x.h=x.tipo=='estado'?134+x.st.cities.length*linha(x.st)+56:x.tipo=='panorama'?round(140+x.l.length*x.px*1.14+150+44):0; x.topo=x.h?BASE-x.h:H
    if(x.tipo=='abertura'||x.tipo=='fecho'){x.cam=x.tipo=='fecho'?{x:-54.4,y:14.9,z:18.6,ax:560,ay:515}:{x:-54.4,y:14.9,z:20.2,ax:540,ay:1185};return}
    const b=x.st?est[x.uf].b:rb,w=b[2]-b[0],h=Y(b[3])-Y(b[1]),alto=x.topo-40-TOPO,px=x.st?120:70,py=x.st?74:34
    x.cam={x:(b[0]+b[2])/2,y:-(Y(b[3])+Y(b[1]))/2,z:min((W-2*px)/w,(alto-2*py)/h,x.st?235:200),ax:540,ay:TOPO+alto/2}
    x.pins=pinos(x,x.st?x.st.cities:D.states.map(q=>q.cities[0]),x.topo-30)
  })
  return S.at(-1).t1
}
const linha=s=>s.cities.length>4?82:88
function font(f,ls=0,ws=0){g.font=f;g.letterSpacing=ls+'px';g.wordSpacing=ws+'px'}
function fit(s,w,px,f,ls=0){font(f(px),ls);const k=min(1,w/g.measureText(s).width);font(f(px*k),ls*k);return px*k}
const txt=(s,x,y,c=INK,al='left')=>{g.fillStyle=c;g.textAlign=al;g.fillText(s,x,y);g.textAlign='left'}
// onde pôr a etiqueta de cada cidade: perto do ponto certo do mapa, sem cobrir as outras
function pinos(x,cs,chao){
  const c=x.cam,small=!x.st,P=cs.map(q=>({q,x:c.ax+(q.lon-c.x)*c.z,y:c.ay+(-Y(q.lat)-c.y)*c.z})),feitos=[]
  P.forEach(p=>{if(small){p.w=150;p.h=66}else{font('700 27px R');const a=g.measureText(p.q.short).width;font('800 46px J',-1.5);p.w=88+max(a,g.measureText(p.q.max+'°').width)+22;p.h=92}})
  for(const p of [...P].sort((a,b)=>a.y-b.y)){
    let best=[1e9]
    for(const R of [0,18,40,70,105,145,190])for(let k=0;k<16;k++){
      const o=k/16*2*PI-PI/2,cx=p.x+cos(o)*(p.w/2+R+(R?0:14)),cy=p.y+sin(o)*(p.h/2+R+(R?0:14)),a={x:cx-p.w/2,y:cy-p.h/2,w:p.w,h:p.h}; let custo=R*1.1+(abs(cos(o))>.9||abs(sin(o))>.9?0:6)
      for(const f of feitos){const ox=min(a.x+a.w+10,f.x+f.w)-max(a.x-10,f.x),oy=min(a.y+a.h+10,f.y+f.h)-max(a.y-10,f.y);if(ox>0&&oy>0)custo+=400+ox*oy}
      for(const q of P){const dx=max(a.x-q.x,0,q.x-a.x-a.w),dy=max(a.y-q.y,0,q.y-a.y-a.h);if(hypot(dx,dy)<14)custo+=q==p?500:320}
      custo+=9*(max(0,24-a.x)+max(0,a.x+a.w-(W-24))+max(0,TOPO-6-a.y)+max(0,a.y+a.h-chao)); if(custo<best[0])best=[custo,a]
    }
    p.a=best[1]; feitos.push(p.a)
  }
  return P
}
const SUNP=[...Array(8)].map((_,i)=>i*PI/4),CLOUD=new Path2D('M9.6 24h13.6a4.6 4.6 0 0 0 .6-9.15 6.6 6.6 0 0 0-12.55-1.6A5.4 5.4 0 0 0 9.6 24z'),MOON=new Path2D('M20.5 6.2a9.6 9.6 0 1 0 5.3 15.6A8.2 8.2 0 0 1 20.5 6.2z')
function icon(sky,x,y,s,t,night){
  g.save(); g.translate(x,y); g.scale(s/32,s/32)
  const sun=(k,a,b)=>{g.save();g.translate(a,b);g.scale(k,k);if(night){g.fillStyle='#5b7fb0';g.translate(-15.5,-16);g.fill(MOON)}else{g.fillStyle='#f5a524';g.beginPath();g.arc(0,0,6.2,0,2*PI);g.fill();g.strokeStyle='#f5a524';g.lineWidth=2.5;g.lineCap='round';g.rotate(t*.35);for(const o of SUNP){g.beginPath();g.moveTo(cos(o)*9.2,sin(o)*9.2);g.lineTo(cos(o)*12.2,sin(o)*12.2);g.stroke()}}g.restore()},cloud=(b,c)=>{g.save();g.translate(0,b);g.fillStyle=c;g.fill(CLOUD);g.restore()}
  const rainy=n=>{g.strokeStyle='#1782e0';g.lineWidth=2.5;g.lineCap='round';[10.5,16,21.5].slice(0,n).forEach((a,i)=>{const u=(t*1.5+i*.37)%1;g.globalAlpha=min(1,(1-u)*3,u*6+.25);g.beginPath();g.moveTo(a-u*1.2,23.6+u*3);g.lineTo(a-u*1.2-1.2,26.9+u*3);g.stroke()});g.globalAlpha=1}
  if(sky=='clear')sun(1.08,16,16); if(sky=='partly'){sun(.8,20.5,11);cloud(2.5,'#a9bccd')} if(sky=='cloudy'){g.save();g.translate(4.5,-4.5);g.scale(.86,.86);g.fillStyle='#8fa5b8';g.fill(CLOUD);g.restore();cloud(2,'#b9c9d7')}
  if(sky=='showers'){if(!night)sun(.68,21.5,8.6);rainy(2);cloud(-1.5,'#a9bccd')} if(sky=='rain'){rainy(3);cloud(-2.5,'#7e95a9')} if(sky=='snow'){cloud(-2,'#b9c9d7')} g.restore()
}
const at=t=>{let i=0;while(i<S.length-1&&t>=S[i+1].t0)i++;return i}
const V=.9 // duração do voo entre dois lugares, no começo de cada trecho
const deriva=(x,t)=>x.pins?x.cam:{...x.cam,z:x.cam.z*(1+.045*seg(t,x.t0,x.t1))}
function cam(t){const i=at(t),b=deriva(S[i],t);if(!i)return b;const a=deriva(S[i-1],S[i].t0),k=io(seg(t,S[i].t0,S[i].t0+V));if(k>=1)return b
  const zz=a.z*pow(b.z/a.z,k),q=abs(a.z-b.z)<.01?k:1-(1/zz-1/b.z)/(1/a.z-1/b.z),d=hypot(b.x-a.x,b.y-a.y)*min(a.z,b.z),hop=S[i].tipo=='estado'&&S[i-1].tipo=='estado'?min(.35,d/2600):0
  return{x:lerp(a.x,b.x,q),y:lerp(a.y,b.y,q),z:zz*(1-hop*sin(PI*k)),ax:lerp(a.ax,b.ax,k),ay:lerp(a.ay,b.ay,k)}}
function mapa(t){
  const c=cam(t),i=at(t),s=S[i],k=i?sm(seg(t,s.t0,s.t0+.6)):1,foco=(x,uf)=>x.tipo=='estado'?+(x.uf==uf):1,reg=new Set(D.states.map(q=>q.uf))
  mg.setTransform(1,0,0,1,0,0); mg.globalCompositeOperation='source-over'; mg.globalAlpha=1; mg.clearRect(0,0,W,H); mg.setTransform(c.z,0,0,c.z,c.ax-c.x*c.z,c.ay-c.y*c.z); mg.lineJoin='round'
  mg.fillStyle='rgba(255,255,255,.13)'; mg.fill(viz,'evenodd'); mg.strokeStyle='rgba(255,255,255,.2)'; mg.lineWidth=2/c.z; mg.stroke(viz)
  const ativos=[]; for(const uf in est){const f=reg.has(uf)?lerp(i?foco(S[i-1],uf):1,foco(s,uf),k):0; if(f>.01)ativos.push([uf,f]); mg.fillStyle=`rgba(255,255,255,${reg.has(uf)?.42:.24})`; mg.fill(est[uf].p,'evenodd'); mg.strokeStyle='rgba(255,255,255,.55)'; mg.lineWidth=2.4/c.z; mg.stroke(est[uf].p)}
  for(const [uf,f] of ativos){mg.globalAlpha=f; mg.fillStyle=TEAL; mg.fill(est[uf].p,'evenodd'); mg.strokeStyle='#fff'; mg.lineWidth=(s.tipo=='estado'?5.5:3.4)/c.z; mg.stroke(est[uf].p)} mg.globalAlpha=1
  // chuva só dentro do estado de que se fala, quando ela é provável na maior parte dele
  if(s.tipo=='estado'&&s.chove){mg.save();mg.clip(est[s.uf].p,'evenodd');mg.setTransform(1,0,0,1,0,0);mg.lineCap='round';mg.strokeStyle='#d9f4ff';const f=k*(1-sm(seg(t,s.t1-.3,s.t1)));for(const d of drops){const u=(d.p+t*d.v)%1,y=280+u*1000;mg.globalAlpha=f*d.a*.75;mg.lineWidth=d.w;mg.beginPath();mg.moveTo(d.x-u*120,y);mg.lineTo(d.x-u*120-d.l*.16,y+d.l);mg.stroke()}mg.restore()}
  // o título fica sempre limpo; embaixo, o mapa passa por trás do cartão
  const v=s.tipo=='abertura'?1-sm(seg(t,s.t1-.1,s.t1)):i==1?1-k:0; if(v<1){mg.setTransform(1,0,0,1,0,0);mg.globalCompositeOperation='destination-in';const G=mg.createLinearGradient(0,250,0,350);G.addColorStop(0,`rgba(0,0,0,${v})`);G.addColorStop(1,'#000');mg.fillStyle=G;mg.fillRect(0,0,W,H)}
  g.drawImage(mask,0,0)
}
function caixa(x,y,w,h,r,sombra=.26){g.save();g.shadowColor=`rgba(4,28,54,${sombra})`;g.shadowBlur=26;g.shadowOffsetY=8;g.fillStyle='#fff';g.beginPath();g.roundRect(x,y,w,h,r);g.fill();g.restore()}
function etiquetas(s,t){
  if(!s.pins)return; const i=S.indexOf(s); s.pins.forEach((p,n)=>{
    const a=s.t0+(i?V*.72:0)+n*.07,k=seg(t,a,a+.38),z=1-seg(t,s.t1-.02,s.t1+.16); if(k<=0||z<=0)return; const e=back(k)*z,q=p.q,b=p.a,cx=b.x+b.w/2,cy=b.y+b.h/2
    g.save(); g.globalAlpha=min(1,k*3)*z; g.strokeStyle='#fff'; g.lineWidth=5; g.lineCap='round'; g.beginPath(); g.moveTo(p.x,p.y); g.lineTo(lerp(p.x,cx,.8),lerp(p.y,cy,.8)); g.stroke(); g.fillStyle=INK; g.beginPath(); g.arc(p.x,p.y,11,0,2*PI); g.fill(); g.lineWidth=5; g.stroke()
    g.translate(cx,cy); g.scale(e,e); g.translate(-cx,-cy); caixa(b.x,b.y,b.w,b.h,s.st?24:20,.3)
    if(s.st){icon(q.sky,b.x+10,b.y+13,66,t,q.noite);font('700 27px R');txt(q.short,b.x+84,b.y+35,MUTED);font('800 46px J',-1.5);txt(q.max+'°',b.x+83,b.y+78)}else{icon(q.sky,b.x+9,b.y+7,52,t,q.noite);font('800 40px J',-1.2);txt(q.max+'°',b.x+68,b.y+47)}
    g.restore()})
}
const COR={likely:BLUE,heavy:BLUE,maybe:'#2b7fc4',slim:MUTED,dry:'#066359'}
function linhas(s,maxw){const o=[];let l='';for(const p of s.split(' ')){const n=l?l+' '+p:p;if(g.measureText(n).width>maxw&&l){o.push(l);l=p}else l=n}o.push(l);return o}
function cartao(t){
  const i=at(t),s=S[i],a=S[max(0,i-1)],k=i?io(seg(t,s.t0,s.t0+.55)):1,topo=lerp(a.topo,s.topo,k); if(topo>=H-4)return
  caixa(CX,topo,CW,BASE-topo+lerp(a.h?0:H-BASE,s.h?0:H-BASE,k),44,.3)
  g.save(); g.beginPath(); g.roundRect(CX,topo,CW,H,44); g.clip()
  const some=1-sm(seg(t,s.t0,s.t0+.16)); if(some>0&&i&&a.h){g.save();g.globalAlpha=some;conteudo(a,a.t1+9,topo);g.restore()} if(s.h)conteudo(s,t,topo); g.restore()
}
function conteudo(s,t,topo){
  const X=CX+34,R=CX+CW-34,e=n=>out(seg(t,s.t0+.24+n*.07,s.t0+.62+n*.07)),base=g.globalAlpha,entra=(n,f)=>{const k=e(n);if(k<=0)return;g.save();g.globalAlpha=base*k;g.translate(0,(1-k)*34);f();g.restore()}
  if(s.tipo=='panorama'){
    entra(0,()=>{font('700 34px R');txt(D.name.toUpperCase(),X,topo+64,TEAL=='#00b3a1'?'#066359':INK)}); entra(1,()=>{font(`800 ${s.px}px J`,s.px==60?-2:-1.6);s.l.forEach((x,n)=>txt(x,X,topo+76+s.px+n*s.px*1.14))})
    const y=topo+s.h-150-40; [['Mais quente',s.quente],['Mais frio',s.frio]].forEach(([r,q],n)=>entra(2+n,()=>{const w=(R-X-20)/2,x=X+n*(w+20);g.fillStyle=n?'#e8f3fd':'#fef1d6';g.beginPath();g.roundRect(x,y,w,150,26);g.fill();font('700 28px R');txt(r,x+24,y+46,n?'#094f92':'#8a5300');font('800 74px J',-3);txt(q.v+'°',x+22,y+124);const tw=g.measureText(q.v+'°').width;font('500 32px R');const nm=linhas(q.name,w-tw-60);nm.slice(0,2).forEach((z,j)=>txt(z,x+tw+38,y+(nm.length>1?92+j*34:118),INK))})); return
  }
  const c=s.st.cities,h=linha(s.st),y0=topo+134,np=c[0].parts.length,dx=np>2?74:78,di=np>2?58:62,nx=X+dx*(np-1)+di+(np>2?18:28); entra(0,()=>{fit(s.st.name,R-X-10,68,p=>`800 ${p}px J`,-2.4);txt(s.st.name,X-2,topo+80)})
  entra(1,()=>{font(np>2?'400 23px R':'400 27px R');c[0].parts.forEach((p,n)=>txt(p.rot,X+di/2+n*dx,topo+124,MUTED,'center'));font('400 27px R');txt('mín',R-118,topo+124,MUTED,'right');txt('máx',R,topo+124,MUTED,'right')})
  c.forEach((q,n)=>entra(1.5+n,()=>{const y=y0+n*h; if(n){g.fillStyle=LINE;g.fillRect(X,y,R-X,2)} q.parts.forEach((p,j)=>icon(p.sky,X+j*dx,y+(h-di)/2,di,t,p.noite)); const nw=R-196-nx; fit(q.name,nw,42,p=>`700 ${p}px J`,-1.1);txt(q.name,nx,y+h/2-2);fit(q.frase,nw,30,p=>`500 ${p}px R`);txt(q.frase,nx,y+h/2+32,COR[q.cor]);font('500 44px R');txt(q.min+'°',R-116,y+h/2+16,MUTED,'right');font('800 56px J',-2);txt(q.max+'°',R+4,y+h/2+20,INK,'right')}))
  entra(2+c.length,()=>{font('400 27px R');txt(`Média de 8 institutos de meteorologia · ${D.when}`,X,topo+s.h-24,MUTED)})
}
function badge(x,y,s){g.fillStyle='#fff';g.beginPath();g.roundRect(x,y,s,s,s*.24);g.fill();const p=s*.1;g.drawImage(logo,x+p,y+p,s-2*p,s-2*p)}
function draw(t){
  g.globalAlpha=1; g.textBaseline='alphabetic'; g.drawImage(fundo,0,0); const i=at(t),s=S[i],fim=S.at(-1),ab=S[0]
  mapa(t); S.forEach((x,n)=>{if(abs(n-i)<2)etiquetas(x,t)}); cartao(t)
  // abertura: o primeiro quadro já diz tudo e serve de capa
  const a=1-sm(seg(t,ab.t1-.12,ab.t1+.25)); if(a>0){g.save();g.globalAlpha=a;g.translate(0,-50*(1-a));badge(60,244,76);font('700 44px J',-1);txt('WORLD WEATHER',156,297,'#fff');font('700 46px R');txt(D.rotulo,60,412,'#ffe2a3');font('800 118px J',-5);txt('Região',54,524,'#fff');fit(D.curto,960,190,p=>`800 ${p}px J`,-8);txt(D.curto,52,690,'#fff');font('500 42px R');txt(D.data,60,762,'#e6f3ff');g.restore()}
  // título pequeno, sempre à vista
  const h=sm(seg(t,ab.t1+.1,ab.t1+.5))*(1-sm(seg(t,fim.t0,fim.t0+.3))); if(h>0){g.save();g.globalAlpha=h;badge(48,196,84);font('800 50px J',-1.5);txt(D.name,150,236,'#fff');font('500 32px R');txt(D.rotuloCurto,150,276,'#dceeff');g.restore()}
  // fecho
  const z=(n,f)=>{const k=out(seg(t,fim.t0+.25+n*.1,fim.t0+.7+n*.1));if(k<=0)return;g.save();g.globalAlpha=k;g.translate(0,(1-k)*50);f();g.restore()}
  if(t>fim.t0){z(0,()=>{font('800 128px J',-5,12);txt(D.chamada[0],56,1034,'#fff');txt(D.chamada[1],56,1162,'#fff')});z(1,()=>{font('400 42px R');txt('Compare 8 institutos, de graça, em',62,1238,'#e6f3ff')});z(2,()=>{badge(60,1268,88);fit(D.site,760,62,p=>`800 ${p}px J`,-2);txt(D.site,170,1333,'#fff')})
    // o convite: um botão que pulsa quando o narrador fala dele
    const q=back(clamp((t-fim.t0-.6)/.45)),f=t-(fim.tsiga||1e9),pul=f>0?1+.07*abs(sin(f*PI*1.6))*(1-seg(f,1.9,2.6)):1; if(t>fim.t0+.6){g.save();g.globalAlpha=min(1,(t-fim.t0-.6)*4);const X=60,Y0=1408,w=276,h=112;g.save();g.translate(X+w/2,Y0+h/2);g.scale(q*pul,q*pul);if(f>0&&f<1.2){g.strokeStyle='#ffc933';g.lineWidth=5;g.globalAlpha*=1-f/1.2;const e=f*34;g.beginPath();g.roundRect(-w/2-e,-h/2-e,w+2*e,h+2*e,h/2+e);g.stroke();g.globalAlpha=1}
      g.fillStyle='#ffc933';g.beginPath();g.roundRect(-w/2,-h/2,w,h,h/2);g.fill();g.strokeStyle=INK;g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(-84,0);g.lineTo(-48,0);g.moveTo(-66,-18);g.lineTo(-66,18);g.stroke();font('800 60px J',-2);txt('Siga',-28,21,INK);g.restore();font('700 42px R');txt('para ver, todo dia,',366,1455,'#fff');txt('a previsão de amanhã',366,1507,'#fff');g.restore()}}
}
window.quadro=(t,q=.93)=>{draw(t);return cv.toDataURL('image/jpeg',q)}
window.inicia=init
