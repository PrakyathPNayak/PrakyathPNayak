import math
try:
    from .ink import INK, Scene, damask, moth, room, rosette, screw, vine
except ImportError:
    from ink import INK, Scene, damask, moth, room, rosette, screw, vine


def wall():
    s = Scene(seed=45)
    rr = s.r
    # limewash, worn to laterite in places
    m = ""
    for _ in range(26):
        x, y = rr.uniform(100, 1800), rr.uniform(80, 690)
        m += f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="{rr.uniform(60,220):.0f}" ry="{rr.uniform(20,80):.0f}" fill="{rr.choice(["#3a6f84","#2b5266","#4a8294"])}" opacity=".3"/>'
    for cx, cy in ((690, 560), (1800, 520), (150, 250)):
        for j in range(3):
            for i in range(3 - j % 2): m += f'<rect x="{cx-70+i*46+(j%2)*22}" y="{cy-30+j*25}" width="43" height="22" fill="#8a4a33" stroke="{INK}" stroke-width="3" opacity=".8"/>'
    room(s, "#284f61", m + damask("#12303d", "#7d9c9a", op=.6), dado="#4f1d1b", dado_y=690, floor="#571d18", beam="#472a1c")
    # turned teak posts
    for x in (690, 1223):
        s.shadow(x, 906, 60, 12, .7)
        s.rect(x-22, 150, 44, 640, "#6d4327", 4, sw=6, grain="v")
        for y in (190, 420, 660): s.rect(x-32, y, 64, 18, "#85552f", 7, sw=5, side="b")
        s.poly(((x-64, 64), (x+64, 64), (x+28, 152), (x-28, 152)), "#7a4c2c", sw=6, grain="h", side="b")
        s.poly(((x-34, 790), (x+34, 790), (x+46, 900), (x-46, 900)), "#8d8577", sw=6)
        vine(s, x, 214, 200, 8, 40, vertical=True, sw=2.2); vine(s, x, 444, 210, 8, 42, vertical=True, sw=2.2); rosette(s, x, 108, 28); vine(s, x, 682, 104, 8, 35, vertical=True, sw=2.2)
        # hanging lantern
        s.path(f"M{x} 240V276", sw=9); s.path(f"M{x} 240V276", sw=3, st="#d9ac4c")
        s.cast(x-22, 290, 44, 78, 8, 10, .55)
        s.poly(((x-27, 302), (x, 272), (x+27, 302)), "#b98a35", sw=4.5, side="b")
        s.rect(x-22, 302, 44, 64, "#ffdf95", 3, sw=4.5, hatch=False, shade=.1); s.path(f"M{x-8} 302v64M{x+8} 302v64", sw=3)
        s.rect(x-28, 364, 56, 11, "#b98a35", 2, sw=4, side="b", hatch=False)
    # umbrella dripping in the corner
    s.shadow(148, 956, 60, 9, .5)
    s.solid("M140 640Q176 780 152 930Q140 944 130 930Q104 790 140 640Z", "#23262e", (106, 640, 64, 300), sw=5); s.path("M140 650Q150 790 142 928M140 650Q124 790 134 928", sw=2.6, st="#59616f")
    s.path("M140 640V592Q140 570 160 570T178 592", sw=11); s.path("M140 640V592Q140 570 160 570T178 592", sw=5, st="#a5713d")
    # sandals left outside
    for x in (548, 586): s.ell(x, 972, 15, 34, "#8a5a36", sw=4.5); s.path(f"M{x-12} 966Q{x} 944 {x+12} 966", sw=5, st="#3a1d16")
    # potted croton
    s.shadow(1776, 966, 70, 10, .65)
    for a in (-160, -132, -108, -84, -58, -30):
        t = math.radians(a); l = 120 if a in (-108, -84) else 96
        ex, ey = 1772+math.cos(t)*l*.72, 862+math.sin(t)*l
        s.path(f"M1772 866Q{1772+math.cos(t)*40-20:.0f} {862+math.sin(t)*l*.6:.0f} {ex:.0f} {ey:.0f}Q{1772+math.cos(t)*40+26:.0f} {862+math.sin(t)*l*.5:.0f} 1772 866Z", rr.choice(["#8c3b30", "#3f6b45", "#b0792f"]), 4)
    s.solid("M1728 860H1816L1804 958H1740Z", "#9c4f30", (1728, 860, 88, 98), sw=6); s.rect(1722, 850, 100, 20, "#ad5c39", 4, sw=5, side="b")
    s.dark([(690, 334, 560, .95), (1223, 334, 560, .95), (420, 560, 420, .4), (1500, 560, 420, .4), (960, 950, 560, .3)], .76, '#04060f')
    for x in (690, 1223): s.glow(x, 334, 440, "#ff9a3a", .5); s.glow(x, 334, 70, "#fff0b8", .75)
    return s


