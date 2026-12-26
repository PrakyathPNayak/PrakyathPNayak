"""Small ink-and-lamplight drawing kit. Scenes are SVG, rendered to WebP by Chromium."""
import math
import random
import xml.dom.minidom
from xml.sax.saxutils import escape

INK = "#15110f"


def mix(a, b, t):
    a, b = a.lstrip("#"), b.lstrip("#")
    return "#" + "".join(
        f"{round(int(a[i:i+2],16)*(1-t)+int(b[i:i+2],16)*t):02x}" for i in (0, 2, 4))


def dk(c, t=0.35):
    return mix(c, "#0d0b16", t)


def lt(c, t=0.25):
    return mix(c, "#ffe2a6", t)


class Scene:
    def __init__(s, w=1920, h=1080, seed=1):
        s.w, s.h, s.o, s.top, s.defs, s.n = w, h, [], [], [], 0
        s.r = random.Random(seed)

    def raw(s, t): s.o.append(t)

    def path(s, d, f="none", sw=5, st=INK, op=1, e=""):
        s.raw(f'<path d="{d}" fill="{f}" stroke="{st}" stroke-width="{sw}" opacity="{op}" {e}/>')

    def clip(s, d):
        s.n += 1
        s.defs.append(f'<clipPath id="c{s.n}"><path d="{d}"/></clipPath>')
        return f"c{s.n}"

    def solid(s, d, col, bb, sw=5, shade=.28, light=True, hatch=True, grain=None, side="r"):
        """Filled form: base, lit edge, shaded side with hatching, then the ink line."""
        x, y, w, h = bb
        c = s.clip(d)
        s.raw(f'<path d="{d}" fill="{col}"/><g clip-path="url(#{c})">')
        if grain: s.grain(x, y, w, h, dk(col, .3), grain)
        k = shade
        if side == "r":
            sh = f"M{x+w*(1-k)} {y-9}Q{x+w*(1-k*1.35)} {y+h*.5} {x+w*(1-k*.8)} {y+h+9}H{x+w+9}V{y-9}Z"
            hh = f"M{x+w*(1-k*1.6)} {y-9}H{x+w+9}V{y+h+9}H{x+w*(1-k*1.3)}Z"
        else:
            sh = f"M{x-9} {y+h*(1-k)}H{x+w+9}V{y+h+9}H{x-9}Z"
            hh = f"M{x-9} {y+h*(1-k*1.5)}H{x+w+9}V{y+h+9}H{x-9}Z"
        s.raw(f'<path d="{sh}" fill="#0d0b1a" opacity=".34"/>')
        if hatch: s.raw(f'<path d="{hh}" fill="url(#hatch)" opacity=".55"/>')
        if light: s.raw(f'<path d="{d}" fill="none" stroke="{lt(col,.5)}" stroke-width="{sw+5}" opacity=".5" transform="translate(3 3.5)"/>')
        s.raw("</g>")
        s.path(d, sw=sw)

    def rect(s, x, y, w, h, col, r=0, **k):
        r = min(r, w/2, h/2)
        d = (f"M{x+r} {y}H{x+w-r}Q{x+w} {y} {x+w} {y+r}V{y+h-r}Q{x+w} {y+h} {x+w-r} {y+h}"
             f"H{x+r}Q{x} {y+h} {x} {y+h-r}V{y+r}Q{x} {y} {x+r} {y}Z")
        s.solid(d, col, (x, y, w, h), **k)

    def poly(s, pts, col, **k):
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        d = "M" + "L".join(f"{x} {y}" for x, y in pts) + "Z"
        s.solid(d, col, (min(xs), min(ys), max(xs)-min(xs), max(ys)-min(ys)), **k)

    def ell(s, x, y, rx, ry, col, **k):
        d = f"M{x-rx} {y}A{rx} {ry} 0 1 1 {x+rx} {y}A{rx} {ry} 0 1 1 {x-rx} {y}Z"
        s.solid(d, col, (x-rx, y-ry, 2*rx, 2*ry), **k)

    def grain(s, x, y, w, h, col, axis="h", gap=15):
        out, r = [], s.r
        if axis == "h":
            yy = y + r.uniform(4, gap)
            while yy < y+h:
                a = r.uniform(-5, 5); x0 = x + r.uniform(0, w*.3); x1 = x + w*r.uniform(.65, 1)
                out.append(f"M{x0:.0f} {yy:.1f}Q{(x0+x1)/2:.0f} {yy+a:.1f} {x1:.0f} {yy+r.uniform(-2,2):.1f}")
                yy += r.uniform(gap*.5, gap*1.4)
        else:
            xx = x + r.uniform(4, gap)
            while xx < x+w:
                a = r.uniform(-5, 5); y0 = y + r.uniform(0, h*.3); y1 = y + h*r.uniform(.65, 1)
                out.append(f"M{xx:.1f} {y0:.0f}Q{xx+a:.1f} {(y0+y1)/2:.0f} {xx+r.uniform(-2,2):.1f} {y1:.0f}")
                xx += r.uniform(gap*.5, gap*1.4)
        s.raw(f'<path d="{"".join(out)}" fill="none" stroke="{col}" stroke-width="2" opacity=".7"/>')

    def shadow(s, x, y, rx, ry, op=.55):
        s.raw(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="#07060c" opacity="{op}" filter="url(#soft)"/>')

    def cast(s, x, y, w, h, dx=16, dy=20, op=.42, r=6):
        s.raw(f'<rect x="{x+dx}" y="{y+dy}" width="{w}" height="{h}" rx="{r}" fill="#07060c" opacity="{op}" filter="url(#soft)"/>')

    def glow(s, x, y, r, col="#ffc768", op=.6, ry=None):
        s.n += 1
        s.defs.append(f'<radialGradient id="g{s.n}"><stop offset="0" stop-color="{col}" stop-opacity="{op}"/><stop offset=".45" stop-color="{col}" stop-opacity="{op*.32:.3f}"/><stop offset="1" stop-color="{col}" stop-opacity="0"/></radialGradient>')
        s.top.append(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{ry or r}" fill="url(#g{s.n})" style="mix-blend-mode:screen"/>')

    def dark(s, lights, amb=.62, col="#0a0a1c"):
        """Night falls over everything, except where the lights push it back."""
        s.n += 1
        m, holes = s.n, ""
        for i, (x, y, r, k) in enumerate(lights):
            s.defs.append(f'<radialGradient id="h{m}_{i}"><stop offset="0" stop-color="#000" stop-opacity="{k}"/><stop offset=".5" stop-color="#000" stop-opacity="{k*.6:.2f}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>')
            holes += f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#h{m}_{i})"/>'
        s.defs.append(f'<mask id="m{m}" maskUnits="userSpaceOnUse" x="0" y="0" width="{s.w}" height="{s.h}"><rect width="{s.w}" height="{s.h}" fill="#fff"/>{holes}</mask>')
        s.top.append(f'<rect width="{s.w}" height="{s.h}" fill="{col}" opacity="{amb}" mask="url(#m{m})"/>')

    def text(s, x, y, t, size, col=INK, font="IM Fell DW Pica", anchor="middle", e=""):
        s.raw(f'<text x="{x}" y="{y}" font-family="{font}, serif" font-size="{size}" text-anchor="{anchor}" fill="{col}" {e}>{escape(str(t))}</text>')

    def svg(s, grime=.3):
        base = f'''<filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="2" seed="4" result="a"/><feDisplacementMap in="SourceGraphic" in2="a" scale="9" xChannelSelector="R" yChannelSelector="G" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="9" result="c"/><feDisplacementMap in="b" in2="c" scale="3.2" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="stain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".0035 .006" numOctaves="5" seed="12"/><feColorMatrix values="0 0 0 0 .05  0 0 0 0 .04  0 0 0 0 .05  0 2.6 0 0 -1.05"/></filter>
<filter id="tooth" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .04  0 0 0 0 .03  0 0 0 0 .03  0 0 1.9 0 -.82"/></filter>
<pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 2H9" stroke="{INK}" stroke-width="1.9"/></pattern>'''
        g = (f'<rect width="{s.w}" height="{s.h}" filter="url(#stain)" opacity="{grime}"/>'
             f'<rect width="{s.w}" height="{s.h}" filter="url(#tooth)" opacity=".34"/>') if grime else ""
        out = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {s.w} {s.h}" width="{s.w}" height="{s.h}" stroke-linejoin="round" stroke-linecap="round">'
               f'<defs>{base}{"".join(s.defs)}</defs><g filter="url(#ink)">{"".join(s.o)}</g>{g}{"".join(s.top)}</svg>')
        xml.dom.minidom.parseString(out)  # a malformed scene must never ship
        return out


# ---------- ornament: the house emblem is a moth with watching wings ----------

def rosette(s, x, y, r, n=8, a="#b98a35", b="#6d2420"):
    o = f'<g transform="translate({x} {y})" stroke="{INK}" stroke-width="{max(1.6, r*.07):.1f}">'
    for i in range(n):
        o += f'<path transform="rotate({i*360/n:.1f})" d="M0 {-r*.3:.1f}Q{r*.34:.1f} {-r*.66:.1f} 0 {-r}Q{-r*.34:.1f} {-r*.66:.1f} 0 {-r*.3:.1f}Z" fill="{a}"/>'
        o += f'<path transform="rotate({(i+.5)*360/n:.1f})" d="M0 {-r*.4:.1f}L0 {-r*.8:.1f}" fill="none"/>'
    s.raw(o + f'<circle r="{r*.3:.1f}" fill="{b}"/><circle r="{r*.12:.1f}" fill="{a}"/></g>')


def vine(s, x0, y0, length, amp=9, step=44, col="#c4963f", vertical=False, sw=2.6, op=.9):
    """Carved running scroll: a wave with a curl and a leaf in every bay."""
    n = max(1, round(length/step)); step = length/n
    d = "M0 0"
    for i in range(n):
        k = 1 if i % 2 else -1; x = i*step
        d += f"Q{x+step/2:.1f} {k*amp*2:.1f} {x+step:.1f} 0"
    for i in range(n):
        k = 1 if i % 2 else -1; x = i*step+step/2
        d += (f"M{x-step*.28:.1f} {k*amp*.75:.1f}q{step*.3:.1f} {-k*amp*1.7:.1f} {step*.42:.1f} {-k*amp*.5:.1f}q{-step*.04:.1f} {k*amp*.6:.1f} {-step*.17:.1f} {k*amp*.2:.1f}"
              f"M{x+step*.1:.1f} {k*amp:.1f}q{step*.16:.1f} {k*amp*.7:.1f} {step*.3:.1f} {k*amp*.1:.1f}q{-step*.18:.1f} {-k*amp*.2:.1f} {-step*.3:.1f} {-k*amp*.1:.1f}")
    rot = " rotate(90)" if vertical else ""
    s.raw(f'<g transform="translate({x0} {y0}){rot}" fill="none" opacity="{op}"><path d="{d}" stroke="{INK}" stroke-width="{sw+3}"/><path d="{d}" stroke="{col}" stroke-width="{sw}"/></g>')


def moth(x, y, k, line, eye, op=1):
    """Wallpaper motif. Stand back and the wings are a face."""
    half = ('<path d="M0 -10C14 -44 52 -56 70 -40C78 -22 58 2 22 8Q8 8 0 2Z"/><path d="M4 8C24 8 48 18 46 36C40 52 16 46 4 18"/>'
            '<path d="M10 -8C24 -30 46 -42 62 -36M12 0C30 -4 50 -14 62 -28M10 14C24 18 36 26 38 36" stroke-width="1.6"/>'
            f'<circle cx="43" cy="-22" r="11"/><circle cx="43" cy="-22" r="5" fill="{eye}" stroke="none"/><circle cx="28" cy="28" r="5"/>'
            '<path d="M2 -16Q8 -34 22 -44"/>')
    return (f'<g transform="translate({x} {y}) scale({k})" fill="none" stroke="{line}" stroke-width="3" opacity="{op}">{half}<g transform="scale(-1 1)">{half}</g>'
            f'<path d="M0 -18Q7 -8 4 10Q3 34 0 44Q-3 34 -4 10Q-7 -8 0 -18Z" fill="{line}"/><path d="M-3 14h6M-3 22h6M-2 30h4" stroke-width="1.5"/></g>')


def sprig(x, y, k, line, op=1):
    return (f'<g transform="translate({x} {y}) scale({k})" fill="none" stroke="{line}" stroke-width="3" opacity="{op}"><path d="M0 44V-34M0 30Q-26 26 -32 2Q-8 8 0 30M0 30Q26 26 32 2Q8 8 0 30M0 8Q-20 4 -24 -18Q-4 -10 0 8M0 8Q20 4 24 -18Q4 -10 0 8M0 -14Q-12 -20 -11 -36Q0 -30 0 -14Q12 -20 11 -36Q0 -30 0 -14"/>'
            f'<circle cy="-46" r="6"/><circle cy="-46" r="2" fill="{line}"/><circle cx="-16" cy="-40" r="2.4" fill="{line}"/><circle cx="16" cy="-40" r="2.4" fill="{line}"/></g>')


def damask(line, eye, dx=150, dy=118, k=.78, op=.6):
    o = f'<g opacity="{op}">'
    for j in range(-1, 8):
        for i in range(-1, 14):
            x, y = 60+i*dx+(j % 2)*dx/2, 120+j*dy
            o += moth(x, y, k, line, eye) + sprig(x+dx/2, y+6, k*.8, line)
            o += f'<path d="M{x} {y+46}Q{x+dx*.2:.0f} {y+dy*.62:.0f} {x+dx/2} {y+dy-62}M{x} {y+46}Q{x-dx*.2:.0f} {y+dy*.62:.0f} {x-dx/2} {y+dy-62}" fill="none" stroke="{line}" stroke-width="1.8"/>'
    return o + "</g>"


# room box: back wall corners
L, R, T, F = 88, 1832, 44, 884


def room(s, wall, motif=None, dado=None, dado_y=690, floor="#7c2f24", beam="#4a2f20"):
    side = dk(wall, .42)
    s.raw(f'<rect x="-24" y="-24" width="1968" height="1128" fill="{wall}"/>')
    if motif: s.raw(motif)
    if dado:
        s.raw(f'<rect x="-24" y="{dado_y}" width="1968" height="{F-dado_y}" fill="{dado}"/>')
        s.raw(f'<rect x="-24" y="{dado_y+60}" width="1968" height="{F-dado_y-60}" fill="url(#hatch)" opacity=".14"/>')
        s.rect(L, dado_y-9, R-L, 16, lt(dado, .25), sw=4, hatch=False, side="b")
    # skirting
    s.rect(L, F-38, R-L, 40, dk(dado or wall, .35), sw=4, side="b")
    if dado:
        for i in range(12): 
            px = L+16+i*143.5
            s.rect(px, dado_y+26, 128, 112, lt(dado, .07), 2, sw=3.5, hatch=False, shade=.1)
            s.path(f"M{px+10} {dado_y+36}h108v92h-108z", sw=2, op=.8)
            rosette(s, px+64, dado_y+82, 28, 8, mix(dado, "#b98a35", .4), dk(dado, .4))
            for a, b in ((20, 46), (108, 46), (20, 118), (108, 118)): s.path(f"M{px+a-7} {dado_y+b}q7-9 14 0q-7 9-14 0", mix(dado, "#b98a35", .3), 1.8)
    # floor: polished red oxide laid in large slabs, converging
    s.raw(f'<path d="M{L} {F}H{R}L1960 985V1100H-40V985Z" fill="{floor}"/>')
    vx, vy = 960, 330
    for i in range(-9, 10):
        x0 = 960 + i*130
        k = (1090-vy)/(F-vy)
        s.path(f"M{x0} {F}L{vx+(x0-vx)*k:.0f} 1090", sw=3, op=.55)
    for y in (912, 958, 1028):
        s.path(f"M-20 {y}H1940", sw=3, op=.55)
    r = s.r
    for _ in range(46):
        x, y = r.uniform(0, 1920), r.uniform(F+8, 1075)
        s.path(f"M{x:.0f} {y:.0f}h{r.uniform(20,90):.0f}", sw=2, st=lt(floor, .35), op=r.uniform(.15, .4))
    # side walls
    for pts in (((-20, -20), (L, T), (L, F), (-20, 968)), ((1940, -20), (R, T), (R, F), (1940, 968))):
        d = "M" + "L".join(f"{a} {b}" for a, b in pts) + "Z"
        s.raw(f'<path d="{d}" fill="{side}"/><path d="{d}" fill="url(#hatch)" opacity=".4"/>')
        s.path(d, sw=5)
    # ceiling band and teak cornice
    s.raw(f'<path d="M-20 -20H1940L{R} {T}H{L}Z" fill="{dk(beam,.4)}"/>')
    for i in range(0, 17):
        x = L + i*(R-L)/16
        s.path(f"M{x:.0f} {T}L{960+(x-960)*1.12:.0f} -10", sw=3, op=.8)
    s.rect(L, T-12, R-L, 40, beam, sw=5, grain="h", side="b")
    vine(s, L+8, T+7, R-L-16, 7, 46, "#a97b38", op=.85)
    for x in range(L+14, R-10, 22): s.rect(x, T+28, 12, 9, beam, 1, sw=3, hatch=False, light=False, side="b")
    # corner darkness
    s.raw(f'<path d="M{L} {T}h70v{F-T}h-70zM{R-70} {T}h70v{F-T}h-70z" fill="url(#hatch)" opacity=".22"/>')


def screw(s, x, y, r=5):
    s.path(f"M{x-r} {y}a{r} {r} 0 1 1 {2*r} 0a{r} {r} 0 1 1 {-2*r} 0M{x-r*.6} {y-r*.6}L{x+r*.6} {y+r*.6}", "#b08a45", 2.4)
