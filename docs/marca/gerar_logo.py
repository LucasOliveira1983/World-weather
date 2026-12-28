# Gera as versões do logo a partir do SVG exportado do Figma (original.svg):
# mesmas formas e degradês; sem o anel preto do centro; sombra discreta.
import re, subprocess
from PIL import Image
src = open("original.svg").read()
defs = re.search(r"<defs>(.*)</defs>", src, re.S).group(1)
grads = "".join(re.findall(r'<linearGradient id="paint[0-35-6]_linear_23_28".*?</linearGradient>', defs, re.S))
circle_paths = re.findall(r'<path d="(M[^"]+)" fill="url\(#(paint\d)_linear_23_28\)"/>', src)
center = re.search(r'<path id="stroke0_23_28" d="([^"]+)"', src).group(1)
CX, CY = 794.79, 788.36

def build(shadow=True, half=790, bg=None):
    vb = f"{CX-half:.1f} {CY-half:.1f} {2*half} {2*half}"
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="World Weather">',
           "<defs>" + grads.replace("_23_28", "") ]
    if shadow:
        out.append('<filter id="sombra" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur stdDeviation="10"/></filter>')
    out.append("</defs>")
    if bg: out.append(f'<rect x="{CX-half:.1f}" y="{CY-half:.1f}" width="{2*half}" height="{2*half}" fill="{bg}"/>')
    if shadow:  # sombra discreta: 20% de azul-marinho, 12 para baixo, desfoque 10
        out.append('<g filter="url(#sombra)" fill="#0b1b2a" opacity=".2" transform="translate(0 12)">' +
                   "".join(f'<path d="{d}"/>' for d, _ in circle_paths) + f'<path d="{center}"/></g>')
    out += [f'<path d="{d}" fill="url(#{p}_linear)"/>' for d, p in circle_paths]
    out.append(f'<path d="{center}" fill="#ffffff"/>')
    out.append("</svg>\n")
    return "".join(out)

open("logo.svg", "w").write(build())                       # site e peças gerais
open("logo-sem-sombra.svg", "w").write(build(shadow=False))
open("logo-icone-pequeno.svg", "w").write(build(shadow=False, half=760))  # favicon
def png(svg, w, out): subprocess.run(["rsvg-convert", "-w", str(w), svg, "-o", out], check=True)
png("logo.svg", 1024, "logo-1024.png")
def onbg(size, frac, out, bg="#eef3f7"):
    m = int(size * frac); png("logo.svg", m, "/tmp/_m.png")
    b = Image.new("RGBA", (size, size), bg); im = Image.open("/tmp/_m.png"); o = (size - m) // 2
    b.paste(im, (o, o), im); b.convert("RGB").save(out)
onbg(512, .74, "icon-maskable-512.png"); onbg(180, .82, "apple-touch-icon.png")
png("logo.svg", 192, "icon-192.png"); png("logo.svg", 512, "icon-512.png"); png("logo-icone-pequeno.svg", 48, "favicon.png")
png("logo-icone-pequeno.svg", 256, "/tmp/_f.png")
Image.open("/tmp/_f.png").save("favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])
print(len(circle_paths), "círculos")