def frame(s):
    s.rect(6, 12, 408, 786, "#4c2e1e", 3, sw=6, grain="v", shade=.06)
    s.rect(0, 0, 420, 46, "#6d4327", 4, sw=6, grain="h", side="b")
    vine(s, 12, 24, 396, 8, 33, sw=2.4); rosette(s, 210, 24, 22)
    for x in (24, 396):
        vine(s, x, 66, 330, 7, 33, vertical=True, sw=2); vine(s, x, 440, 320, 7, 32, vertical=True, sw=2); rosette(s, x, 418, 17); rosette(s, x, 775, 15)
    s.rect(44, 58, 332, 736, "#0c0809", 2, sw=5, hatch=False, light=False)


def plate(s, t, y=458):
    s.rect(110, y, 200, 42, "#c4963f", 5, sw=4.5, side="b", hatch=False); s.text(210, y+29, t, 22, "#26160f", "Limelight")
    for x in (120, 300): screw(s, x, y+21, 3.4)


def knob(s, x=344):
    s.rect(x-13, 520, 26, 84, "#a67b34", 11, sw=4.5); s.ell(x, 545, 14, 14, "#d9ac4c", sw=4.5); s.path(f"M{x} 576v11", sw=7)


def finish(s):
    s.raw('<rect x="44" y="58" width="332" height="26" fill="#07060c" opacity=".5"/>')
    s.rect(2, 776, 416, 24, "#85806f", 3, sw=5, side="b")
    s.raw(f'<rect width="420" height="800" fill="#05050f" opacity=".34"/>')
    return s


def yt():
    s = Scene(420, 800, 3); frame(s)
    s.rect(52, 66, 316, 720, "#8e3329", 3, sw=5, grain="v")
    s.ell(210, 258, 122, 138, "#742821", sw=5); s.ell(210, 258, 104, 118, "#c4963f", sw=4.5); s.ell(210, 258, 92, 106, "#231b22", sw=4.5, hatch=False, light=False)
    for i in range(22): q = i*math.pi/11; s.ell(round(210+math.cos(q)*113, 1), round(258+math.sin(q)*128, 1), 4.6, 4.6, '#c4963f', sw=2, hatch=False, light=False)
    for a, b in ((82, 98), (338, 98), (82, 420), (338, 420)): rosette(s, a, b, 20)
    # a film reel, with a play mark for a hub
    s.ell(210, 258, 76, 76, "#8d9188", sw=5)
    for i in range(6): t = i*math.pi/3; s.ell(210+math.cos(t)*50, 258+math.sin(t)*50, 15, 15, "#231b22", sw=3.5, hatch=False, light=False)
    s.ell(210, 258, 27, 27, "#e9d9ad", sw=4, hatch=False); s.path("M202 244L202 272L225 258Z", "#8e3329", 3.5)
    plate(s, "YOUTUBE"); s.rect(86, 530, 110, 222, "#7c2b23", 3, sw=4.5); s.rect(214, 530, 106, 222, "#7c2b23", 3, sw=4.5)
    for x in (141, 267): rosette(s, x, 641, 36, 10); vine(s, x-38, 566, 76, 7, 38, sw=2.2); vine(s, x-38, 720, 76, 7, 38, sw=2.2)
    knob(s, 346); return finish(s)


def li():
    s = Scene(420, 800, 4); frame(s)
    # double shuttered door, as on the old coast houses
    for x in (52, 211):
        s.rect(x, 66, 157, 720, "#2f5f74", 3, sw=5, grain="v")
        s.rect(x+20, 92, 117, 330, "#21485a", 2, sw=4.5, hatch=False)
        for y in range(102, 414, 21): s.rect(x+24, y, 109, 16, "#3c7288", 2, sw=3, side="b", hatch=False)
        s.rect(x+20, 526, 117, 226, "#28546a", 3, sw=4.5)
    for x in (130, 289): rosette(s, x, 656, 38, 10); vine(s, x-42, 556, 84, 7, 42, sw=2.2); vine(s, x-42, 728, 84, 7, 42, sw=2.2)
    # two linked rings
    s.ell(210, 252, 66, 66, "#e9d9ad", sw=5)
    for x in (192, 228): s.raw(f'<circle cx="{x}" cy="252" r="27" fill="none" stroke="{INK}" stroke-width="14"/><circle cx="{x}" cy="252" r="27" fill="none" stroke="#2f5f74" stroke-width="7"/>')
    plate(s, "LINKEDIN")
    for x in (190, 230): s.ell(x, 576, 11, 11, "#d9ac4c", sw=4); s.raw(f'<circle cx="{x}" cy="594" r="14" fill="none" stroke="{INK}" stroke-width="9"/><circle cx="{x}" cy="594" r="14" fill="none" stroke="#d9ac4c" stroke-width="4"/>')
    return finish(s)


