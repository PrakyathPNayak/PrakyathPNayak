from ink import *


def build():
    s = Scene(seed=58)
    rr = s.r
    s.raw('<rect width="1920" height="1080" fill="#2a1a16"/>')
    # tops of the four walls, seen from below
    A = (250, 150, 1670, 930)
    for pts, col in ((((0, 0), (1920, 0), (A[2], A[1]), (A[0], A[1])), "#34594f"), (((0, 1080), (1920, 1080), (A[2], A[3]), (A[0], A[3])), "#284f61"),
                     (((0, 0), (A[0], A[1]), (A[0], A[3]), (0, 1080)), "#6d4532"), (((1920, 0), (A[2], A[1]), (A[2], A[3]), (1920, 1080)), "#5a1f2a")):
        s.poly(pts, col, sw=6, shade=.12)
    # boards, each a slightly different brown
    x = A[0]
    while x < A[2]:
        w = min(71, A[2]-x); s.rect(x, A[1], w, A[3]-A[1], rr.choice(["#6b452c", "#5f3c27", "#744c31", "#664029"]), 0, sw=3.5, grain="v", shade=.05, hatch=False, light=False); x += w
    # two glass tiles let the night in
    for gx in (392, 1330):
        s.rect(gx, 250, 200, 220, "#8d5c34", 3, sw=6, grain="h"); s.rect(gx+20, 270, 160, 180, "#1b3a58", 1, sw=5, hatch=False)
        c = s.clip(f"M{gx+20} 270h160v180h-160z"); s.raw(f'<g clip-path="url(#{c})"><ellipse cx="{gx+120}" cy="330" rx="90" ry="34" fill="#31577a"/>')
        s.path("".join(f"M{gx+rr.uniform(24,176):.0f} {rr.uniform(272,440):.0f}l{rr.uniform(-5,5):.0f} {rr.uniform(8,22):.0f}" for _ in range(34)), sw=2, st="#c3dcea", op=.6); s.raw("</g>")
        s.path(f"M{gx+100} 270v180M{gx+20} 360h160", sw=8); s.path(f"M{gx+100} 270v180M{gx+20} 360h160", sw=3, st="#8d5c34")
    # rafters and cross beam
    for x in (250, 660, 1204, 1614):
        s.cast(x, 150, 56, 780, 18, 0, .5); s.rect(x, 150, 56, 780, "#8d5c34", 3, sw=6, grain="v", shade=.3)
    s.cast(250, 506, 1420, 70, 0, 20, .5); s.rect(250, 506, 1420, 70, "#965f36", 3, sw=6, grain="h", side="b")
    for x in (278, 688, 1232, 1642):
        for y in (524, 558): screw(s, x, y, 6)
    # plaster rose round the fan
    s.raw('<ellipse cx="966" cy="562" rx="212" ry="212" fill="#07060c" opacity=".5" filter="url(#soft)"/>')
    s.ell(960, 541, 204, 204, "#6d4025", sw=6); s.ell(960, 541, 184, 184, "#9c8660", sw=5, hatch=False)
    for i in range(16):
        s.raw(f'<g transform="rotate({i*22.5} 960 541)">'); s.path("M960 366Q984 402 960 436Q936 402 960 366Z", "#b98a35" if i % 2 else "#8c3b30", 3.5); s.raw("</g>")
    s.ell(960, 541, 98, 98, "#2d2420", sw=5, hatch=False)
    vine(s, 310, 541, 340, 12, 57, sw=3); vine(s, 1270, 541, 340, 12, 57, sw=3)
    for x in (278, 688, 1232, 1642):
        for y in (200, 860): rosette(s, x, y, 24)
        vine(s, x, 250, 230, 9, 46, vertical=True, sw=2.4); vine(s, x, 600, 230, 9, 46, vertical=True, sw=2.4)
    for i in range(36): q = i*math.pi/18; s.ell(round(960+math.cos(q)*194, 1), round(541+math.sin(q)*194, 1), 5, 5, '#c4963f', sw=2.2, hatch=False, light=False)
    # damp stain, web
    s.raw('<ellipse cx="1490" cy="780" rx="90" ry="60" fill="#1a1010" opacity=".4" filter="url(#soft)"/>')
    s.path("M306 576L420 690M306 576L340 730M306 576L470 630M328 598Q336 630 318 640M356 626Q366 676 330 686M390 660Q392 716 338 722", sw=1.8, st="#c9d2c4", op=.5)
    s.dark([(960, 541, 560, .8), (492, 360, 300, .7), (1430, 360, 300, .7), (500, 780, 300, .25), (1400, 780, 300, .25)], .78, '#04050e')
    s.glow(492, 360, 260, "#7fb2dc", .45); s.glow(1430, 360, 260, "#7fb2dc", .45); s.glow(960, 541, 480, "#ffb24d", .22)
    return s
