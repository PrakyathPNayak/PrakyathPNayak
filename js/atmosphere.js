/* Atmosphere: lamp flicker, rain on glass and drifting dust, drawn on one small
 * canvas that sits inside the zoomable scene. Coordinates are in the art's
 * 1920x1080 space and match tools/art/*.py.
 */
(() => {
  "use strict";

  const canvas = document.getElementById("atmosphere");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const reducedMql = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMql.matches) return;
  const FRAME_MS = 1000 / 32;

  // lamps: [x, y, radius, strength]; glass: [x, y, width, height]
  const ROOMS = {
    0: {
      lamps: [
        [690, 334, 330, 0.2],
        [1223, 334, 330, 0.2],
      ],
      glass: [],
    },
    1: {
      lamps: [
        [900, 162, 420, 0.12],
        [1608, 622, 110, 0.18],
        [597, 720, 90, 0.14],
      ],
      glass: [],
    },
    2: {
      lamps: [
        [400, 92, 260, 0.08],
        [960, 92, 260, 0.08],
        [1505, 92, 260, 0.08],
      ],
      glass: [],
    },
    3: { needsLamp: true, lamps: [[622, 558, 380, 0.3]], glass: [[198, 158, 234, 292]] },
    ceiling: { lamps: [], glass: [] },
  };

  const rand = (a, b) => a + Math.random() * (b - a);
  const dust = Array.from({ length: 42 }, () => ({
    x: rand(0, 1920),
    y: rand(0, 1080),
    r: rand(1.2, 3.2),
    vx: rand(-0.35, 0.35),
    vy: rand(-0.25, 0.1),
    p: rand(0, 6.3),
  }));
  let room = ROOMS[0];
  let drops = [];
  let lampSprites = [];
  let last = 0;
  let flash = 0;
  let nextFlash = 0;
  let raf = 0;
  let running = false;
  let thunderTimer = 0;

  function makeLampSprites(rObj) {
    return rObj.lamps.map(([x, y, r, k]) => {
      const size = Math.max(2, Math.ceil(r * 2));
      const off = document.createElement("canvas");
      off.width = size;
      off.height = size;
      const gctx = off.getContext("2d");
      if (gctx) {
        const g = gctx.createRadialGradient(r, r, 0, r, r, r);
        g.addColorStop(0, "rgba(255,190,95,1)");
        g.addColorStop(1, "rgba(255,170,70,0)");
        gctx.fillStyle = g;
        gctx.fillRect(0, 0, size, size);
      }
      return { x, y, r, k, img: off };
    });
  }

  function resizeCanvas() {
    const parent = canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.min(1920, Math.round(parent.clientWidth * dpr)));
    const h = Math.max(180, Math.min(1080, Math.round((w * 9) / 16)));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function isBlocked() {
    return (
      document.hidden ||
      reducedMql.matches ||
      document.body.classList.contains("needs-rotate") ||
      document.body.classList.contains("ending-open")
    );
  }

  function clearThunder() {
    if (thunderTimer) {
      window.clearTimeout(thunderTimer);
      thunderTimer = 0;
    }
  }

  function isStarted() {
    return !!(window.Room && window.Room.isStarted && window.Room.isStarted());
  }

  function ensureRunning() {
    if (running || !isStarted() || document.hidden || reducedMql.matches) return;
    running = true;
    last = 0;
    if (!nextFlash) nextFlash = performance.now() + rand(12000, 22000);
    raf = window.requestAnimationFrame(frame);
  }

  function stopLoop() {
    running = false;
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
    clearThunder();
  }

  function enter(key) {
    room = ROOMS[key] || ROOMS[0];
    lampSprites = makeLampSprites(room);
    drops = room.glass.flatMap((g) =>
      Array.from({ length: 34 }, () => ({
        g,
        x: rand(g[0], g[0] + g[2]),
        y: rand(g[1], g[1] + g[3]),
        v: rand(13, 24),
      })),
    );
  }

  function frame(now) {
    if (!running) return;
    if (!isStarted() || document.hidden || reducedMql.matches) {
      stopLoop();
      return;
    }
    raf = window.requestAnimationFrame(frame);
    if (last && now - last < FRAME_MS) return;
    const dtSec = last ? Math.min((now - last) / 1000, 0.1) : 1 / 30;
    const step = dtSec * 30;
    last = now;
    if (isBlocked()) {
      clearThunder();
      return;
    }
    const t = now / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(canvas.width / 1920, 0, 0, canvas.height / 1080, 0, 0);

    const lampsOn = !room.needsLamp || document.body.classList.contains("lamp-lit");
    if (lampsOn) {
      for (let i = 0; i < lampSprites.length; i++) {
        const s = lampSprites[i];
        const wave = Math.sin(t * 7.3 + i * 2) * 0.16 + Math.sin(t * 12.7 + i) * 0.1;
        const a = Math.max(0, Math.min(1, s.k * (0.62 + wave + Math.sin(t * 1.9 + i * 4) * 0.12)));
        ctx.globalAlpha = a;
        ctx.drawImage(s.img, s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
      }
      ctx.globalAlpha = 1;
    }

    if (drops.length) {
      ctx.strokeStyle = "rgba(180,212,232,0.5)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (const d of drops) {
        const [gx, gy, gw, gh] = d.g;
        d.y += d.v * step;
        d.x -= d.v * 0.2 * step;
        if (d.y > gy + gh - 22 || d.x < gx + 6) {
          d.y = gy;
          d.x = rand(gx + 8, gx + gw);
        }
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 4, d.y + 20);
      }
      ctx.stroke();
    }

    // One soft flash at a time, never a strobe. For its length, someone is outside.
    if (now > nextFlash) {
      nextFlash = now + rand(17000, 38000);
      if (!document.body.classList.contains("ui-modal")) {
        flash = room.glass.length ? 1 : 0;
        const delay = rand(700, 1900);
        clearThunder();
        thunderTimer = window.setTimeout(() => {
          thunderTimer = 0;
          if (
            !isStarted() ||
            isBlocked() ||
            document.body.classList.contains("ui-modal") ||
            !window.CubeAudio ||
            !(window.CubeAudio.isRunning && window.CubeAudio.isRunning())
          ) {
            return;
          }
          window.CubeAudio.play("thunder");
        }, delay);
      }
    }
    if (flash > 0.01) {
      for (const [x, y, w, h] of room.glass) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, w, h);
        ctx.clip();
        ctx.fillStyle = `rgba(176,206,236,${(flash * 0.75).toFixed(3)})`;
        ctx.fillRect(x, y, w, h);
        if (room.needsLamp) {
          ctx.globalCompositeOperation = "destination-out";
          ctx.fillStyle = "#000";
          ctx.beginPath();
          ctx.ellipse(x + w * 0.66, y + h * 0.5, 23, 31, 0, 0, 6.3);
          ctx.ellipse(x + w * 0.66, y + h * 1.02, 58, 118, 0, 0, 6.3);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.fillStyle = `rgba(110,140,180,${(flash * 0.2).toFixed(3)})`;
      ctx.fillRect(0, 0, 1920, 1080);
      flash *= Math.pow(0.91, step);
    }

    ctx.fillStyle = "#ffe2aa";
    for (const m of dust) {
      m.x = (m.x + m.vx * step + 1920) % 1920;
      m.y = (m.y + m.vy * step + 1080) % 1080;
      ctx.globalAlpha = 0.1 + 0.16 * (1 + Math.sin(t * 0.9 + m.p));
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, 6.3);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  window.addEventListener("room:change", (ev) => {
    const d = ev.detail;
    if (d) enter(d.type === "ceiling" ? "ceiling" : d.wall);
    if (d && d.started) ensureRunning();
  });
  window.addEventListener("intro:complete", () => {
    nextFlash = performance.now() + rand(12000, 22000);
    resizeCanvas();
    window.setTimeout(ensureRunning, 50);
  });
  window.addEventListener("rotate:change", (ev) => {
    if (ev.detail && ev.detail.blocked) clearThunder();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopLoop();
    else ensureRunning();
  });
  if (typeof reducedMql.addEventListener === "function") {
    reducedMql.addEventListener("change", () => {
      if (reducedMql.matches) {
        stopLoop();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      } else {
        ensureRunning();
      }
    });
  }
  if (window.ResizeObserver && canvas.parentElement) {
    new ResizeObserver(resizeCanvas).observe(canvas.parentElement);
  }
  enter(0);
  resizeCanvas();
  if (isStarted()) ensureRunning();
})();
