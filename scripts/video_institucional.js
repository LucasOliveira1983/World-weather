// Desenha um quadro do vídeo institucional "O que é o World Weather Brasil" (1080 x 1920). O mesmo instante dá sempre o mesmo desenho.
// A história: dúvida (fundo escuro, previsões que se contradizem) → o logo abre e clareia tudo → os 8 institutos lado a lado →
// quando concordam e quando discordam → os vídeos do dia → o endereço. Os tempos vêm da narração (D.T, em segundos).
const W=1080,H=1920,CX=40,CW=890
const INK='#0b1b2a',MUTED='#52667a',LINE='#dce4eb',BLUE='#0b66bb',TEAL='#00b3a1',TEALD='#066359',AMBER='#f5a524',AMBERD='#8a5300'
const {sin,cos,PI,pow,exp,min,max,round,abs,hypot}=Math
const clamp=v=>max(0,min(1,v)),lerp=(a,b,k)=>a+(b-a)*k,seg=(t,a,b)=>clamp((t-a)/(b-a)),io=k=>k<.5?4*k*k*k:1-pow(2-2*k,3)/2,out=k=>1-pow(1-k,3),sm=k=>k*k*(3-2*k),back=k=>k<=0?0:1+2.4*pow(k-1,3)+1.4*pow(k-1,2)
const mil=f=>1.25*Math.log(Math.tan(PI/4+.4*f*PI/180))*300/(2*PI),MX=lon=>((lon+529)%360)/1.2,MY=lat=>mil(83.8)-mil(lat)
const Y=f=>Math.log(Math.tan(PI/4+f*PI/360))*180/PI
let D,T,cv,g,logo,flags,dots,est,viz,clip,capas,dia,noite
// na ordem em que o narrador fala; "no": onde o ponto fica no mapa; "b": para que lado vai o balão
const IN=[
  {f:'us',n:'Estados Unidos',s:'NOAA',no:[-98,39],b:[-70,96]},{f:'eu',n:'Europa',s:'ECMWF',no:[13,43],b:[112,92]},{f:'de',n:'Alemanha',s:'DWD',no:[10.5,51.5],b:[118,-88]},{f:'fr',n:'França',s:'Météo-France',no:[1.5,46],b:[-74,104]},
  {f:'gb',n:'Reino Unido',s:'Met Office',no:[-2.5,54],b:[-66,-108]},{f:'ca',n:'Canadá',s:'ECCC',no:[-104,57],b:[20,-100]},{f:'jp',n:'Japão',s:'JMA',no:[138,36.5],b:[34,-98]},{f:'br',n:'Brasil',s:'INMET',no:[-52,-12],b:[96,82]}]
