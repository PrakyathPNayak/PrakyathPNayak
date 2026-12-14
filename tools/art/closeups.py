"""Full-frame close-ups, plus the loose objects that move or can be picked up."""
from ink import *


def wall(s, col="#34594f", line="#16312f", eye="#8fae8c"):
    s.raw(f'<rect width="1920" height="1080" fill="{col}"/>')
    o = '<g opacity=".7">'
    for j in range(-1, 4):
        for i in range(-1, 6):
            x, y = 160+i*400+(j % 2)*200, 160+j*320
            o += moth(x, y, 2.1, line, eye) + sprig(x+200, y+10, 1.7, line)
    s.raw(o+"</g>")


def brick(s):
    r = s.r; s.raw('<rect width="1920" height="1080" fill="#4a2c20"/>')
    for j in range(8):
        for i in range(-1, 7):
            s.rect(i*330+(j % 2)*165+6, j*146+6, 316, 132, r.choice(["#6d4030", "#744636", "#63392b", "#7c4a37"]), 5, sw=5, shade=.12, light=False)


def desk(s, col="#5b3724"):
    s.raw(f'<rect width="1920" height="1080" fill="{col}"/>')
    for i in range(6):
        s.rect(-10, i*186-8, 1940, 186, s.r.choice([col, lt(col, .05), dk(col, .1)]), 0, sw=4, grain="h", side="b", shade=.05, hatch=False, light=False)


def mood(s, x=960, y=500, warm="#ff9a3a", amb=.74, r=980):
    s.dark([(x, y, r, .96)], amb, "#05060f"); s.glow(x, y-60, r*.85, warm, .26)
    return s


def frame():
    s = Scene(seed=1); brick(s)
    s.raw('<rect x="690" y="215" width="540" height="680" fill="#a9705a" opacity=".35"/>')
    s.path("M960 130v34", sw=16); s.ell(960, 168, 12, 12, "#b98a35")
    s.path("M960 396q22 0 22 22t-22 22", sw=9, st="#b98a35"); s.ell(960, 394, 10, 10, "#b98a35", sw=4)
    s.raw('<g transform="rotate(4 1120 700)">'); s.cast(1010, 560, 200, 250); s.rect(1010, 560, 200, 250, "#e0d2a8", 2, hatch=False, shade=.06)
    for i in range(8): s.path(f"M1032 {596+i*25}q40 {-5+i%3*5} {150-(i*37)%60} 0", sw=3, st="#3a2c3c")
    s.ell(1110, 570, 11, 11, "#a3352b", sw=4); s.raw("</g>")
    return mood(s, warm="#ff4a2a")


def picture():
    s = Scene(620, 800, 2)
    s.path("M310 20L90 140M310 20L530 140", sw=6)
    s.rect(24, 130, 572, 650, "#6d4025", 6, sw=8, grain="v"); s.rect(62, 168, 496, 574, "#c4963f", 3, sw=6)
    vine(s, 40, 150, 540, 9, 54); vine(s, 40, 762, 540, 9, 54)
    c = s.clip("M86 192h448v526H86z"); s.raw(f'<g clip-path="url(#{c})"><rect x="86" y="192" width="448" height="526" fill="#b8935a"/><path d="M80 500Q230 420 360 480T540 440V720H80z" fill="#44604f"/><path d="M80 590Q300 530 540 610V720H80z" fill="#26424a"/><circle cx="430" cy="300" r="56" fill="#a3452b"/></g>')
    s.poly(((210, 470), (390, 470), (390, 610), (210, 610)), "#d9c795"); s.poly(((176, 480), (236, 380), (364, 380), (424, 480)), "#8f3b27", side="b"); s.rect(270, 516, 50, 94, "#1d1214", hatch=False)
    s.path("M86 192h448v526H86z", sw=6); return s


def shelf():
    s = Scene(seed=3); brick(s)
    s.cast(150, 780, 1620, 50, 20, 34); s.rect(130, 770, 1660, 56, "#7a4c2c", 4, sw=8, grain="h", side="b"); vine(s, 150, 799, 1620, 12, 70, "#a97b38")
    for x in (300, 1540): s.solid(f"M{x} 826h80v140q-60-30-80-140z", "#5b3622", (x, 826, 80, 140), sw=7)
    s.raw('<path d="M160 768H1760" stroke="#b9a98a" stroke-width="5" opacity=".2"/>')
    return mood(s, 960, 560, "#ff4a2a")


