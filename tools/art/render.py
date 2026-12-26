"""Usage: python3 tools/art/render.py [scene ...]   (needs playwright + ImageMagick)"""
import importlib
import os
import shutil
import subprocess
import sys
import tempfile

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
OUT = os.path.join(HERE, "..", "..", "images")

JOBS = {
    "study": [("study", "build", "wall-study"), ("study", "unlit", "wall-study-dark")],
    "workshop": [("workshop", "build", "wall-workshop")],
    "gallery": [("gallery", "build", "wall-gallery")],
    "doors": [
        ("doors", "wall", "wall-doors"),
        ("doors", "yt", "door-yt"),
        ("doors", "li", "door-linkedin"),
        ("doors", "gh", "door-github"),
        ("doors", "chair", "chair"),
        ("doors", "sitter", "chair-sitter"),
    ],
    "ceiling": [("ceiling", "build", "ceiling")],
}
VALID_SCENES = (*JOBS.keys(), "closeups")


def find_imagemagick():
    magick = shutil.which("magick")
    if magick:
        return [magick]
    convert = shutil.which("convert")
    if convert:
        return [convert]
    sys.exit("Error: ImageMagick ('magick' or 'convert') is required on PATH.")


def main(argv):
    selected = argv or list(VALID_SCENES)
    unknown = [name for name in selected if name not in VALID_SCENES]
    if unknown:
        sys.stderr.write(
            f"Unknown scene(s): {', '.join(unknown)}\n"
            f"Valid scenes: {', '.join(VALID_SCENES)}\n"
        )
        return 2

    im_cmd = find_imagemagick()
    os.makedirs(OUT, exist_ok=True)
    jobs = dict(JOBS)
    if "closeups" in selected:
        closeups = importlib.import_module("closeups")
        jobs["closeups"] = [("closeups", n, n) for n in closeups.ALL]

    with sync_playwright() as p:
        b = p.chromium.launch()
        try:
            for n in selected:
                for mod, fn, out in jobs[n]:
                    module = importlib.import_module(mod)
                    s = (module.ALL[fn] if mod == "closeups" else getattr(module, fn))()
                    cutout = s.w < 1900
                    scale = (1.5 if cutout else 4 / 3) if mod == "closeups" else (2 if cutout else 4 / 3)
                    pg = b.new_page(viewport={"width": s.w, "height": s.h}, device_scale_factor=scale)
                    try:
                        bg = "transparent" if cutout else "#050407"
                        grime = 0 if cutout else (0.1 if out in ("close-paper", "close-book", "close-letter") else 0.3)
                        pg.set_content(
                            '<link href="https://fonts.googleapis.com/css2?family=IM+Fell+DW+Pica:ital@0;1&family=Limelight&family=Special+Elite&display=swap" rel="stylesheet">'
                            f'<style>*{{margin:0}}body{{background:{bg};overflow:hidden}}svg{{display:block}}</style>'
                            + s.svg(grime),
                            wait_until="networkidle",
                        )
                        pg.evaluate("document.fonts.ready")
                        dest = os.path.join(OUT, out + ".webp")
                        fd, tmp_webp = tempfile.mkstemp(dir=OUT, prefix=f".{out}.", suffix=".webp")
                        os.close(fd)
                        try:
                            with tempfile.NamedTemporaryFile(suffix=".png") as t:
                                pg.screenshot(path=t.name, omit_background=cutout, timeout=120000)
                                subprocess.run([*im_cmd, t.name, "-quality", "84", tmp_webp], check=True)
                            os.replace(tmp_webp, dest)
                        except Exception:
                            if os.path.exists(tmp_webp):
                                os.unlink(tmp_webp)
                            raise
                        print(out, os.path.getsize(dest) // 1024, "KB")
                    finally:
                        pg.close()
        finally:
            b.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