const path=aneis=>{const p=new Path2D();for(const r of aneis){r.forEach(([x,y],i)=>i?p.lineTo(x,-Y(y)):p.moveTo(x,-Y(y)));p.closePath()}return p}
const img=async src=>{const i=new Image();i.src=src;await i.decode();return i}
async function init(d,estados,mapa){
  D=d; T=d.T; est=Object.fromEntries(Object.entries(estados.estados).map(([k,e])=>[k,path(e.p)])); viz=path(estados.vizinhos); dots=[]
  mapa.trim().split('\n').forEach((l,j)=>{for(let i=0;i<l.length;i++)if(l[i]=='#'){const x=i+.5+(j%2)/2,y=(j+.5)*.8660254;dots.push({x,y,p:(i*7.3+j*3.1)%6.283,br:0})}})
  await Promise.all(['800 100px J','700 50px J','400 40px R','500 40px R','700 40px R'].map(f=>document.fonts.load(f,'Vãoéçà°0')))
  ;[logo,flags,clip,capas]=await Promise.all([img(D.logo),Promise.all(D.flags.map(img)),Promise.all(D.clip.map(img)),Promise.all(D.capas.map(img))])
  const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c}
  cv=mk(); g=cv.getContext('2d',{willReadFrequently:true}); let s=7
  const fundo=cs=>{const c=mk(),f=c.getContext('2d'),G=f.createLinearGradient(0,0,0,H);cs.forEach(x=>G.addColorStop(...x));f.fillStyle=G;f.fillRect(0,0,W,H);const n=f.getImageData(0,0,W,H);for(let i=0;i<n.data.length;i+=4){s=s*16807%2147483647;const v=(s%5)-2;n.data[i]+=v;n.data[i+1]+=v;n.data[i+2]+=v}f.putImageData(n,0,0);return c}
  dia=fundo([[0,'#0a4f94'],[.3,'#0f73d0'],[.72,'#2f97e6'],[1,'#0f73d0']]); noite=fundo([[0,'#071320'],[.4,'#0b1f36'],[.8,'#0d3157'],[1,'#0f4177']])
  // pontos do Brasil, para acendê-los no fim
  const t=document.createElement('canvas').getContext('2d'); dots.forEach(o=>{const lon=o.x*1.2-169,yy=mil(83.8)-o.y,lat=(Math.atan(exp(yy*2*PI/300/1.25))-PI/4)*180/PI/.4; if(lon<-74.5||lon>-34||lat<-34||lat>6)return; o.br=Object.values(est).some(p=>t.isPointInPath(p,lon,-Y(lat),'evenodd'))?1:0})
  return D.fim
}
const TR=()=>T.o1[0]+.25 // o instante em que o logo abre e o dia clareia
function font(f,ls=0,ws=0){g.font=f;g.letterSpacing=ls+'px';g.wordSpacing=ws+'px'}
function fit(s,w,px,f,ls=0){font(f(px),ls);const k=min(1,w/g.measureText(s).width);font(f(px*k),ls*k);return px*k}
const txt=(s,x,y,c=INK,al='left')=>{g.fillStyle=c;g.textAlign=al;g.fillText(s,x,y);g.textAlign='left'}
// título que sobe de trás de uma linha e sai do mesmo jeito
function tit(ls,x,y,px,t,a,b,{cor='#fff',lh=1.07,al='left',w=960}={}){
  ls.forEach((s,i)=>{const k=out(seg(t,a+i*.09,a+i*.09+.5)),z=io(seg(t,b-.3+i*.04,b+i*.04)),y0=y+i*px*lh;if(k<=0||z>=1)return
    g.save();g.beginPath();g.rect(0,y0-px*1.0,W,px*1.27);g.clip();g.globalAlpha*=(1-z);fit(s,w,px,p=>`800 ${p}px J`,-px*.045);txt(s,x,y0+(1-k)*px*1.25-z*px*.8,cor,al);g.restore()})
}
function caixa(x,y,w,h,r,sombra=.26,cor='#fff'){g.save();g.shadowColor=`rgba(4,28,54,${sombra})`;g.shadowBlur=26;g.shadowOffsetY=8;g.fillStyle=cor;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();g.restore()}
const SUNP=[...Array(8)].map((_,i)=>i*PI/4),CLOUD=new Path2D('M9.6 24h13.6a4.6 4.6 0 0 0 .6-9.15 6.6 6.6 0 0 0-12.55-1.6A5.4 5.4 0 0 0 9.6 24z')
function icon(sky,x,y,s,t){
  g.save();g.translate(x,y);g.scale(s/32,s/32)
  const sun=(k,a,b)=>{g.save();g.translate(a,b);g.scale(k,k);g.fillStyle=AMBER;g.beginPath();g.arc(0,0,6.2,0,2*PI);g.fill();g.strokeStyle=AMBER;g.lineWidth=2.5;g.lineCap='round';g.rotate(t*.5);for(const o of SUNP){g.beginPath();g.moveTo(cos(o)*9.2,sin(o)*9.2);g.lineTo(cos(o)*12.2,sin(o)*12.2);g.stroke()}g.restore()}
  if(sky=='clear')sun(1.08,16,16)
  if(sky=='partly'){sun(.8,20.5,11);g.translate(0,2.5);g.fillStyle='#a9bccd';g.fill(CLOUD)}
  if(sky=='rain'){g.strokeStyle='#1782e0';g.lineWidth=2.5;g.lineCap='round';[10.5,16,21.5].forEach((a,i)=>{const u=(t*1.5+i*.37)%1;g.globalAlpha=min(1,(1-u)*3,u*6+.25);g.beginPath();g.moveTo(a-u*1.2,23.6+u*3);g.lineTo(a-u*1.2-1.2,26.9+u*3);g.stroke()});g.globalAlpha=1;g.translate(0,-2.5);g.fillStyle='#7e95a9';g.fill(CLOUD)}
  g.restore()
}
// espetinho com fumaça e guarda-chuva: os dois planos
function espeto(x,y,s,t,k){
  g.save();g.translate(x,y);g.scale(s/100,s/100);g.save();g.rotate(-.5);g.scale(back(k),back(k));g.lineCap='round';g.strokeStyle='#b98a55';g.lineWidth=4;g.beginPath();g.moveTo(-50,0);g.lineTo(52,0);g.stroke()
  ;[[-33,'#9c3f27'],[-15.5,'#7fb35c'],[-2,'#9c3f27'],[15.5,'#f0c24b'],[29,'#9c3f27']].forEach(([a,c],i)=>{const m=i%2==0;g.fillStyle=c;g.beginPath();g.roundRect(a-(m?8:3.5),m?-13:-11,m?16:7,m?26:22,m?5:3);g.fill();if(m){g.strokeStyle='rgba(60,18,8,.45)';g.lineWidth=2;for(const j of[-5,1,7]){g.beginPath();g.moveTo(a-5,j-3);g.lineTo(a+5,j+2);g.stroke()}}});g.restore()
  g.strokeStyle='#9fb2c4';g.lineWidth=3.4;g.lineCap='round';[-20,4,27].forEach((a,i)=>{const u=(t*.55+i*.31)%1;g.globalAlpha=clamp(k*2-1)*sin(PI*u)*.75;g.beginPath();for(let j=0;j<=10;j++){const v=j/10,px=a+sin(v*5+t*3+i)*4.2,py=-26-v*24-u*16;j?g.lineTo(px,py):g.moveTo(px,py)}g.stroke()});g.restore()
}
function guardachuva(x,y,s,t,k){
  const e=back(k);g.save();g.translate(x,y+sin(t*2)*3);g.scale(s/100,s/100);g.rotate(.12+sin(t*1.7)*.03);g.lineCap='round';g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.moveTo(0,-30);g.lineTo(0,34);g.arc(-8,34,8,0,PI);g.stroke()
  g.scale(max(.12,e),lerp(1.25,1,e));g.fillStyle='#2b7fc4';g.beginPath();g.moveTo(-46,6);g.bezierCurveTo(-44,-52,44,-52,46,6);for(const a of[30.7,0,-30.7])g.quadraticCurveTo(a,-7,a-15.3,6);g.closePath();g.fill();g.fillStyle='#5aa7e4';g.beginPath();g.moveTo(-15.3,6);g.quadraticCurveTo(-14,-34,0,-38);g.quadraticCurveTo(14,-34,15.3,6);g.quadraticCurveTo(0,-7,-15.3,6);g.fill();g.restore()
}
function visto(x,y,r,k,cor=TEAL){const e=back(k);if(k<=0)return;g.save();g.translate(x,y);g.scale(e,e);g.fillStyle=cor;g.beginPath();g.arc(0,0,r,0,2*PI);g.fill();g.strokeStyle='#fff';g.lineWidth=r*.24;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(-r*.42,r*.03);g.lineTo(-r*.1,r*.34);g.lineTo(r*.45,-r*.3);g.stroke();g.restore()}
// o logo se abre: as seis pétalas saem do centro, uma depois da outra
const PET=[[794.8,268.4],[1247.4,528.9],[1247.4,1048.6],[794.8,1307.5],[350.8,1048.6],[350.8,528.4]]
function marca(x,y,s,k=1){
  if(k<=0)return; const e=back(min(1,k*2.2)); g.save(); g.translate(x+s/2,y+s/2); g.scale(e,e); caixa(-s/2,-s/2,s,s,s*.24,.3)
  if(k>=1)g.drawImage(logo,-s*.4,-s*.4,s*.8,s*.8)
  else{const q=s*.8/1580;g.scale(q,q);g.translate(-794.8,-788.4);PET.forEach(([a,b],i)=>{const p=back(seg(k,.06+i*.075,.46+i*.075)),o=(1-min(1,p))*-1.1,dx=(a-794.8)*p,dy=(b-788.4)*p,X=794.8+dx*cos(o)-dy*sin(o),Z=788.4+dx*sin(o)+dy*cos(o);if(p<=0)return;const G=g.createLinearGradient(794.8+(X-794.8)*.55,788.4+(Z-788.4)*.55,794.8+(X-794.8)*1.45,788.4+(Z-788.4)*1.45);G.addColorStop(0,'#00C8B3');G.addColorStop(1,'#0F73D0');g.fillStyle=G;g.beginPath();g.arc(X,Z,232.5*min(1,p),0,2*PI);g.fill()})}
  g.restore()
}
// o mapa do mundo de pontos
function mundo(c,al,cor,t,{br=0,acende=0}={}){
  if(al<=0)return; const r=c.z*.33; g.save(); g.globalAlpha=al; g.fillStyle=cor; const B=new Path2D(),P=new Path2D(),L=[[],[],[]]
  for(const d of dots){const x=c.ax+(d.x-c.x)*c.z,y=c.ay+(d.y-c.y)*c.z;if(x<-9||x>W+9||y<c.topo||y>H+9)continue;const q=br&&d.br?B:P;q.moveTo(x+r,y);q.arc(x,y,r,0,2*PI);if(acende&&d.p<5.2){const f=clamp(acende*2.4-hypot(d.x-95,d.y-107)/150);const v=f*(.5+.5*sin(t*4+d.p*9));if(v>.55)L[round((v-.55)/.45*2)].push(x,y)}}
  g.fill(P); if(br){g.fillStyle=TEAL;g.globalAlpha=al*lerp(.6,1,br);g.fill(B)}
  L.forEach((l,i)=>{if(!l.length)return;g.fillStyle='#fff';g.globalAlpha=al*[.45,.75,1][i];g.beginPath();for(let j=0;j<l.length;j+=2){g.moveTo(l[j]+r*1.25,l[j+1]);g.arc(l[j],l[j+1],r*1.25,0,2*PI)}g.fill()}); g.restore()
}
const C2={x:150,y:71,z:3.52,ax:540,ay:985,topo:0},C3={x:150,y:71,z:2.5,ax:486,ay:612,topo:0},no=(c,i)=>[c.ax+(MX(IN[i].no[0])-c.x)*c.z,c.ay+(MY(IN[i].no[1])-c.y)*c.z]
const mix=(a,b,k)=>Object.fromEntries(Object.keys(a).map(q=>[q,lerp(a[q],b[q],k)]))
function voo(a,b,k){const zz=a.z*pow(b.z/a.z,k),q=abs(a.z-b.z)<.01?k:1-(1/zz-1/b.z)/(1/a.z-1/b.z);return{x:lerp(a.x,b.x,q),y:lerp(a.y,b.y,q),z:zz,ax:lerp(a.ax,b.ax,k),ay:lerp(a.ay,b.ay,k),topo:0}}

