"""Usage: python3 tools/art/render.py [scene ...]   (needs playwright + ImageMagick)"""
import importlib, os, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
OUT = os.path.join(HERE, "..", "..", "images")
JOBS = {"study": [("study", "build", "wall-study"), ("study", "unlit", "wall-study-dark")], "workshop": [("workshop", "build", "wall-workshop")],
        "gallery": [("gallery", "build", "wall-gallery")], "doors": [("doors", "wall", "wall-doors"), ("doors", "yt", "door-yt"), ("doors", "li", "door-linkedin"), ("doors", "gh", "door-github"), ("doors", "chair", "chair"), ("doors", "sitter", "chair-sitter")],
        "ceiling": [("ceiling", "build", "ceiling")]}
import closeups
JOBS["closeups"] = [("closeups", n, n) for n in closeups.ALL]
with sync_playwright() as p:
    b = p.chromium.launch()
    for n in sys.argv[1:] or JOBS:
        for mod, fn, out in JOBS[n]:
            s = (closeups.ALL[fn] if mod == "closeups" else getattr(importlib.import_module(mod), fn))()
            door = s.w < 1900
            pg = b.new_page(viewport={"width": s.w, "height": s.h}, device_scale_factor=(1.5 if door else 4/3) if mod == "closeups" else 2 if door else 4/3)
            pg.set_content('<link href="https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=Limelight&family=Special+Elite&display=swap" rel="stylesheet"><style>*{margin:0}body{background:transparent;overflow:hidden}svg{display:block}</style>' + s.svg(0 if door else .1 if out in ("close-paper", "close-book", "close-letter") else .3), wait_until="networkidle")
            pg.evaluate("document.fonts.ready")
            with tempfile.NamedTemporaryFile(suffix=".png") as t:
                pg.screenshot(path=t.name, omit_background=True, timeout=120000)
                subprocess.run(["convert", t.name, "-quality", "84", os.path.join(OUT, out + ".webp")], check=True)
            pg.close(); print(out, os.path.getsize(os.path.join(OUT, out + ".webp"))//1024, "KB")
    b.close()
