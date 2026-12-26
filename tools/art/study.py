import math
try:
    from .ink import INK, Scene, damask, moth, room, rosette, screw, vine
except ImportError:
    from ink import INK, Scene, damask, moth, room, rosette, screw, vine


def lamp(s, x, y, k=1.0, lit=True):
    """Brass oil lamp standing on (x, y)."""
    s.raw(f'<g transform="translate({x} {y}) scale({k})">')
    s.solid("M-34 0Q-36 -12 -18 -16L-10 -34H10L18 -16Q36 -12 34 0Z", "#b98a35", (-36, -34, 72, 34), sw=4)
    s.ell(0, -48, 27, 17, "#c99a3e", sw=4)
    s.path("M27 -50h12M39 -56v12", sw=5)
    s.rect(-13, -72, 26, 10, "#8f6a2b", 2, sw=4)
    s.solid("M-11 -72Q-30 -96 -15 -122L-12 -146H12L15 -122Q30 -96 11 -72Z", "#ffe9b0" if lit else "#9fb5b0", (-24, -146, 48, 74), sw=3.5, hatch=False, shade=.16)
    if lit: s.raw('<path d="M0 -76Q-12 -90 0 -112Q12 -90 0 -76Z" fill="#ff9f2e"/><path d="M0 -78Q-6 -87 0 -98Q6 -87 0 -78Z" fill="#fff6d0"/>')
    s.raw("</g>")


def palm(s, x, y, h, lean, col):
    tx, ty = x+lean, y-h
    s.path(f"M{x} {y}Q{x+lean*.2} {y-h*.6} {tx} {ty}", sw=9, st=col)
    for a, l in ((-165, 62), (-140, 70), (-105, 54), (-60, 60), (-25, 72), (5, 64), (170, 58)):
        a = math.radians(a)
        ex, ey = tx+math.cos(a)*l, ty+math.sin(a)*l+26
        s.path(f"M{tx} {ty}Q{tx+math.cos(a)*l*.6} {ty+math.sin(a)*l-6} {ex:.0f} {ey:.0f}Q{tx+math.cos(a)*l*.5} {ty+math.sin(a)*l*.5+10} {tx} {ty}", col, 2, st=col)


