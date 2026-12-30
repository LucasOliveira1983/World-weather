// Desenha um quadro do vídeo do Réveillon pelo mundo (1080 x 1920). Nada depende do relógio: o mesmo instante dá sempre o mesmo desenho.
// O mapa é o de pontos (scripts/mapa_pontos_fino.txt): colunas de 1,2 grau a partir de 169° O, de 83,8° N a 56° S, projeção de Miller, linhas alternadas deslocadas meia coluna.
const W=1080,H=1920,HOOK=3,STEP=1.5,END=3.6,PIN=600,ZOOM=13.5
const GOLD=['#ffc24b','#ffe2a3'],TEAL=['#00c8b3','#8ff2e6'],BLUE=['#2f8fe6','#a9d5ff']
const ANS={dry:['Sem chuva','#6ff0df'],slim:['Pouca chance','#d5e3f1'],maybe:['Pode chover','#8fc7ff'],likely:['Chuva provável','#5db4ff'],heavy:['Chuva forte','#5db4ff']}
const CLOUD=new Path2D('M9.6 24h13.6a4.6 4.6 0 0 0 .6-9.15 6.6 6.6 0 0 0-12.55-1.6A5.4 5.4 0 0 0 9.6 24z'),MOON=new Path2D('M20.5 6.2a9.6 9.6 0 1 0 5.3 15.6A8.2 8.2 0 0 1 20.5 6.2z')
const {sin,cos,PI,pow,exp,min,max,round,floor}=Math
const clamp=v=>max(0,min(1,v)),lerp=(a,b,k)=>a+(b-a)*k,seg=(t,a,b)=>clamp((t-a)/(b-a)),io=k=>k<.5?4*k*k*k:1-pow(2-2*k,3)/2,out=k=>1-pow(1-k,3),sm=k=>k*k*(3-2*k)
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
const mil=f=>1.25*Math.log(Math.tan(PI/4+.4*f*PI/180))*300/(2*PI)
let D,dots,cs,TEND,DUR,logo,cv,g,mv,m,grain,stars,drops