def jar(col, lid, kind):
    s = Scene(280, 420, 10+kind)
    s.solid("M44 90Q18 110 18 150V376Q18 406 50 406H230Q262 406 262 376V150Q262 110 236 90Z", col, (18, 90, 244, 316), sw=8, shade=.24)
    s.rect(38, 30, 204, 62, lid, 10, sw=8, side="b"); [s.path(f"M{x} 42v38", sw=3) for x in range(58, 232, 18)]
    s.path("M52 140v200", sw=14, st="#f3ead0", op=.4)
    s.rect(74, 286, 132, 74, "#e0d2a8", 3, sw=5, hatch=False, shade=.06); s.text(140, 334, ("Rust", "C++", "Go", "?")[kind], 40, font="Special Elite")
    if kind == 0: s.path("M80 230q30-60 60 0t60 0M90 180q24 30 50 0t50 0", sw=7, st="#8a3a22")
    if kind == 1: [s.ell(a, b, 14, 14, "#8d9188", sw=5) for a, b in ((90, 240), (130, 220), (176, 244), (112, 190), (160, 180))]
    if kind == 2: s.path("M140 270Q70 220 100 160Q140 190 140 270Q210 220 186 150Q146 180 140 270", "#3d6b4a", 5)
    if kind == 3: s.raw(moth(140, 200, 1.15, "#e9d9ad", "#ffdf95"))
    return s


def radio():
    s = Scene(seed=5); brick(s); s.rect(-10, 890, 1940, 200, "#5b3622", 0, grain="h", side="b", sw=8)
    s.shadow(960, 900, 640, 26, .8)
    s.rect(330, 190, 1260, 702, "#5f241f", 70, sw=10, shade=.1); s.rect(372, 232, 1176, 618, "#74302a", 46, sw=6, shade=.08)
    s.rect(420, 290, 480, 500, "#a98a52", 30, sw=8, shade=.1)
    for i in range(24): s.path(f"M{440+i*19.4:.0f} 304v472", sw=5, op=.75)
    s.raw(moth(660, 540, 2.5, "#d9b866", "#d9b866"))
    s.rect(980, 290, 500, 210, "#2a2118", 16, sw=8, hatch=False); s.rect(1000, 310, 460, 170, "#57482c", 8, sw=5, hatch=False, light=False)
    for i in range(23): s.path(f"M{1022+i*19} 330v{34 if i%4==0 else 18}", sw=3.5, st="#d9c795")
    for i, n in enumerate((54, 60, 70, 90, 120, 160)): s.text(1026+i*80, 410, n, 30, "#d9c795", "Special Elite")
    for x in (1070, 1390): s.ell(x, 610, 68, 68, "#b98a35", sw=7); s.ell(x, 610, 46, 46, "#8f6a2b", sw=5); s.path(f"M{x} 610v-40", sw=9)
    s.rect(1100, 722, 260, 96, "#1a1212", 8, sw=7, hatch=False); s.rect(1112, 742, 34, 56, "#b98a35", 4, sw=5); s.rect(1314, 742, 34, 56, "#b98a35", 4, sw=5)
    vine(s, 420, 260, 1060, 10, 60)
    return mood(s, warm="#ff7a3a")