def build(lit=True):
    s = Scene(seed=7)
    motif = damask("#16312f", "#8fae8c", op=.72)
    room(s, "#34594f", motif, dado="#4c2e20", dado_y=700, floor="#5f211b")

    # window on the monsoon
    s.cast(176, 136, 280, 350)
    s.rect(170, 130, 290, 350, "#7a4c30", 4, grain="v", shade=.1)
    wx, wy, ww, wh = 196, 156, 238, 296
    c = s.clip(f"M{wx} {wy}h{ww}v{wh}h-{ww}z")
    s.raw(f'<g clip-path="url(#{c})"><rect x="{wx}" y="{wy}" width="{ww}" height="{wh}" fill="#152a44"/>')
    s.raw('<path d="M190 250Q260 215 330 240T450 220V330H190Z" fill="#23405c"/><circle cx="315" cy="289" r="52" fill="#58748c" opacity=".5"/><circle cx="315" cy="289" r="36" fill="#f3e7b4"/><path d="M303 272q8-6 14 0t-4 12-10-12zM325 296q9 0 8 8t-10 2z" fill="#d2c38d"/>')
    s.raw('<path d="M190 390Q250 366 320 384T450 372V460H190Z" fill="#0b1a26"/>')
    palm(s, 236, 430, 130, 14, "#081420"); palm(s, 402, 440, 180, -18, "#081420")
    rr = s.r
    s.path("".join(f"M{rr.uniform(190,450):.0f} {rr.uniform(150,440):.0f}l-6 {rr.uniform(16,34):.0f}" for _ in range(80)), sw=1.8, st="#a9c6d8", op=.5)
    s.raw("</g>")
    s.path(f"M{wx} {wy}h{ww}v{wh}h-{ww}z", sw=5)
    s.rect(238, wy, 9, wh, "#7a4c30", sw=3, hatch=False); s.rect(384, wy, 9, wh, "#7a4c30", sw=3, hatch=False)
    s.rect(wx, 372, ww, 10, "#7a4c30", sw=3, hatch=False, side="b")
    s.rect(152, 474, 326, 24, "#8d5c3a", 4, grain="h", side="b")
    # plant on the sill
    s.rect(404, 438, 40, 36, "#a4512f", 4, sw=4)
    for a in (-34, -14, 8, 28): s.path(f"M424 440q{a*.4} -26 {a} -44q{a*.5+8} 22 {-a+2} 44", "#39634a", 3)

    # mirror in carved teak
    s.raw('<ellipse cx="858" cy="284" rx="164" ry="178" fill="#07060c" opacity=".5" filter="url(#soft)"/>')
    s.ell(843, 262, 162, 174, "#8a5a2e", sw=6)
    pet = "".join(f"M{843+math.cos(t)*140:.1f} {262+math.sin(t)*152:.1f}L{843+math.cos(t)*158:.1f} {262+math.sin(t)*170:.1f}" for t in [i*math.pi/28 for i in range(56)])
    s.path(pet, sw=3)
    s.ell(843, 262, 139, 151, "#c4963f", sw=4)
    s.ell(843, 262, 127, 139, "#5f8286", sw=5, hatch=False, light=False, shade=.2)
    c = s.clip("M716 262a127 139 0 1 1 254 0a127 139 0 1 1 -254 0z")
    s.raw(f'<g clip-path="url(#{c})"><path d="M700 340L880 110h70L730 400z" fill="#dff0e6" opacity=".2"/><path d="M800 400L970 180v40L840 402z" fill="#dff0e6" opacity=".14"/><path d="M790 402q0-70 34-84q-16-14-16-38q0-34 35-34t35 34q0 24-16 38q34 14 34 84z" fill="#1d3338" opacity=".5"/></g>')
    s.path("M905 150l14 30-10 22 22 34M919 180l24 4", sw=2.4, op=.8)

    for i in range(14):
        q = i*math.pi/7+.22; s.ell(round(843+math.cos(q)*149), round(262+math.sin(q)*161), 7, 7, "#c4963f", sw=2.6, hatch=False, light=False)
    rosette(s, 843, 94, 25, 8); s.path("M796 100Q816 76 820 98M890 100Q870 76 866 98", sw=5, st="#c4963f")
    # clock
    s.raw('<circle cx="1200" cy="272" r="100" fill="#07060c" opacity=".5" filter="url(#soft)"/>')
    s.ell(1186, 253, 99, 99, "#6d4025", sw=6); s.ell(1186, 253, 84, 84, "#e9d9ad", sw=5, shade=.2)
    for i in range(24):
        q = i*math.pi/12; s.ell(round(1186+math.cos(q)*91, 1), round(253+math.sin(q)*91, 1), 3.4, 3.4, "#c4963f", sw=1.8, hatch=False, light=False)
    s.raw(moth(1186, 283, .34, "#8d7a50", "#8d7a50", .8))
    for i in range(12):
        t = i*math.pi/6; a, b = (60, 74) if i % 3 == 0 else (67, 74)
        s.path(f"M{1186+math.sin(t)*a:.1f} {253-math.cos(t)*a:.1f}L{1186+math.sin(t)*b:.1f} {253-math.cos(t)*b:.1f}", sw=6 if i % 3 == 0 else 3.5)
    s.path("M1186 253L1157 283", sw=8); s.path("M1186 253L1214 203", sw=5); s.ell(1186, 253, 7, 7, "#b98a35", sw=3, hatch=False)

    # safe
    s.cast(1325, 297, 192, 235)
    s.rect(1325, 297, 192, 235, "#4b5a5c", 8, sw=6); s.rect(1346, 318, 150, 193, "#62736f", 5)
    for a, b in ((1336, 308), (1506, 308), (1336, 521), (1506, 521)): screw(s, a, b)
    s.rect(1338, 340, 13, 38, "#3a4546", 2, sw=3); s.rect(1338, 450, 13, 38, "#3a4546", 2, sw=3)
    s.ell(1424, 392, 42, 42, "#b98a35"); s.ell(1424, 392, 27, 27, "#2a2c2e", sw=4)
    s.path("".join(f"M{1424+math.cos(t)*31:.1f} {392+math.sin(t)*31:.1f}L{1424+math.cos(t)*38:.1f} {392+math.sin(t)*38:.1f}" for t in [i*math.pi/10 for i in range(20)]), sw=2.4)
    s.path("M1424 392v-20", sw=4, st="#e9d9ad")
    s.rect(1380, 462, 88, 14, "#b98a35", 7, sw=4, side="b"); s.ell(1380, 469, 11, 11, "#b98a35", sw=4)

    # switch, with the shelf's shadow behind it rather than over it
    s.cast(1573, 177, 250, 560, -18, 14)
    s.path("M1541 537V462Q1541 442 1552 442H1573", sw=4)
    s.raw('<rect x="1527" y="544" width="38" height="72" rx="6" fill="#05060c" opacity=".6"/>')
    s.rect(1522, 537, 38, 72, "#e0d0a0", 5, sw=4, hatch=False, shade=.07)
    for y in (546, 600): s.ell(1541, y, 2.6, 2.6, "#8f7a4c", sw=1.6, hatch=False, light=False)
    s.rect(1532, 557, 18, 32, "#5a4a30", 3, sw=3, hatch=False, light=False); s.rect(1534, 558, 14, 17, "#f0e4bd", 2, sw=2.6, hatch=False, shade=.04)

    # bookshelf
    s.rect(1566, 165, 266, 716, "#5d3a26", 4, sw=6, grain="v", shade=.08)
    s.rect(1552, 152, 286, 26, "#7a4c30", 4, grain="h", side="b")
    cols = ["#8c3b30", "#b98a35", "#2f5a63", "#c9b98a", "#4c6b45", "#5c3a56", "#a65a2e", "#26384c"]
    rr, k = s.r, 0
    for top, bot in ((190, 318), (336, 470), (488, 622), (640, 760)):
        s.raw(f'<rect x="1584" y="{top}" width="230" height="{bot-top}" fill="#1c1218"/>')
        x = 1588
        while x < 1796:
            w = rr.randint(17, 31); h = (bot-top)*rr.uniform(.68, .93)
            if x+w > 1812: break
            if rr.random() < .1 and x < 1740:
                s.raw(f'<g transform="rotate(12 {x+w} {bot})">'); s.rect(x+10, bot-h*.9, w, h*.9, cols[k % 8], 2, sw=3.5); s.raw("</g>"); x += w+30
            elif rr.random() < .12 and x < 1730:
                for q in range(3): s.rect(x, bot-18*(q+1), 70-q*7, 17, cols[(k+q) % 8], 2, sw=3.5, side="b")
                x += 74
            else:
                s.rect(x, bot-h, w, h, cols[k % 8], 2, sw=3.5)
                s.path(f"M{x+4} {bot-h+14:.0f}h{w-8}M{x+4} {bot-h+20:.0f}h{w-8}M{x+4} {bot-16}h{w-8}", sw=2, st="#e4cf93", op=.75); x += w+2
            k += 1
        s.rect(1580, bot, 238, 16, "#7a4c30", 2, sw=4, side="b")
    s.rect(1584, 782, 112, 88, "#6a4430", 3, sw=4, grain="v"); s.rect(1702, 782, 112, 88, "#6a4430", 3, sw=4, grain="v")
    s.ell(1686, 826, 5, 5, "#b98a35", sw=3); s.ell(1712, 826, 5, 5, "#b98a35", sw=3)

    vine(s, 1560, 166, 270, 6, 34, sw=2); rosette(s, 1640, 826, 26, 8, '#a97b38'); rosette(s, 1758, 826, 26, 8, '#a97b38')
    # rug
    s.raw('<path d="M500 936H1430L1530 1052H400Z" fill="#07060c" opacity=".4" filter="url(#soft)"/>')
    s.poly(((510, 930), (1420, 930), (1520, 1044), (410, 1044)), "#243f4b", hatch=False, shade=.04, side="b")
    s.path("M548 944H1382L1456 1030H474Z", sw=4, st="#c4963f", op=.8)
    s.path("M584 956H1348L1404 1018H526Z", "#5c1f1c", 3); s.path("M562 950H1368L1430 1024H500Z", sw=2, st="#8c6a35", e='stroke-dasharray="3 9"')
    for i in range(9):
        x = 640+i*81; s.path(f"M{x-34} 987L{x} 962L{x+34} 987L{x} 1012Z", "#1d3440", 3); s.path(f"M{x-20} 987L{x} 972L{x+20} 987L{x} 1002Z", "#b98a35", 2.4); s.ell(x, 987, 7, 5, "#15110f", sw=2, hatch=False, light=False)
        s.path(f"M{x+34} 975l7 12-7 12M{x-41} 987l7-12", sw=2, st="#b98a35")
    for i in range(46): s.path(f"M{414+i*24} 1046l-2 14", sw=2.6, st="#b9a673")

    # desk
    s.shadow(965, 928, 470, 22, .7)
    s.raw('<rect x="584" y="760" width="780" height="130" fill="#0d0a0c" opacity=".62"/>')
    for x in (566, 1318):
        s.solid(f"M{x} 780h52l-6 60q12 12 2 26l-6 58h-32l-6 -58q-10 -14 2 -26z", "#5b3622", (x, 780, 52, 144), grain="v")
    s.rect(560, 692, 818, 92, "#6f4529", 3, grain="h", side="b", shade=.2)
    s.rect(776, 697, 269, 80, "#85552f", 3, grain="h", side="b", sw=4.5)
    s.ell(910, 737, 15, 15, "#b98a35", sw=4); s.path("M898 743q12 22 24 0", sw=5, st="#b98a35"); s.path("M898 747q12 22 24 0", sw=2)
    for x in (590, 1070): s.rect(x, 704, 164 if x == 590 else 226, 66, "#7a4c2c", 3, grain="h", side="b", sw=3.5)
    s.rect(532, 660, 874, 34, "#935f35", 5, grain="h", side="b", sw=6)

    vine(s, 566, 788, 206, 6, 34, '#a97b38', sw=2); vine(s, 1050, 788, 322, 6, 34, '#a97b38', sw=2); vine(s, 548, 677, 842, 5, 40, '#b98a35', sw=1.8, op=.7)
    rosette(s, 672, 737, 24); rosette(s, 1183, 737, 24); vine(s, 1216, 737, 70, 6, 35, sw=2); vine(s, 1080, 737, 70, 6, 35, sw=2)
    # typewriter
    s.shadow(850, 664, 150, 9, .6)
    s.rect(770, 474, 154, 74, "#eadfbd", 1, sw=3.5, hatch=False, shade=.08)
    for y, w in ((492, 100), (506, 120), (520, 66)): s.path(f"M786 {y}h{w}", sw=2.4, op=.65)
    s.rect(728, 540, 240, 24, "#26282c", 11, side="b"); s.ell(724, 552, 11, 15, "#3a3d42", sw=4); s.ell(972, 552, 11, 15, "#3a3d42", sw=4)
    s.solid("M748 564H948L962 612H734Z", "#2f4a4b", (734, 564, 228, 48)); s.text(848, 594, "A Shiny Cube", 21, "#d9b866")
    s.solid("M734 610H962L982 660H714Z", "#23383a", (714, 610, 268, 50), side="b")
    for row, y in enumerate((620, 634, 648)):
        for i in range(12): s.raw(f'<ellipse cx="{750+i*17.6-row*4+row*i*.8:.0f}" cy="{y}" rx="6.4" ry="4.8" fill="#e3d3a0" stroke="{INK}" stroke-width="2.4"/>')

    lamp(s, 622, 661, 1.02, lit)
    # folder with papers
    s.poly(((1040, 660), (1052, 618), (1210, 612), (1216, 660)), "#eadfbd", sw=3.5, hatch=False, shade=.1)
    s.poly(((1036, 661), (1050, 628), (1098, 626), (1106, 634), (1206, 632), (1219, 661)), "#b9863c", sw=4.5, side="b")
    s.path("M1124 632v29", sw=4, st="#8c3b30")
    # gramophone
    s.shadow(1325, 664, 100, 8, .6)
    s.rect(1254, 606, 146, 55, "#6b3d24", 4, grain="h", side="b"); s.rect(1272, 620, 110, 28, "#83502e", 3, sw=3, side="b", hatch=False)
    s.ell(1322, 603, 62, 9, "#17161a", sw=4, hatch=False); s.path("M1400 634h16v-14", sw=5)
    s.path("M1352 600Q1392 588 1384 552Q1378 528 1352 530", sw=13); s.path("M1352 600Q1392 588 1384 552Q1378 528 1352 530", sw=6, st="#c4963f")
    horn = "M1372 560Q1330 552 1300 576Q1262 562 1236 520Q1232 480 1262 462Q1310 452 1330 496Q1346 530 1380 540Z"
    s.solid(horn, "#b98a35", (1232, 455, 148, 121)); s.raw('<g transform="rotate(38 1268 518)">'); s.ell(1268, 518, 37, 62, "#6d3d20", sw=5, side="b"); s.ell(1268, 522, 16, 30, "#1a0f0e", sw=3, hatch=False, light=False); s.raw("</g>")

    # chest
    s.shadow(425, 938, 170, 16, .75)
    s.rect(294, 826, 262, 108, "#5f3a22", 4, grain="h", side="b", sw=6)
    s.solid("M290 830Q290 772 336 772H514Q560 772 560 830Z", "#7a4c2c", (290, 772, 270, 58), grain="h", side="b", sw=6)
    for x in (322, 506): s.rect(x, 773, 22, 160, "#a67b34", 2, sw=3.5); [screw(s, x+11, y, 3.4) for y in (790, 815, 850, 885, 918)]
    s.solid("M404 814h44v32q-22 22-44 0z", "#c4963f", (404, 814, 44, 46), sw=4.5); s.path("M426 826v14", sw=7)

    vine(s, 350, 802, 52, 7, 26, sw=2); vine(s, 452, 802, 52, 7, 26, sw=2); rosette(s, 372, 893, 22); rosette(s, 480, 893, 22)
    # faint mark on the skirting
    s.path("M954 850v30M938 858l16 8 16-8M938 876l16-8 16 8", sw=3.4, st="#d8b878", op=.36)
    # cobweb
    s.path("M90 62L196 120M90 62L130 190M90 62L176 168M118 78Q116 104 100 98M148 94Q150 130 112 130M176 110Q178 160 122 164", sw=1.7, st="#b9c9bd", op=.5)
    if lit:
        s.dark([(622, 560, 820, 1), (315, 289, 380, .85), (843, 262, 430, .85), (1186, 260, 440, .75), (1424, 420, 400, .65), (1690, 420, 460, .6), (960, 800, 620, .5)], .62, "#070914")
        s.glow(622, 556, 620, "#ff9a3a", .6); s.glow(622, 560, 100, "#fff0b8", .7)
        s.glow(843, 262, 250, "#bfe0d8", .26); s.glow(1186, 300, 420, "#ffb35a", .14)
    else:
        s.dark([(315, 300, 520, .75), (700, 560, 600, .45), (843, 262, 340, .5), (1186, 253, 260, .42), (1424, 420, 300, .25)], .88, "#050813")
        s.top.append('<path d="M196 452L434 452L980 1080H420Z" fill="#6f9fc4" opacity=".07" filter="url(#soft)"/>')
    s.glow(315, 289, 270, "#7fb0d8", .42)
    return s


def unlit():
    return build(False)