async function init(data,map){
  D=data; const r=rng(7); dots=[]
  map.trim().split('\n').forEach((l,j)=>{for(let i=0;i<l.length;i++)if(l[i]=='#')dots.push({x:i+.5+(j%2)/2,y:(j+.5)*.8660254,n:r()-.5,p:r()*6.283})})
  cs=D.cities.map((c,i)=>({...c,H:HOOK+i*STEP,x:((c.lon+529)%360)/1.2,y:mil(83.8)-mil(c.lat)})); TEND=HOOK+cs.length*STEP; DUR=TEND+END
  await Promise.all(['800 100px J','700 50px J','400 40px R','500 40px R','700 40px R'].map(f=>document.fonts.load(f,'Vãoéçà°0')))
  logo=new Image(); logo.src=D.logo; await logo.decode()
  cv=document.createElement('canvas'); cv.width=W; cv.height=H; g=cv.getContext('2d',{willReadFrequently:true}); mv=document.createElement('canvas'); mv.width=W; mv.height=H; m=mv.getContext('2d',{willReadFrequently:true})
  // grão quase invisível: evita faixas no degradê escuro
  const n=document.createElement('canvas'); n.width=n.height=256; const nx=n.getContext('2d'),im=nx.createImageData(256,256); for(let i=0;i<im.data.length;i+=4){const v=r()<.5?0:255; im.data[i]=im.data[i+1]=im.data[i+2]=v; im.data[i+3]=r()*3.2} nx.putImageData(im,0,0); grain=g.createPattern(n,'repeat')
  const s=rng(3); stars=Array.from({length:150},()=>({x:s()*W,y:s()*H,r:.8+s()*1.4,a:.12+s()*.4,p:s()*6.28})); const q=rng(11); drops=Array.from({length:190},()=>({x:q()*1320-20,p:q(),v:1.35+q()*.8,l:36+q()*48,w:2.2+q()*2.4,a:.28+q()*.55}))
  return DUR
}
const dot=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()}
function fly(a,b,k,hop=0){const zz=a.z*pow(b.z/a.z,k),q=a.z==b.z?k:1-(1/zz-1/b.z)/(1/a.z-1/b.z);return{x:lerp(a.x,b.x,q),y:lerp(a.y,b.y,q),z:zz*(1-hop*sin(PI*k)),ax:lerp(a.ax,b.ax,k),ay:lerp(a.ay,b.ay,k)}}
const W0={x:150,y:71,z:3.52,ax:540,ay:950},W1={x:150,y:71,z:3.52,ax:540,ay:574},at=i=>({x:cs[i].x,y:cs[i].y,z:ZOOM,ax:540,ay:PIN})
function cam(t){
  if(t<=cs[0].H+.1)return fly(W0,at(0),io(seg(t,1.5,cs[0].H+.1)))
  for(let i=1;i<cs.length;i++)if(t<=cs[i].H+.1)return fly(at(i-1),at(i),io(seg(t,cs[i].H-.75,cs[i].H+.1)),.28)
  return fly(at(cs.length-1),W1,io(seg(t,TEND-.45,TEND+.7)))
}
// a borda da meia-noite: tudo o que está a leste dela já entrou em 2027
function edge(t){
  let x=306; const p=[...cs.map((c,i)=>[c.H-(i?.75:1.9),c.H,c.x-.4]),[TEND-.4,TEND+.9,-9]]
  for(const [a,b,to] of p){if(t<=a)return x;if(t<b)return lerp(x,to,io(seg(t,a,b)));x=to}
  return x
}
function world(t){
  const c=cam(t),E=edge(t),L=new Map(),big=clamp((c.z-3.6)/8),low=lerp(1320,905,io(seg(t,1.5,2.3))); m.globalCompositeOperation='source-over'; m.globalAlpha=1; m.clearRect(0,0,W,H)
  for(const d of dots){
    const x=c.ax+(d.x-c.x)*c.z,y=c.ay+(d.y-c.y)*c.z; if(x<-20||x>W+20||y<285||y>low+10)continue
    const s=d.x-E+d.n*3.4,k=clamp(s/1.4+.5),f=k*exp(-s*s/14),tw=round(k*(1+sin(t*3.2+d.p))*2),key=round(k*6)*100+round(f*6)*10+tw
    if(!L.has(key))L.set(key,{k:round(k*6)/6,f:round(f*6)/6,tw:tw/4,p:[]}); L.get(key).p.push(x,y)
  }
  for(const {k,f,tw,p} of L.values()){
    const mix=(a,b)=>round(lerp(lerp(a,b,k),255,f*.75)),r=c.z*(.35+.04*k+.17*f+.06*(1-big)*k); m.fillStyle=`rgb(${mix(88,255)},${mix(150,200)},${mix(212,104)})`; m.globalAlpha=min(1,lerp(.66,.72+.26*tw+.2*(1-big),k)); m.beginPath()
    for(let i=0;i<p.length;i+=2){m.moveTo(p[i]+r,p[i+1]);m.arc(p[i],p[i+1],r,0,2*PI)} m.fill()
  }
  // o mapa some em cima e embaixo, para o título e o texto ficarem limpos
  const h=low-300,G=m.createLinearGradient(0,300,0,low); [[0,0],[lerp(36,120,big)/h,1],[1-lerp(50,145,big)/h,1],[1,0]].forEach(([o,a])=>G.addColorStop(o,`rgba(0,0,0,${a})`)); m.globalAlpha=1; m.globalCompositeOperation='destination-in'; m.fillStyle=G; m.fillRect(0,0,W,H); g.drawImage(mv,0,0); return c
}
// fogo de artifício feito de pontos, como as pétalas do logo
function fire(cx,cy,R,cols,q,seed,arms=18,al=1){
  if(q<=0||q>=1||al<=0)return; const r=rng(seed),e=out(clamp(q*1.3)),a=al*(q<.5?1:1-sm((q-.5)*2)),fall=64*q*q*R/200; g.save()
  ;[[.24,.034],[.42,.040],[.62,.048],[.82,.056],[1,.040]].forEach(([k,s],n)=>{for(let i=0;i<arms;i++){const o=2*PI*(i+(n%2)/2)/arms+(r()-.5)*.05,d=R*e*k*(.96+r()*.08);g.globalAlpha=a*(n<4?.45+.16*n:.6);g.fillStyle=cols[(i+n)%2];dot(g,cx+d*cos(o),cy+d*sin(o)+fall,R*s*(1.15-.45*q))}})
  g.globalAlpha=a*(1-q); g.fillStyle='#fff'; dot(g,cx,cy+fall,R*.11*(1-q)); g.restore()
}
function rain(t,k,dens,top,h){
  if(k<=0)return; g.save(); g.lineCap='round'; g.strokeStyle='#86caff'
  drops.slice(0,round(190*dens)).forEach(d=>{const u=(d.p+t*d.v)%1,y=top+u*h,x=d.x-u*h*.17;g.globalAlpha=k*d.a*min(1,u*5,(1-u)*3.5);g.lineWidth=d.w;g.beginPath();g.moveTo(x,y);g.lineTo(x-d.l*.17,y+d.l);g.stroke()}); g.restore()
}
function icon(sky,x,y,s,t){
  g.save(); g.translate(x,y); g.scale(s/32,s/32); const moon=(k=1,a=0,b=0)=>{g.save();g.translate(a,b);g.scale(k,k);g.fillStyle='#ffe2a3';g.fill(MOON);g.restore()},cloud=(b,c)=>{g.save();g.translate(0,b);g.fillStyle=c;g.fill(CLOUD);g.restore()}
  const rainy=n=>{g.strokeStyle='#4fb0ff';g.lineWidth=2.4;g.lineCap='round';[11,16,21].slice(0,n).forEach((a,i)=>{const u=(t*1.6+i*.37)%1;g.globalAlpha=min(1,(1-u)*3,u*6+.2);g.beginPath();g.moveTo(a-u*1.2,23.3+u*3.4);g.lineTo(a-u*1.2-1.2,26.6+u*3.4);g.stroke()});g.globalAlpha=1}
  if(sky=='clear')moon(); if(sky=='partly'){moon(.62,9,-1.5);cloud(1.5,'#c4d4e4')} if(sky=='cloudy'){cloud(-3.5,'#8ea4ba');cloud(1.5,'#c4d4e4')} if(sky=='showers'){rainy(2);cloud(-2,'#c4d4e4')} if(sky=='rain'){rainy(3);cloud(-2,'#a9bdd1')} g.restore()
}
function font(f,ls=0,ws=0){g.font=f;g.letterSpacing=ls+'px';g.wordSpacing=ws+'px'}
function fit(s,w,px,f,ls){font(f(px),ls);const k=min(1,w/g.measureText(s).width);font(f(px*k),ls*k);return px*k}
// linha que rola: p vai de 1 (embaixo) a 0 (no lugar) a -1 (em cima)
function roll(y0,y1,p,fn){if(p<=-1||p>=1)return;g.save();g.beginPath();g.rect(0,y0,W,y1-y0);g.clip();g.translate(0,p*(y1-y0)*.8);g.globalAlpha=1-Math.abs(p);fn();g.restore()}
function each(t,late,fn){cs.forEach((c,i)=>{const nx=i+1<cs.length?cs[i+1].H:TEND,a=io(seg(t,c.H-.2+late,c.H+.14+late)),b=io(seg(t,nx-.2+late,nx+.14+late));if(a>0&&b<1)fn(c,b>0?-b:1-a,i)})}
const L=72, votes=n=>n==0?'Nenhum dos 7 institutos prevê chuva':n==7?'Os 7 institutos preveem chuva':n==1?'1 dos 7 institutos prevê chuva':n+' dos 7 institutos preveem chuva'
function card(t){
  // a hora de Brasília corre enquanto a meia-noite viaja
  const on=sm(seg(t,cs[0].H-.35,cs[0].H))*(1-sm(seg(t,TEND-.2,TEND+.05))); if(on<=0)return
  const hora=h=>{const m=round(h*60)%1440;return String(floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}
  g.save(); g.globalAlpha=on; font('800 58px J',-1); const larg=c=>g.measureText(hora(c.bsb)).width; let h=cs[0].bsb,w=larg(cs[0]); for(let i=1;i<cs.length;i++){const k=io(seg(t,cs[i].H-.2,cs[i].H+.12));h=lerp(h,cs[i].bsb,k);w=lerp(w,larg(cs[i]),k)}
  g.fillStyle='#5fe6d6'; g.fillText(hora(h),L,962); g.fillStyle='#d5e3f1'; font('400 42px R'); g.fillText('em Brasília',L+w+17,961); g.restore()
  each(t,0,(c,p)=>roll(985,1050,p,()=>{g.fillStyle='#fff';font('400 42px R');g.fillText('Meia-noite '+c.prep,L,1032)}))
  each(t,.02,(c,p)=>roll(1045,1192,p,()=>{g.fillStyle='#fff';fit(c.name,850,126,s=>`800 ${s}px J`,-4);g.fillText(c.name,L-4,1158)}))
  each(t,.05,(c,p)=>roll(1196,1345,p,()=>{const [s,k]=ANS[c.a];icon(c.sky,L-14,1198,136,t);g.fillStyle=k;font('800 60px J',-1.4);g.fillText(s,L+136,1290);g.fillStyle='#fff';font('800 122px J',-5);g.textAlign='right';g.fillText(c.t+'°',938,1312);g.textAlign='left'}))
  each(t,.08,(c,p,i)=>{roll(1354,1410,p,()=>{const n=+c.votes.split('/')[0];for(let j=0;j<7;j++){const x=L+17+j*46;if(j<n){g.fillStyle='#5db4ff';dot(g,x,1382,17)}else{g.strokeStyle='rgba(213,227,241,.62)';g.lineWidth=3.4;g.beginPath();g.arc(x,1382,15.3,0,2*PI);g.stroke()}}});roll(1410,1476,p,()=>{g.fillStyle='#d5e3f1';font('400 41px R');g.fillText(votes(+c.votes.split('/')[0]),L,1454)})})
}
function badge(x,y,s,a=1){g.save();g.globalAlpha*=a;g.fillStyle='#fff';g.beginPath();g.roundRect(x,y,s,s,s*.24);g.fill();const p=s*.1;g.drawImage(logo,x+p,y+p,s-2*p,s-2*p);g.restore()}
function draw(t){
  g.globalAlpha=1; g.textAlign='left'; g.textBaseline='alphabetic'
  const B=g.createLinearGradient(0,0,0,H*1.25); [[0,'#071320'],[.36,'#0b1f36'],[.656,'#0d3b6b'],[1,'#0f73d0']].forEach(s=>B.addColorStop(...s)); g.fillStyle=B; g.fillRect(0,0,W,H); g.fillStyle=grain; g.fillRect(0,0,W,H)
  const intro=1-sm(seg(t,1.55,1.95)),end=seg(t,TEND-.1,TEND+.35)
  g.fillStyle='#fff'; for(const s of stars){g.globalAlpha=s.a*(.7+.3*sin(t*2+s.p))*(s.y>900&&s.y<1480?.35:1);dot(g,s.x,s.y,s.r)} g.globalAlpha=1
  const c=world(t)
  // fogos ou chuva: o tempo de cada cidade se entende sem ler
  cs.forEach((q,i)=>{
    const nx=i+1<cs.length?cs[i+1].H:TEND,k=sm(seg(t,q.H-.2,q.H+.1))*(1-sm(seg(t,nx-.5,nx-.15))),wet=q.a=='likely'||q.a=='heavy',X=c.ax+(q.x-c.x)*c.z,Y=c.ay+(q.y-c.y)*c.z,z=c.z/ZOOM
    if(wet)rain(t,k,q.a=='heavy'?1:.85,310,620); if(q.a=='maybe')rain(t,k*.8,.3,310,620)
    if(!wet&&t<nx+.2){const f=(d,dx,dy,R,col,n)=>fire(X+dx*z,Y+dy*z,R*z,col,(t-q.H-d)/1.15,i*9+n,18,clamp((800-Y-dy*z)/110)); if(q.a=='maybe')f(0,-190,-60,120,GOLD,1); else{const [A,Z]=i%2?[TEAL,BLUE]:[BLUE,TEAL];f(-.02,0,-70,250,A,1);f(.16,-300,30,135,GOLD,2);f(.3,300,-110,155,Z,3)}}
    const vis=clamp((880-Y)/70)*clamp((Y-330)/40);
    if(t>q.H-.12&&t<nx+.1&&vis>0){const u=seg(t,q.H-.02,q.H+.75),a=sm(seg(t,q.H-.12,q.H))*(1-sm(seg(t,nx-.45,nx-.1)))*vis; g.save(); g.strokeStyle='#ffe2a3'; g.lineWidth=5*(1-u)+1; g.globalAlpha=(1-u)*a; for(const e of [1,.6]){g.beginPath();g.arc(X,Y,(20+150*out(u))*e*z,0,2*PI);g.stroke()} g.globalAlpha=a; g.fillStyle='rgba(7,19,32,.55)'; dot(g,X,Y,25*z); g.fillStyle='#fff'; dot(g,X,Y,14*z); g.restore()
      const v=seg(t,q.H-.06,q.H+.9); if(v>0&&v<1){g.save();g.globalAlpha=min(1,v*7)*(1-sm(seg(v,.68,1)))*vis;font('800 70px J',-2);g.textAlign='center';g.fillStyle='#fff';g.strokeStyle='rgba(7,19,32,.72)';g.lineWidth=12;g.lineJoin='round';const yy=Y-44-44*out(v);g.strokeText('2027',X,yy);g.fillText('2027',X,yy);g.restore()}}
  })
  // abertura: tudo cabe no corte 3:4 da grade do perfil (de 240 a 1680)
  if(intro>0){g.save();g.globalAlpha=intro;g.translate(0,-60*(1-intro));g.fillStyle='#5fe6d6';font('700 42px R',.5);g.fillText('RÉVEILLON 2027',L,330);g.fillStyle='#fff';font('800 156px J',-6);g.fillText('Vai chover',L-8,484);g.fillText('na virada?',L-8,642);g.restore()}
  {const p=-io(seg(t,2.45,2.8)),r=(y0,y1,y,x)=>roll(y0,y1,p,()=>{g.fillStyle='#fff';font('700 58px J',-1.4);g.fillText(x,L,y)});r(1288,1364,1346,'Siga a meia-noite');r(1360,1436,1418,'pelo mundo')}
  fire(884,800,150,TEAL,(t+.42)/1.5,21); fire(250,1160,112,GOLD,(t+.2)/1.4,22); fire(742,1230,130,BLUE,(t-.35)/1.4,23)
  // título pequeno, sempre à vista
  const hd=sm(seg(t,1.9,2.3))*(1-sm(seg(t,TEND-.2,TEND+.1))); if(hd>0){g.save();g.globalAlpha=hd;badge(L,240,68);g.fillStyle='#fff';font('700 52px J',-1.3);g.fillText('Vai chover na virada?',L+88,293);g.restore()}
  card(t)
  // fecho: o mundo todo aceso
  if(t>TEND-.1){
    const P=(k,d)=>({x:W1.ax+(cs[k].x-W1.x)*W1.z,y:W1.ay+(cs[k].y-W1.y)*W1.z,d}); [[0,.35],[2,.75],[4,.55],[5,.95],[7,.7],[3,1.35],[1,1.55],[6,1.9],[4,2.2],[2,2.5],[7,2.75],[0,2.95],[5,3.15]].forEach(([k,d],n)=>{const p=P(k%cs.length,d);fire(p.x,p.y-20,n%3?92:128,[GOLD,TEAL,BLUE][n%3],(t-TEND-d)/1.35,40+n,16)})
    const r=(late,y0,y1,fn)=>roll(y0,y1,1-out(seg(t,TEND+late,TEND+late+.45)),fn)
    r(.05,880,1035,()=>{g.fillStyle='#fff';font('800 150px J',-5.5,16);g.fillText('E na sua',L-7,1000)}); r(.12,1025,1200,()=>{g.fillStyle='#fff';font('800 150px J',-5.5);g.fillText('cidade?',L-7,1150)})
    r(.3,1212,1280,()=>{g.fillStyle='#d5e3f1';font('400 44px R');g.fillText('Veja de graça em',L,1262)})
    r(.38,1290,1394,()=>{badge(L,1298,84);g.fillStyle='#fff';fit('worldweather.com.br/reveillon',860,52,s=>`700 ${s}px J`,-1.2);g.fillText('worldweather.com.br/reveillon',L+106,1357)})
    r(.5,1404,1470,()=>{g.fillStyle='#b9cce0';font('400 34px R');g.fillText(`Previsão de ${D.when}; pode mudar.`,L,1450)})
  }
}
window.quadro=(t,q=.95)=>{draw(t);return cv.toDataURL('image/jpeg',q)}
window.inicia=init