def poster():
    s = Scene(seed=6); brick(s); s.cast(470, 40, 980, 1000, 22, 30); s.rect(470, 40, 980, 1000, "#c9b582", 4, sw=8, hatch=False, shade=.03)
    s.rect(508, 76, 904, 928, "#b9a36e", 2, sw=4, hatch=False, shade=.02, light=False)
    s.text(960, 180, "HOW MANY?", 88, font="Limelight"); vine(s, 560, 220, 800, 11, 66, "#7c3128")
    d = [("M-60 120V-70Q0-130 60-70V120ZM30 20h4", ""), ("M-84-70H84V90H-84ZM-56-42H56V62H-56ZM0-118L-40-70M0-118L40-70", ""), ("M-50-96H50V-66H-50ZM-58-56Q-58-66-44-66H44Q58-66 58-56V96Q58 116 40 116H-40Q-58 116-58 96ZM-32 0H32V56H-32Z", ""), ("M0-124V-96M-60-56L0-96L60-56ZM-44-56H44V80H-44ZM-60 80H60V106H-60ZM0 50Q-28 20 0-30Q28 20 0 50Z", "")]
    for i, (p, _) in enumerate(d):
        x = 630+i*220; s.raw(f'<g transform="translate({x} 450)">'); s.path(p, "#d8c594", 8); s.raw("</g>"); s.rect(x-46, 620, 92, 92, "#d8c594", 2, sw=7, hatch=False, light=False, shade=.02)
    s.text(960, 780, "right numbers, wrong order.", 46, "#3a2c3c", e='font-style="italic" transform="rotate(-2 960 820)"'); s.text(960, 842, "ask the radio.", 46, "#3a2c3c", e='font-style="italic" transform="rotate(-2 960 886)"')
    for a, b in ((496, 64), (1424, 64)): s.ell(a, b, 12, 12, "#a3352b", sw=4)
    return mood(s, warm="#ff5a3a", amb=.66)