/* ---------- 1. dois aplicativos, duas respostas ---------- */
function aplicativo(x,y,rot,e,titulo,sky,v,frase,cor,t,al){
  if(e<=0||al<=0)return; g.save(); g.translate(x,y); g.rotate(rot); g.scale(e,e); g.globalAlpha=al; const w=430,h=590; caixa(-w/2,-h/2,w,h,54,.45); font('500 32px R'); txt(titulo,0,-h/2+66,MUTED,'center'); icon(sky,-118,-h/2+78,236,t); font('800 118px J',-5); txt(v+'°',8,h/2-130,INK,'center'); font('800 48px J',-1.6); txt(frase,0,h/2-58,cor,'center'); g.restore()
}
function duvida(t){
  const fim=T.m1[0]-.1; if(t>fim+.6)return
  tit(['Vai chover','amanhã?'],60,430,138,t,-1,T.g4[0]-.02); tit(['Em quem','acreditar?'],60,430,138,t,T.g4[0]+.1,fim)
  const foco=(a,b)=>sm(seg(t,a-.05,a+.25))*(1-sm(seg(t,b-.05,b+.25))),fa=foco(...T.g2),fb=foco(...T.g3),du=sm(seg(t,T.g4[0],T.g4[0]+.3)),some=io(seg(t,fim-.1,fim+.5))
  const bal=(i)=>sin(t*1.5+i*2)*.012+du*sin(t*9+i*PI)*.02,lugar=(x,y,i)=>{const [a,b]=no(C2,i);return[lerp(x,a,some),lerp(y,b,some)]}
  const [ax,ay]=lugar(292,990,0),[bx,by]=lugar(742,1120,7),A=()=>aplicativo(ax,ay+sin(t*1.3)*7,-.075+bal(0),(1+.07*fa)*(1-some*.97),'Aplicativo 1','rain',24,'Vai chover',BLUE,t,(1-.38*fb)*(1-seg(some,.85,1))),B=()=>aplicativo(bx,by+sin(t*1.3+2)*7,.075+bal(1),(1+.07*fb)*(1-some*.97),'Aplicativo 2','clear',32,'Sem chuva',TEALD,t,(1-.38*fa)*(1-seg(some,.85,1)))
  if(fa>fb){B();A()}else{A();B()}
  const q=back(seg(t,T.g4[0]+.1,T.g4[0]+.5))*(1-io(seg(t,fim-.15,fim+.15))); if(q>0){g.save();g.translate(517,1058);g.scale(q,q);g.rotate(sin(t*5)*.08);g.shadowColor='rgba(4,20,40,.45)';g.shadowBlur=30;g.shadowOffsetY=8;g.fillStyle=AMBER;g.beginPath();g.arc(0,0,92,0,2*PI);g.fill();g.shadowColor='transparent';font('800 138px J');txt('?',0,49,INK,'center');g.restore()}
}
/* ---------- 2. institutos do mundo todo, números diferentes ---------- */
function institutos(t){
  const a=T.m1[0]-.1,fim=TR(); if(t<a||t>fim+.9)return; const luz=seg(t,fim,fim+.5)
  tit(['Institutos do mundo','todo calculam','a previsão'],60,430,104,t,T.m1[0]+.05,T.m2[0]-.05); tit(['E eles nem sempre','concordam'],60,430,104,t,T.m2[0]+.05,fim+.05)
  IN.forEach((p,i)=>{const [x,y]=no(C2,i),n=T.m1[0]+.45+[0,2,5,4,3,1,6,7][i]*.33,k=back(seg(t,n,n+.35))*(1-luz); if(k<=0)return
    const u=((t-n)%1.7)/1.7; g.save(); g.strokeStyle='#8ff2e6'; g.globalAlpha=(1-u)*.8*(1-luz); g.lineWidth=4; g.beginPath(); g.arc(x,y,10+u*46,0,2*PI); g.stroke(); g.globalAlpha=1
    const m=T.m2[0]+.12+i*.075,b=back(seg(t,m,m+.4))*(1-io(seg(t,fim-.25,fim+.15))); if(b>0){const v=D.n.brasilia[i],bx=x+p.b[0]*b,by=y+p.b[1]*b,w=126,h=84,tr=sin(t*7+i*2.1)*.035;g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.moveTo(x,y);g.lineTo(bx,by);g.stroke();g.save();g.translate(bx,by);g.rotate(tr);g.scale(b,b);caixa(-w/2,-h/2,w,h,24,.4,v<=28?'#d9ecff':v>=31?'#ffe3ad':'#fff');font('800 54px J',-2);txt(v+'°',3,20,INK,'center');g.restore()}
    g.fillStyle='#fff'; g.beginPath(); g.arc(x,y,12*k,0,2*PI); g.fill(); g.fillStyle=TEAL; g.beginPath(); g.arc(x,y,6.5*k,0,2*PI); g.fill(); g.restore()})
}
/* ---------- 3. o logo abre e clareia o dia ---------- */
function abre(t){
  const a=TR(),b=T.o2[0]-.4,k=seg(t,a,a+.95); if(t<a)return
  const v=io(seg(t,b,b+.65)),s=lerp(330,84,v); marca(lerp(540-165,48,v),lerp(640,196,v),s,k)
  const f=1-seg(t,b-.1,b+.12); if(f>0){g.save();g.globalAlpha=f;tit(['WORLD WEATHER'],540,1106,112,t,a+.42,99,{al:'center'});tit(['O site que põe 8 institutos','lado a lado'],540,1200,60,t,T.o1[0]+1.1,99,{al:'center',lh:1.18});g.restore()}
}
function cabeca(t){const a=T.o2[0]+.1,k=sm(seg(t,a,a+.35))*(1-sm(seg(t,T.f1[0]-.45,T.f1[0]-.15)));if(k<=0)return;g.save();g.globalAlpha=k;if(t>=T.o2[0]+.3)marca(48,196,84);const c=sm(seg(t,T.v1[0]-.3,T.v1[0]+.1));for(const [q,u,v] of[[1-c,'WORLD WEATHER','worldweather.com.br'],[c,'World Weather Brasil','canal no YouTube']])if(q>0){g.globalAlpha=k*q;font('800 46px J',-1.4);txt(u,150,234,'#fff');font('500 32px R');txt(v,150,275,'#dceeff')}g.restore()}
/* ---------- 4 e 5. a grade dos 8 e o que ela diz ---------- */
const GY=812,GW=436,GH=150,GG=18,OF=[.03,.9,1.4,1.93,2.5,3.15,3.58,4.1],cel=i=>[CX+(i%2)*(GW+GG),GY+(i>>1)*(GH+GG)]
const FASES=()=>[[T.p1[0]+.1,'brasilia',T.p1[0]+2.25],[T.c1[0]-.25,'bh',T.c1[0]+.25],[T.c3[0]-.2,'rio',T.c3[0]+.35]]
const meio=v=>[...v].sort((a,b)=>a-b)[4]
function grade(t){
  const a=T.o2[0],fim=T.v1[0]-.35; if(t<a-.5||t>fim+.8)return; const F=FASES()
  IN.forEach((p,i)=>{
    const n=a+OF[i],[x,y]=cel(i),e=back(seg(t,n,n+.42)); // um cometa sai do país e vira o cartão
    const c=seg(t,n-.3,n+.06); if(c>0&&c<1){const [nx,ny]=no(C3,i),q=u=>{const k=io(clamp(u)),mx=lerp(nx,x+GW/2,k),my=lerp(ny,y+GH/2,k);return[mx+sin(PI*k)*(i%2?40:-40),my]};g.save();g.fillStyle='#fff';for(let j=0;j<12;j++){const [qx,qy]=q(c-j*.035);g.globalAlpha=(1-j/12)*.9;g.beginPath();g.arc(qx,qy,13-j*.8,0,2*PI);g.fill()}g.restore()}
    if(e<=0)return; const s=io(seg(t,fim+i*.035,fim+.45+i*.035)); if(s>=1)return
    g.save(); g.globalAlpha=1-s; g.translate(x+GW/2,y+GH/2+s*180); g.scale(e,e); g.translate(-x-GW/2,-y-GH/2)
    // a borda: verde para quem está com a maioria, laranja para quem destoa
    let cor=null,ka=0,sinal=''; F.forEach(([ini,cid,quando],j)=>{const ate=j<2?F[j+1][0]:99;if(t<quando||t>ate)return;const v=D.n[cid],d=v[i]-meio(v);ka=out(seg(t,quando+i*.04,quando+.3+i*.04))*(1-seg(t,ate-.15,ate));cor=abs(d)<=1?TEAL:AMBER;sinal=d>1?'mais quente':d<-1?'mais frio':''})
    caixa(x,y,GW,GH,30,.24); if(cor&&ka>0){g.save();g.globalAlpha*=ka;g.strokeStyle=cor;g.lineWidth=7;g.beginPath();g.roundRect(x+3,y+3,GW-6,GH-6,27);g.stroke();g.restore()}
    g.save();g.beginPath();g.roundRect(x+26,y+27,72,50,9);g.clip();g.drawImage(flags[i],x+26,y+27,72,50);g.restore();g.strokeStyle='rgba(11,27,42,.16)';g.lineWidth=2;g.beginPath();g.roundRect(x+26,y+27,72,50,9);g.stroke()
    fit(p.n,GW-140,37,q=>`700 ${q}px J`,-1);txt(p.n,x+116,y+65);font('400 29px R');const dir=sinal&&ka>.5; txt(dir?sinal:p.s,x+27,y+122,dir?AMBERD:MUTED)
    // o número rola de uma cidade para a outra
    g.save();g.beginPath();g.rect(x+GW-170,y+76,160,68);g.clip();font('800 62px J',-2.5);F.forEach(([ini,cid],j)=>{const d0=ini+i*.045,k=out(seg(t,d0,d0+.4)),z=j<2?io(seg(t,F[j+1][0]+i*.045,F[j+1][0]+.3+i*.045)):0;if(k<=0||z>=1)return;txt(D.n[cid][i]+'°',x+GW-22,y+130+(1-k)*74-z*74,INK,'right')});g.restore()
    g.restore()
  })
}
function painel(t){
  const F=FASES(),a=F[0][0]+.02,fim=T.v1[0]-.4; if(t<a||t>fim+.6)return; const k=out(seg(t,a,a+.5)),s=io(seg(t,fim,fim+.45)),x=CX,y=336,h=446
  g.save(); g.globalAlpha=(1-s)*min(1,k*2); g.translate(0,(1-k)*-70-s*130); caixa(x,y,CW,h,44,.3); g.beginPath(); g.roundRect(x,y,CW,h,44); g.clip()
  const parte=(de,ate,fn)=>{const q=out(seg(t,de,de+.4)),z=ate?sm(seg(t,ate-.2,ate)):0;if(q<=0||z>=1)return;g.save();g.globalAlpha*=q*(1-z);g.translate(0,(1-q)*36-z*24);fn();g.restore()}
  const rot=(s,c=MUTED)=>{font('500 33px R');txt(s,x+40,y+66,c)},p1=T.p1[0],c1=F[1][0],c3=F[2][0]
  parte(a+.05,c1,()=>rot('Brasília, 1º de janeiro')); parte(p1+.42,c1,()=>{font('800 40px J',-1);txt('O mais provável',x+40,y+138,TEALD);font('800 236px J',-12);txt('30°',x+30,y+366)})
  parte(T.p1[0]+2.2,c1,()=>{g.fillStyle=LINE;g.fillRect(x+512,y+112,3,268);font('800 118px J',-5);txt('6 de 8',x+548,y+224,TEALD);font('800 50px J',-1.6);txt('concordam',x+552,y+290);font('400 35px R');txt('entre 29° e 31°',x+553,y+344,MUTED)})
  parte(c1+.1,c3,()=>{rot('Belo Horizonte, 1º de janeiro');font('800 98px J',-4.4);txt('Todos',x+37,y+182);txt('concordam?',x+37,y+284)}); parte(T.c2[0]-.02,c3,()=>{fit('Pode marcar o churrasco!',650,50,p=>`800 ${p}px J`,-1.8);txt('Pode marcar o churrasco!',x+40,y+388,TEALD)}); const e=seg(t,T.c2[0]+.05,T.c2[0]+.5)*(1-seg(t,c3-.2,c3)); if(e>0)espeto(x+762,y+178,216,t,e)
  parte(c3+.1,0,()=>{rot('Rio de Janeiro, 1º de janeiro');font('800 98px J',-4.4);txt('Não',x+37,y+182);txt('concordam?',x+37,y+284)}); parte(T.c4[0]-.02,0,()=>{font('800 50px J',-1.8);txt('Melhor ter um plano B.',x+40,y+388,AMBERD)}); const u=seg(t,T.c4[0]+.05,T.c4[0]+.55); if(u>0)guardachuva(x+758,y+196,226,t,u)
  g.restore()
  const n=sm(seg(t,a+.3,a+.7))*(1-s); if(n>0){g.save();g.globalAlpha=n;font('400 28px R');txt('Exemplo real: a máxima que cada instituto previu',CX+6,1506,'#e6f3ff');g.restore()}
}
/* ---------- 6. a previsão do dia em vídeo ---------- */
const REG=[['AM','PA','AP','RR','AC','RO','TO'],['MA','PI','CE','RN','PB','PE','AL','SE','BA'],['MT','MS','GO','DF'],['SP','RJ','MG','ES'],['PR','SC','RS']],leque=i=>[485+(i-2)*166,1262+(i-2)*(i-2)*12,(i-2)*.08]
function canal(t){
  const a=T.v1[0]-.2,v=T.v2[0],fim=T.f1[0]-.35; if(t<a||t>fim+.7)return; const s=io(seg(t,fim,fim+.5)),acende=i=>v+.72+i*.2
  tit(['A previsão do dia,','em vídeo'],60,420,104,t,a+.25,v-.05); tit(['Toda manhã, para','as cinco regiões'],60,420,104,t,v+.05,fim+.1)
  // o Brasil, com uma região acendendo de cada vez
  const m=out(seg(t,v-.05,v+.5)),ms=1-seg(t,fim+.1,fim+.45); if(m>0&&ms>0){const z=11.5*lerp(.88,1,m);g.save();g.globalAlpha=m*ms;g.translate(485,788);g.scale(z,z);g.translate(54.4,-14.9);g.lineJoin='round'
    REG.forEach((r,i)=>r.forEach(uf=>{const p=est[uf],k=sm(seg(t,acende(i),acende(i)+.3));g.fillStyle='rgba(255,255,255,.34)';g.fill(p,'evenodd');if(k>0){g.save();g.globalAlpha*=k;g.fillStyle=TEAL;g.fill(p,'evenodd');g.restore()}g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=2.2/z;g.stroke(p)}));g.restore()}
  const tela=(im,x,y,w,rot,al)=>{const h=w*16/9,b=w*.032;g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=al;caixa(-w/2-b,-h/2-b,w+2*b,h+2*b,w*.13,.42,'#0b1b2a');g.beginPath();g.roundRect(-w/2,-h/2,w,h,w*.1);g.clip();g.drawImage(im,-w/2,-h/2,w,h);g.restore()}
  // o celular mostra um vídeo de verdade e depois vira um dos cinco
  const ent=out(seg(t,a+.1,a+.75)),k=io(seg(t,v-.1,v+.6)),L=leque(3),q=clip[min(clip.length-1,max(0,round((t-a-.25)*30)))],pop=i=>back(seg(t,acende(i)-.05,acende(i)+.38)),cai=i=>[s*(260+i*40),1-seg(s,.5,1)]
  for(const i of [0,4,1,2]){const e=pop(i);if(e<=0)continue;const [x,y,r]=leque(i),[dy,al]=cai(i);tela(capas[i],x,y+dy+(1-e)*60,202*max(.05,e),r,al*min(1,e))}
  if(ent>0){const [dy,al]=cai(3),w=lerp(446,202,k),x=lerp(485,L[0],k),y=lerp(1048+(1-ent)*760,L[1],k)+dy,r=lerp(0,L[2],k);tela(q,x,y,w,r,al);if(k>.55)tela(capas[3],x,y,w,r,al*seg(k,.55,.95))}
}
/* ---------- 7. para qualquer cidade do mundo ---------- */
function fecho(t){
  const a=T.f1[0],b=T.f2[0]-.15; if(t<a-.5)return
  const itens=[['De graça',a+.1],['Sem anúncio',a+.78],['Para qualquer cidade do mundo',a+1.75]],z=1-sm(seg(t,b-.15,b+.1))
  if(z>0)itens.forEach(([s,n],i)=>{const k=out(seg(t,n,n+.45));if(k<=0)return;const y=430+i*132;g.save();g.globalAlpha=k*z;g.translate((1-k)*-60,-(1-z)*40);visto(96,y-27,36,seg(t,n+.04,n+.42));const px=i<2?86:62;font(`800 ${px}px J`,-px*.04);txt(s,156,y,'#fff');g.restore()})
  const k=seg(t,b+.02,b+.95); if(k<=0)return; marca(540-135,470,270,k)
  tit(['WORLD WEATHER'],540,888,112,t,b+.35,99,{al:'center'}); const e=n=>out(seg(t,b+n,b+n+.5)),li=(n,f)=>{const q=e(n);if(q<=0)return;g.save();g.globalAlpha=q;g.translate(0,(1-q)*40);f();g.restore()}
  li(.55,()=>{font('500 45px R');txt('O mundo inteiro. Todas as previsões.',540,968,'#e6f3ff','center');txt('Uma única plataforma.',540,1028,'#e6f3ff','center')})
  li(.8,()=>{caixa(110,1100,860,150,75,.34);fit('worldweather.com.br',760,80,p=>`800 ${p}px J`,-3.2);txt('worldweather.com.br',540,1201,BLUE,'center')})
  li(1.15,()=>{font('700 42px R');txt('No YouTube: World Weather Brasil',540,1336,'#fff','center')})
}
function draw(t){
  g.globalAlpha=1;g.textBaseline='alphabetic';const a=TR(),r=io(seg(t,a,a+1.0))*2100
  if(r<2100){g.drawImage(noite,0,0);if(r>0){g.save();g.beginPath();g.arc(540,805,r,0,2*PI);g.clip();g.drawImage(dia,0,0);g.restore();g.strokeStyle='#dff3ff';g.lineWidth=16;g.globalAlpha=.55*(1-r/2100);g.beginPath();g.arc(540,805,r,0,2*PI);g.stroke();g.globalAlpha=1}}else g.drawImage(dia,0,0)
  // o mapa do mundo: escuro na dúvida, claro depois; some quando os números chegam e volta no fim, saindo do Brasil
  const e=sm(seg(t,T.m1[0]-.3,T.m1[0]+.5)),c=io(seg(t,T.o2[0]-.45,T.o2[0]+.3)),f=sm(seg(t,T.p1[0]-.25,T.p1[0]+.2)),luz=seg(t,a+.1,a+.6); mundo({...mix(C2,C3,c),topo:0},e*(1-f)*lerp(.8,lerp(.38,.72,c),luz),luz>.5?'#fff':'#5f97d6',t)
  if(t>T.o2[0]-.1&&f<1)IN.forEach((p,i)=>{const n=T.o2[0]+OF[i]-.3,k=back(seg(t,n,n+.3))*(1-f);if(k>0){const [x,y]=no(C3,i);g.fillStyle='#fff';g.beginPath();g.arc(x,y,11*k,0,2*PI);g.fill();g.fillStyle=TEAL;g.beginPath();g.arc(x,y,6*k,0,2*PI);g.fill()}})
  const z0=T.f1[0]-.42,z=io(seg(t,z0,z0+1.25)),v0={x:MX(-54.4),y:MY(-14.9),z:13.8,ax:485,ay:788,topo:0},v1={x:150,y:71,z:3.5,ax:540,ay:1130,topo:0}; if(t>z0){const b=T.f2[0]-.15,q=sm(seg(t,b,b+.5));mundo(voo(v0,v1,z),sm(seg(t,z0,z0+.4))*lerp(lerp(.3,.62,z),.26,q),'#fff',t,{br:1-q*.4,acende:seg(t,T.f1[0]+1.6,T.f1[0]+3)*(1-q*.3)})}
  if(t>T.o2[0]-.2&&t<T.p1[0]+.2)tit(['Oito institutos, lado a lado'],50,372,66,t,T.o2[0]+.18,T.p1[0]+.05,{w:880})
  institutos(t);duvida(t);grade(t);painel(t);canal(t);fecho(t);abre2(t);cabeca(t)
}
const abre2=t=>{if(t<T.o2[0]+.3)abre(t)}
window.quadro=(t,q=.93)=>{draw(t);return cv.toDataURL('image/jpeg',q)}
window.inicia=init
