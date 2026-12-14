from ink import *


def build():
    s = Scene(seed=21)
    rr = s.r
    m = '<g fill="none" stroke="#4a3a2c" stroke-width="3.4" opacity=".75">'
    for j in range(10):
        y = 60+j*66; m += f'<path d="M80 {y}H1840"/>'
        for i in range(-1, 15): m += f'<path d="M{80+i*132+(j%2)*66} {y}v66"/>'
    m += "</g>"
    for j in range(10):
        for i in range(-1, 15):
            m += f'<rect x="{82+i*132+(j%2)*66}" y="{62+j*66}" width="128" height="62" fill="{rr.choice(["#8a5136","#93593b","#7d4830","#865840","#75442f"])}" opacity=".75"/>'
    for _ in range(330):
        m += f'<circle cx="{rr.uniform(90,1830):.0f}" cy="{rr.uniform(60,700):.0f}" r="{rr.uniform(1.5,4):.1f}" fill="#4f2e22" opacity=".6"/>'
    room(s, "#6d4532", m, dado="#37403c", dado_y=716, floor="#43342c")

    # conduit, pipes
    s.path("M470 60V214M470 214H1340V120H1392", sw=13); s.path("M470 60V214M470 214H1340V120H1392", sw=6, st="#8a8f86")
    s.rect(452, 96, 36, 12, "#6b706a", 2, sw=3)

    # crooked picture frame, with the key behind it
    s.raw('<g transform="rotate(-5 234 742)">')
    s.cast(112, 582, 240, 318)
    s.path("M234 520L150 582M234 520L318 582", sw=3); s.ell(234, 520, 6, 6, "#b98a35", sw=3)
    s.rect(112, 582, 244, 320, "#6d4025", 5, sw=6, grain="v"); s.rect(130, 600, 208, 284, "#c4963f", 2, sw=4)
    c = s.clip("M144 614h180v256h-180z")
    s.raw(f'<g clip-path="url(#{c})"><rect x="144" y="614" width="180" height="256" fill="#c9a866"/><path d="M140 760Q190 720 240 744T330 728V880H140Z" fill="#4c6b5a"/><path d="M140 800Q220 770 330 806V880H140Z" fill="#2f4f52"/><circle cx="276" cy="668" r="24" fill="#b3502f"/></g>')
    # a small house with a tiled roof, and one lit window
    s.poly(((188, 748), (262, 748), (262, 806), (188, 806)), "#e0cfa0", sw=3.5); s.poly(((174, 752), (200, 708), (250, 708), (276, 752)), "#9c4329", sw=3.5, side="b")
    s.rect(216, 766, 20, 40, "#2a1a16", 1, sw=3, hatch=False); s.path("M144 614h180v256h-180z", sw=4)
    s.raw("</g>")
    s.path("M352 884l30 22", sw=12); s.path("M352 884l30 22M374 900l-7 10M382 906l-7 10", sw=5, st="#e0b04a")
    s.ell(388, 912, 10, 9, "#e0b04a", sw=4, hatch=False)

    # pin board
    s.cast(486, 244, 800, 406, 14, 22)
    s.rect(474, 232, 824, 428, "#6d4327", 5, sw=6, grain="h", shade=.06)
    s.rect(498, 256, 776, 380, "#a87b47", 2, sw=5, hatch=False, shade=.03)
    vine(s, 490, 244, 790, 5, 40, '#b98a35', sw=2); vine(s, 490, 648, 790, 5, 40, '#b98a35', sw=2); [rosette(s, a, b, 20) for a in (487, 1285) for b in (245, 647)]
    for _ in range(520):
        s.raw(f'<circle cx="{rr.uniform(504,1268):.0f}" cy="{rr.uniform(262,630):.0f}" r="{rr.uniform(1,3.4):.1f}" fill="{rr.choice(["#6f4c2a","#c79a5f","#7c5731"])}"/>')
    # pinned resume
    s.raw('<g transform="rotate(-1.4 1076 238)">'); s.cast(945, 206, 261, 60, 5, 7, .5, 2); s.rect(945, 206, 261, 62, "#eadfbd", 2, sw=4, hatch=False, shade=.06)
    s.text(1076, 234, "Curriculum Vitae", 25); s.path("M972 248h208M990 257h170", sw=2.2, op=.6); s.ell(1076, 209, 8, 8, "#a3352b", sw=3); s.raw("</g>")

    # bulb
    s.path("M900 40V118", sw=5); s.rect(887, 112, 26, 26, "#3a3531", 3, sw=4); s.ell(900, 160, 22, 26, "#ff5a3c", sw=4, hatch=False, shade=.05); s.path("M893 160q4-12 7 0t7 0", sw=2.4, st="#ffe0b0")

    # gate poster
    s.raw('<g transform="rotate(1.2 1542 235)">'); s.cast(1394, 67, 296, 337, 8, 12)
    s.rect(1394, 67, 296, 300, "#d8c594", 2, sw=5, hatch=False, shade=.08)
    s.rect(1412, 84, 260, 226, "#1f3a4c", 1, sw=4, hatch=False)
    s.raw('<circle cx="1542" cy="176" r="62" fill="#e8b552" opacity=".9"/><circle cx="1542" cy="176" r="84" fill="#e8b552" opacity=".2"/>')
    s.poly(((1440, 308), (1440, 158), (1474, 158), (1474, 308)), "#8a5136", sw=4); s.poly(((1610, 308), (1610, 158), (1644, 158), (1644, 308)), "#8a5136", sw=4)
    s.poly(((1424, 160), (1446, 128), (1638, 128), (1660, 160)), "#9c4329", sw=4, side="b")
    for x in range(1490, 1606, 19): s.path(f"M{x} 306V{190+abs(x-1542)*.3:.0f}", sw=5)
    s.path("M1476 226H1610M1476 276H1610", sw=4); s.text(1542, 350, "THE GATE", 33, font="Limelight")
    for a, b in ((1404, 76), (1680, 76)): s.ell(a, b, 5, 5, "#b98a35", sw=2.5, hatch=False)
    s.raw("</g>")

    # shelf and jars
    s.cast(1430, 440, 307, 22, 10, 18)
    s.rect(1424, 438, 320, 20, "#7a4c2c", 2, grain="h", side="b", sw=5)
    for x in (1456, 1692): s.path(f"M{x} 458v34q22-8 26-34", "#4a3020", 4)
    for x, w, h, col, lid in ((1446, 56, 62, "#5c8a86", "#b98a35"), (1516, 46, 50, "#b0792f", "#6b6f6c"), (1576, 62, 66, "#6d8a56", "#8c3b30"), (1654, 48, 54, "#8c4a3c", "#b98a35")):
        s.rect(x, 438-h+10, w, h-10, col, 9, sw=4.5); s.rect(x+4, 438-h, w-8, 13, lid, 3, sw=4, side="b", hatch=False)
        s.path(f"M{x+10} {438-h+22}v{h-34}", sw=5, st="#f3ead0", op=.55)
    s.path("M1590 430q10-30 18-8t18-18M1600 418q8 8 20 2", sw=3); s.ell(1678, 418, 9, 9, "#e9d9ad", sw=3, hatch=False); s.ell(1680, 418, 3.4, 3.4, INK, sw=1, hatch=False)
    s.rect(1462, 400, 26, 18, "#eadfbd", 1, sw=2.5, hatch=False)

    # table and radio
    s.shadow(1556, 916, 150, 12, .6)
    for x in (1424, 1664): s.rect(x, 726, 20, 190, "#5b3622", 2, sw=5, grain="v")
    s.rect(1444, 850, 220, 12, "#5b3622", 2, sw=4, side="b")
    s.rect(1406, 704, 298, 24, "#7a4c2c", 3, sw=5, grain="h", side="b")
    s.path("M1636 590L1716 496", sw=6); s.path("M1636 590L1716 496", sw=2, st="#c9c4b4"); s.ell(1717, 494, 5, 5, "#c9c4b4", sw=3)
    s.rect(1440, 586, 226, 118, "#7c3128", 20, sw=6); s.rect(1454, 602, 98, 84, "#c9a866", 10, sw=4)
    for x in range(1464, 1548, 10): s.path(f"M{x} 610v68", sw=3, op=.75)
    s.rect(1564, 604, 88, 38, "#ffdf95", 4, sw=4, hatch=False, shade=.06)
    for x in range(1572, 1648, 9): s.path(f"M{x} 610v{12 if x%2 else 7}", sw=2)
    s.path("M1612 606v34", sw=3.4, st="#a3352b"); s.ell(1584, 668, 14, 14, "#c4963f", sw=4); s.ell(1630, 668, 14, 14, "#c4963f", sw=4); s.path("M1584 668l6-9M1630 668l-8-7", sw=3)
    # crate
    s.shadow(1740, 978, 140, 14, .75)
    s.rect(1624, 842, 226, 134, "#8a6238", 2, sw=6, grain="h", shade=.2)
    s.poly(((1650, 866), (1672, 866), (1826, 952), (1804, 952)), "#9c7142", sw=4, hatch=False)
    for x in (1624, 1824): s.rect(x, 842, 26, 134, "#9c7142", 1, sw=4.5, grain="v")
    for y in (842, 952): s.rect(1624, y, 226, 24, "#9c7142", 1, sw=4.5, grain="h", side="b")
    for a in (1637, 1837):
        for b in (854, 964): screw(s, a, b, 4)
    s.text(1762, 900, "UDUPI", 25, "#2a1a16", "Special Elite", e='opacity=".8"')

    # bench
    s.shadow(890, 936, 480, 18, .7)
    s.raw('<rect x="480" y="810" width="820" height="86" fill="#0d0a0c" opacity=".55"/>')
    for x in (456, 1284): s.rect(x, 800, 42, 134, "#5b3622", 3, sw=6, grain="v")
    s.rect(498, 872, 786, 18, "#5b3622", 2, sw=4.5, side="b")
    s.rect(426, 770, 930, 36, "#8d5c34", 4, sw=6, grain="h", side="b")
    vine(s, 436, 788, 910, 6, 42, '#a97b38', sw=2)
    # strips of film hung up to dry
    for a, ln in ((1318, 250), (1346, 190)):
        s.rect(a, 420, 20, ln, '#1d1517', 1, sw=3, hatch=False, light=False)
        for y in range(430, 420+ln-24, 30): s.rect(a+4, y, 12, 21, '#8a5a3a', 1, sw=1.6, hatch=False, light=False)
        s.rect(a+3, 410, 14, 16, '#c9a866', 1, sw=3, hatch=False)
    s.path('M1306 418Q1340 410 1392 400', sw=3)
    # tools under the bench
    s.rect(560, 826, 130, 46, "#3f5a5c", 3, sw=4.5); s.path("M590 826q34-26 70 0", sw=6)
    s.rect(1120, 818, 92, 54, "#8a6238", 2, sw=4.5, grain="h")
    # node-graph monitor
    s.rect(540, 682, 124, 80, "#3c4245", 7, sw=5); s.rect(550, 690, 94, 62, "#0f2e2b", 8, sw=3.5, hatch=False)
    s.path("M570 706C596 706 586 730 612 730M570 738C596 738 590 730 612 730", sw=3, st="#79e0b0"); [s.raw(f'<circle cx="{a}" cy="{b}" r="5.4" fill="#f0c765"/>') for a, b in ((570, 706), (570, 738), (614, 730))]
    s.rect(570, 760, 64, 11, "#3c4245", 2, sw=4, side="b")
    # two-legged walking machine
    s.rect(734, 676, 60, 26, "#b0792f", 5, sw=4.5); s.ell(782, 688, 5, 5, "#79e0b0", sw=2.6, hatch=False)
    for pts in ("M750 702L736 728L756 748L744 768", "M780 702L796 724L778 746L794 768"):
        s.path(pts, sw=13); s.path(pts, sw=6, st="#a9aca0")
    for a, b in ((736, 728), (756, 748), (796, 724), (778, 746)): s.ell(a, b, 6, 6, "#c4963f", sw=3, hatch=False)
    s.path("M732 768h28M782 768h28", sw=9)
    # soft cube in a clamp
    s.path("M884 768V676H964", sw=10); s.path("M884 768V676H964", sw=4, st="#8f948c"); s.path("M952 676v24", sw=8)
    s.solid("M914 712Q952 694 990 712Q1002 740 992 766Q952 774 912 766Q902 740 914 712Z", "#4f9a94", (904, 700, 96, 70), sw=5); s.path("M922 722q28-12 46-6", sw=5, st="#e6fff2", op=.6)
    # headset, mug, pencils
    s.solid("M1068 768V738Q1068 722 1086 722H1150Q1168 722 1168 738V768H1132L1118 754L1104 768Z", "#2c3036", (1068, 722, 100, 46), sw=5); s.path("M1070 734Q1030 726 1044 766", sw=6); s.path("M1086 736h44", sw=4, st="#7fb6c9")
    for a, t, q in ((1236, 702, "#b0792f"), (1250, 694, "#8c3b30"), (1262, 706, "#3f6b60")): s.path(f"M{a} 740L{a+3} {t}", sw=9); s.path(f"M{a} 740L{a+3} {t}", sw=4, st=q)
    s.rect(1224, 728, 50, 42, "#d8c594", 5, sw=4.5)

    s.path("M175 122v66M153 136l22 15 22-15M153 174l22-15 22 15", sw=4, st="#e7c48c", op=.3)
    s.dark([(900, 160, 760, .8), (1610, 620, 250, .5), (234, 740, 330, .42), (1542, 220, 330, .48), (1740, 900, 260, .3), (600, 720, 200, .4), (890, 780, 520, .42)], .72, "#080610")
    s.glow(900, 164, 760, "#ff2c1a", .5); s.glow(900, 162, 70, "#ffd0a8", .9); s.glow(1608, 622, 130, "#ffb45a", .5); s.glow(597, 720, 150, "#4fe8c0", .45)
    return s
