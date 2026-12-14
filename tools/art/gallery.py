from ink import *


def build():
    s = Scene(seed=33)
    # kolam-inspired loops around a dot grid, drawn for this room
    m = '<g fill="none" stroke="#8b6472" stroke-width="3" opacity=".3">'
    for j in range(9):
        for i in range(20):
            x, y = 70+i*96, 70+j*96
            m += f'<path d="M{x} {y+48}Q{x+48} {y+96} {x+96} {y+48}Q{x+48} {y} {x} {y+48}M{x+48} {y}Q{x+96} {y+48} {x+48} {y+96}Q{x} {y+48} {x+48} {y}"/><circle cx="{x+48}" cy="{y+48}" r="4" fill="#8b6472"/>'
    m += "</g>"
    room(s, "#57303f", m, floor="#7c2f24", beam="#4a2c22")
    s.rect(L, 846-22, R-L, 24, "#6a3f2a", 2, sw=4.5, grain="h", side="b")
    # picture rail and brass lamps
    s.rect(L, 84, R-L, 12, "#8a5a36", 2, sw=4, side="b", hatch=False)
    for x in (400, 960, 1505):
        s.path(f"M{x} 66V44", sw=7); s.path(f"M{x-64} 80Q{x} 46 {x+64} 80Z", "#b98a35", 5); s.path(f"M{x-44} 77Q{x} 56 {x+8} 60", sw=3.5, st="#f0cd7a")
    # reflections in the polished floor
    for x in (400, 960, 1505): s.raw(f'<ellipse cx="{x}" cy="990" rx="230" ry="44" fill="#e79a52" opacity=".2" filter="url(#soft)"/>')
    # brass urns with areca palms at either corner
    for x, sgn in ((132, 1), (1790, -1)):
        s.shadow(x, 966, 74, 12, .7)
        for a, l in ((-150, 120), (-122, 168), (-98, 200), (-78, 190), (-54, 160), (-28, 112)):
            t = math.radians(a); ex, ey = x+math.cos(t)*l, 880+math.sin(t)*l
            mx, my = x+math.cos(t)*l*.5+sgn*6, 880+math.sin(t)*l*.66
            s.path(f"M{x-5} 884Q{mx-13:.0f} {my:.0f} {ex:.0f} {ey+14:.0f}Q{mx+15:.0f} {my+8:.0f} {x+5} 884Z", "#2f5a40", 4)
            s.path(f"M{x} 882Q{mx:.0f} {my:.0f} {ex:.0f} {ey+14:.0f}", sw=2, st="#83a866", op=.6)
        s.solid(f"M{x-34} 880H{x+34}L{x+26} 896Q{x+52} 924 {x+26} 962H{x-26}Q{x-52} 924 {x-26} 896Z", "#b07f30", (x-48, 880, 96, 82), sw=5.5)
        s.path(f"M{x-40} 918H{x+40}M{x-40} 930H{x+40}", sw=2.6)
    s.path("M1805 86v0M1805 104v40M1787 113l18 11 18-11M1787 135l18-11 18 11", sw=3.6, st="#e7c48c", op=.34)
    s.dark([(400, 330, 560, .85), (960, 330, 560, .9), (1505, 330, 560, .85), (960, 930, 700, .4), (400, 760, 420, .4), (1505, 760, 420, .4)], .62)
    for x in (400, 960, 1505):
        s.glow(x, 92, 250, "#ffc063", .5, 300); s.glow(x, 330, 420, "#ffb65c", .2, 380)
    return s
