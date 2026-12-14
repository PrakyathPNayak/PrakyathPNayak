/* THE FOUR WALLS: mystery layer.
 * Adds the workshop + study hotspots, the journal, inventory, puzzle chain,
 * secrets, achievements and ending on top of the room viewer.
 */
(() => {
  "use strict";

  const C = window.CONTENT;
  const ICONS = window.CUBE_ICONS || {};
  const SAVE_KEY = "shiny-cube-archive-v2";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const hud = $("#hud");
  const journalCount = $("#journal-count");
  const soundBtn = $("#sound-btn");
  const hintToast = $("#hint-toast");
  const memoryToast = $("#memory-toast");
  const memoryToastTitle = $("#memory-toast-title");
  const inventoryWrap = $("#inventory-wrap");
  const inventoryEl = $("#inventory");
  const locationName = $("#location-name");
  const modalRoot = $("#modal-root");
  const endingEl = $("#ending");
  const roomView = $("#room-view");
  const scene = $("#room-scene");

  const layers = {
    1: $("#workshop-layer"),
    2: $("#gallery-layer"),
    3: $("#study-layer"),
    ceiling: $("#ceiling-layer"),
  };

  const defaultState = {
    items: [],
    solved: {},
    memories: [],
    clues: [],
    moonLooks: 0,
    switchClicks: 0,
    fanClicks: 0,
    endingSeen: false,
    visitedWalls: [],
    viewedArt: [],
    viewedProjects: [],
    viewedArchive: [],
  };

  let state = loadState();
  let started = false;
  let modalOpen = false;
  let lastFocus = null;
  let hintTimer = 0;
  let memoryTimer = 0;
  let memoryQueue = [];
  let memoryShowing = false;
  let memoryPaused = false;
  let ambientTimer = 0;
  let endingTimers = [];
  let clockTime = { h: 10, m: 10 };
  let keypadCode = "";
  let keypadFails = 0;
  let typed = "";
  let konami = [];
  let endingOpen = false;

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return { ...defaultState };
      const parsed = JSON.parse(raw);
      return {
        ...defaultState,
        ...parsed,
        items: Array.isArray(parsed.items) ? parsed.items : [],
        memories: Array.isArray(parsed.memories) ? parsed.memories : [],
        clues: Array.isArray(parsed.clues) ? parsed.clues : [],
        solved: parsed.solved && typeof parsed.solved === "object" ? parsed.solved : {},
        visitedWalls: Array.isArray(parsed.visitedWalls) ? parsed.visitedWalls : [],
        viewedArt: Array.isArray(parsed.viewedArt) ? parsed.viewedArt : [],
        viewedProjects: Array.isArray(parsed.viewedProjects) ? parsed.viewedProjects : [],
        viewedArchive: Array.isArray(parsed.viewedArchive) ? parsed.viewedArchive : [],
      };
    } catch {
      return { ...defaultState };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      /* private mode / disabled storage: the room still works */
    }
  }

  function sfx(name) {
    if (window.CubeAudio) window.CubeAudio.play(name);
  }

  function hasItem(id) {
    return state.items.includes(id);
  }

  function addItem(id) {
    if (hasItem(id)) return false;
    state.items.push(id);
    saveState();
    renderInventory();
    sfx("paper");
    return true;
  }

  function removeItem(id) {
    state.items = state.items.filter((x) => x !== id);
    saveState();
    renderInventory();
  }

  function grantMemory(id) {
    if (!id || state.memories.includes(id)) return;
    const memory = C.memories.find((m) => m.id === id);
    if (!memory) return;
    state.memories.push(id);
    saveState();
    updateJournalCount();
    if (!memory.auto) {
      showMemoryToast(memory.title);
      sfx("success");
    }
  }

  function unlockClue(id) {
    if (!id || state.clues.includes(id)) return;
    state.clues.push(id);
    saveState();
    sfx("page");
    if (
      state.clues.length >= Object.keys(C.clues).length &&
      !state.memories.includes("completionist")
    ) {
      grantMemory("completionist");
      if (!modalOpen && !endingOpen) {
        hint("Every clue in the room has been found. The walls have nothing left to hide.", 6000);
      }
    }
  }

  function updateJournalCount() {
    if (!journalCount) return;
    journalCount.textContent = String(state.memories.length);
    const btn = $("#journal-btn");
    if (btn) {
      btn.setAttribute(
        "aria-label",
        `Open journal (J): ${state.memories.length} of ${C.memories.length} memories found`,
      );
    }
  }

  function hint(text, ms = 4200) {
    if (!hintToast) return;
    hintToast.textContent = text;
    hintToast.classList.add("show");
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(() => hintToast.classList.remove("show"), ms);
  }

  function showMemoryToast(title) {
    if (!memoryToast || !memoryToastTitle) return;
    memoryQueue.push(title);
    if (!memoryShowing) nextMemoryToast();
  }

  function nextMemoryToast() {
    if (modalOpen || endingOpen) {
      memoryShowing = false;
      memoryPaused = true;
      return;
    }
    if (!memoryQueue.length) {
      memoryShowing = false;
      return;
    }
    memoryShowing = true;
    memoryToastTitle.textContent = memoryQueue.shift();
    memoryToast.hidden = false;
    requestAnimationFrame(() => memoryToast.classList.add("show"));
    window.clearTimeout(memoryTimer);
    memoryTimer = window.setTimeout(() => {
      memoryToast.classList.remove("show");
      window.setTimeout(() => {
        if (!memoryToast.classList.contains("show")) memoryToast.hidden = true;
        nextMemoryToast();
      }, 320);
    }, 3400);
  }

  /* ------------------------------------------------------------------ HUD */

  function renderInventory() {
    if (!inventoryEl || !inventoryWrap) return;
    inventoryEl.innerHTML = "";
    inventoryWrap.hidden = state.items.length === 0;
    for (const id of state.items) {
      const item = C.items[id];
      if (!item) continue;
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "inventory-slot";
      slot.setAttribute("role", "listitem");
      slot.setAttribute("aria-label", `Inspect ${item.name}`);
      slot.title = item.name;
      slot.innerHTML = `<span class="inventory-icon">${item.icon || ""}</span><span class="inventory-name">${item.name}</span>`;
      slot.addEventListener("click", () => {
        sfx("click");
        openItem(id);
      });
      inventoryEl.appendChild(slot);
    }
  }

  function updateSoundUI() {
    if (!soundBtn || !window.CubeAudio) return;
    const muted = window.CubeAudio.isMuted();
    soundBtn.classList.toggle("muted", muted);
    soundBtn.setAttribute("aria-pressed", muted ? "false" : "true");
    soundBtn.setAttribute("aria-label", muted ? "Unmute sound (M)" : "Mute sound (M)");
    soundBtn.title = muted ? "Sound is off" : "Sound is on";
  }

  function toggleSound() {
    if (!window.CubeAudio) return;
    window.CubeAudio.init();
    const muted = window.CubeAudio.toggleMute();
    updateSoundUI();
    if (!muted) {
      sfx("chime");
      hint("The archive clears its throat.");
    } else {
      hint("The room goes quiet.");
    }
  }

  /* -------------------------------------------------------------- layers */

  const LOCATION_NAMES = {
    0: "The Doors",
    1: "The Workshop",
    2: "The Gallery",
    3: "The Study",
    ceiling: "The Ceiling",
  };

  function updateLayers(roomState) {
    const stateNow = roomState || (window.Room && window.Room.getState());
    if (!stateNow) return;
    const activeKey = stateNow.type === "ceiling" ? "ceiling" : stateNow.wall;
    const hiddenByZoom = !!stateNow.focused;
    for (const [key, layer] of Object.entries(layers)) {
      if (!layer) continue;
      const active = !hiddenByZoom && String(key) === String(activeKey);
      layer.classList.toggle("active", active);
      layer.setAttribute("aria-hidden", active ? "false" : "true");
    }
  }

  function updateLocation(roomState) {
    if (!locationName) return;
    const stateNow = roomState || (window.Room && window.Room.getState());
    if (!stateNow) return;
    const key = stateNow.type === "ceiling" ? "ceiling" : stateNow.wall;
    const name = LOCATION_NAMES[key] || "The Room";
    if (locationName.textContent !== name) {
      locationName.textContent = name;
      const tag = $("#location-tag");
      if (tag) {
        tag.classList.remove("pulse");
        void tag.offsetWidth;
        tag.classList.add("pulse");
      }
    }
    if (stateNow.type === "wall" && !state.visitedWalls.includes(stateNow.wall)) {
      state.visitedWalls.push(stateNow.wall);
      saveState();
    }
  }

  /* ------------------------------------------------------------- hotspots */

  function makeHotspot(layer, config) {
    if (!layer) return null;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `hotspot ${config.className || ""}`;
    if (config.id) btn.id = config.id;
    btn.style.left = `${config.x}%`;
    btn.style.top = `${config.y}%`;
    btn.style.width = `${config.w}%`;
    btn.style.height = `${config.h}%`;
    btn.setAttribute("aria-label", config.label);
    btn.dataset.label = config.label;
    btn.innerHTML = `<span class="hotspot-label">${config.label}</span>${config.markup || ""}`;
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (modalOpen || endingOpen) return;
      sfx("click");
      config.onClick();
    });
    layer.appendChild(btn);
    return btn;
  }

  function runeMarkup() {
    return `<svg class="hotspot-rune" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4v24M8 10l8 6 8-6M8 22l8-6 8 6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  function buildWorkshop() {
    const layer = layers[1];
    if (!layer) return;

    // pinned project dossiers
    const board = document.createElement("div");
    board.className = "project-board";
    C.projects.forEach((project, i) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `project-card project-${i + 1}`;
      card.setAttribute("aria-label", `Open project dossier: ${project.name}`);
      card.innerHTML = `
        <span class="project-pin" aria-hidden="true"></span>
        <span class="project-status">${project.status === "building" ? "in progress" : "dossier"}</span>
        <strong class="project-name">${project.name}</strong>
        <span class="project-line">${project.subtitle}</span>
        <span class="project-stack">${project.stack.join(" · ")}</span>
      `;
      card.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (modalOpen || endingOpen) return;
        sfx("paper");
        openProject(project.id);
      });
      board.appendChild(card);
    });
    layer.appendChild(board);

    makeHotspot(layer, {
      id: "hs-frame",
      x: 5.7,
      y: 53.5,
      w: 13,
      h: 30.5,
      label: "A crooked picture frame",
      onClick: takeKey,
    });

    makeHotspot(layer, {
      id: "hs-radio",
      x: 74.8,
      y: 54.2,
      w: 12,
      h: 11,
      label: "A radio between stations",
      onClick: openRadio,
    });

    makeHotspot(layer, {
      id: "hs-poster",
      x: 72.6,
      y: 6.2,
      w: 15.4,
      h: 31.2,
      label: "The gate poster",
      onClick: openPoster,
    });

    makeHotspot(layer, {
      id: "hs-shelf",
      x: 74.5,
      y: 34.5,
      w: 16,
      h: 8.5,
      label: "Jars on a shelf",
      onClick: openShelf,
    });

    makeHotspot(layer, {
      id: "hs-crate",
      x: 84.5,
      y: 77.8,
      w: 12,
      h: 12.5,
      label: "A nailed crate",
      onClick: openCrate,
    });

    makeHotspot(layer, {
      id: "hs-resume",
      x: 49.2,
      y: 19.4,
      w: 13.6,
      h: 5.4,
      label: "A pinned résumé",
      onClick: () => {
        sfx("page");
        openJournal("about");
      },
    });

    makeHotspot(layer, {
      id: "hs-rune-workshop",
      x: 6.4,
      y: 9.2,
      w: 5.4,
      h: 10,
      label: "A mark in the wallpaper",
      className: "hotspot-secret hotspot-rune",
      onClick: () => collectRune("rune-workshop", "the workshop"),
    });
  }

  function buildStudy() {
    const layer = layers[3];
    if (!layer) return;

    const lampGlow = document.createElement("div");
    lampGlow.className = "lamp-glow";
    layer.appendChild(lampGlow);

    const clockSolved = document.createElement("div");
    clockSolved.id = "wall-clock-solved";
    clockSolved.className = "wall-clock-solved";
    clockSolved.setAttribute("aria-hidden", "true");
    clockSolved.innerHTML = `
      <svg viewBox="0 0 100 100">
        <circle cx="52.6" cy="55.8" r="41.8" fill="#d9caa6" stroke="#8d7a55" stroke-width="1" />
        <g stroke="#4a3d29" stroke-width="1.4" stroke-linecap="round">
          <path d="M52.6 20.6v6M52.6 91v-6M17.4 55.8h6M87.8 55.8h-6" />
        </g>
        <g stroke="#3a2f20" stroke-width="3" stroke-linecap="round">
          <line x1="52.6" y1="55.8" x2="52.6" y2="27" transform="rotate(97.5 52.6 55.8)" />
          <line x1="52.6" y1="55.8" x2="52.6" y2="20" transform="rotate(90 52.6 55.8)" />
        </g>
        <circle cx="52.6" cy="55.8" r="3.4" fill="#3a2f20" />
      </svg>
    `;
    layer.appendChild(clockSolved);

    makeHotspot(layer, {
      id: "hs-clock",
      x: 56.4,
      y: 13.2,
      w: 10.2,
      h: 18.2,
      label: "The stopped clock",
      onClick: openClock,
    });

    makeHotspot(layer, {
      id: "hs-mirror",
      x: 35.4,
      y: 7.8,
      w: 17,
      h: 33,
      label: "An old mirror",
      onClick: openMirror,
    });

    makeHotspot(layer, {
      id: "hs-safe",
      x: 69,
      y: 27.5,
      w: 10,
      h: 21.8,
      label: "A wall safe",
      onClick: openSafe,
    });

    makeHotspot(layer, {
      id: "hs-drawer",
      x: 40.4,
      y: 64.3,
      w: 14,
      h: 8,
      label: "A desk drawer",
      onClick: openDrawer,
    });

    makeHotspot(layer, {
      id: "hs-chest",
      x: 15.2,
      y: 71.5,
      w: 13.8,
      h: 15,
      label: "A small chest",
      onClick: openChest,
    });

    makeHotspot(layer, {
      id: "hs-typewriter",
      x: 37.2,
      y: 47.8,
      w: 13.8,
      h: 13.5,
      label: "A warm typewriter",
      onClick: openTypewriter,
    });

    makeHotspot(layer, {
      id: "hs-gramophone",
      x: 64.2,
      y: 45.8,
      w: 11,
      h: 15.5,
      label: "A gramophone",
      onClick: openGramophone,
    });

    makeHotspot(layer, {
      id: "hs-lamp",
      x: 29.6,
      y: 47.8,
      w: 5.6,
      h: 13.5,
      label: "An oil lamp",
      onClick: touchLamp,
    });

    makeHotspot(layer, {
      id: "hs-folder",
      x: 54,
      y: 55.6,
      w: 9.5,
      h: 5.8,
      label: "A folder of documents",
      onClick: () => {
        sfx("page");
        openJournal("archive");
      },
    });

    makeHotspot(layer, {
      id: "hs-moon",
      x: 14.2,
      y: 23.2,
      w: 4.4,
      h: 7,
      label: "The moon outside the window",
      onClick: lookAtMoon,
    });

    makeHotspot(layer, {
      id: "hs-switch",
      x: 79.2,
      y: 49.5,
      w: 2.4,
      h: 7,
      label: "A light switch",
      onClick: flickSwitch,
    });

    makeHotspot(layer, {
      id: "hs-books",
      x: 81.9,
      y: 16.4,
      w: 15,
      h: 42,
      label: "A loaded bookshelf",
      onClick: openBooks,
    });

    makeHotspot(layer, {
      id: "hs-rune-study",
      x: 47.4,
      y: 81.4,
      w: 4.6,
      h: 4.4,
      label: "A mark on the baseboard",
      className: "hotspot-secret hotspot-rune",
      onClick: () => collectRune("rune-study", "the study"),
    });
  }

  function buildGallerySecret() {
    const layer = layers[2];
    if (!layer) return;
    makeHotspot(layer, {
      id: "hs-rune-gallery",
      x: 91.5,
      y: 6.5,
      w: 5,
      h: 9,
      label: "A mark near the ceiling",
      className: "hotspot-secret hotspot-rune gallery-rune",
      markup: `<span class="hidden-rune">${runeMarkup()}</span>`,
      onClick: () => collectRune("rune-gallery", "the gallery"),
    });
  }

  function buildCeiling() {
    const layer = layers.ceiling;
    if (!layer) return;

    const fanVisual = document.createElement("div");
    fanVisual.id = "ceiling-fan-visual";
    fanVisual.className = "ceiling-fan-visual";
    fanVisual.setAttribute("aria-hidden", "true");
    fanVisual.innerHTML = `
      <svg viewBox="0 0 220 220">
        <defs>
          <linearGradient id="fanBlade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#735032"/>
            <stop offset="1" stop-color="#312013"/>
          </linearGradient>
          <radialGradient id="fanHub" cx=".38" cy=".32" r=".72">
            <stop offset="0" stop-color="#4d3a27"/>
            <stop offset=".55" stop-color="#241a12"/>
            <stop offset="1" stop-color="#0d0906"/>
          </radialGradient>
        </defs>
        <g class="fan-blades">
          <g id="fan-blade">
            <path d="M108 104 C94 98 82 86 76 68 C70 48 75 26 87 16 C99 7 113 17 115 36 C117 59 114 84 108 104Z" fill="url(#fanBlade)" stroke="#1a110a" stroke-width="2.2"/>
            <path d="M102 96 C92 82 86 62 91 42" fill="none" stroke="#a27b50" stroke-width="1.2" opacity=".4"/>
          </g>
          <use href="#fan-blade" transform="rotate(120 110 110)"/>
          <use href="#fan-blade" transform="rotate(240 110 110)"/>
        </g>
        <circle cx="110" cy="110" r="40" fill="url(#fanHub)" stroke="#0b0806" stroke-width="3"/>
        <circle cx="110" cy="110" r="32" fill="none" stroke="#8a6d48" stroke-width="1.4" opacity=".4"/>
        <circle cx="110" cy="110" r="7" fill="#0a0705" stroke="#6e5738" stroke-width="1.2"/>
        <path d="M110 154v18" stroke="#1a130d" stroke-width="3"/>
        <circle cx="110" cy="176" r="5" fill="#8a6d48"/>
      </svg>
    `;
    layer.appendChild(fanVisual);

    makeHotspot(layer, {
      id: "hs-fan",
      x: 43.5,
      y: 40,
      w: 13,
      h: 21,
      label: "The ceiling fan",
      onClick: pullFan,
    });

    const eye = document.createElement("button");
    eye.type = "button";
    eye.id = "fan-eye";
    eye.className = "fan-eye";
    eye.setAttribute("aria-label", "An eye behind the fan");
    eye.innerHTML = `<span class="fan-eye-iris"><span></span></span><span class="hotspot-label">Something is looking back</span>`;
    eye.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (modalOpen || endingOpen) return;
      sfx("shard");
      collectRune("rune-ceiling", "the ceiling");
      grantMemory("fan");
      eye.classList.add("found");
      eye.setAttribute("aria-label", "The eye is open");
      setTimeout(() => eye.classList.remove("found"), 2800);
      hint("The eye closes. The ceiling looks ordinary again.");
    });
    layer.appendChild(eye);
  }

  /* --------------------------------------------------------------- actions */

  function takeKey() {
    if (hasItem("brass-key") || state.solved.frame) {
      hint("The frame hides nothing else. The wallpaper is just wallpaper.");
      return;
    }
    state.solved.frame = true;
    saveState();
    addItem("brass-key");
    grantMemory("brass-key");
    unlockClue("clock");
    sfx("key");
    const frame = $("#hs-frame");
    if (frame) frame.classList.add("found");
    hint(
      "Behind the crooked frame: a small brass key. A note falls out: “the clock stopped at a quarter past three.”",
    );
  }

  function openProject(id) {
    const project = C.projects.find((p) => p.id === id);
    if (!project) return;
    if (!state.viewedProjects.includes(id)) {
      state.viewedProjects.push(id);
      saveState();
      if (state.viewedProjects.length >= C.projects.length && !state.memories.includes("builder")) {
        grantMemory("builder");
        unlockClue("projects");
        setTimeout(() => hint("Six dossiers. The corkboard looks lighter now."), 700);
      }
    }
    const index = C.projects.indexOf(project) + 1;
    openModal({
      label: `${project.name} dossier`,
      className: "dossier-modal",
      html: `
        <p class="modal-kicker">Dossier · ${String(index).padStart(2, "0")} · ${
          project.status === "building" ? "still being written" : "archived and alive"
        }</p>
        <h2 class="modal-title">${project.name}</h2>
        <p class="modal-subtitle">${project.subtitle}</p>
        <p class="modal-text">${project.description}</p>
        <ul class="modal-list">${project.highlights.map((h) => `<li>${h}</li>`).join("")}</ul>
        <div class="tag-row">${project.stack.map((s) => `<span class="tag">${s}</span>`).join("")}</div>
        <blockquote class="modal-whisper">“${project.whisper}”</blockquote>
        <div class="modal-actions">
          <a class="btn" href="${C.profile.links[0].url}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
          <button class="btn ghost" type="button" data-close>Back to the wall</button>
        </div>
      `,
    });
  }

  function openRadio() {
    if (!state.solved.radio) {
      state.solved.radio = true;
      saveState();
      unlockClue("radio");
      grantMemory("radio");
      sfx("glitch");
      setTimeout(() => sfx("whisper"), 250);
    } else {
      sfx("whisper");
    }
    openModal({
      label: "Radio transcript",
      className: "radio-modal",
      html: `
        <p class="modal-kicker">Frequency 41.21 · between stations</p>
        <h2 class="modal-title">The Radio</h2>
        <div class="radio-visual" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
        <p class="modal-text transcript">“Four walls. Two shards. One memory. The rest is wallpaper.”</p>
        <p class="modal-text transcript">“The gate has a number. The number is pinned.”</p>
        <p class="modal-hint">A clue has been added to your journal.</p>
        <div class="modal-actions"><button class="btn ghost" type="button" data-close>Turn the dial</button></div>
      `,
    });
  }

  function openPoster() {
    unlockClue("safe");
    openModal({
      label: "The gate poster",
      className: "poster-modal",
      html: `
        <p class="modal-kicker">Pinned to the workshop wall</p>
        <h2 class="modal-title">A Gate Needs a Number</h2>
        <div class="poster-art" aria-hidden="true">
          <svg viewBox="0 0 120 120"><path d="M60 12l44 26v48L60 112 16 86V38z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 38l44 26 44-26M60 64v48" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>
        </div>
        <p class="modal-text">The poster shows a cube with a door cut into one face. Under it, in pencil:</p>
        <p class="modal-quote">“The gate opened at 4121.”</p>
        <p class="modal-text">Four digits. A wall safe in the study. The archive likes its rooms locked.</p>
        <p class="modal-hint">A clue has been added to your journal.</p>
        <div class="modal-actions"><button class="btn ghost" type="button" data-close>Step back</button></div>
      `,
    });
  }

  function openShelf() {
    let first = false;
    if (!hasItem("matchbox") && !state.solved.shelf) {
      state.solved.shelf = true;
      saveState();
      addItem("matchbox");
      first = true;
    }
    openModal({
      label: "The shelf of specimens",
      className: "shelf-modal",
      html: `
        <p class="modal-kicker">Specimens · languages · dead things</p>
        <h2 class="modal-title">Things in Jars</h2>
        <p class="modal-text">A row of dusty jars. Each label is a language: <strong>Rust</strong>, <strong>C++</strong>, <strong>Go</strong>, <strong>Python</strong>, <strong>TypeScript</strong>. One jar holds a moth that is still moving.</p>
        <p class="modal-text">Beside the jars: a dented box of matches. One match left.</p>
        ${first ? '<p class="modal-hint">Matchbox added to your pockets. It might wake the lamp.</p>' : '<p class="modal-hint">The box is empty now.</p>'}
        <div class="modal-actions"><button class="btn ghost" type="button" data-close>Leave the jars</button></div>
      `,
    });
  }

  function openCrate() {
    openModal({
      label: "A nailed crate",
      className: "crate-modal",
      html: `
        <p class="modal-kicker">Stencil on the side</p>
        <h2 class="modal-title">TO THE NEXT ROOM</h2>
        <p class="modal-text">The crate is nailed shut, but its top is a little loose. Stencilled letters point toward the wall behind you.</p>
        <p class="modal-text">You can hear a faint piano through the wood.</p>
        <div class="modal-actions">
          <button class="btn" type="button" id="crate-gallery">Turn to the gallery</button>
          <button class="btn ghost" type="button" data-close>Not yet</button>
        </div>
      `,
      onMount(card) {
        const btn = $("#crate-gallery", card);
        if (btn) {
          btn.addEventListener("click", () => {
            closeModal();
            if (window.Room) window.Room.goToWall(2);
          });
        }
      },
    });
  }

  function openDrawer() {
    if (state.solved.drawer) {
      openModal({
        label: "The empty drawer",
        className: "note-modal",
        html: `
          <p class="modal-kicker">Cedar and dust</p>
          <h2 class="modal-title">An Empty Drawer</h2>
          <p class="modal-text">The drawer is empty except for a smell of cedar and a small square imprint in the dust. Something was kept here for a long time.</p>
          <div class="modal-actions"><button class="btn ghost" type="button" data-close>Close the drawer</button></div>
        `,
      });
      return;
    }
    if (!hasItem("brass-key")) {
      sfx("error");
      hint("It is locked. A small brass keyhole, worn at the edges.");
      return;
    }
    removeItem("brass-key");
    state.solved.drawer = true;
    saveState();
    addItem("shard-one");
    grantMemory("drawer");
    sfx("lock");
    openModal({
      label: "The opened drawer",
      className: "note-modal",
      html: `
        <p class="modal-kicker">The key turns · the drawer opens</p>
        <h2 class="modal-title">The First Shard</h2>
        <p class="modal-text">Inside, wrapped in a handkerchief: a piece of something that should not be in a desk drawer.</p>
        <div class="shard-art" aria-hidden="true"><svg viewBox="0 0 80 80"><path d="M40 8l24 22-12 42H28L16 30z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 30l24 10 24-10M40 40v32" fill="none" stroke="currentColor" stroke-width="1.2" opacity=".6"/></svg></div>
        <p class="modal-text">Under it, a note in your own handwriting: <em>“one of two. the other is behind a number.”</em></p>
        <p class="modal-hint">Cube shard I added to your pockets.</p>
        <div class="modal-actions"><button class="btn ghost" type="button" data-close>Close the drawer</button></div>
      `,
    });
    refreshHotspotStates();
  }

  function openClock() {
    if (state.solved.clock) {
      sfx("tick");
      hint("The clock is stopped at 03:15. It is very quiet.");
      return;
    }
    clockTime = { h: 10, m: 10 };
    openModal({
      label: "Set the clock",
      className: "clock-modal",
      html: `
        <p class="modal-kicker">The study clock</p>
        <h2 class="modal-title">A Quarter Past</h2>
        <p class="modal-text">The hands are loose. A note from behind the frame said the clock stopped at a quarter past three.</p>
        <div class="clock-wrap">
          <div class="clock-face" aria-hidden="true" id="clock-face">
            <span class="clock-tick t12"></span><span class="clock-tick t3"></span><span class="clock-tick t6"></span><span class="clock-tick t9"></span>
            <span class="clock-num n12">XII</span><span class="clock-num n3">III</span><span class="clock-num n6">VI</span><span class="clock-num n9">IX</span>
            <span class="clock-hand clock-hour" id="clock-hour"></span>
            <span class="clock-hand clock-minute" id="clock-minute"></span>
            <span class="clock-pin"></span>
          </div>
          <div class="clock-readout" id="clock-readout" aria-live="polite">10:10</div>
          <div class="clock-controls">
            <button type="button" class="clock-btn" data-clock="hour" data-delta="-1" aria-label="Move hour hand back">hour −</button>
            <button type="button" class="clock-btn" data-clock="hour" data-delta="1" aria-label="Move hour hand forward">hour +</button>
            <button type="button" class="clock-btn" data-clock="minute" data-delta="-5" aria-label="Move minute hand back five minutes">min −</button>
            <button type="button" class="clock-btn" data-clock="minute" data-delta="5" aria-label="Move minute hand forward five minutes">min +</button>
          </div>
          <button type="button" class="btn" id="clock-set">Set the hands</button>
          <p class="puzzle-hint" id="clock-msg">The study is holding its breath.</p>
        </div>
      `,
      onMount(card) {
        const hourEl = $("#clock-hour", card);
        const minuteEl = $("#clock-minute", card);
        const readout = $("#clock-readout", card);
        const msg = $("#clock-msg", card);
        const face = $("#clock-face", card);
        const update = () => {
          const hourAngle = (clockTime.h % 12) * 30 + clockTime.m * 0.5;
          const minuteAngle = clockTime.m * 6;
          if (hourEl) hourEl.style.transform = `rotate(${hourAngle}deg)`;
          if (minuteEl) minuteEl.style.transform = `rotate(${minuteAngle}deg)`;
          if (readout) {
            readout.textContent = `${String(clockTime.h).padStart(2, "0")}:${String(
              clockTime.m,
            ).padStart(2, "0")}`;
          }
        };
        update();
        $$(".clock-btn", card).forEach((btn) => {
          btn.addEventListener("click", () => {
            sfx("tick");
            const hand = btn.dataset.clock;
            const delta = Number(btn.dataset.delta);
            if (hand === "hour") clockTime.h = (clockTime.h + delta + 12) % 12 || 12;
            else clockTime.m = (clockTime.m + delta + 60) % 60;
            update();
          });
        });
        const setBtn = $("#clock-set", card);
        if (setBtn) {
          setBtn.addEventListener("click", () => {
            if (clockTime.h === 3 && clockTime.m === 15) {
              state.solved.clock = true;
              saveState();
              grantMemory("timekeeper");
              unlockClue("clock");
              sfx("chime");
              closeModal();
              const mirror = $("#hs-mirror");
              if (mirror) mirror.classList.add("ready");
              hint("The clock agrees. Behind you, the mirror clears its throat.");
            } else if (clockTime.h === 11 && clockTime.m === 45) {
              sfx("whisper");
              msg.textContent = "The room tilts. Somewhere, a door closes backwards.";
              if (face) face.classList.add("wrong");
              setTimeout(() => face && face.classList.remove("wrong"), 500);
            } else {
              sfx("error");
              msg.textContent = "The clock refuses. A quarter past three, not a minute earlier.";
              if (face) face.classList.add("wrong");
              setTimeout(() => face && face.classList.remove("wrong"), 500);
            }
          });
        }
      },
    });
  }

  function openMirror() {
    if (!state.solved.clock) {
      openModal({
        label: "The old mirror",
        className: "mirror-modal",
        html: `
          <p class="modal-kicker">The glass is cold</p>
          <h2 class="modal-title">Your Reflection Is Late</h2>
          <p class="modal-text">For half a second, the person in the mirror is still doing what you did a moment ago. Then they catch up.</p>
          <p class="modal-text">They are holding something you are not holding. You cannot see what it is.</p>
          <p class="modal-hint">The clock on the wall has stopped. Time might be the key.</p>
          <div class="modal-actions"><button class="btn ghost" type="button" data-close>Step away</button></div>
        `,
      });
      return;
    }
    if (!state.solved.mirror) {
      state.solved.mirror = true;
      saveState();
      addItem("rune-stone");
      grantMemory("mirror");
      unlockClue("mirror");
      sfx("shard");
      const hs = $("#hs-mirror");
      if (hs) hs.classList.add("found");
    }
    openModal({
      label: "The mirror message",
      className: "mirror-modal",
      html: `
        <p class="modal-kicker">The glass clears</p>
        <h2 class="modal-title">The Other Side</h2>
        <div class="mirror-words" aria-label="What is remembered cannot be lost">
          <span>WHAT IS REMEMBERED</span>
          <span>CANNOT BE LOST</span>
        </div>
        <p class="modal-text">The words are written backwards on your side of the glass. When you touch the mirror, a flat black stone falls into your palm.</p>
        <div class="rune-art" aria-hidden="true"><svg viewBox="0 0 64 64"><path d="M32 8v48M16 20l16 12 16-12M16 44l16-12 16 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <p class="modal-hint">Rune stone added to your pockets. The mirror is only glass again.</p>
        <div class="modal-actions"><button class="btn ghost" type="button" data-close>Look away</button></div>
      `,
    });
  }

  function openSafe() {
    if (state.solved.safe) {
      openModal({
        label: "The open safe",
        className: "safe-modal",
        html: `
          <p class="modal-kicker">4 digits · 4121</p>
          <h2 class="modal-title">The Safe Hangs Open</h2>
          <p class="modal-text">The inside is lined with green felt. A small square of dust marks where the second shard was kept.</p>
          <p class="modal-hint">The number came from a pinned poster: 4121.</p>
          <div class="modal-actions"><button class="btn ghost" type="button" data-close>Close the door</button></div>
        `,
      });
      return;
    }
    keypadCode = "";
    keypadFails = 0;
    openModal({
      label: "The wall safe keypad",
      className: "keypad-modal",
      html: `
        <p class="modal-kicker">Wall safe · four digits</p>
        <h2 class="modal-title">A Number, Pinned</h2>
        <div class="keypad-display" id="keypad-display" aria-live="polite">····</div>
        <div class="keypad-grid" id="keypad-grid">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9]
            .map(
              (n) =>
                `<button type="button" class="keypad-key" data-key="${n}" aria-label="${n}">${n}</button>`,
            )
            .join("")}
          <button type="button" class="keypad-key keypad-clear" data-key="clear" aria-label="Clear">C</button>
          <button type="button" class="keypad-key" data-key="0" aria-label="0">0</button>
          <button type="button" class="keypad-key keypad-enter" data-key="enter" aria-label="Enter">↵</button>
        </div>
        <p class="puzzle-hint" id="keypad-msg">The gate had a number. Four digits.</p>
      `,
      onMount(card) {
        const display = $("#keypad-display", card);
        const msg = $("#keypad-msg", card);
        const render = () => {
          if (display) {
            display.textContent = keypadCode.padEnd(4, "·") || "····";
          }
        };
        const press = (key) => {
          if (key === "clear") {
            keypadCode = "";
            sfx("tick");
            render();
            return;
          }
          if (key === "enter") {
            if (keypadCode.length < 4) {
              sfx("error");
              if (msg) msg.textContent = "The safe wants four digits.";
              return;
            }
            if (keypadCode === "4121") {
              state.solved.safe = true;
              saveState();
              addItem("shard-two");
              grantMemory("safe");
              unlockClue("safe");
              sfx("lock");
              closeModal();
              hint("The safe opens. The second shard is warm from the wall.");
              refreshHotspotStates();
            } else {
              keypadFails++;
              sfx("error");
              keypadCode = "";
              render();
              card.classList.add("shake");
              setTimeout(() => card.classList.remove("shake"), 450);
              if (msg) {
                msg.textContent =
                  keypadFails >= 3
                    ? "Something is pinned in the workshop. A gate. A number."
                    : "The handle does not move.";
              }
            }
            return;
          }
          if (keypadCode.length < 4) {
            keypadCode += key;
            sfx("tick");
            render();
          }
        };
        $$(".keypad-key", card).forEach((btn) => {
          btn.addEventListener("click", () => press(btn.dataset.key));
        });
        card.addEventListener("keydown", (ev) => {
          if (/^[0-9]$/.test(ev.key)) {
            ev.preventDefault();
            press(ev.key);
          } else if (ev.key === "Backspace") {
            ev.preventDefault();
            keypadCode = keypadCode.slice(0, -1);
            render();
          } else if (ev.key === "Enter") {
            ev.preventDefault();
            press("enter");
          }
        });
        card.setAttribute("tabindex", "-1");
        card.focus({ preventScroll: true });
      },
    });
  }

  function openTypewriter() {
    const first = !state.solved.typewriter;
    if (first) {
      state.solved.typewriter = true;
      saveState();
      addItem("old-photo");
      grantMemory("typewriter");
      unlockClue("typewriter");
      sfx("paper");
    }
    const sentenceDone = state.memories.includes("sentence");
    openModal({
      label: "The unfinished letter",
      className: "letter-modal",
      html: `
        <p class="modal-kicker">Still warm · the keys are depressed</p>
        <div class="letter-paper">
          <p class="letter-date">the study, some night</p>
          <p class="letter-line">There is no point of being afraid of something.</p>
          <p class="letter-line">You either can solve it or</p>
          <p class="letter-line letter-blank ${sentenceDone ? "filled" : ""}">${
            sentenceDone ? "can't." : "___________________________"
          }</p>
          <p class="letter-sign">P.</p>
        </div>
        <p class="modal-text">A photograph has fallen out of the roller. It shows this room, taken from slightly behind you. There is one more chair in the picture.</p>
        <p class="modal-hint">${
          sentenceDone
            ? "The sentence is finished. The keys are quiet now."
            : first
              ? "Old photograph added to your pockets. The blank line is still waiting."
              : "The photograph is back in your pocket. The blank line is still waiting."
        }</p>
        <div class="modal-actions"><button class="btn ghost" type="button" data-close>Leave the page</button></div>
      `,
      onMount(card) {
        let buffer = "";
        card.addEventListener("keydown", (ev) => {
          if (ev.key.length !== 1 || !/[a-zA-Z']/.test(ev.key)) return;
          if (!/[a-zA-Z]/.test(ev.key)) return;
          buffer = (buffer + ev.key.toLowerCase()).slice(-24);
          if (!buffer.endsWith("cant")) return;
          buffer = "";
          const blank = $(".letter-blank", card);
          const hintLine = $(".modal-hint", card);
          if (blank) {
            blank.textContent = "can't.";
            blank.classList.add("filled");
          }
          if (hintLine) hintLine.textContent = "The sentence is finished. The keys are quiet now.";
          if (!state.memories.includes("sentence")) {
            grantMemory("sentence");
            unlockClue("last-word");
            sfx("paper");
          }
        });
      },
    });
  }

  function openGramophone() {
    const first = !state.solved.gramophone;
    if (first) {
      state.solved.gramophone = true;
      saveState();
      unlockClue("gramophone");
      grantMemory("gramophone");
    }
    sfx("gramophone");
    openModal({
      label: "The gramophone",
      className: "music-modal",
      html: `
        <p class="modal-kicker">78 rpm · one record · no sleeve</p>
        <h2 class="modal-title">A Melody With a Missing Note</h2>
        <div class="record-wrap" aria-hidden="true">
          <div class="record"><span class="record-label">A SHINY CUBE</span></div>
          <div class="needle"></div>
        </div>
        <p class="modal-text">The record plays: <strong>A, C, E, D</strong>. Then the needle runs past the last groove and keeps going for a while.</p>
        <p class="modal-text">You can faintly hear a fifth note in the static, but it never arrives.</p>
        <p class="modal-hint">A clue has been added to your journal. The gramophone is still spinning.</p>
        <div class="modal-actions">
          <button class="btn" type="button" id="replay-record">Play it again</button>
          <button class="btn ghost" type="button" data-close>Lift the needle</button>
        </div>
      `,
      onMount(card) {
        const replay = $("#replay-record", card);
        if (replay) replay.addEventListener("click", () => sfx("gramophone"));
      },
    });
  }

  function touchLamp() {
    if (document.body.classList.contains("lamp-lit")) {
      document.body.classList.remove("lamp-lit");
      sfx("click");
      hint("The lamp goes dark. The study leans in.");
      return;
    }
    if (state.solved.lamp) {
      document.body.classList.add("lamp-lit");
      sfx("click");
      hint("The wick catches again. The study is warm.");
      return;
    }
    if (!hasItem("matchbox")) {
      sfx("error");
      hint("A cold oil lamp. It needs a flame. Something on the workshop shelf might help.");
      return;
    }
    removeItem("matchbox");
    state.solved.lamp = true;
    saveState();
    document.body.classList.add("lamp-lit");
    sfx("match");
    hint("The match catches. The study becomes a warmer room.");
  }

  function lookAtMoon() {
    state.moonLooks = (state.moonLooks || 0) + 1;
    saveState();
    sfx("tick");
    if (state.moonLooks >= 7 && !state.solved.moon) {
      state.solved.moon = true;
      saveState();
      grantMemory("moon");
      unlockClue("moon");
      sfx("whisper");
      roomView.classList.add("room-shift");
      setTimeout(() => roomView.classList.remove("room-shift"), 1600);
      hint("Seven looks. The moon closes its eye. The wallpaper moves somewhere behind you.");
    } else if (state.moonLooks >= 7) {
      hint("The moon is only a moon now.");
    } else if (state.moonLooks % 2 === 1) {
      hint("The moon is very bright tonight. It seems to be waiting.");
    }
  }

  function flickSwitch() {
    state.switchClicks = (state.switchClicks || 0) + 1;
    saveState();
    sfx("click");
    roomView.classList.add("flicker");
    setTimeout(() => roomView.classList.remove("flicker"), 420);
    if (state.switchClicks === 5) {
      sfx("whisper");
      const shadow = document.createElement("div");
      shadow.className = "window-figure";
      shadow.setAttribute("aria-hidden", "true");
      const layer = layers[3];
      if (layer) {
        layer.appendChild(shadow);
        setTimeout(() => shadow.remove(), 2400);
      }
      hint("For a moment, someone stood at the window.");
    } else if (state.switchClicks > 5) {
      hint("The switch is warm. The lights have made up their mind.");
    } else {
      hint("The lights flicker. The room pretends nothing happened.");
    }
  }

  function openBooks() {
    openModal({
      label: "The bookshelf",
      className: "books-modal",
      html: `
        <p class="modal-kicker">Spines · labels · annotated margins</p>
        <h2 class="modal-title">The Bookshelf</h2>
        <p class="modal-text">None of the books have titles on the outside. Open one and a skill falls out.</p>
        <div class="books-grid">
          ${C.skills
            .map(
              (group) => `
                <section class="book-group">
                  <h3>${group.group}</h3>
                  <p>${group.items.join(" · ")}</p>
                </section>`,
            )
            .join("")}
        </div>
        <p class="modal-whisper">In the hollowed-out atlas: “the room is the résumé.”</p>
        <div class="modal-actions"><button class="btn ghost" type="button" data-close>Slide the shelf shut</button></div>
      `,
    });
  }

  function openChest() {
    const shards = ["shard-one", "shard-two"].filter(hasItem);
    if (state.solved.chest) {
      openModal({
        label: "The assembled cube",
        className: "cube-modal",
        html: `
          <p class="modal-kicker">The chest is open</p>
          <h2 class="modal-title">The Cube</h2>
          <div class="cube-art" aria-hidden="true"><svg viewBox="0 0 120 120"><path d="M60 12l44 26v48L60 112 16 86V38z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 38l44 26 44-26M60 64v48" fill="none" stroke="currentColor" stroke-width="1.2"/></svg></div>
          <p class="modal-text">The cube sits in the chest, humming at a frequency just below hearing. Its faces are warm. It is still remembering.</p>
          <div class="modal-actions">
            <button class="btn" type="button" id="replay-ending">Remember again</button>
            <button class="btn ghost" type="button" data-close>Leave it be</button>
          </div>
        `,
        onMount(card) {
          const replay = $("#replay-ending", card);
          if (replay) {
            replay.addEventListener("click", () => {
              closeModal();
              setTimeout(startEnding, 250);
            });
          }
        },
      });
      return;
    }
    if (shards.length < 2) {
      sfx("error");
      openModal({
        label: "The chest",
        className: "cube-modal",
        html: `
          <p class="modal-kicker">A cube-shaped recess</p>
          <h2 class="modal-title">The Chest Is Not Ready</h2>
          <div class="cube-art incomplete" aria-hidden="true"><svg viewBox="0 0 120 120"><path d="M60 12l44 26v48L60 112 16 86V38z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="4 6"/><path d="M16 38l44 26 44-26M60 64v48" fill="none" stroke="currentColor" stroke-width="1" opacity=".5"/></svg></div>
          <p class="modal-text">Two shards fit into the recess. You have ${shards.length} of 2.</p>
          <p class="modal-hint">${shards.length === 0 ? "The desk drawer and the wall safe are both locked." : "One shard still missing. The wall safe has not been opened."}</p>
          <div class="modal-actions"><button class="btn ghost" type="button" data-close>Step back</button></div>
        `,
      });
      return;
    }
    openModal({
      label: "Assemble the cube",
      className: "cube-modal",
      html: `
        <p class="modal-kicker">Two shards · one shape</p>
        <h2 class="modal-title">Complete the Cube</h2>
        <div class="shard-pair" aria-hidden="true">
          <svg viewBox="0 0 80 80" class="shard-left"><path d="M40 8l24 22-12 42H28L16 30z" fill="none" stroke="currentColor" stroke-width="2"/></svg>
          <svg viewBox="0 0 80 80" class="shard-right"><path d="M40 8l24 22-12 42H28L16 30z" fill="none" stroke="currentColor" stroke-width="2"/></svg>
        </div>
        <p class="modal-text">The two fragments pull toward each other. The chest hums. Something in the room is about to be remembered.</p>
        <div class="modal-actions">
          <button class="btn" type="button" id="assemble-cube">Place the pieces</button>
          <button class="btn ghost" type="button" data-close>Not yet</button>
        </div>
      `,
      onMount(card) {
        const btn = $("#assemble-cube", card);
        if (btn) {
          btn.addEventListener("click", () => {
            state.solved.chest = true;
            state.solved.cube = true;
            saveState();
            removeItem("shard-one");
            removeItem("shard-two");
            addItem("cube");
            grantMemory("cube");
            sfx("assemble");
            closeModal();
            refreshHotspotStates();
            hint("The shards join. The room goes quiet in a way it has not been quiet before.");
            setTimeout(startEnding, reduced ? 300 : 1400);
          });
        }
      },
    });
  }

  /* ---------------------------------------------------------------- runes */

  const RUNE_IDS = ["rune-workshop", "rune-gallery", "rune-study", "rune-ceiling"];

  function collectRune(id, where) {
    if (state.solved[id]) {
      hint("The mark is already in your journal.");
      return;
    }
    state.solved[id] = true;
    saveState();
    sfx("shard");
    const count = RUNE_IDS.filter((r) => state.solved[r]).length;
    const hs = document.getElementById(`hs-${id}`);
    if (hs) hs.classList.add("found");
    if (count >= 4) {
      grantMemory("runes");
      unlockClue("runes");
      sfx("whisper");
      roomView.classList.add("walls-listen");
      setTimeout(() => roomView.classList.remove("walls-listen"), 2600);
      hint("THE WALLS ARE LISTENING. All four marks found.", 6200);
    } else {
      hint(`A rune wakes in ${where}. ${count} of 4 marks found.`);
    }
  }

  function pullFan() {
    state.fanClicks = (state.fanClicks || 0) + 1;
    saveState();
    sfx("click");
    if (state.fanClicks === 1) {
      hint("The pull chain clicks. The fan keeps turning.");
    } else if (state.fanClicks === 2) {
      hint("Another click. The blades slow, as if listening.");
    } else {
      hint("The fan stops. Behind it, something blinks.");
      const eye = $("#fan-eye");
      if (eye) eye.classList.add("visible");
      const fan = $("#hs-fan");
      if (fan) fan.classList.add("found");
      const fanVisual = $("#ceiling-fan-visual");
      if (fanVisual) fanVisual.classList.add("stopped");
    }
  }

  /* ------------------------------------------------------------- shortcuts */

  function openItem(id) {
    const item = C.items[id];
    if (!item) return;
    const usedHint =
      id === "brass-key"
        ? "Something in the study has a keyhole."
        : id === "shard-one" || id === "shard-two"
          ? "The chest in the study has a cube-shaped recess."
          : id === "rune-stone"
            ? "It seems to be facing the chest."
            : id === "matchbox"
              ? "The oil lamp on the desk is cold."
              : id === "old-photo"
                ? "There is one more chair in the photograph."
                : id === "cube"
                  ? "It has already remembered you."
                  : "";
    openModal({
      label: `Inspect ${item.name}`,
      className: "item-modal",
      html: `
        <p class="modal-kicker">In your pockets</p>
        <div class="item-hero">${item.icon || ""}</div>
        <h2 class="modal-title">${item.name}</h2>
        <p class="modal-text">${item.description}</p>
        <p class="modal-whisper">${item.lore}</p>
        ${usedHint ? `<p class="modal-hint">${usedHint}</p>` : ""}
        <div class="modal-actions"><button class="btn ghost" type="button" data-close>Put it away</button></div>
      `,
    });
  }

  /* ---------------------------------------------------------------- journal */

  function markArchiveRead(id) {
    if (!id || state.viewedArchive.includes(id)) return;
    state.viewedArchive.push(id);
    saveState();
    if (state.viewedArchive.length >= C.archive.length && !state.memories.includes("archivist")) {
      grantMemory("archivist");
      unlockClue("archivist");
    }
  }

  function openJournal(tab = "clues") {
    sfx("page");
    openModal({
      label: "The archive journal",
      className: "journal-modal",
      wide: true,
      html: `
        <div class="journal-head">
          <div>
            <p class="modal-kicker">Property of the room</p>
            <h2 class="modal-title">The Archive</h2>
            <p class="journal-sub">${state.memories.length} of ${C.memories.length} memories · ${state.clues.length} of ${Object.keys(C.clues).length} clues</p>
          </div>
          <div class="journal-cube" aria-hidden="true">
            <svg viewBox="0 0 64 64"><path d="M32 6l24 14v26L32 60 8 46V20z" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M8 20l24 14 24-14M32 34v26" fill="none" stroke="currentColor" stroke-width="1"/></svg>
          </div>
        </div>
        <nav class="journal-tabs" role="tablist" aria-label="Journal sections">
          ${[
            ["clues", "Clues"],
            ["memories", "Memories"],
            ["archive", "Archive"],
            ["about", "About"],
          ]
            .map(
              ([id, label]) =>
                `<button type="button" role="tab" class="journal-tab ${
                  tab === id ? "active" : ""
                }" data-journal-tab="${id}" aria-selected="${tab === id}">${label}</button>`,
            )
            .join("")}
        </nav>
        <div class="journal-content" id="journal-content"></div>
        <div class="journal-foot">
          <span>progress is kept in this browser</span>
          <button type="button" class="link-btn" id="journal-reset">burn the archive</button>
        </div>
      `,
      onMount(card) {
        const content = $("#journal-content", card);
        const render = (which) => {
          if (!content) return;
          content.innerHTML = journalTabHTML(which);
          content.scrollTop = 0;
          $$(".journal-tab", card).forEach((btn) => {
            const active = btn.dataset.journalTab === which;
            btn.classList.toggle("active", active);
            btn.setAttribute("aria-selected", String(active));
          });
          $$("[data-project-open]", content).forEach((btn) => {
            btn.addEventListener("click", () => {
              const id = btn.dataset.projectOpen;
              closeModal();
              setTimeout(() => openProject(id), 220);
            });
          });
          $$("[data-archive-read]", content).forEach((btn) => {
            btn.addEventListener("click", () => {
              const cardEl = btn.closest(".archive-card");
              if (!cardEl) return;
              const detail = $(".archive-detail", cardEl);
              if (!detail) return;
              const opening = detail.hidden;
              detail.hidden = !opening;
              cardEl.classList.toggle("open", opening);
              btn.textContent = opening ? "close the file ↑" : "read the back →";
              btn.setAttribute("aria-expanded", String(opening));
              if (!opening) return;
              sfx("paper");
              markArchiveRead(btn.dataset.archiveRead);
              const countEl = content.querySelector(".archive-read-count");
              if (countEl) countEl.textContent = String(state.viewedArchive.length);
              const complete = content.querySelector(".archive-complete");
              if (complete && state.memories.includes("archivist")) complete.hidden = false;
              const sub = $(".journal-sub", card);
              if (sub) {
                sub.textContent = `${state.memories.length} of ${C.memories.length} memories · ${state.clues.length} of ${Object.keys(C.clues).length} clues`;
              }
            });
          });
        };
        $$(".journal-tab", card).forEach((btn) => {
          btn.addEventListener("click", () => {
            sfx("page");
            render(btn.dataset.journalTab);
          });
        });
        const reset = $("#journal-reset", card);
        if (reset) {
          reset.addEventListener("click", () => {
            if (window.confirm("Burn the archive? All memories, clues and objects will be lost.")) {
              try {
                localStorage.removeItem(SAVE_KEY);
              } catch {
                /* no-op */
              }
              location.reload();
            }
          });
        }
        render(tab);
      },
    });
  }

  function journalTabHTML(which) {
    if (which === "memories") {
      return `
        <div class="memory-progress">
          <span style="width:${(state.memories.length / C.memories.length) * 100}%"></span>
        </div>
        <div class="memory-grid">
          ${C.memories
            .map((m) => {
              const found = state.memories.includes(m.id);
              return `<article class="memory-card ${found ? "found" : "locked"} ${
                m.secret ? "secret" : ""
              }">
                <div class="memory-mark" aria-hidden="true">${found ? "✦" : "?"}</div>
                <h3>${found ? m.title : m.secret ? "A folded secret" : "Unfound memory"}</h3>
                <p>${found ? m.text : "Look closer. The room is not finished with you."}</p>
              </article>`;
            })
            .join("")}
        </div>
      `;
    }
    if (which === "archive") {
      return `
        <p class="journal-note archive-read-line">Files opened: <span class="archive-read-count">${state.viewedArchive.length}</span> of ${C.archive.length}</p>
        <div class="archive-grid">
          ${C.archive
            .map(
              (a) => `
              <article class="archive-card ${a.secret ? "archive-secret" : ""}">
                <p class="archive-year">${a.year}</p>
                <h3>${a.title}</h3>
                <p class="archive-issuer">${a.issuer}</p>
                <p class="archive-note">${a.note}</p>
                <button type="button" class="archive-read" data-archive-read="${a.id}" aria-expanded="false" aria-controls="archive-detail-${a.id}" aria-label="Read the back of ${a.title}">read the back →</button>
                <p class="archive-detail" id="archive-detail-${a.id}" hidden>${a.detail || ""}</p>
              </article>`,
            )
            .join("")}
        </div>
        <p class="journal-note archive-complete" ${state.viewedArchive.length >= C.archive.length ? "" : "hidden"}>Every file has been opened. The archive remembers its keeper.</p>
        <h3 class="journal-section-title">Education</h3>
        <div class="timeline">
          ${C.education
            .map(
              (e) => `
              <article class="timeline-item">
                <p class="timeline-period">${e.period}</p>
                <h4>${e.school}, ${e.degree}</h4>
                <p class="timeline-place">${e.place}</p>
                <p class="timeline-detail">${e.detail} · ${e.notes}</p>
              </article>`,
            )
            .join("")}
        </div>
        <p class="journal-note">Physical documents stay sealed. This archive is the index.</p>
      `;
    }
    if (which === "about") {
      return `
        <div class="about-grid">
          <div class="about-main">
            <p class="modal-kicker">${C.profile.title}</p>
            <h3>${C.profile.name}</h3>
            <p class="modal-text">${C.profile.bio}</p>
            <blockquote class="modal-whisper">“${C.profile.quote}”</blockquote>
            <p class="journal-note">${C.profile.location} · ${C.profile.degree} · CGPA ${C.profile.cgpa}</p>
            <div class="tag-row">${C.profile.links
              .map(
                (l) =>
                  `<a class="tag tag-link" href="${l.url}" target="_blank" rel="noopener noreferrer">${l.label} ↗</a>`,
              )
              .join("")}</div>
            <h3 class="journal-section-title">Experience</h3>
            <div class="timeline">
              ${C.experience
                .map(
                  (x) => `
                  <article class="timeline-item">
                    <p class="timeline-period">${x.period}</p>
                    <h4>${x.role}</h4>
                    <p class="timeline-place">${x.org} · ${x.place}</p>
                    <ul>${x.points.map((p) => `<li>${p}</li>`).join("")}</ul>
                  </article>`,
                )
                .join("")}
            </div>
            <h3 class="journal-section-title">Every project is a door</h3>
            <div class="project-index">
              ${C.projects
                .map(
                  (p) =>
                    `<button type="button" class="project-index-item" data-project-open="${p.id}"><strong>${p.name}</strong><span>${p.subtitle}</span></button>`,
                )
                .join("")}
            </div>
            <h3 class="journal-section-title">Clubs</h3>
            <ul class="journal-list">${C.clubs.map((c) => `<li>${c}</li>`).join("")}</ul>
            <p class="journal-note">Outside the archive: ${C.skills
              .find((s) => s.group === "Tiny worlds")
              .items.join(", ")}.</p>
          </div>
        </div>
      `;
    }
    const found = Object.keys(C.clues).filter((id) => state.clues.includes(id));
    return `
      ${
        found.length
          ? `<div class="clue-list">${found
              .map(
                (id) => `
                <article class="clue-card">
                  <span class="clue-mark" aria-hidden="true">✎</span>
                  <h3>${C.clues[id].title}</h3>
                  <p>${C.clues[id].text}</p>
                </article>`,
              )
              .join("")}</div>`
          : `<div class="journal-empty"><p>No clues yet.</p><p>The room is full of small wrong things. Look at them.</p></div>`
      }
      <h3 class="journal-section-title">Marks found</h3>
      <div class="rune-row">
        ${RUNE_IDS.map((id) => {
          const rune = C.runes.find((r) => r.id === id);
          return `<span class="rune-slot ${state.solved[id] ? "found" : ""}" title="${
            state.solved[id] ? rune?.name || "rune" : "unfound"
          }">${state.solved[id] ? "ᚱ" : "·"}</span>`;
        }).join("")}
      </div>
      <p class="journal-note">Some clues are not written down. They are overheard.</p>
    `;
  }

  function contextualHint() {
    const hasKey = hasItem("brass-key");
    if (!state.solved.frame && !hasKey && !state.solved.drawer) {
      return "The workshop frame hangs crooked. Crooked things keep small secrets.";
    }
    if (hasKey && !state.solved.drawer) {
      return "A brass key wants a lock. The study desk has a drawer with a keyhole.";
    }
    if (state.solved.drawer && !state.solved.clock) {
      return "The note behind the frame mentioned a quarter past three. The study clock disagrees.";
    }
    if (state.solved.clock && !state.solved.mirror) {
      return "The clock agrees now. The mirror in the study is listening.";
    }
    if (state.solved.mirror && !state.solved.safe) {
      return "Four digits. The poster pinned in the workshop was not pinned for decoration.";
    }
    if (hasItem("shard-one") && !hasItem("shard-two") && !state.solved.safe) {
      return "One shard is still missing. The wall safe in the study is the only locked thing left.";
    }
    if (hasItem("shard-one") && hasItem("shard-two") && !state.solved.chest) {
      return "Two shards. The study chest has a cube-shaped recess.";
    }
    return "The room is fond of secrets. Walk all four walls, look at what is out of place, and listen to the quiet.";
  }

  function openHelp() {
    openModal({
      label: "How to explore",
      className: "help-modal",
      html: `
        <p class="modal-kicker">A small instruction manual</p>
        <h2 class="modal-title">How to Walk Through a Room</h2>
        <ul class="help-list">
          ${C.help.map((h) => `<li>${h}</li>`).join("")}
          <li>Mouse, touch and keyboard all work. The room is old, but not that old.</li>
          <li>There are ${C.memories.length} memories, some of them hidden. The journal counts what you find.</li>
        </ul>
        <p class="modal-whisper">“There is no point of being afraid of something. You either can solve it or can't.”</p>
        <div class="modal-actions">
          <button class="btn" type="button" data-close>Begin</button>
          <button class="btn ghost" type="button" id="help-hint">Ask the room for a hint</button>
          <a class="btn ghost" href="${C.profile.links[1].url}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
        </div>
      `,
      onMount(card) {
        const hintBtn = $("#help-hint", card);
        if (hintBtn) {
          hintBtn.addEventListener("click", () => {
            closeModal();
            setTimeout(() => hint(contextualHint(), 7500), 260);
          });
        }
      },
    });
  }

  /* ----------------------------------------------------------------- modal */

  function openModal({ html, className = "", label = "Archive", wide = false, onMount }) {
    if (!modalRoot) return;
    if (modalOpen) closeModal(true);
    lastFocus = document.activeElement;
    modalOpen = true;
    pauseMemoryToasts();
    document.body.classList.add("ui-modal");
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <article class="modal-card ${className} ${wide ? "modal-wide" : ""}" role="dialog" aria-modal="true" aria-label="${label}">
          <button class="modal-close" type="button" aria-label="Close">×</button>
          <div class="modal-body">${html}</div>
        </article>
      </div>
    `;
    modalRoot.hidden = false;
    requestAnimationFrame(() => modalRoot.classList.add("open"));

    const backdrop = $(".modal-backdrop", modalRoot);
    const card = $(".modal-card", modalRoot);
    const closeBtn = $(".modal-close", modalRoot);
    if (closeBtn) closeBtn.addEventListener("click", () => closeModal());
    if (backdrop) {
      backdrop.addEventListener("click", (ev) => {
        if (ev.target === backdrop) closeModal();
      });
    }
    $$("[data-close]", modalRoot).forEach((el) => {
      el.addEventListener("click", () => closeModal());
    });
    if (card) {
      card.addEventListener("keydown", (ev) => {
        if (ev.key === "Tab") {
          const focusables = $$(
            'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])',
            card,
          ).filter((el) => el.offsetParent !== null);
          if (!focusables.length) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (ev.shiftKey && document.activeElement === first) {
            ev.preventDefault();
            last.focus();
          } else if (!ev.shiftKey && document.activeElement === last) {
            ev.preventDefault();
            first.focus();
          }
        }
      });
      if (onMount) onMount(card);
      if (!card.contains(document.activeElement)) {
        const focusTarget = closeBtn || card.querySelector("button, a[href]");
        if (focusTarget) focusTarget.focus({ preventScroll: true });
      }
    }
  }

  function pauseMemoryToasts() {
    if (!memoryShowing) return;
    window.clearTimeout(memoryTimer);
    memoryToast.classList.remove("show");
    memoryToast.hidden = true;
    const title = memoryToastTitle.textContent;
    if (title) memoryQueue.unshift(title);
    memoryShowing = false;
    memoryPaused = true;
  }

  function resumeMemoryToasts() {
    if (!memoryPaused || !memoryQueue.length) return;
    memoryPaused = false;
    nextMemoryToast();
  }

  function closeModal(immediate = false) {
    if (!modalOpen) return;
    modalOpen = false;
    modalRoot.classList.remove("open");
    document.body.classList.remove("ui-modal");
    const finish = () => {
      modalRoot.hidden = true;
      modalRoot.innerHTML = "";
    };
    if (immediate || reduced) finish();
    else setTimeout(finish, 260);
    if (lastFocus && typeof lastFocus.focus === "function") {
      try {
        lastFocus.focus({ preventScroll: true });
      } catch {
        /* ignore */
      }
    }
    resumeMemoryToasts();
  }

  /* ---------------------------------------------------------------- ending */

  function startEnding() {
    if (endingOpen) return;
    endingOpen = true;
    closeModal(true);
    pauseMemoryToasts();
    document.body.classList.add("ending-open");
    const e = C.ending;
    endingEl.innerHTML = `
      <div class="ending-inner">
        <button class="ending-skip" type="button">skip →</button>
        <div class="ending-cube" aria-hidden="true">
          <svg viewBox="0 0 120 120">
            <path class="cube-face" d="M60 12l44 26v48L60 112 16 86V38z"/>
            <path class="cube-edge" d="M16 38l44 26 44-26M60 64v48"/>
            <path class="cube-edge faint" d="M38 24l44 26v48M82 50L38 76"/>
          </svg>
        </div>
        <div class="ending-lines">
          ${e.lines.map((line) => `<p class="ending-line">${line}</p>`).join("")}
        </div>
        <div class="ending-message" hidden>
          <p class="ending-kicker">the archive is complete</p>
          <h2>${e.title}</h2>
          <p class="ending-body">${e.message}</p>
          <p class="ending-after">${e.afterword}</p>
          <div class="ending-links">
            ${C.profile.links
              .map(
                (l) =>
                  `<a href="${l.url}" target="_blank" rel="noopener noreferrer">${l.label} ↗</a>`,
              )
              .join("")}
          </div>
          <p class="ending-secret">${e.secret}</p>
          <div class="ending-actions">
            <button class="btn" type="button" id="ending-stay">Stay in the room</button>
            <button class="btn ghost" type="button" id="ending-again">Let go</button>
          </div>
        </div>
      </div>
    `;
    endingEl.hidden = false;
    requestAnimationFrame(() => endingEl.classList.add("show"));
    sfx("ending");
    endingTimers.forEach((t) => window.clearTimeout(t));
    endingTimers = [];

    const showMessage = () => {
      const message = $(".ending-message", endingEl);
      if (!message) return;
      message.hidden = false;
      requestAnimationFrame(() => message.classList.add("show"));
      grantMemory("memory");
      state.endingSeen = true;
      saveState();
    };

    const skip = $(".ending-skip", endingEl);
    if (skip) {
      skip.addEventListener("click", () => {
        endingTimers.forEach((t) => window.clearTimeout(t));
        endingTimers = [];
        $$(".ending-line", endingEl).forEach((line) => line.classList.add("show"));
        showMessage();
        skip.remove();
      });
    }

    if (reduced) {
      $$(".ending-line", endingEl).forEach((line) => line.classList.add("show"));
      showMessage();
    } else {
      const lines = $$(".ending-line", endingEl);
      lines.forEach((line, i) => {
        const t = window.setTimeout(() => line.classList.add("show"), 700 + i * 1150);
        endingTimers.push(t);
      });
      const t = window.setTimeout(showMessage, 700 + lines.length * 1150 + 700);
      endingTimers.push(t);
    }

    $("#ending-stay", endingEl).addEventListener("click", closeEnding);
    $("#ending-again", endingEl).addEventListener("click", () => {
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch {
        /* no-op */
      }
      location.reload();
    });
  }

  function closeEnding() {
    endingOpen = false;
    endingEl.classList.remove("show");
    document.body.classList.remove("ending-open");
    window.setTimeout(() => {
      endingEl.hidden = true;
      endingEl.innerHTML = "";
    }, 500);
    hint("The cube is still here. Type a word if you remember one.", 6000);
    resumeMemoryToasts();
  }

  /* ---------------------------------------------------------- hotspot states */

  function refreshHotspotStates() {
    const frame = $("#hs-frame");
    if (frame && state.solved.frame) frame.classList.add("found");
    const clockSolved = $("#wall-clock-solved");
    if (clockSolved) clockSolved.classList.toggle("show", !!state.solved.clock);
    const mirror = $("#hs-mirror");
    if (mirror && state.solved.clock && !state.solved.mirror) mirror.classList.add("ready");
    const chest = $("#hs-chest");
    if (chest) {
      const ready = !state.solved.chest && hasItem("shard-one") && hasItem("shard-two");
      chest.classList.toggle("ready", ready);
    }
    const fan = $("#hs-fan");
    if (fan && state.fanClicks >= 3) fan.classList.add("found");
    const fanVisual = $("#ceiling-fan-visual");
    if (fanVisual && state.fanClicks >= 3) fanVisual.classList.add("stopped");
    const eye = $("#fan-eye");
    if (eye && state.fanClicks >= 3) eye.classList.add("visible");
    for (const id of RUNE_IDS) {
      if (state.solved[id]) {
        const el = document.getElementById(`hs-${id}`);
        if (el) el.classList.add("found");
      }
    }
    if (state.solved.safe) {
      const safe = $("#hs-safe");
      if (safe) safe.classList.add("found");
    }
    if (state.solved.drawer) {
      const drawer = $("#hs-drawer");
      if (drawer) drawer.classList.add("found");
    }
  }

  /* ------------------------------------------------------- keyboard secrets */

  const KONAMI = [
    "arrowup",
    "arrowup",
    "arrowdown",
    "arrowdown",
    "arrowleft",
    "arrowright",
    "arrowleft",
    "arrowright",
    "b",
    "a",
  ];

  function checkKonami(key) {
    konami.push(key);
    if (konami.length > KONAMI.length) konami.shift();
    if (konami.join(",") === KONAMI.join(",")) {
      konami = [];
      if (!state.memories.includes("konami")) {
        grantMemory("konami");
        unlockClue("konami");
        sfx("glitch");
        roomView.classList.add("glitch");
        setTimeout(() => roomView.classList.remove("glitch"), 900);
        hint("↑ ↑ ↓ ↓ ← → ← → B A. The cube blinks. For a moment, the room is a game.", 6500);
      }
    }
  }

  const TYPED_SECRETS = ["cube", "lake", "remember", "prakyath"];

  function isTypingSecretWord(buf) {
    if (!buf) return false;
    return TYPED_SECRETS.some((word) => {
      const max = Math.min(word.length, buf.length);
      for (let n = 1; n <= max; n++) {
        if (buf.endsWith(word.slice(0, n))) return true;
      }
      return false;
    });
  }

  function checkTypedWord() {
    const word = typed.toLowerCase();
    if (word.endsWith("cube")) {
      typed = "";
      sfx("whisper");
      hint("The cube hears its name. Somewhere, a face turns toward you.", 4800);
    } else if (word.endsWith("lake")) {
      typed = "";
      unlockClue("lake");
      sfx("whisper");
      roomView.classList.add("ripple");
      setTimeout(() => roomView.classList.remove("ripple"), 1400);
      hint("You typed LAKE. Behind the wallpaper, water moves.", 4800);
    } else if (word.endsWith("remember")) {
      typed = "";
      if (state.endingSeen) {
        if (!state.solved.remember) {
          state.solved.remember = true;
          saveState();
          grantMemory("return");
          unlockClue("remember");
          sfx("chime");
          roomView.classList.add("room-shift");
          setTimeout(() => roomView.classList.remove("room-shift"), 1600);
          hint("Some rooms only open when someone remembers them. The archive stays open.", 7000);
        } else {
          hint("You remembered. The room did not forget.");
        }
      } else {
        hint("The room has not remembered yet.");
      }
    } else if (word.endsWith("prakyath")) {
      typed = "";
      sfx("success");
      hint("The archive knows your name. It always did.");
    } else if (word.endsWith("cant")) {
      typed = "";
      if (!state.memories.includes("sentence")) {
        grantMemory("sentence");
        unlockClue("last-word");
        sfx("paper");
        hint(
          "The typewriter finishes its sentence: “…or you can't. Either way, the room waits.”",
          7000,
        );
      } else {
        hint("The sentence is finished. The keys are quiet now.");
      }
    }
    if (typed.length > 32) typed = typed.slice(-32);
  }

  /* ---------------------------------------------------------- ambient events */

  function scheduleAmbient() {
    window.clearTimeout(ambientTimer);
    ambientTimer = window.setTimeout(
      () => {
        if (started && !document.hidden && !modalOpen && !endingOpen) {
          const roll = Math.random();
          if (roll < 0.28) {
            sfx("whisper");
          } else if (roll < 0.5) {
            roomView.classList.add("flicker");
            setTimeout(() => roomView.classList.remove("flicker"), 500);
          } else if (roll < 0.68) {
            const shadow = document.createElement("div");
            shadow.className = "passing-shadow";
            shadow.setAttribute("aria-hidden", "true");
            roomView.appendChild(shadow);
            setTimeout(() => shadow.remove(), 4200);
          } else if (roll < 0.82) {
            sfx("knock");
          } else {
            const line = C.whispers[Math.floor(Math.random() * C.whispers.length)];
            hint(line, 3600);
          }
        }
        scheduleAmbient();
      },
      42000 + Math.random() * 52000,
    );
  }

  /* ------------------------------------------------------------------- boot */

  function buildLayers() {
    buildWorkshop();
    buildStudy();
    buildGallerySecret();
    buildCeiling();
  }

  function onRoomChange(ev) {
    updateLayers(ev.detail);
    updateLocation(ev.detail);
    refreshHotspotStates();
    const detail = ev.detail;
    if (
      detail &&
      detail.type === "wall" &&
      state.visitedWalls.length >= 4 &&
      !state.memories.includes("wanderer")
    ) {
      grantMemory("wanderer");
      unlockClue("wanderer");
      setTimeout(() => hint("Four walls. The room is a loop, and you closed it."), 900);
    }
    if (detail && detail.focused && detail.focused.kind === "art") {
      if (!state.viewedArt.includes(detail.focused.i)) {
        state.viewedArt.push(detail.focused.i);
        saveState();
        const total =
          window.Room && window.Room.getGalleryCount ? window.Room.getGalleryCount() : 9;
        if (state.viewedArt.length >= total && !state.memories.includes("collector")) {
          grantMemory("collector");
          unlockClue("gallery");
          sfx("chime");
          setTimeout(
            () => hint("Every piece has been seen. The frames are lighter than they were."),
            700,
          );
        }
      }
    }
  }

  function start() {
    if (started) return;
    started = true;
    hud.hidden = false;
    updateJournalCount();
    renderInventory();
    updateSoundUI();
    updateLayers(window.Room ? window.Room.getState() : null);
    updateLocation(window.Room ? window.Room.getState() : null);
    refreshHotspotStates();
    if (state.solved.lamp) document.body.classList.add("lamp-lit");
    if (window.CubeAudio) window.CubeAudio.init();
    initAudioGesture();
    scheduleAmbient();

    if (!state.memories.includes("first-step")) {
      state.memories.push("first-step");
      saveState();
    }
    updateJournalCount();

    const seenEnding = state.endingSeen || state.solved.chest;
    if (seenEnding && hasItem("cube")) {
      hint("The cube is assembled. The study chest is still warm.", 5000);
    } else {
      hint("Turn with the arrows. Look at everything that seems out of place.", 5200);
    }
  }

  function initAudioGesture() {
    const unlock = () => {
      if (window.CubeAudio) window.CubeAudio.init();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
  }

  window.addEventListener("intro:complete", () => {
    setTimeout(start, 900);
  });

  window.addEventListener("room:change", onRoomChange);

  window.addEventListener("keydown", (ev) => {
    if (!started) return;

    if (endingOpen) {
      if (ev.key === "Escape") closeEnding();
      return;
    }

    if (modalOpen) {
      if (ev.key === "Escape") {
        ev.preventDefault();
        closeModal();
      }
      return;
    }

    if (ev.key.length === 1 && /[a-zA-Z]/.test(ev.key)) {
      typed = (typed + ev.key.toLowerCase()).slice(-32);
    }

    // Single-letter shortcuts must not eat letters that are part of a secret
    // word (e.g. the two m's in "remember" or the h in "prakyath").
    const typingSecret = isTypingSecretWord(typed);
    if (!typingSecret) {
      if (ev.key === "j" || ev.key === "J") {
        ev.preventDefault();
        typed = "";
        openJournal();
        return;
      }
      if (ev.key === "m" || ev.key === "M") {
        ev.preventDefault();
        typed = "";
        toggleSound();
        return;
      }
      if (ev.key === "h" || ev.key === "H" || ev.key === "?") {
        ev.preventDefault();
        typed = "";
        openHelp();
        return;
      }
    }

    checkKonami(ev.key.toLowerCase());
    if (ev.key.length === 1 && /[a-zA-Z]/.test(ev.key)) checkTypedWord();
  });

  document.addEventListener(
    "pointerdown",
    () => {
      if (window.CubeAudio) window.CubeAudio.init();
    },
    { once: true },
  );

  $("#journal-btn")?.addEventListener("click", () => openJournal());
  soundBtn?.addEventListener("click", toggleSound);
  $("#help-btn")?.addEventListener("click", openHelp);

  // Build the hotspot layers immediately so returning readers see the room
  // even if they replay the intro. HUD stays hidden until `intro:complete`.
  buildLayers();
  renderInventory();
  updateSoundUI();
  updateJournalCount();
})();