def drawer():
    s = Scene(seed=7); desk(s, "#6f4529"); s.rect(-10, -10, 1940, 190, "#935f35", 0, sw=9, grain="h", side="b"); vine(s, 0, 150, 1920, 12, 70)
    s.rect(470, 300, 980, 470, "#2a1812", 6, sw=10, hatch=False, light=False)
    s.poly(((490, 320), (1430, 320), (1370, 400), (550, 400)), "#170d0b", hatch=False, light=False); s.poly(((550, 400), (1370, 400), (1430, 752), (490, 752)), "#6d2c2c", sw=6, hatch=False, shade=.06, side="b")
    for x in range(560, 1380, 64): s.raw(moth(x, 450+(x//64 % 2)*150, .4, "#8d4a42", "#8d4a42"))
    for x in (110, 1500): s.rect(x, 330, 310, 400, "#7a4c2c", 4, sw=7, grain="h"); rosette(s, x+155, 530, 100, 12)
    return mood(s, 960, 560)


def drawerfront():
    s = Scene(1000, 490, 8); s.rect(8, 8, 984, 474, "#85552f", 8, sw=10, grain="h", side="b"); s.rect(54, 54, 892, 382, "#7a4c2c", 6, sw=6, grain="h", side="b")
    vine(s, 80, 92, 840, 13, 70); vine(s, 80, 400, 840, 13, 70); rosette(s, 170, 246, 66, 10); rosette(s, 830, 246, 66, 10)
    s.solid("M430 150H570V270Q500 350 430 270Z", "#c4963f", (430, 150, 140, 170), sw=7); s.ell(500, 208, 17, 17, "#0c0809", sw=4, hatch=False, light=False); s.path("M500 214l-10 46h20z", "#0c0809", 4); return s


def clock():
    s = Scene(seed=9); wall(s); s.raw('<circle cx="984" cy="572" r="470" fill="#05040a" opacity=".6" filter="url(#soft)"/>')
    s.ell(960, 540, 470, 470, "#5f3822", sw=10); s.ell(960, 540, 400, 400, "#d2c293", sw=9, shade=.1)
    for i in range(48): q = i*math.pi/24; s.ell(round(960+math.cos(q)*435, 1), round(540+math.sin(q)*435, 1), 11, 11, "#c4963f", sw=4, hatch=False, light=False)
    s.raw(moth(960, 700, 1.7, "#8d7a50", "#8d7a50"))
    for i in range(60):
        q = i*math.pi/30; a = 340 if i % 5 == 0 else 362
        s.path(f"M{960+math.sin(q)*a:.1f} {540-math.cos(q)*a:.1f}L{960+math.sin(q)*378:.1f} {540-math.cos(q)*378:.1f}", sw=8 if i % 5 == 0 else 3.5)
    for i, n in enumerate("XII I II III IV V VI VII VIII IX X XI".split()): q = i*math.pi/6; s.text(round(960+math.sin(q)*290), round(540-math.cos(q)*290+24), n, 70)
    return mood(s, 800, 520)


def mirror():
    s = Scene(seed=10); wall(s); s.ell(960, 560, 500, 590, "#7a4c2c", sw=10); 
    for i in range(44):
        q = i*math.pi/22; s.raw(f'<g transform="translate({960+math.cos(q)*458:.0f} {560+math.sin(q)*546:.0f}) rotate({math.degrees(q)+90:.0f})">'); s.path("M0-34Q26 0 0 34Q-26 0 0-34Z", "#b98a35", 4); s.raw("</g>")
    s.ell(960, 560, 416, 502, "#38565c", sw=10, hatch=False, light=False, shade=.1)
    s.path("M1170 140l30 90-40 70 70 100-20 90M1200 230l90 20M1230 400l80-20", sw=5)
    s.raw('<path d="M620 640L1040 70h130L700 880z" fill="#dff0e6" opacity=".08"/>')
    return mood(s, 800, 520, amb=.5, r=1150)


def reflection():
    s = Scene(700, 820, 11)
    s.raw('<path d="M350 60Q460 60 460 190Q460 280 410 320Q610 360 640 820H60Q90 360 290 320Q240 280 240 190Q240 60 350 60Z" fill="#0d1c22" opacity=".92"/><path d="M300 180q18-12 34 0M368 180q18-12 34 0" stroke="#7fa0a0" stroke-width="5" fill="none" opacity=".5"/>')
    return s


def safe():
    s = Scene(seed=12); wall(s); s.cast(480, 90, 980, 900, 26, 36, .6); s.rect(480, 90, 980, 900, "#3f4c4e", 20, sw=11)
    s.rect(540, 150, 860, 780, "#0d0b0e", 8, sw=9, hatch=False, light=False); s.poly(((540, 150), (1400, 150), (1330, 220), (610, 220)), "#1b1a1f", hatch=False); s.poly(((610, 780), (1330, 780), (1400, 930), (540, 930)), "#24413a", side="b")
    s.raw('<rect x="610" y="220" width="720" height="560" fill="#17161b"/>')
    for j in range(5):
        for i in range(9): x, y = 660+i*74, 250+j*62; s.path(f"M{x} {y}v40M{x+10} {y}v40M{x+20} {y}v40M{x+30} {y}v40M{x-6} {y+34}l44-28", sw=3, st="#6f7a78", op=.55)
    return mood(s, 800, 520)


def safedoor():
    s = Scene(900, 820, 13); s.rect(10, 10, 880, 800, "#56676a", 14, sw=11); s.rect(54, 54, 792, 712, "#4b5a5c", 10, sw=6)
    for a in (34, 866):
        for b in (34, 786): screw(s, a, b, 11)
    s.raw(moth(450, 160, 1.5, "#c4963f", "#c4963f")); s.text(450, 282, "COUNT", 46, "#d9b866", "Limelight")
    s.rect(170, 316, 560, 190, "#b98a35", 14, sw=8); [s.rect(196+i*130, 338, 118, 146, "#17161b", 6, sw=6, hatch=False, light=False) for i in range(4)]
    vine(s, 90, 720, 720, 12, 72, "#8c8a5c"); return s


def handle():
    s = Scene(240, 240, 14)
    for i in range(4): s.raw(f'<g transform="rotate({i*90} 120 120)">'); s.rect(108, 16, 24, 100, "#c4963f", 10, sw=6); s.ell(120, 22, 17, 17, "#d9ac4c", sw=6); s.raw("</g>")
    s.ell(120, 120, 34, 34, "#b98a35", sw=7); return s


def letter():
    s = Scene(seed=15); desk(s)
    s.rect(520, -20, 880, 800, "#ded0a6", 2, sw=6, hatch=False, shade=.04)
    s.rect(330, 770, 1260, 74, "#26282c", 36, sw=9, side="b"); s.ell(316, 806, 40, 54, "#3a3d42", sw=8); s.ell(1604, 806, 40, 54, "#3a3d42", sw=8)
    s.solid("M420 844H1500L1640 1100H280Z", "#23383a", (280, 844, 1360, 250), sw=9, side="b")
    for r, y in enumerate((900, 964, 1030)):
        for i, ch in enumerate(("QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM")[r]): x = 520+r*46+i*98; s.ell(x, y, 38, 25, "#d9c795", sw=6, hatch=False); s.text(x, y+10, ch, 30, font="Special Elite")
    return mood(s, 700, 420)


def gramophone():
    s = Scene(seed=16); desk(s); s.rect(360, 40, 1200, 1000, "#6b3d24", 24, sw=11, grain="h"); vine(s, 400, 80, 1120, 12, 70); vine(s, 400, 1000, 1120, 12, 70)
    s.ell(900, 540, 420, 420, "#2a2a30", sw=9); s.ell(1430, 190, 66, 66, "#b98a35", sw=8)
    return mood(s, 780, 420)


def record():
    s = Scene(800, 800, 17); s.ell(400, 400, 392, 392, "#17161a", sw=8, hatch=False, shade=.08)
    for r in range(160, 380, 18): s.raw(f'<circle cx="400" cy="400" r="{r}" fill="none" stroke="#3a3942" stroke-width="3"/>')
    s.raw('<path d="M400 400L690 170A370 370 0 0 1 760 320Z" fill="#fff" opacity=".07"/>')
    s.ell(400, 400, 128, 128, "#7c3128", sw=7, hatch=False); s.raw(moth(400, 372, .8, "#e0c27a", "#e0c27a")); s.text(400, 462, "A SHINY CUBE", 25, "#e0c27a", "Limelight"); s.ell(400, 400, 9, 9, "#c9c4b4", sw=4); return s


def arm():
    s = Scene(200, 640, 18); s.path("M100 60L110 420L70 560", sw=30); s.path("M100 60L110 420L70 560", sw=17, st="#c4963f"); s.ell(100, 60, 44, 44, "#b98a35", sw=8); s.rect(36, 540, 66, 80, "#8f6a2b", 10, sw=7); return s


def chest():
    s = Scene(seed=19); desk(s, "#4b2c1d"); s.rect(300, 70, 1320, 960, "#5f3a22", 18, sw=12, grain="h"); s.rect(370, 140, 1180, 820, "#1a1416", 10, sw=10, hatch=False, light=False)
    s.rect(420, 190, 1080, 720, "#3c4245", 14, sw=8, shade=.08)
    for x in (690, 1230): s.ell(x, 440, 200, 200, "#2a2d31", sw=8); s.ell(x, 440, 30, 30, "#c9c4b4", sw=6)
    s.rect(860, 690, 200, 110, "#b98a35", 8, sw=7); s.text(960, 762, "PLAY", 46, "#26160f", "Limelight")
    for x in (560, 660, 1160, 1260): s.rect(x, 710, 70, 70, "#8d9188", 8, sw=7)
    s.ell(1400, 250, 22, 22, "#ff3a2a", sw=6, hatch=False); s.glow(1400, 250, 190, "#ff2a1a", .8)
    return mood(s, 900, 480, "#ff6a3a")


def chestlid():
    s = Scene(1340, 980, 20); s.rect(8, 8, 1324, 964, "#7a4c2c", 22, sw=12, grain="h", side="b")
    for x in (150, 1090): s.rect(x, 10, 100, 960, "#a67b34", 4, sw=8); [screw(s, x+50, y, 14) for y in range(90, 960, 160)]
    rosette(s, 670, 400, 210, 14); vine(s, 290, 110, 760, 18, 95); vine(s, 290, 720, 760, 18, 95); s.solid("M580 780H760V900Q670 980 580 900Z", "#c4963f", (580, 780, 180, 170), sw=9); s.path("M670 830v50", sw=22); return s


def books():
    s = Scene(seed=21); s.raw('<rect width="1920" height="1080" fill="#1c1218"/>'); s.rect(-10, -10, 1940, 130, "#7a4c30", 0, sw=10, grain="h", side="b"); s.rect(-10, 900, 1940, 190, "#7a4c30", 0, sw=10, grain="h", side="b")
    vine(s, 0, 60, 1920, 14, 80); vine(s, 0, 990, 1920, 14, 80); s.rect(-10, 100, 130, 820, "#5d3a26", 0, sw=9, grain="v"); s.rect(1800, 100, 130, 820, "#5d3a26", 0, sw=9, grain="v"); return mood(s, 700, 560, amb=.6)


def spine(col, k):
    s = Scene(230, 700, 30+k); s.rect(8, 8, 214, 684, col, 12, sw=9, grain="v")
    for y in (60, 110, 560, 610): s.rect(8, y, 214, 18, "#c4963f", 0, sw=5, hatch=False)
    rosette(s, 115, 645, 22); s.raw(moth(115, 590, .0001, "#000", "#000")); return s


def paper():
    s = Scene(seed=22); desk(s); s.raw('<g transform="rotate(-2 960 540)">'); s.cast(380, 20, 1160, 1070, 24, 30); s.rect(380, 20, 1160, 1070, "#c2ae7c", 4, sw=7, hatch=False, shade=.02); s.raw("</g>")
    s.rect(400, 24, 1120, 1080, "#e0d2a8", 3, sw=7, hatch=False, shade=.02)
    s.path("M1640 250L1800 860", sw=30); s.path("M1640 250L1800 860", sw=18, st="#b0792f"); s.raw(moth(210, 260, 1.6, "#1d1210", "#d9b866")); s.ell(210, 800, 110, 110, "#d8c594", sw=8); s.ell(210, 800, 84, 84, "#2a1712", sw=6, hatch=False)
    return mood(s, 900, 420, amb=.6, r=1150)


def book():
    s = Scene(seed=23); desk(s); s.cast(130, 50, 1660, 990, 20, 30, .7); s.rect(120, 40, 1680, 1000, "#5c1f1c", 20, sw=11)
    for x, sd in ((160, "l"), (960, "r")):
        for k in (14, 7, 0): s.rect(x-(k if sd == "l" else -k), 70+k, 800, 940, "#d9caa0" if k else "#e0d2a8", 6, sw=5, hatch=False, shade=.02)
    s.raw('<path d="M880 70h160v940h-160z" fill="#3a2418" opacity=".16" filter="url(#soft)"/>'); s.path("M960 70V1010", sw=6)
    return mood(s, 900, 460, amb=.58, r=1200)


def cloth():
    s = Scene(seed=24); s.raw('<rect width="1920" height="1080" fill="#3d1418"/>'); o = "".join(moth(160+i*260+(j % 2)*130, 120+j*210, 1.25, "#250a0f", "#7c3a34") for j in range(6) for i in range(8)); s.raw(o)
    s.ell(960, 500, 420, 330, "#2a0d12", sw=6, hatch=False, light=False, shade=.04); s.path("M576 500a384 298 0 1 0 768 0a384 298 0 1 0 -768 0", sw=5, st="#b98a35", e='stroke-dasharray="2 18"'); return mood(s, 960, 480, r=860)


# ---------------------------------------------------------------- objects
def matchbox():
    s = Scene(300, 220, 40); s.rect(14, 46, 272, 150, "#a3452b", 6, sw=8, side="b"); s.rect(34, 62, 232, 92, "#e0c27a", 3, sw=5, hatch=False); s.raw(moth(150, 108, .8, "#2a1712", "#a3352b")); s.rect(14, 164, 272, 30, "#4a2c24", 3, sw=5); s.path("M70 46L112 8", sw=12); s.path("M70 46L112 8", sw=6, st="#d9c795"); s.ell(114, 10, 9, 8, "#a3352b", sw=4); return s


def key():
    s = Scene(200, 340, 41); s.raw(f'<circle cx="100" cy="80" r="50" fill="none" stroke="{INK}" stroke-width="34"/><circle cx="100" cy="80" r="50" fill="none" stroke="#d9ac4c" stroke-width="19"/>'); s.path("M100 132V310M100 250H152M100 296H140", sw=32); s.path("M100 132V310M100 250H152M100 296H140", sw=18, st="#d9ac4c"); s.raw(moth(100, 78, .42, "#2a1712", "#2a1712")); return s


def photo():
    s = Scene(640, 480, 42); s.rect(8, 8, 624, 464, "#ddd0aa", 4, sw=7, hatch=False, shade=.03); s.rect(38, 36, 564, 376, "#8f8160", 2, sw=5, hatch=False, light=False, shade=.06)
    s.raw('<rect x="40" y="290" width="560" height="120" fill="#4d4330"/>'); s.rect(70, 76, 120, 140, "#57604f", sw=6); s.path("M130 76v140M70 146h120", sw=5)
    s.ell(400, 150, 98, 98, "#4d3d28", sw=7); s.ell(400, 150, 80, 80, "#e6dab5", sw=5, hatch=False)
    for i in range(12): q = i*math.pi/6; s.path(f"M{400+math.sin(q)*(58 if i%3==0 else 66):.0f} {150-math.cos(q)*(58 if i%3==0 else 66):.0f}L{400+math.sin(q)*73:.0f} {150-math.cos(q)*73:.0f}", sw=6 if i % 3 == 0 else 3)
    s.path("M400 150L441 155.5", sw=11); s.path("M400 150H462", sw=5)
    s.rect(120, 282, 260, 18, "#33291b", sw=5); s.rect(140, 300, 16, 90, "#33291b", sw=4); s.rect(344, 300, 16, 90, "#33291b", sw=4); s.rect(200, 236, 100, 46, "#2a2318", 4, sw=5)
    s.path("M490 400V270M570 400V270M484 322H576M490 270Q530 240 570 270", sw=12, st="#1a130c"); s.text(320, 448, "14 . 7 . 86", 28, "#3a2c3c", "Special Elite"); return s


def fuse():
    s = Scene(300, 140, 43); s.rect(60, 34, 180, 72, "#a9c4bd", 6, sw=7, hatch=False, shade=.15); s.path("M70 70q40-30 80 0t80 0", sw=5, st="#5c3a22"); s.path("M76 48h140", sw=7, st="#f3ffff", op=.7); s.rect(10, 24, 62, 92, "#c4963f", 8, sw=7); s.rect(228, 24, 62, 92, "#c4963f", 8, sw=7); return s


def reel(which):
    s = Scene(400, 400, 44); cp = {"l": "M0 0H196L222 90L178 170L218 250L184 330L206 400H0Z", "r": "M400 0H196L222 90L178 170L218 250L184 330L206 400H400Z", "f": "M0 0H400V400H0Z"}[which]
    c = s.clip(cp); s.raw(f'<g clip-path="url(#{c})">'); s.ell(200, 200, 186, 186, "#a9aca0", sw=10); s.ell(200, 200, 160, 160, "#4a2c1e", sw=6, hatch=False)
    for i in range(3): q = i*2*math.pi/3-.5; s.ell(round(200+math.cos(q)*92), round(200+math.sin(q)*92), 48, 48, "#1a1214", sw=7, hatch=False, light=False)
    s.ell(200, 200, 40, 40, "#c4963f", sw=7); s.ell(200, 200, 12, 12, INK, sw=2, hatch=False, light=False); s.raw("</g>")
    if which != "f": s.path("M196 14L222 90L178 170L218 250L184 330L204 386", sw=9)
    return s


SCENES = {"close-"+f.__name__: f for f in (frame, shelf, radio, poster, drawer, clock, mirror, safe, letter, gramophone, chest, books, paper, book, cloth)}
OBJECTS = {"it-"+f.__name__: f for f in (picture, drawerfront, reflection, safedoor, handle, record, arm, chestlid, matchbox, key, photo, fuse)}
for i, (c, l) in enumerate((("#4c7a78", "#b98a35"), ("#a8752e", "#6b6f6c"), ("#5d7a4c", "#8c3b30"), ("#51405c", "#b98a35"))): OBJECTS[f"it-jar{i}"] = lambda c=c, l=l, i=i: jar(c, l, i)
for i, c in enumerate(("#7c3128", "#2f5a63", "#4c6b45", "#8a6a2c", "#5c3a56", "#26384c")): OBJECTS[f"it-book{i}"] = lambda c=c, i=i: spine(c, i)
for k, n in (("l", "reel1"), ("r", "reel2"), ("f", "tape")): OBJECTS[f"it-{n}"] = lambda k=k: reel(k)
ALL = {**SCENES, **OBJECTS}
