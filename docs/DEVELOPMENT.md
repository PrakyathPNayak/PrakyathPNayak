# Development Guide

**The Four Walls** is a zero-runtime-dependency static web app (HTML, CSS, vanilla JS) with a film-style intro leading into a four-wall + ceiling interactive portfolio room.

## Requirements

- Node.js `>=22` (see [.nvmrc](../.nvmrc))
- Optional, for regenerating illustrated room art only: Python 3 (`pip install -r tools/art/requirements.txt`), Playwright Chromium, and ImageMagick (`magick` or `convert`)

## Local Run

```bash
npm ci
npm start
```

`npm start` (alias: `npm run serve`) runs `serve .` and serves the site over HTTP. Use HTTP rather than opening `index.html` via `file://` so YouTube gallery embeds work without Error 153.

To jump directly past the intro during development or screenshots, append `?skipintro` or `#room` to the URL.

## Checks, Tests, and Formatting

```bash
npm run check         # node --check on every js/*.js file
npm test              # node --test "tests/*.test.js" (codes + content/asset invariants)
npm run format:check  # Prettier verification across the repo
npm run format        # Prettier auto-format
```

CI ([.github/workflows/ci.yml](../.github/workflows/ci.yml)) runs `npm ci`, `npm run check`, `python3 -m py_compile tools/art/*.py`, `npm test`, and `npm run format:check` on pushes and pull requests to `main`.

> When updating CSS, JS, or image assets, bump the `?v=YYYYMMDD-N` cache-busting query string consistently in [index.html](../index.html), [js/room.js](../js/room.js), and [js/mystery.js](../js/mystery.js).

## Architecture Overview

- [index.html](../index.html): Document shell, CSP/SEO metadata (Open Graph, Twitter, JSON-LD `Person`), semantic `<noscript>` fallback, rotate overlay, intro canvas, room stage, HUD, modal root, and script load order.
- [js/codes.js](../js/codes.js): Single source of truth for Braille, Morse, Vigenère cipher helpers, and puzzle answers (also loadable in Node via `module.exports` for tests).
- [js/content.js](../js/content.js): Portfolio profile, project dossiers (including `repoUrl`), archive/resume entries, skills, clues, memories, items, and ending copy.
- [js/audio.js](../js/audio.js): Procedural Web Audio engine (score, rain/wind/hum ambience, foley). Defers `AudioContext` and DSP startup until unmuted inside a user gesture.
- [js/mobile.js](../js/mobile.js): Touch-device portrait rotate gate (only when `isPortrait() && isTouchDevice()`), shared `OverlayLock` inert/aria-hidden manager, focus management for `#rotate-overlay`, fullscreen/orientation lock helpers, and swipe navigation.
- [js/intro.js](../js/intro.js): 2-point perspective wireframe cube intro canvas with adaptive quality and `intro:complete` handoff.
- [js/room.js](../js/room.js): Four-wall + ceiling navigator, doors, dynamically built `GALLERY_ITEMS` frames, privacy-enhanced YouTube embed handling, zoom camera, and keyboard/fullscreen controls.
- [js/atmosphere.js](../js/atmosphere.js): 30 fps canvas overlay for lamp flicker, rain streaks, lightning, and drifting dust particles in 1920×1080 art coordinates.
- [js/mystery.js](../js/mystery.js): Interactive hotspots, close-up puzzles (frame/primer, jars, typewriter, easel photo, clock, mirror, radio/telegraph, drawer, safe, chest), journal, inventory, secrets, ending, and `localStorage` persistence (`four-walls-tape-v2`).
- [css/](../css/): Stylesheets loaded in cascade order: `intro.css`, `room.css`, `mystery.css`, `ink.css`, `mobile.css`, `puzzles.css`.
- [tests/codes.test.js](../tests/codes.test.js): Node built-in test runner suite validating Braille tables, SVG bounds, Morse encoding/decoding, Vigenère ciphertext, and safe count ordering.
- [tests/invariants.test.js](../tests/invariants.test.js): Automated invariant checks for content consistency, image existence and magic-byte integrity, cache-buster parity, CSP/embed hygiene, and docs formatting.
- [docs/story.md](story.md): Narrative design and puzzle progression reference.

## Art Generation Pipeline (`tools/art/*.py`)

The illustrated rooms, doors, close-ups, and loose sprites in `images/` are generated procedurally from SVG scenes rendered in headless Chromium and converted to WebP via ImageMagick:

- [tools/art/ink.py](../tools/art/ink.py): Shared SVG ink-and-lamplight drawing helpers (`Scene`, shading, hatching, grain).
- [tools/art/doors.py](../tools/art/doors.py): Wall 0 (`wall-doors`), the three doors (`door-yt`, `door-linkedin`, `door-github`), `chair`, and `chair-sitter`.
- [tools/art/workshop.py](../tools/art/workshop.py): Wall 1 (`wall-workshop`).
- [tools/art/gallery.py](../tools/art/gallery.py): Wall 2 (`wall-gallery`).
- [tools/art/study.py](../tools/art/study.py): Wall 3 lit (`wall-study`) and unlit (`wall-study-dark`).
- [tools/art/ceiling.py](../tools/art/ceiling.py): Ceiling (`ceiling`).
- [tools/art/closeups.py](../tools/art/closeups.py): Close-up backgrounds (`close-*.webp`) and interactive sprites (`it-*.webp`).
- [tools/art/render.py](../tools/art/render.py): Runner that executes each scene module in Playwright Chromium (loading Google Fonts, taking screenshots, converting with `magick`/`convert -quality 84` into `images/*.webp`).
- [tools/art/requirements.txt](../tools/art/requirements.txt): Python dependencies for the art generator.

Render all scenes or specific groups:

```bash
python3 tools/art/render.py
python3 tools/art/render.py study workshop
python3 tools/art/render.py doors gallery ceiling closeups
```
