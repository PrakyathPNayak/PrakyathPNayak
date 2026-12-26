/* Mobile compatibility: landscape-only gate + immersive fullscreen.
 *
 * - Shows #rotate-overlay while a mobile-sized viewport is in portrait, so
 *   the viewer only ever sees the site in landscape.
 * - `Mobile.enterImmersive()` requests fullscreen then locks to landscape
 *   (Screen Orientation API). Called synchronously from the intro-dismiss
 *   gesture in intro.js; also wired to the overlay button and an on-screen
 *   fullscreen toggle for touch devices.
 * - Fullscreen / orientation lock are best-effort: iPhone Safari has no
 *   generic fullscreen or orientation lock, so there the rotate prompt is
 *   the fallback and rejections are swallowed silently.
 */
(() => {
  "use strict";

  const overlay = document.getElementById("rotate-overlay");
  const overlayBtn = document.getElementById("rotate-fullscreen");
  const fsToggle = document.getElementById("fs-toggle");

  const coarse = window.matchMedia("(pointer: coarse)");
  const hoverNone = window.matchMedia("(hover: none)");
  const portraitMql = window.matchMedia("(orientation: portrait)");
  const MOBILE_UA = /Mobi|Android|iPhone|iPad|iPod|Mobile/i;

  // Shared coordinated inert / aria-hidden lock manager so rotate-gate and
  // modals/ending never clobber each other's state.
  const lockReasons = new WeakMap();
  const OverlayLock = {
    set(reason, ids, blocked) {
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        let reasons = lockReasons.get(el);
        if (!reasons) {
          reasons = new Set();
          lockReasons.set(el, reasons);
        }
        const wasBlocked = reasons.size > 0;
        if (blocked) reasons.add(reason);
        else reasons.delete(reason);
        const nowBlocked = reasons.size > 0;
        if (!wasBlocked && nowBlocked) {
          el.dataset.lockPrevAria = el.hasAttribute("aria-hidden")
            ? el.getAttribute("aria-hidden")
            : "__none__";
          if ("inert" in el) el.inert = true;
          el.setAttribute("aria-hidden", "true");
        } else if (wasBlocked && !nowBlocked) {
          if ("inert" in el) el.inert = false;
          if ("lockPrevAria" in el.dataset) {
            const prev = el.dataset.lockPrevAria;
            if (prev === "__none__") el.removeAttribute("aria-hidden");
            else el.setAttribute("aria-hidden", prev);
            delete el.dataset.lockPrevAria;
          }
        }
      }
    },
    isBlocked() {
      return (
        document.body.classList.contains("needs-rotate") ||
        document.body.classList.contains("ui-modal") ||
        document.body.classList.contains("ending-open")
      );
    },
  };
  window.OverlayLock = OverlayLock;

  function isTouchDevice() {
    if (MOBILE_UA.test(navigator.userAgent || "")) return true;
    // Exclude touchscreen laptops (pointer: fine / hover: hover) from phone gating.
    return !!(coarse && coarse.matches && hoverNone && hoverNone.matches);
  }

  function isPortrait() {
    if (portraitMql && typeof portraitMql.matches === "boolean") {
      // matchMedia can lag behind innerWidth/Height during rotation; treat
      // either signal as portrait so the gate never flickers open mid-turn.
      if (portraitMql.matches) return true;
    }
    return window.innerHeight > window.innerWidth;
  }

  // Gate only touch devices in portrait: phones/tablets in portrait get the
  // rotate screen, narrow desktop windows keep working (monitors can't rotate).
  function needsRotate() {
    return isPortrait() && isTouchDevice();
  }

  let lastRotateBlocked = false;
  let focusBeforeRotate = null;
  const ROTATE_BG_IDS = ["intro", "app", "hud", "ending"];

  function setRotateBgBlocked(blocked) {
    OverlayLock.set("rotate", ROTATE_BG_IDS, blocked);
  }

  function updateRotateGate() {
    const blocked = needsRotate();
    document.body.classList.toggle("needs-rotate", blocked);
    if (overlay) {
      if (blocked) {
        overlay.removeAttribute("hidden");
        overlay.setAttribute("aria-hidden", "false");
      } else {
        overlay.setAttribute("hidden", "");
        overlay.setAttribute("aria-hidden", "true");
      }
    }
    if (blocked && !lastRotateBlocked) {
      lastRotateBlocked = true;
      const active = document.activeElement;
      if (active && (!overlay || !overlay.contains(active))) {
        focusBeforeRotate = active;
      }
      setRotateBgBlocked(true);
      window.dispatchEvent(new CustomEvent("rotate:change", { detail: { blocked: true } }));
      const target = overlayBtn || overlay;
      if (target && typeof target.focus === "function") {
        try {
          target.focus({ preventScroll: true });
        } catch {
          /* focus may fail before layout settles */
        }
      }
    } else if (!blocked && lastRotateBlocked) {
      lastRotateBlocked = false;
      setRotateBgBlocked(false);
      window.dispatchEvent(new CustomEvent("rotate:change", { detail: { blocked: false } }));
      const prev = focusBeforeRotate;
      focusBeforeRotate = null;
      if (
        prev &&
        prev.isConnected &&
        !prev.closest("[hidden]") &&
        !prev.closest("[inert]") &&
        typeof prev.focus === "function"
      ) {
        try {
          prev.focus({ preventScroll: true });
        } catch {
          /* ignore */
        }
      }
    }
    return blocked;
  }

  document.addEventListener(
    "keydown",
    (ev) => {
      if (!lastRotateBlocked || !overlay || ev.key !== "Tab") return;
      const focusables = [
        ...overlay.querySelectorAll(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((el) => el.offsetParent !== null);
      if (!focusables.length) {
        ev.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!overlay.contains(document.activeElement)) {
        ev.preventDefault();
        first.focus({ preventScroll: true });
      } else if (ev.shiftKey && document.activeElement === first) {
        ev.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!ev.shiftKey && document.activeElement === last) {
        ev.preventDefault();
        first.focus({ preventScroll: true });
      }
    },
    true,
  );

  // ---- fullscreen with vendor fallbacks (mirrors room.js) ----
  function isFullscreen() {
    return !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
  }

  function requestFullscreen(el) {
    const req =
      el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.mozRequestFullScreen ||
      el.msRequestFullscreen;
    if (!req) return Promise.reject(new Error("fullscreen unsupported"));
    try {
      const out = req.call(el);
      // iOS Safari's webkitRequestFullscreen on non-video elements throws
      // synchronously or returns undefined: normalise both.
      return out && typeof out.catch === "function" ? out : Promise.resolve(out);
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function exitFullscreen() {
    const exit =
      document.exitFullscreen ||
      document.webkitExitFullscreen ||
      document.mozCancelFullScreen ||
      document.msExitFullscreen;
    if (!exit) return Promise.reject(new Error("fullscreen unsupported"));
    try {
      const out = exit.call(document);
      return out && typeof out.catch === "function" ? out : Promise.resolve(out);
    } catch (err) {
      return Promise.reject(err);
    }
  }

  function lockLandscape() {
    try {
      const orient = screen.orientation;
      if (orient && typeof orient.lock === "function") {
        return orient.lock("landscape").catch(() => {});
      }
      const legacy =
        screen.lockOrientation || screen.mozLockOrientation || screen.msLockOrientation;
      if (typeof legacy === "function") {
        try {
          return Promise.resolve(legacy.call(screen, "landscape")).catch(() => {});
        } catch {
          return Promise.resolve();
        }
      }
    } catch {
      /* orientation lock unsupported (e.g. iOS Safari): rotate prompt covers it */
    }
    return Promise.resolve();
  }

  function unlockOrientation() {
    try {
      if (screen.orientation && typeof screen.orientation.unlock === "function") {
        screen.orientation.unlock();
      } else if (screen.unlockOrientation) {
        screen.unlockOrientation();
      }
    } catch {
      /* no-op */
    }
  }

  // Must run inside a user gesture (intro tap / overlay button) or the
  // browser rejects with NotAllowedError. Fire-and-forget: callers must NOT
  // await before dismissing the intro, or the gesture scope is lost.
  // Deduped: intro.js calls this synchronously AND `intro:complete` fires in
  // the same gesture, so a repeat within the window is a no-op.
  function supportsFullscreen() {
    const el = document.documentElement;
    return !!(
      el &&
      (el.requestFullscreen ||
        el.webkitRequestFullscreen ||
        el.mozRequestFullScreen ||
        el.msRequestFullscreen)
    );
  }

  let lastEnterAt = 0;
  function enterImmersive() {
    const now = Date.now();
    if (now - lastEnterAt < 250) return;
    lastEnterAt = now;
    if (!isFullscreen()) {
      requestFullscreen(document.documentElement)
        .then(() => lockLandscape())
        .catch(() => lockLandscape());
    } else {
      lockLandscape();
    }
  }

  function toggleFullscreen() {
    if (isFullscreen()) {
      lastEnterAt = 0;
      unlockOrientation();
      exitFullscreen().catch(() => {});
    } else {
      enterImmersive();
    }
  }

  function updateFsToggle() {
    if (!fsToggle) return;
    // Hide on desktop and on browsers without fullscreen API (e.g. iPhone Safari).
    fsToggle.hidden = !isTouchDevice() || !supportsFullscreen();
    fsToggle.setAttribute("aria-label", isFullscreen() ? "Exit fullscreen" : "Enter fullscreen");
  }

  // Overlay button: go immersive without dismissing the intro behind it.
  // stopPropagation keeps the window-level intro-dismiss listeners from
  // firing while portrait-blocked (intro.js also guards on needs-rotate).
  if (overlayBtn) {
    overlayBtn.addEventListener("pointerdown", (ev) => ev.stopPropagation());
    overlayBtn.addEventListener("touchstart", (ev) => ev.stopPropagation(), {
      passive: true,
    });
    overlayBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      enterImmersive();
      updateRotateGate();
    });
  }

  if (overlay) {
    // Taps elsewhere on the overlay must not leak through to the intro.
    overlay.addEventListener("pointerdown", (ev) => {
      if (ev.target !== overlayBtn) ev.stopPropagation();
    });
    overlay.addEventListener(
      "touchstart",
      (ev) => {
        if (ev.target !== overlayBtn) ev.stopPropagation();
      },
      { passive: true },
    );
    overlay.addEventListener("click", (ev) => {
      if (ev.target !== overlayBtn) ev.stopPropagation();
    });
  }

  if (fsToggle) {
    fsToggle.addEventListener("click", (ev) => {
      ev.stopPropagation();
      toggleFullscreen();
    });
  }

  // Swipe navigation for touch devices: swiping the room view clicks the
  // matching arrow button, reusing room.js navigation (incl. zoom stepping).
  // Ignores swipes starting on controls, toasts, or the video player so
  // taps/scrolls there keep working. Threshold separates taps from swipes.
  (function enableSwipe() {
    const roomView = document.getElementById("room-view");
    if (!roomView) return;
    const SWIPE_PX = 48;
    let startX = 0;
    let startY = 0;
    let tracking = false;
    let touchId = null;

    roomView.addEventListener(
      "touchstart",
      (ev) => {
        if (ev.touches.length !== 1 || OverlayLock.isBlocked()) {
          tracking = false;
          touchId = null;
          return;
        }
        const t = ev.target;
        if (
          t &&
          t.closest &&
          t.closest(
            "button, a, iframe, input, textarea, select, .art-toast, .fs-toggle, .modal-root, .hint-toast, [data-no-swipe]",
          )
        ) {
          tracking = false;
          touchId = null;
          return;
        }
        const touch = ev.touches[0];
        touchId = touch.identifier;
        startX = touch.clientX;
        startY = touch.clientY;
        tracking = true;
      },
      { passive: true },
    );
    roomView.addEventListener(
      "touchcancel",
      () => {
        tracking = false;
        touchId = null;
      },
      { passive: true },
    );
    roomView.addEventListener(
      "touchend",
      (ev) => {
        if (!tracking) return;
        let touch = null;
        for (let i = 0; i < ev.changedTouches.length; i++) {
          if (ev.changedTouches[i].identifier === touchId) {
            touch = ev.changedTouches[i];
            break;
          }
        }
        if (!touch) return;
        tracking = false;
        touchId = null;
        if (OverlayLock.isBlocked()) return;
        const dx = touch.clientX - startX;
        const dy = touch.clientY - startY;
        const ax = Math.abs(dx);
        const ay = Math.abs(dy);
        if (Math.max(ax, ay) < SWIPE_PX) return;
        // Swipe direction follows the content: swipe left to look right.
        const dir = ax > ay ? (dx < 0 ? "right" : "left") : dy < 0 ? "up" : "down";
        const btn = document.getElementById(`arrow-${dir}`);
        // Hidden arrows are no-ops in room.js state (e.g. down on a wall).
        if (btn && !btn.hidden) btn.click();
      },
      { passive: true },
    );
  })();

  // Belt-and-suspenders: if intro completes without the synchronous hook
  // (e.g. keyboard dismissal racing), transient activation usually still
  // covers fullscreen within a few seconds of the gesture.
  window.addEventListener("intro:complete", () => {
    enterImmersive();
  });

  window.addEventListener("resize", () => {
    updateRotateGate();
    updateFsToggle();
  });
  window.addEventListener("orientationchange", () => {
    // innerWidth/Height settle a frame after the event on some browsers.
    requestAnimationFrame(() => {
      updateRotateGate();
      updateFsToggle();
    });
    window.setTimeout(() => {
      updateRotateGate();
      updateFsToggle();
    }, 120);
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", updateRotateGate);
  }
  if (coarse && typeof coarse.addEventListener === "function") {
    coarse.addEventListener("change", () => {
      updateRotateGate();
      updateFsToggle();
    });
  }
  document.addEventListener("fullscreenchange", updateFsToggle);
  document.addEventListener("webkitfullscreenchange", updateFsToggle);
  document.addEventListener("mozfullscreenchange", updateFsToggle);
  document.addEventListener("MSFullscreenChange", updateFsToggle);

  updateRotateGate();
  updateFsToggle();

  window.Mobile = {
    enterImmersive,
    toggleFullscreen,
    isFullscreen,
    supportsFullscreen,
    isPortrait,
    isTouchDevice,
    needsRotate,
    updateRotateGate,
  };
})();
