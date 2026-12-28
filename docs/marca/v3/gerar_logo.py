import math, subprocess
from PIL import Image
TEAL, BLUE, INK = "#00C8B3", "#0F74D0", "#0B1B2A"
CX, CY, R = 1589, 1576, 464
# centro de cada círculo e direção do lado turquesa (graus, y para cima), medidos no original
C = [(1589,536,239),(701,1058,299),(2494,1058,209),(701,2097,1),(2494,2097,140),(1589,2615,90)]
def svg(shadow=True, ring=15, pad=48, ring_color=INK, center_fill="#FFFFFF", vb=None):
    half = 1040 + R + pad
    vb = vb or f"{CX-half} {CY-half} {2*half} {2*half}"
    defs = []
    for i,(x,y,a) in enumerate(C):
        t=math.radians(a); x1=.5+.5*math.cos(t); y1=.5-.5*math.sin(t)
        defs.append(f'<linearGradient id="g{i}" x1="{x1:.3f}" y1="{y1:.3f}" x2="{1-x1:.3f}" y2="{1-y1:.3f}"><stop offset="0" stop-color="{TEAL}"/><stop offset="1" stop-color="{BLUE}"/></linearGradient>')
    body = []
    if shadow:
        defs.append('<filter id="s" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="10"/></filter>')
        body.append('<g filter="url(#s)" fill="#000" opacity=".25">' + "".join(f'<circle cx="{x}" cy="{y+26}" r="{R}"/>' for x,y,a in C+[(CX,CY,0)]) + '</g>')
    body += [f'<circle cx="{x}" cy="{y}" r="{R}" fill="url(#g{i})"/>' for i,(x,y,a) in enumerate(C)]
    body.append(f'<circle cx="{CX}" cy="{CY}" r="{R-ring/2:.1f}" fill="{center_fill}" stroke="{ring_color}" stroke-width="{ring}"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="World Weather"><defs>{"".join(defs)}</defs>{"".join(body)}</svg>\n'
open("logo.svg","w").write(svg())                      # completo, com sombra
open("logo-flat.svg","w").write(svg(shadow=False))     # sem sombra (interface)
open("logo-small.svg","w").write(svg(shadow=False, ring=70, pad=20))  # favicon: anel mais grosso
def png(src,w,out): subprocess.run(["rsvg-convert","-w",str(w),src,"-o",out],check=True)
png("logo.svg",1024,"logo-1024.png")
def onbg(size, frac, out, bg):
    m=int(size*frac); png("logo-flat.svg",m,"/tmp/_m.png")
    b=Image.new("RGBA",(size,size),bg); im=Image.open("/tmp/_m.png"); o=(size-m)//2; b.paste(im,(o,o),im); b.convert("RGB").save(out)
onbg(512,.72,"icon-maskable-512.png","#FFFFFF"); onbg(180,.80,"apple-touch-icon.png","#FFFFFF")
png("logo-flat.svg",192,"icon-192.png"); png("logo-flat.svg",512,"icon-512.png"); png("logo-small.svg",48,"favicon.png")
# comparação com o original
o=Image.open('/mnt/user-data/uploads/bcf5ecaa-image.png').convert('RGBA'); o.thumbnail((480,480))
png("logo.svg",480,"/tmp/_l.png"); l=Image.open("/tmp/_l.png")
png("logo-small.svg",32,"/tmp/_s.png"); s=Image.open("/tmp/_s.png")
c=Image.new("RGB",(1320,520),"white"); c.paste(o,(10,20),o); c.paste(l,(500,20),l)
d=Image.new("RGB",(300,260),"#071521"); d.paste(Image.open("icon-192.png").resize((150,150)),(20,20),Image.open("icon-192.png").resize((150,150)))
d.paste(s.resize((96,96),Image.NEAREST),(190,20),s.resize((96,96),Image.NEAREST)); d.paste(s,(220,150),s); c.paste(d,(1000,10))
w=Image.new("RGB",(300,240),"#eef2f5"); w.paste(Image.open("icon-maskable-512.png").resize((120,120)),(20,10)); w.paste(s,(200,50),s); c.paste(w,(1000,280)); c.save("/tmp/cmp.png")