def gh():
    s = Scene(420, 800, 5); frame(s)
    s.rect(52, 66, 316, 720, "#4d4a35", 3, sw=5)
    for x in range(52, 368, 53): s.path(f"M{x} 66V786", sw=4); s.grain(x, 70, 50, 710, "#2d2b1f", "v", 14)
    for y in (112, 400, 690):
        s.rect(52, y, 316, 34, "#33363a", 2, sw=5, side="b")
        for x in range(74, 360, 45): s.ell(x, y+17, 7, 7, "#8d9188", sw=3, hatch=False)
    s.ell(210, 272, 98, 98, "#33363a", sw=5); s.ell(210, 272, 80, 80, "#17262a", sw=5, hatch=False, light=False)
    for i in range(16): q = i*math.pi/8; s.ell(round(210+math.cos(q)*89, 1), round(272+math.sin(q)*89, 1), 4, 4, '#8d9188', sw=2, hatch=False, light=False)
    vine(s, 72, 168, 276, 8, 46, '#8c8a5c', sw=2.2); vine(s, 72, 600, 220, 12, 55, '#8c8a5c', sw=2.6); vine(s, 72, 650, 220, 12, 55, '#8c8a5c', sw=2.6)
    # a branch, in brass
    for d in ("M186 326V220", "M186 296Q186 264 236 256V232"): s.path(d, sw=15); s.path(d, sw=7, st="#d9ac4c")
    for a, b in ((186, 222), (186, 324), (236, 232)): s.ell(a, b, 14, 14, "#e9c46a", sw=4.5, hatch=False)
    plate(s, "GITHUB", 468); knob(s, 338); return finish(s)


def chair(sitter=False):
    """The extra chair. Nobody in the house owns it."""
    s = Scene(300, 460, 9)
    s.raw('<ellipse cx="150" cy="436" rx="120" ry="13" fill="#030308" opacity=".8" filter="url(#soft)"/>')
    for x in (76, 208): s.rect(x, 250, 15, 160, "#2c1a14", 3, sw=4.5)
    s.rect(66, 60, 16, 226, "#3d251a", 5, sw=5); s.rect(218, 60, 16, 226, "#3d251a", 5, sw=5)
    s.solid("M62 66Q150 14 238 66L232 104Q150 70 68 104Z", "#4a2c1e", (62, 34, 176, 70), sw=5, side="b")
    s.raw(moth(150, 74, .42, "#b98a35", "#b98a35"))
    c = s.clip("M84 106Q150 78 216 106V222H84Z")
    s.raw(f'<g clip-path="url(#{c})"><rect x="80" y="70" width="140" height="156" fill="#8a7448"/><path d="{"".join(f"M{60+i*13} 70l150 160M{260-i*13} 70l-150 160M{78+i*13} 70v160" for i in range(-8, 14))}" stroke="{INK}" stroke-width="2.6" fill="none"/></g>')
    s.path("M84 106Q150 78 216 106V222H84Z", sw=5)
    s.poly(((62, 270), (238, 270), (258, 300), (42, 300)), "#5b3622", sw=5, side="b", grain="h"); s.rect(42, 298, 216, 20, "#3d251a", 3, sw=5, side="b")
    for x in (48, 232): s.rect(x, 316, 20, 120, "#3d251a", 4, sw=5)
    s.rect(64, 380, 172, 10, "#2c1a14", 2, sw=4)
    if sitter:
        # a shape made of switched-off television
        s.solid("M150 22Q190 22 190 70Q190 100 174 114Q226 126 232 190L240 292Q244 330 236 420H196Q200 340 172 316H128Q100 340 104 420H64Q56 330 60 292L68 190Q74 126 126 114Q110 100 110 70Q110 22 150 22Z", "#0a0910", (56, 22, 188, 398), sw=4, hatch=False, light=False, shade=.01)
        r = s.r; c = s.clip("M150 26Q186 26 186 70Q186 112 150 114Q114 112 114 70Q114 26 150 26Z")
        s.raw(f'<g clip-path="url(#{c})">' + "".join(f'<rect x="{r.uniform(108,186):.0f}" y="{r.uniform(26,112):.0f}" width="{r.uniform(3,14):.0f}" height="2" fill="{r.choice(["#8fa3a8","#4d5a60","#c8d6d4"])}" opacity="{r.uniform(.2,.8):.2f}"/>' for _ in range(190)) + "</g>")
    return s


def sitter():
    return chair(True)
