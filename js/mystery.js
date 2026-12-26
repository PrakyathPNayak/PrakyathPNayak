/* THE FOUR WALLS: mystery layer.
 * Adds the workshop + study hotspots, the journal, inventory, puzzle chain,
 * secrets, achievements and ending on top of the room viewer.
 */
(() => {
  "use strict";

  const C = window.CONTENT;
  const ICONS = window.CUBE_ICONS || {};
  const CODES = window.CODES;
  const SAVE_KEY = "four-walls-tape-v2";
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
    easel: false,
  };

  let state = loadState();
  let started = false;
  let modalOpen = false;
  let lastFocus = null;
  let hintTimer = 0;
  let modalTimer = 0;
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
  let selectedId = null;
  let observing = false;
  let observeTimer = 0;
  let transmitTimer = 0;
  let chestPlayTimer = 0;
  let safeDoorTimer = 0;
  let mirrorMoveTimers = [];
  let modalTimers = [];
  let modalCleanups = [];
  let audioGestureBound = false;
  let hintTextEl = null;
  let hintNextBtn = null;

  const MODAL_BG_IDS = [
    "hud",
    "doors",
    "art",
    "workshop-layer",
    "gallery-layer",
    "study-layer",
    "ceiling-layer",
    "arrow-up",
    "arrow-down",
    "arrow-left",
    "arrow-right",
    "fs-toggle",
  ];

  function trackModalTimer(id) {
    modalTimers.push(id);
    return id;
  }

  function onModalCleanup(fn) {
    modalCleanups.push(fn);
  }

  function clearModalResources() {
    window.clearTimeout(transmitTimer);
    transmitTimer = 0;
    window.clearTimeout(chestPlayTimer);
    chestPlayTimer = 0;
    window.clearTimeout(safeDoorTimer);
    safeDoorTimer = 0;
    for (const id of mirrorMoveTimers.splice(0)) window.clearTimeout(id);
    for (const id of modalTimers.splice(0)) window.clearTimeout(id);
    for (const fn of modalCleanups.splice(0)) {
      try {
        fn();
      } catch {
        /* ignore cleanup errors */
      }
    }
  }

  function syncBackgroundInert() {
    const blocked = modalOpen || endingOpen;
    for (const id of MODAL_BG_IDS) {
      const el = document.getElementById(id);
      if (!el) continue;
      if ("inert" in el) el.inert = blocked;
      if (blocked) el.setAttribute("aria-hidden", "true");
      else if (!el.classList.contains("mystery-layer")) el.removeAttribute("aria-hidden");
    }
    if (!blocked) updateLayers();
  }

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
    if (selectedId === id) selectedId = null;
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

  /* ----------------------------------------------------------- monologue
   * Everything the visitor thinks or overhears is spoken in one place: a rough
   * black box with white text. Click it (or press Space) for the next line. */
  let sayQueue = [];
  let lastRoomKey = "";

  function roughBox() {
    // A slightly different hand-cut outline every time.
    const j = (n) => (Math.random() * n).toFixed(1);
    const pts = [];
    for (let x = 0; x <= 100; x += 12.5) pts.push(`${x === 0 ? j(1.4) : x}% ${j(9)}%`);
    pts.push(`${100 - j(1.3)}% ${35 + Math.random() * 30}%`);
    for (let x = 100; x >= 0; x -= 12.5) pts.push(`${x === 0 ? j(1.4) : x}% ${100 - j(9)}%`);
    pts.push(`${j(1.2)}% ${35 + Math.random() * 30}%`);
    return `polygon(${pts.join(",")})`;
  }

  function ensureHintUI() {
    if (!hintToast) return;
    if (!hintTextEl) {
      hintToast.innerHTML = "";
      hintTextEl = document.createElement("span");
      hintTextEl.className = "hint-text";
      hintNextBtn = document.createElement("button");
      hintNextBtn.type = "button";
      hintNextBtn.className = "hint-next";
      hintNextBtn.setAttribute("aria-label", "Next line");
      hintNextBtn.textContent = "next ▸";
      hintNextBtn.hidden = true;
      hintNextBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        nextLine();
      });
      hintToast.appendChild(hintTextEl);
      hintToast.appendChild(hintNextBtn);
    }
  }

  function nextLine() {
    window.clearTimeout(hintTimer);
    if (!hintToast) return;
    ensureHintUI();
    const line = sayQueue.shift();
    if (!line) {
      hintToast.classList.remove("show", "more");
      hintNextBtn.hidden = true;
      return;
    }
    const text = typeof line === "string" ? line : line.text;
    hintToast.classList.remove("show");
    void hintToast.offsetWidth;
    hintTextEl.textContent = text;
    hintToast.style.clipPath = roughBox();
    const hasMore = sayQueue.length > 0;
    hintToast.classList.toggle("more", hasMore);
    hintNextBtn.hidden = !hasMore;
    hintToast.classList.add("show");
    hintTimer = window.setTimeout(nextLine, Math.max(3000, 1500 + text.length * 62));
  }

  function say(lines) {
    sayQueue = [].concat(lines).filter(Boolean);
    nextLine();
  }

  // Wait for whatever is being said to finish first.
  function murmur(line) {
    if (hintToast && hintToast.classList.contains("show")) {
      ensureHintUI();
      sayQueue.push(line);
      hintToast.classList.add("more");
      hintNextBtn.hidden = false;
    } else say([line]);
  }

  function hint(text) {
    say([text]);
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
    if (selectedId && !hasItem(selectedId)) selectedId = null;
    // A picture in hand shows where it can be put down.
    document.body.classList.toggle("placing", isPicture(selectedId));
    for (const id of state.items) {
      const item = C.items[id];
      if (!item) continue;
      const picked = id === selectedId;
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = `inventory-slot${picked ? " selected" : ""}`;
      slot.setAttribute("aria-label", item.name);
      slot.setAttribute("aria-pressed", String(picked));
      slot.innerHTML = `<span class="inventory-icon"><img src="${itemSrc(id)}" alt="" draggable="false"></span><span class="inventory-name">${item.name}</span>`;
      slot.addEventListener("click", () => selectItem(id));
      inventoryEl.appendChild(slot);
    }
  }

  function isPicture(id) {
    return !!(id && C.items[id] && C.items[id].image);
  }

  // A pocket item is highlighted and described in the toast. Nothing opens.
  function selectItem(id) {
    selectedId = selectedId === id ? null : id;
    sfx("click");
    renderInventory();
    if (!modalOpen && !endingOpen && C.items[id]) say([C.items[id].description]);
  }

  function updateSoundUI() {
    if (!soundBtn || !window.CubeAudio) return;
    const muted = window.CubeAudio.isMuted();
    soundBtn.classList.toggle("muted", muted);
    soundBtn.setAttribute("aria-pressed", muted ? "false" : "true");
    soundBtn.setAttribute("aria-label", muted ? "Unmute sound (M)" : "Mute sound (M)");
  }

  function toggleSound() {
    if (!window.CubeAudio) return;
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
    btn.innerHTML = `${config.markup || ""}`;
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

  // Handwriting seen from too far away to read. Each card gets its own hand.
  function scribble(seed) {
    let n = seed * 97 + 13;
    const r = () => (n = (n * 1103515245 + 12345) % 2147483648) / 2147483648;
    let d = "";
    for (let y = 5; y < 46; y += 10) {
      const end = y > 34 ? 38 + r() * 22 : 80 + r() * 18;
      let x = 2;
      d += `M${x} ${y}`;
      while (x < end) {
        const w = 2.2 + r() * 2.4;
        d += `q${(w / 2).toFixed(1)} ${(-2 - r() * 4.5).toFixed(1)} ${w.toFixed(1)} ${(r() * 1.6 - 0.8).toFixed(1)}`;
        x += w;
        if (r() < 0.16 && x < end - 6) {
          x += 3.4;
          d += `M${x.toFixed(1)} ${y}`;
        }
      }
    }
    return d;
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
        <strong class="project-name">${project.name}</strong>
        <svg class="scribble" viewBox="0 0 100 46" preserveAspectRatio="none" aria-hidden="true"><path d="${scribble(i)}"/></svg>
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

  // The study starts in the dark. Nothing in it can be read until the lamp is lit.
  function needsLight(action) {
    return () => {
      if (document.body.classList.contains("lamp-lit")) {
        action();
        return;
      }
      sfx("error");
      hint(
        hasItem("matchbox")
          ? "Too dark to see what your hands are doing. You do have one match."
          : "Too dark. There is a lamp on the desk, and nothing to light it with.",
      );
    };
  }

  // The safe takes four counts, in the order the radio gave them. Frames are
  // counted live, so the gallery can grow.
  function safeCode() {
    const frames = window.Room && window.Room.getGalleryCount ? window.Room.getGalleryCount() : 9;
    const counts = {
      DOORS: C.house.doors,
      JARS: C.house.jars,
      FRAMES: frames,
      LANTERNS: C.house.lanterns,
    };
    return CODES.ANSWERS.order.map((word) => String(counts[word] % 10)).join("");
  }

  /* The extra chair. It moves on once for every step of the tape. */
  const CHAIR_STEPS = [
    "lamp",
    "typewriter",
    "photoSeen",
    "clock",
    "mirror",
    "radioDecoded",
    "drawer",
    "safe",
  ];
  // Always in the study, always sized against the desk: about 400 units tall at
  // the back wall, larger only because it is nearer. Feet sit on the floor.
  const CHAIR_SPOTS = [
    null,
    { left: 10.2, bottom: 12.2, height: 35 },
    { left: 92, bottom: 9.5, height: 37 },
    { left: 79, bottom: 8, height: 39 },
    { left: 80.5, bottom: 4.5, height: 43 },
    { left: 78, bottom: 1, height: 47 },
    { left: 76, bottom: -3, height: 51 },
    { left: 74, bottom: -6, height: 55 },
    { left: 76, bottom: -3, height: 53, sitter: true },
  ];
  let chairEl = null;
  function placeChair(roomState) {
    if (!roomState) return;
    roomView.dataset.room = roomState.type === "ceiling" ? "ceiling" : String(roomState.wall);
    if (!chairEl) {
      chairEl = document.createElement("img");
      chairEl.className = "extra-chair";
      chairEl.alt = "";
      chairEl.draggable = false;
      scene.appendChild(chairEl);
    }
    const step = state.solved.chest ? 0 : CHAIR_STEPS.filter((k) => state.solved[k]).length;
    const spot = CHAIR_SPOTS[step];
    const here = !!spot && roomState.type === "wall" && roomState.wall === 3 && !!state.solved.lamp;
    // It never moves while it is being watched: only between one look and the next.
    chairEl.classList.toggle("here", here);
    if (!here) return;
    const src = `images/${spot.sitter ? "chair-sitter" : "chair"}.webp?v=20261226-1`;
    if (chairEl.getAttribute("src") !== src) chairEl.src = src;
    chairEl.style.left = `${spot.left}%`;
    chairEl.style.bottom = `${spot.bottom}%`;
    chairEl.style.height = `${spot.height}%`;
    if (started && state.chairSeen !== step) {
      state.chairSeen = step;
      saveState();
      unlockClue("chair");
      sfx(spot.sitter ? "dread" : "creak");
      window.setTimeout(
        () =>
          murmur(
            spot.sitter
              ? "The chair is not empty any more. It is waiting for the tape."
              : step === 1
                ? "Was there always a chair here?"
                : "The chair has moved.",
          ),
        700,
      );
    }
  }

  function buildStudy() {
    const layer = layers[3];
    if (!layer) return;

    const dark = document.createElement("img");
    dark.className = "study-dark";
    dark.src = "images/wall-study-dark.webp?v=20261226-1";
    dark.alt = "";
    dark.draggable = false;
    scene.insertBefore(dark, $("#atmosphere"));

    const lampGlow = document.createElement("div");
    lampGlow.className = "lamp-glow";
    layer.appendChild(lampGlow);

    const clockSolved = document.createElement("div");
    clockSolved.id = "wall-clock-solved";
    clockSolved.className = "wall-clock-solved";
    clockSolved.setAttribute("aria-hidden", "true");
    // Sits exactly over the painted dial in tools/art/study.py.
    const ticks = Array.from({ length: 12 }, (_, i) => {
      const inner = i % 3 === 0 ? 71.4 : 79.8;
      return `<path d="M0 -${inner}V-88" transform="rotate(${i * 30})" stroke-width="${i % 3 === 0 ? 7 : 4}"/>`;
    }).join("");
    clockSolved.innerHTML = `
      <svg viewBox="0 0 196 197">
        <g transform="translate(103 110)" stroke="#15110f" stroke-linecap="round" fill="none">
          <circle r="81" fill="#b5a680" stroke-width="4"/>
          <path d="M34 -73A81 81 0 0 1 34 73Q52 0 34 -73Z" fill="#0d0b1a" opacity=".3" stroke="none"/>
          <g transform="scale(.86)">${ticks}</g>
          <path d="M0 0L38 5" stroke-width="8"/><path d="M0 0H57" stroke-width="5"/>
          <circle r="7" fill="#b98a35" stroke-width="3"/>
        </g>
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
      onClick: needsLight(openClock),
    });

    makeHotspot(layer, {
      id: "hs-mirror",
      x: 35.4,
      y: 7.8,
      w: 17,
      h: 33,
      label: "An old mirror",
      onClick: needsLight(openMirror),
    });

    makeHotspot(layer, {
      id: "hs-safe",
      x: 69,
      y: 27.5,
      w: 10,
      h: 21.8,
      label: "A wall safe",
      onClick: needsLight(openSafe),
    });

    makeHotspot(layer, {
      id: "hs-drawer",
      x: 40.4,
      y: 64.3,
      w: 14,
      h: 8,
      label: "A desk drawer",
      onClick: needsLight(openDrawer),
    });

    makeHotspot(layer, {
      id: "hs-chest",
      x: 15.2,
      y: 71.5,
      w: 13.8,
      h: 15,
      label: "A small chest",
      onClick: needsLight(openChest),
    });

    makeHotspot(layer, {
      id: "hs-typewriter",
      x: 37.2,
      y: 47.8,
      w: 13.8,
      h: 13.5,
      label: "A warm typewriter",
      onClick: needsLight(openTypewriter),
    });

    makeHotspot(layer, {
      id: "hs-gramophone",
      x: 64.2,
      y: 45.8,
      w: 11,
      h: 15.5,
      label: "A gramophone",
      onClick: needsLight(openGramophone),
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
      onClick: needsLight(() => {
        sfx("page");
        openJournal("archive");
      }),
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
      onClick: needsLight(openBooks),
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

  // The easel stands on the gallery floor, clear of the framed works. A picture
  // is put down here, and it is observed here, close up.
  // Below the bottom row of frames, so nothing hangs over the plinth.
  const EASEL = { x: 850, y: 961, w: 220, h: 97 };
  const EASEL_PHOTO = { x: 880, y: 856, w: 140, h: 105 };
  const EASEL_HIT = { x: 846, y: 846, w: 228, h: 212 };
  let easelPhoto = null;
  let observeCaption = null;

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

    const spot = document.createElement("div");
    spot.className = "easel-spot";
    spot.setAttribute("aria-hidden", "true");
    spot.style.cssText = box(EASEL_HIT.x, EASEL_HIT.y, EASEL_HIT.w, EASEL_HIT.h);
    layer.appendChild(spot);

    const stand = document.createElement("div");
    stand.className = "easel-stand";
    stand.setAttribute("aria-hidden", "true");
    stand.style.cssText = box(EASEL.x, EASEL.y, EASEL.w, EASEL.h);
    stand.innerHTML = `<svg viewBox="0 0 220 97" preserveAspectRatio="none">
      <path d="M14 30 H206 L212 40 V97 H190 V56 H30 V97 H8 V40 Z" fill="currentColor"/>
      <path d="M8 40 H212" stroke="#c9a24a" stroke-width="3"/>
      <circle cx="110" cy="48" r="4" fill="#c9a24a"/>
    </svg>`;
    layer.appendChild(stand);

    makeHotspot(layer, {
      id: "hs-easel",
      x: EASEL_HIT.x / 19.2,
      y: EASEL_HIT.y / 10.8,
      w: EASEL_HIT.w / 19.2,
      h: EASEL_HIT.h / 10.8,
      label: "An empty easel in the gallery",
      onClick: useEasel,
    });

    easelPhoto = document.createElement("button");
    easelPhoto.type = "button";
    easelPhoto.id = "easel-photo";
    easelPhoto.className = "easel-photo";
    easelPhoto.hidden = true;
    easelPhoto.setAttribute("aria-label", "The photograph on the easel. Click to look at it.");
    easelPhoto.style.cssText = box(EASEL_PHOTO.x, EASEL_PHOTO.y, EASEL_PHOTO.w, EASEL_PHOTO.h);
    easelPhoto.innerHTML = `<img src="${itemSrc("old-photo")}" alt="" draggable="false">
      <svg class="reveal-figure" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="26" r="10"/><path d="M34 100 C34 60 40 44 50 42 C60 44 66 60 66 100 Z"/></svg>`;
    easelPhoto.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (modalOpen || endingOpen) return;
      if (observing) endObserve();
      else observe();
    });
    layer.appendChild(easelPhoto);
    renderEasel();
  }

  function renderEasel() {
    if (!easelPhoto) return;
    easelPhoto.hidden = !state.easel;
    easelPhoto.classList.toggle("revealed", !!state.solved.photoSeen);
  }

  // Clicking the easel either puts the picture in hand down on it, or looks at it.
  function useEasel() {
    if (observing) {
      endObserve();
      return;
    }
    if (state.easel) {
      observe();
      return;
    }
    if (selectedId === "old-photo") {
      placePhoto();
      return;
    }
    sfx("error");
    if (hasItem("old-photo")) {
      say(["Pick the photograph out of your pockets first. Then put it down here."]);
    } else {
      say(["An easel, empty. It is waiting for a picture."]);
    }
  }

  function placePhoto() {
    const i = state.items.indexOf("old-photo");
    const slot = i >= 0 && inventoryEl ? inventoryEl.children[i] : null;
    const from = slot ? slot.getBoundingClientRect() : pocketRect();
    removeItem("old-photo");
    state.easel = true;
    saveState();
    renderEasel();
    sfx("paper");
    fly(itemSrc("old-photo"), from, easelPhoto.getBoundingClientRect(), () => {
      if (state.solved.photoSeen) return;
      say(["It is standing up now. Look at the wall in it, not the chair."]);
    });
    refreshHotspotStates();
  }

  // Looking at the picture pushes the camera in. It stays in until it is looked away from.
  function observe() {
    if (observing || !easelPhoto || easelPhoto.hidden) return;
    observing = true;
    document.body.classList.add("observing");
    easelPhoto.classList.add("observed");
    pushIn(easelPhoto);
    observeCaption = document.createElement("div");
    observeCaption.className = "observe-caption";
    observeCaption.innerHTML = `<span>${
      state.solved.photoSeen ? "Looking at it again." : "Keep looking. Click the picture to stop."
    }</span><button type="button" class="observe-take">take it back</button>`;
    roomView.appendChild(observeCaption);
    $(".observe-take", observeCaption).addEventListener("click", (ev) => {
      ev.stopPropagation();
      takeBack();
    });
    if (!state.solved.photoSeen) {
      observeTimer = window.setTimeout(reveal, reduced ? 400 : 4200);
    }
  }

  function reveal() {
    if (!observing || state.solved.photoSeen) return;
    state.solved.photoSeen = true;
    saveState();
    easelPhoto.classList.add("revealed");
    grantMemory("photo");
    unlockClue("photo");
    sfx("whisper");
    refreshHotspotStates();
    say([
      "Someone is sitting in the chair in the picture.",
      "The clock in it is still running, and it is not the clock on the wall.",
    ]);
  }

  function endObserve() {
    if (!observing) return;
    observing = false;
    document.body.classList.remove("observing");
    window.clearTimeout(observeTimer);
    if (easelPhoto) easelPhoto.classList.remove("observed");
    pullBack();
    if (observeCaption) {
      observeCaption.remove();
      observeCaption = null;
    }
  }

  function takeBack() {
    endObserve();
    if (!easelPhoto || easelPhoto.hidden) return;
    const from = easelPhoto.getBoundingClientRect();
    state.easel = false;
    saveState();
    renderEasel();
    addItem("old-photo");
    const slot = inventoryEl && inventoryEl.lastElementChild;
    fly(itemSrc("old-photo"), from, slot ? slot.getBoundingClientRect() : pocketRect());
    say(["Back in the pocket. It is only a photograph again."]);
  }

  function buildCeiling() {
    const layer = layers.ceiling;
    if (!layer) return;

    const fanVisual = document.createElement("div");
    fanVisual.id = "ceiling-fan-visual";
    fanVisual.className = "ceiling-fan-visual";
    fanVisual.setAttribute("aria-hidden", "true");
    fanVisual.innerHTML = `
      <svg viewBox="0 0 220 220" stroke="#15110f" stroke-linejoin="round" stroke-linecap="round">
        <g class="fan-blades">
          <g id="fan-blade">
            <path d="M101 92L103 70L117 70L119 92Z" fill="#8f6a2b" stroke-width="3"/>
            <path d="M97 74Q88 40 93 5Q110 -4 127 5Q132 40 123 74Z" fill="#5d3a26" stroke-width="3.6"/>
            <path d="M116 2Q130 34 121 72L110 73Q117 36 109 0Z" fill="#0d0b1a" stroke="none" opacity=".36"/>
            <path d="M101 66Q96 38 99 12M107 64V10" fill="none" stroke="#a9794c" stroke-width="1.6" opacity=".55"/>
            <circle cx="106" cy="82" r="2" fill="#15110f"/><circle cx="114" cy="82" r="2" fill="#15110f"/>
          </g>
          <use href="#fan-blade" transform="rotate(90 110 110)"/>
          <use href="#fan-blade" transform="rotate(180 110 110)"/>
          <use href="#fan-blade" transform="rotate(270 110 110)"/>
        </g>
        <circle cx="110" cy="110" r="31" fill="#7d5c28" stroke-width="4"/>
        <path d="M128 86A31 31 0 0 1 92 135A38 38 0 0 0 128 86Z" fill="#0d0b1a" stroke="none" opacity=".35"/>
        <circle cx="110" cy="110" r="20" fill="#2d2420" stroke-width="3"/>
        <circle cx="110" cy="110" r="6" fill="#b98a35" stroke-width="2.4"/>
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
    eye.innerHTML = `<span class="fan-eye-iris"><span></span></span>`;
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

  /* ----------------------------------------------------------- close-ups
   * No windows. The camera pushes in on the thing itself, and the thing is
   * worked by hand. Positions are in the art's 1920x1080 space. */
  const ART = "images/";
  const VER = "?v=20261226-1";
  const ITEM_ART = {
    matchbox: "matchbox",
    "brass-key": "key",
    "old-photo": "photo",
    "rune-stone": "fuse",
    "shard-one": "reel1",
    "shard-two": "reel2",
    cube: "tape",
  };
  const itemSrc = (id) => `${ART}it-${ITEM_ART[id]}.webp${VER}`;
  const box = (x, y, w, h) =>
    `left:${(x / 19.2).toFixed(2)}%;top:${(y / 10.8).toFixed(2)}%;width:${(w / 19.2).toFixed(2)}%;height:${(h / 10.8).toFixed(2)}%`;
  const sprite = (name, x, y, w, h, cls = "", label = "") =>
    label
      ? `<button type="button" class="sprite ${cls}" style="${box(x, y, w, h)}" aria-label="${label}"><img src="${ART}it-${name}.webp${VER}" alt="" draggable="false"></button>`
      : `<img class="sprite ${cls}" style="${box(x, y, w, h)}" src="${ART}it-${name}.webp${VER}" alt="" draggable="false">`;

  function closeup({ scene: name, from, label, stage = "", lines = [], onMount, className = "" }) {
    openModal({
      label,
      from,
      className: `closeup closeup-${name} ${className}`,
      html: `<div class="stage" style="background-image:url(${ART}close-${name}.webp${VER})">${stage}</div>`,
      onMount,
    });
    if (lines.length) {
      trackModalTimer(window.setTimeout(() => modalOpen && say(lines), reduced ? 0 : 620));
    }
  }

  // Send a picture of an object from one place to another.
  function fly(src, a, b, done) {
    const end = done || (() => {});
    if (reduced || !a || !b || !a.width || !b.width) {
      end();
      return;
    }
    const el = document.createElement("img");
    el.src = src;
    el.className = "flying";
    el.alt = "";
    Object.assign(el.style, {
      left: `${a.left}px`,
      top: `${a.top}px`,
      width: `${a.width}px`,
      height: `${a.height}px`,
    });
    document.body.appendChild(el);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const k = Math.max(0.12, Math.min(b.width / a.width, b.height / a.height));
    const anim = el.animate(
      [
        { transform: "none" },
        { transform: "translateY(-24px) scale(1.14) rotate(-4deg)", offset: 0.28 },
        { transform: `translate(${dx}px,${dy}px) scale(${k}) rotate(5deg)` },
      ],
      { duration: 820, easing: "cubic-bezier(.5,0,.3,1)" },
    );
    anim.onfinish = () => {
      el.remove();
      end();
    };
  }

  function pocketRect() {
    const last = inventoryEl && inventoryEl.lastElementChild;
    const r = last ? last.getBoundingClientRect() : null;
    const v = roomView.getBoundingClientRect();
    return r && r.width
      ? { left: r.left, top: r.top + r.height, width: r.width, height: r.height }
      : { left: v.right + 8, top: v.top + v.height / 2, width: 50, height: 50 };
  }

  function pickUp(el, id, after) {
    if (!el || el.dataset.taken) return;
    el.dataset.taken = "1";
    const from = el.getBoundingClientRect();
    el.style.visibility = "hidden";
    const card = el.closest(".modal-card");
    if (card) card.focus({ preventScroll: true });
    sfx(id === "brass-key" ? "key" : id === "old-photo" ? "paper" : "take");
    addItem(id); // saved at once, so leaving early can never lose the object
    const slot = inventoryEl.lastElementChild;
    if (slot) slot.style.opacity = "0";
    fly(itemSrc(id), from, slot ? slot.getBoundingClientRect() : pocketRect(), () => {
      const now = inventoryEl.lastElementChild;
      if (now) now.style.opacity = "";
    });
    refreshHotspotStates();
    if (after) after();
  }

  // Use something from the pockets on a place in the picture.
  function useItem(id, target, done) {
    const i = state.items.indexOf(id);
    const slot = i >= 0 ? inventoryEl.children[i] : null;
    const a = slot ? slot.getBoundingClientRect() : pocketRect();
    removeItem(id);
    fly(itemSrc(id), a, target.getBoundingClientRect(), done);
  }

  function takeKey() {
    const open = !!state.solved.frame;
    closeup({
      scene: "frame",
      from: "hs-frame",
      label: "Behind the crooked picture",
      stage: `
        ${sprite("picture", 650, 112, 620, 800, `swing ${open ? "open" : ""}`, "Crooked picture")}
        <div class="primer-sheet" role="button" tabindex="0" style="${box(680, 150, 440, 640)}" aria-label="A Braille primer">
          <span class="primer-kicker">for the one who reads in the dark</span>
          ${CODES.brailleChartHTML("abcdefghij".split(""))}
          <span class="primer-rule">k to t: the same cells, with dot three added. u, v, x, y, z: a to e, with dots three and six. w does not follow.</span>
        </div>
        ${open ? "" : sprite("key", 1140, 420, 120, 204, "pickable", "Brass key")}
        <button type="button" class="sprite note-spot" style="${box(1010, 560, 200, 250)}" aria-label="Pinned note"></button>
`,
      lines: open
        ? ["Just the nail, and the note. And something folded behind it."]
        : ["It will not hang straight. I have tried."],
      onMount(card) {
        const picture = $(".swing", card);
        const read = () => {
          sfx("paper");
          unlockClue("frame");
          say([
            "“The first lesson is the alphabet with the dots.”",
            "“The second is the lamp. Keep the reel in two halves.”",
          ]);
        };
        picture.addEventListener("click", () => {
          const opened = picture.classList.toggle("open");
          sfx("frame");
          if (opened && !state.solved.frame) {
            state.solved.frame = true;
            saveState();
            say(["Someone has been using this wall to keep secrets."]);
            refreshHotspotStates();
          }
        });
        $(".note-spot", card).addEventListener("click", read);
        $(".primer-sheet", card).addEventListener("click", () => {
          if (!picture.classList.contains("open")) return;
          sfx("page");
          if (!state.clues.includes("primer")) {
            grantMemory("primer");
            unlockClue("primer");
          }
          say(["Six dots in a cell. Each letter is one cell, and the cells are felt, not seen."]);
        });
        const key = $(".pickable", card);
        if (key) {
          key.addEventListener("click", () => {
            state.solved.frame = true;
            saveState();
            grantMemory("brass-key");
            pickUp(key, "brass-key", () => say(["A brass key. It is cut like a moth."]));
          });
        }
      },
    });
  }

  function openProject(id) {
    const project = C.projects.find((p) => p.id === id);
    if (!project) return;
    const index = C.projects.indexOf(project);
    closeup({
      scene: "paper",
      from: $(`.project-${index + 1}`),
      label: `${project.name} dossier`,
      stage: `
        <article class="sheet dossier" tabindex="0">
          <p class="sheet-kicker">File ${String(index + 1).padStart(2, "0")} · ${project.status === "building" ? "still being written" : "complete"}</p>
          <h2>${project.name}</h2>
          <p class="sheet-sub">${project.subtitle}</p>
          <p>${project.description}</p>
          <ul>${project.highlights.map((h) => `<li>${h}</li>`).join("")}</ul>
          <p class="sheet-stack">${project.stack.join(" · ")}</p>
          ${project.repoUrl ? `<a class="sheet-link" href="${project.repoUrl}" target="_blank" rel="noopener noreferrer">See it on GitHub ↗</a>` : ""}
        </article>`,
      lines: [project.whisper],
    });
    if (!state.viewedProjects.includes(id)) {
      state.viewedProjects.push(id);
      saveState();
      if (state.viewedProjects.length >= C.projects.length && !state.memories.includes("builder")) {
        grantMemory("builder");
        unlockClue("projects");
      }
    }
  }

  function openRadio() {
    const powered = !!state.solved.radio;
    closeup({
      scene: "radio",
      from: "hs-radio",
      label: "The radio, and a telegraph key on the floor in front of it",
      className: powered ? "on" : "",
      stage: `
        <span class="radio-light" style="${box(1000, 310, 460, 170)}"></span>
        <span class="radio-needle" style="${box(1040, 318, 7, 154)}"></span>
        <span class="signal-lamp" style="${box(1000, 298, 30, 30)}" aria-hidden="true"></span>
        ${powered ? sprite("fuse", 1120, 730, 220, 80, "fuse-in") : ""}
        <button type="button" class="sprite fuse-slot" style="${box(1090, 712, 280, 116)}" aria-label="Fuse holder"></button>
        <button type="button" class="sprite dial" style="${box(1002, 542, 136, 136)}" aria-label="Tuning dial"></button>
        <button type="button" class="sprite dial" style="${box(1322, 542, 136, 136)}" aria-label="Volume dial"></button>
        <div class="morse-cardwrap" style="${box(30, 330, 280, 470)}">${CODES.morseCardHTML(CODES.ANSWERS.missingFromCard)}</div>
        <div class="decoder" style="${box(1612, 236, 292, 420)}" role="group" aria-label="Decoder pad">
          <p class="decoder-kicker">Key it back. Press for a dot, hold for a dash.</p>
          <p class="decoder-row"><span class="decoder-heard" aria-label="Pending symbols">•</span><span class="decoder-text" aria-live="polite">—</span></p>
          <p class="decoder-msg" aria-live="polite"></p>
          <div class="decoder-buttons">
            <button type="button" data-do="letter">letter</button>
            <button type="button" data-do="word">word</button>
            <button type="button" data-do="erase">erase</button>
            <button type="button" data-do="check">check</button>
          </div>
        </div>
        <button type="button" class="telegraph" style="${box(1612, 690, 292, 160)}" aria-label="Telegraph key. Press for a dot, hold for a dash. Space works too.">
          <svg viewBox="0 0 200 110" aria-hidden="true">
            <rect x="10" y="84" width="180" height="18" rx="4" class="tg-base"/>
            <rect x="150" y="66" width="30" height="20" class="tg-post"/>
            <path d="M30 84 L112 42" class="tg-arm"/>
            <circle cx="112" cy="40" r="9" class="tg-knob"/>
          </svg>
        </button>`,
      lines: powered
        ? ["The needle is talking. Short and long.", "Watch the little lamp, and key what it says."]
        : [
            "It hums, the way a throat does before a word.",
            "The fuse holder is empty. Two brass clips, nothing between them.",
          ],
      onMount(card) {
        const pad = $(".decoder", card);
        const telegraph = $(".telegraph", card);
        const heard = $(".decoder-heard", card);
        const out = $(".decoder-text", card);
        const msg = $(".decoder-msg", card);
        let pending = "";
        let text = "";
        let downAt = 0;
        const decoded = () => !!state.solved.radioDecoded;
        const live = () => !!state.solved.radio && !decoded();
        const render = () => {
          heard.textContent = pending ? pending.replace(/\./g, "•").replace(/-/g, "—") : "•";
          out.textContent = text || "—";
        };

        const commit = () => {
          if (!pending) return;
          const letter = CODES.decodeMorseLetter(pending);
          pending = "";
          if (!letter) {
            sfx("error");
            msg.textContent = "No letter is made like that. Listen again.";
          } else {
            sfx("type");
            text += letter.toUpperCase();
            msg.textContent = "";
          }
          render();
        };
        const word = () => {
          commit();
          if (text && !text.endsWith(" ")) {
            text += " ";
            render();
          }
        };
        const erase = () => {
          if (pending) pending = pending.slice(0, -1);
          else text = text.slice(0, -1);
          msg.textContent = "";
          render();
        };
        const check = () => {
          commit();
          const said = text.trim().replace(/\s+/g, " ");
          if (said === CODES.ANSWERS.message) {
            state.solved.radioDecoded = true;
            saveState();
            grantMemory("radio");
            unlockClue("radio");
            sfx("success");
            msg.textContent = "Received. The needle stops.";
            refreshHotspotStates();
            say([
              "The radio stops talking. The order is written now.",
              "The house has been waiting for someone to count it.",
            ]);
          } else if (said.length >= CODES.ANSWERS.message.length) {
            sfx("error");
            msg.textContent = "That is not what it said. Listen again.";
          } else {
            msg.textContent = "Keep going. The card is torn, and the rest is in the dots.";
          }
        };

        const press = () => {
          if (!live()) {
            if (!state.solved.radio) say(["Nothing answers the key. The radio has no power."]);
            return;
          }
          // A key whose release never arrived (focus lost mid-press) must not jam the key.
          if (downAt && performance.now() - downAt < 3000) return;
          downAt = performance.now();
          telegraph.classList.add("down");
          sfx("tick");
        };
        const release = () => {
          if (!downAt) return;
          const held = performance.now() - downAt;
          downAt = 0;
          telegraph.classList.remove("down");
          pending += held < 240 ? "." : "-";
          render();
        };
        telegraph.addEventListener("pointerdown", (ev) => {
          ev.preventDefault();
          press();
        });
        telegraph.addEventListener("pointerup", release);
        telegraph.addEventListener("pointercancel", release);
        telegraph.addEventListener("pointerleave", release);
        card.addEventListener("keydown", (ev) => {
          if (!card.isConnected) return;
          const isInteractiveTarget =
            ev.target &&
            ev.target.closest &&
            ev.target.closest("button, a, input") &&
            !ev.target.closest(".telegraph");
          if (ev.key === " ") {
            if (isInteractiveTarget) return;
            ev.preventDefault();
            ev.stopPropagation();
            if (!ev.repeat) press();
          } else if (ev.key === "Enter") {
            if (isInteractiveTarget) return;
            ev.preventDefault();
            ev.stopPropagation();
            commit();
          } else if (ev.key === "/") {
            ev.preventDefault();
            ev.stopPropagation();
            word();
          } else if (ev.key === "Backspace") {
            ev.preventDefault();
            ev.stopPropagation();
            erase();
          }
        });
        card.addEventListener("keyup", (ev) => {
          if (ev.key === " ") {
            const isInteractiveTarget =
              ev.target &&
              ev.target.closest &&
              ev.target.closest("button, a, input") &&
              !ev.target.closest(".telegraph");
            if (isInteractiveTarget) return;
            ev.preventDefault();
            ev.stopPropagation();
            release();
          }
        });
        $$("[data-do]", pad).forEach((btn) => {
          btn.addEventListener("click", () => {
            const action = { letter: commit, word, erase, check }[btn.dataset.do];
            if (action) action();
          });
        });

        const fuseSlot = $(".fuse-slot", card);
        fuseSlot.addEventListener("click", () => {
          if (state.solved.radio) return;
          if (!hasItem("rune-stone")) {
            sfx("error");
            say(["Two brass clips with nothing between them. Glass, about as long as my finger."]);
            return;
          }
          state.solved.radio = true;
          saveState();
          useItem("rune-stone", fuseSlot, () => {
            if (!card.isConnected) return;
            card.classList.add("on");
            sfx("lock");
            trackModalTimer(window.setTimeout(() => card.isConnected && transmit(card), 500));
          });
          say(["The fuse takes. Something in the radio begins to talk."]);
          refreshHotspotStates();
        });
        if (powered && !decoded()) transmit(card);
      },
    });
  }

  // The radio repeats its message. Dots and dashes show on the little lamp, and
  // sound with them when the sound is on. The message stops once it is keyed back.
  function transmit(card) {
    const tx = CODES.encodeMorse(CODES.ANSWERS.message);
    const lamp = $(".signal-lamp", card);
    let at = 0;
    const next = () => {
      if (!card.isConnected || state.solved.radioDecoded) return;
      const ch = tx[at++];
      if (ch === undefined) {
        at = 0;
        transmitTimer = window.setTimeout(next, 3200);
        return;
      }
      if (ch === "." || ch === "-") {
        lamp.classList.add("lit");
        sfx(ch === "." ? "tick" : "click");
        transmitTimer = window.setTimeout(
          () => {
            lamp.classList.remove("lit");
            transmitTimer = window.setTimeout(next, 240);
          },
          ch === "." ? 220 : 660,
        );
        return;
      }
      transmitTimer = window.setTimeout(next, ch === "/" ? 1300 : 620);
    };
    window.clearTimeout(transmitTimer);
    next();
  }

  function openPoster() {
    unlockClue("safe");
    closeup({
      scene: "poster",
      from: "hs-poster",
      label:
        "The poster. Doors, jars, frames, lanterns, each above an empty box. The order is not written here.",
      lines: [
        "Four things from this house, and a box under each.",
        "I have counted the doors and the jars. The frames are on the red wall.",
      ],
    });
  }

  // Four jars, five places. The jars start out of order. Their labels are raised
  // cells, and read left to right they spell the operator's word for a lamp.
  const JAR_PLACES = [150, 480, 810, 1140, 1470];
  const JAR_LETTERS = ["m", "p", "a", "l"];

  function solvedJarAt() {
    const out = [0, 0, 0, 0];
    CODES.ANSWERS.jarWord
      .toLowerCase()
      .split("")
      .forEach((ch, place) => {
        const jarIdx = JAR_LETTERS.indexOf(ch);
        if (jarIdx >= 0) out[jarIdx] = place;
      });
    return out;
  }

  function normalizeJarAt(raw) {
    if (state.solved.jars && !state.solved.matchbox) return solvedJarAt();
    if (!Array.isArray(raw) || raw.length !== JAR_LETTERS.length) return [0, 1, 2, 3];
    const valid =
      raw.every((p) => Number.isInteger(p) && p >= 0 && p < JAR_PLACES.length) &&
      new Set(raw).size === raw.length;
    if (valid) return raw.slice();
    const used = new Set();
    return raw.map((p) => {
      const clamped = Number.isFinite(p)
        ? Math.max(0, Math.min(JAR_PLACES.length - 1, Math.round(p)))
        : 0;
      if (!used.has(clamped)) {
        used.add(clamped);
        return clamped;
      }
      for (let k = 0; k < JAR_PLACES.length; k++) {
        if (!used.has(k)) {
          used.add(k);
          return k;
        }
      }
      return 0;
    });
  }

  let jarAt = normalizeJarAt(state.jarAt);

  function jarsSpellWord() {
    const word = CODES.ANSWERS.jarWord.toLowerCase();
    return word.split("").every((ch, place) => JAR_LETTERS[jarAt.indexOf(place)] === ch);
  }

  function jarMarkup(i) {
    const cell = CODES.BRAILLE[JAR_LETTERS[i]];
    return `<button type="button" class="sprite jar" data-jar="${i}" style="${box(JAR_PLACES[jarAt[i]], 336, 296, 444)}" aria-label="A jar with raised dots">
      <img src="${ART}it-jar${i}.webp${VER}" alt="" draggable="false">
      <span class="jar-label">${CODES.brailleCellSVG(cell)}</span>
    </button>`;
  }

  function openShelf() {
    const normalized = normalizeJarAt(state.jarAt);
    if (
      state.solved.jars &&
      !state.solved.matchbox &&
      (!Array.isArray(state.jarAt) || state.jarAt.some((v, i) => v !== normalized[i]))
    ) {
      state.jarAt = normalized.slice();
      saveState();
    }
    jarAt = normalized;
    closeup({
      scene: "shelf",
      from: "hs-shelf",
      label: "Jars on a shelf. Drag a jar, or use the left and right arrow keys, to move it.",
      stage: `${[0, 1, 2, 3].map(jarMarkup).join("")}`,
      lines: jarsSpellWord()
        ? ["Four cells, read in order. Somebody has already put them right."]
        : [
            "Raised dots, on labels. I cannot read them with my eyes.",
            "Touch one to hear which dots are raised.",
          ],
      onMount(card) {
        const els = $$(".jar", card);
        const settle = () =>
          els.forEach((el) => {
            el.style.left = `${(JAR_PLACES[jarAt[Number(el.dataset.jar)]] / 19.2).toFixed(2)}%`;
          });
        const move = (i, place) => {
          // Once the word is spelled the shelf is left alone, and the empty place stays empty.
          if (state.solved.jars) {
            settle();
            return;
          }
          const from = jarAt[i];
          if (place === from || place < 0 || place >= JAR_PLACES.length) {
            settle();
            return;
          }
          const other = jarAt.indexOf(place);
          if (other >= 0) jarAt[other] = from;
          jarAt[i] = place;
          state.jarAt = jarAt.slice();
          saveState();
          settle();
          sfx("jar");
          if (!state.solved.jars && jarsSpellWord()) solveJars(card);
        };
        els.forEach((jar) => {
          const i = Number(jar.dataset.jar);
          jar.addEventListener("pointerdown", (ev) => {
            if (ev.button) return;
            ev.preventDefault();
            jar.focus({ preventScroll: true });
            jar.setPointerCapture(ev.pointerId);
            const unit = card.clientWidth / 1920;
            const startX = ev.clientX;
            const home = JAR_PLACES[jarAt[i]];
            let at = home;
            let dragged = false;
            const drag = (e) => {
              const dx = e.clientX - startX;
              if (!dragged && Math.abs(dx) < 6) return;
              dragged = true;
              jar.classList.add("held-jar");
              at = Math.max(130, Math.min(1494, home + dx / unit));
              jar.style.left = `${at / 19.2}%`;
            };
            const drop = (e) => {
              jar.removeEventListener("pointermove", drag);
              jar.removeEventListener("pointerup", drop);
              jar.removeEventListener("pointercancel", drop);
              jar.classList.remove("held-jar");
              if (!dragged) {
                if (e.type === "pointerup") touchCell(i);
                return;
              }
              let best = 0;
              JAR_PLACES.forEach((x, k) => {
                if (Math.abs(x - at) < Math.abs(JAR_PLACES[best] - at)) best = k;
              });
              move(i, e.type === "pointercancel" ? jarAt[i] : best);
            };
            jar.addEventListener("pointermove", drag);
            jar.addEventListener("pointerup", drop);
            jar.addEventListener("pointercancel", drop);
          });
          // Enter and Space arrive as a click with no pointer behind it.
          jar.addEventListener("click", (ev) => {
            if (ev.detail === 0) touchCell(i);
          });
          jar.addEventListener("keydown", (ev) => {
            const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key];
            if (!d) return;
            ev.preventDefault();
            move(i, jarAt[i] + d);
          });
        });
        if (state.solved.jars) addMatchbox(card);
      },
    });
  }

  // Touch reads the dots: the raised ones, by number, from the top left.
  function touchCell(i) {
    const cell = CODES.BRAILLE[JAR_LETTERS[i]];
    say([
      `Raised under the finger: dot${cell.length > 1 ? "s" : ""} ${cell.split("").join(", ")}.`,
    ]);
  }

  function solveJars(card) {
    state.solved.jars = true;
    saveState();
    grantMemory("jars");
    unlockClue("jars");
    sfx("chime");
    refreshHotspotStates();
    say([
      "The four cells read, left to right, as one word.",
      "It is the word the operator used for the lamp.",
    ]);
    if (card && card.isConnected) addMatchbox(card);
  }

  function addMatchbox(card) {
    const stage = $(".stage", card);
    if (!stage || state.solved.matchbox || $(".pickable", stage)) return;
    stage.insertAdjacentHTML(
      "beforeend",
      sprite("matchbox", 1490, 596, 250, 184, "pickable", "Matchbox"),
    );
    const match = $(".pickable", stage);
    match.addEventListener("click", () => {
      state.solved.matchbox = true;
      saveState();
      pickUp(match, "matchbox", () => say(["One dry match. Somebody saved it for the dark."]));
    });
  }

  function openCrate() {
    const el = $("#hs-crate");
    sfx("knock");
    if (el && !reduced) {
      el.animate(
        [
          { transform: "none" },
          { transform: "translateX(-3px)" },
          { transform: "translateX(3px)" },
          { transform: "none" },
        ],
        { duration: 260 },
      );
    }
    say([
      "Nailed shut. Someone is playing the piano inside it.",
      "It stops when I put my ear to the wood.",
    ]);
  }

  function openDrawer() {
    const open = !!state.solved.drawer;
    closeup({
      scene: "drawer",
      from: "hs-drawer",
      label: "The desk drawer",
      stage: `
        ${open && !state.solved.reelOne && !hasItem("shard-one") && !state.solved.chest ? sprite("reel1", 790, 428, 300, 300, "pickable", "Half a tape reel") : ""}
        ${open ? "" : sprite("reel1", 790, 428, 300, 300, "pickable", "Half a tape reel")}
        ${sprite("drawerfront", 460, 290, 1000, 490, `drawer-front ${open ? "open" : ""}`, "Locked drawer")}`,
      lines: open ? ["It smells of lamp oil."] : ["Locked."],
      onMount(card) {
        const front = $(".drawer-front", card);
        front.addEventListener("click", () => {
          if (state.solved.drawer) return;
          if (!hasItem("brass-key")) {
            sfx("error");
            if (!reduced) {
              front.animate(
                [{ transform: "none" }, { transform: "translateY(5px)" }, { transform: "none" }],
                { duration: 160, iterations: 2 },
              );
            }
            say(["Locked. A small brass keyhole, worn at the edges."]);
            return;
          }
          state.solved.drawer = true;
          saveState();
          grantMemory("drawer");
          useItem("brass-key", front, () => {
            if (!card.isConnected) return;
            sfx("lock");
            trackModalTimer(
              window.setTimeout(() => {
                if (!card.isConnected) return;
                sfx("drawer");
                front.classList.add("open");
                say(["Half a tape reel. Broken on purpose, by somebody in a hurry."]);
              }, 420),
            );
          });
          refreshHotspotStates();
        });
        const reel = $(".pickable", card);
        if (reel) {
          reel.addEventListener("click", () => {
            state.solved.reelOne = true;
            saveState();
            pickUp(reel, "shard-one", () => say(["The label says: 1 of. Then it is torn."]));
          });
        }
      },
    });
  }

  function openClock() {
    const solved = !!state.solved.clock;
    const answer = CODES.ANSWERS.photoTime;
    clockTime = solved ? { ...answer } : { h: 7, m: 5 };
    closeup({
      scene: "clock",
      from: "hs-clock",
      label: "The clock. Drag the hands, or use the arrow keys.",
      stage: `
        <div class="dial-area" style="${box(560, 140, 800, 800)}" role="group" aria-label="Clock hands">
          <button type="button" class="hand hand-hour" aria-label="Hour hand"></button>
          <button type="button" class="hand hand-minute" aria-label="Minute hand"></button>
          <span class="hand-pin"></span>
        </div>`,
      lines: solved
        ? ["It agrees with the photograph now."]
        : state.solved.photoSeen
          ? ["The hands are loose.", "The picture keeps a minute. Find it in the picture."]
          : [
              "The hands are loose.",
              "Which minute? I have not looked at the picture properly yet.",
            ],
      onMount(card) {
        const dial = $(".dial-area", card);
        const hands = { h: $(".hand-hour", card), m: $(".hand-minute", card) };
        let settle = 0;
        onModalCleanup(() => window.clearTimeout(settle));
        const draw = () => {
          hands.h.style.transform = `rotate(${(clockTime.h % 12) * 30 + clockTime.m * 0.5}deg)`;
          hands.m.style.transform = `rotate(${clockTime.m * 6}deg)`;
          dial.dataset.time = `${clockTime.h}:${String(clockTime.m).padStart(2, "0")}`;
        };
        draw();
        // The hands are geared together, as on a real clock.
        const wind = (minutes) => {
          const t = ((clockTime.h % 12) * 60 + clockTime.m + minutes + 720) % 720;
          clockTime.h = Math.floor(t / 60) || 12;
          clockTime.m = t % 60;
        };
        const changed = () => {
          sfx("tick");
          draw();
          window.clearTimeout(settle);
        };
        const released = () => {
          window.clearTimeout(settle);
          settle = window.setTimeout(() => {
            if (!card.isConnected || state.solved.clock) return;
            if (clockTime.h !== answer.h || clockTime.m !== answer.m) {
              if (Math.random() < 0.4) {
                say([
                  state.solved.photoSeen
                    ? "Not that minute. The picture has a different one."
                    : "It could be any minute. I should look at the picture first.",
                ]);
              }
              return;
            }
            state.solved.clock = true;
            saveState();
            grantMemory("timekeeper");
            unlockClue("clock");
            sfx("chime");
            refreshHotspotStates();
            say(["One tick. Then nothing.", "In the mirror, something catches up with me."]);
            trackModalTimer(window.setTimeout(() => card.isConnected && closeModal(), 2600));
          }, 650);
        };
        for (const which of ["h", "m"]) {
          const hand = hands[which];
          hand.addEventListener("pointerdown", (ev) => {
            if (state.solved.clock) return;
            ev.preventDefault();
            hand.focus({ preventScroll: true });
            hand.setPointerCapture(ev.pointerId);
            const move = (e) => {
              const r = dial.getBoundingClientRect();
              const deg =
                (Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) *
                  180) /
                Math.PI;
              const turn = (deg + 360) % 360;
              if (which === "h") {
                // The hour hand creeps with the minutes, so allow for that when reading it.
                const h = Math.round((turn - clockTime.m * 0.5 + 360) / 30) % 12 || 12;
                if (h !== clockTime.h) {
                  clockTime.h = h;
                  changed();
                }
              } else {
                const mm = (Math.round(turn / 30) * 5) % 60;
                // Shortest way round, so passing twelve carries the hour with it.
                const step = ((mm - clockTime.m + 90) % 60) - 30;
                if (step) {
                  wind(step);
                  changed();
                }
              }
            };
            const up = () => {
              hand.removeEventListener("pointermove", move);
              hand.removeEventListener("pointerup", up);
              hand.removeEventListener("pointercancel", up);
              released();
            };
            hand.addEventListener("pointermove", move);
            hand.addEventListener("pointerup", up);
            hand.addEventListener("pointercancel", up);
          });
          hand.addEventListener("keydown", (ev) => {
            const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
            if (!d || state.solved.clock) return;
            ev.preventDefault();
            ev.stopPropagation();
            if (which === "h") clockTime.h = ((clockTime.h + d + 11) % 12) + 1;
            else wind(d * 5);
            changed();
            released();
          });
        }
      },
    });
  }

  function openMirror() {
    const ready = !!state.solved.clock;
    const taken = !!state.solved.mirror;
    closeup({
      scene: "mirror",
      from: "hs-mirror",
      label: "The mirror",
      className: ready ? "ready" : "",
      stage: `
        <div class="glass" style="${box(548, 62, 824, 996)}">
          <img class="late" src="${ART}it-reflection.webp${VER}" alt="" draggable="false">
          ${ready ? '<p class="breath" aria-label="It only moves when the picture cuts">it only moves<br>when the<br>picture cuts</p>' : ""}
        </div>
        ${ready && !taken ? sprite("fuse", 850, 770, 220, 103, "pickable offered", "Glass fuse") : ""}`,
      lines: !ready
        ? ["My reflection is late.", "Half a second. Less, when it notices me looking."]
        : taken
          ? ["It keeps time with me now. I liked it better late."]
          : [
              "There is writing, breathed on from the other side.",
              "It is holding something out. So am I, apparently.",
            ],
      onMount(card) {
        const late = $(".late", card);
        if (!reduced) {
          const onPointerMove = (ev) => {
            if (!card.isConnected) return;
            const r = card.getBoundingClientRect();
            const x = ((ev.clientX - r.left) / r.width - 0.5) * 22;
            const tid = window.setTimeout(
              () => {
                mirrorMoveTimers = mirrorMoveTimers.filter((t) => t !== tid);
                if (card.isConnected && late.isConnected) {
                  late.style.transform = `translateX(calc(-50% + ${x}%))`;
                }
              },
              ready ? 0 : 520,
            );
            mirrorMoveTimers.push(tid);
          };
          card.addEventListener("pointermove", onPointerMove);
          onModalCleanup(() => card.removeEventListener("pointermove", onPointerMove));
        }
        const item = $(".pickable", card);
        if (item) {
          item.addEventListener("click", () => {
            state.solved.mirror = true;
            saveState();
            grantMemory("mirror");
            unlockClue("mirror");
            sfx("shard");
            pickUp(item, "rune-stone", () =>
              say([
                "A glass fuse, still warm.",
                "There is a chair behind my reflection. There is no chair behind me.",
              ]),
            );
          });
        }
      },
    });
  }

  function openSafe() {
    const open = !!state.solved.safe;
    const wheels = [0, 0, 0, 0];
    const gone = !!state.solved.reelTwo || hasItem("shard-two") || !!state.solved.chest;
    closeup({
      scene: "safe",
      from: "hs-safe",
      label: "The wall safe",
      stage: `
        ${gone ? "" : sprite("reel2", 820, 560, 290, 290, "pickable", "Half a tape reel")}
        <div class="safe-door ${open ? "open" : ""}" style="${box(520, 130, 900, 820)}">
          <img src="${ART}it-safedoor.webp${VER}" alt="" draggable="false">
          ${wheels.map((_, i) => `<button type="button" class="wheel" style="left:${(196 + i * 130) / 9}%" data-wheel="${i}" aria-label="Wheel ${i + 1}: 0"><span>0</span></button>`).join("")}
          <button type="button" class="safe-handle" aria-label="Turn the handle"><img src="${ART}it-handle.webp${VER}" alt="" draggable="false"></button>
        </div>`,
      lines: open
        ? ["Tally marks, on the inside. They go on too long."]
        : [
            "Four wheels, and numbers only.",
            "Count what the house holds, in the order I was given.",
          ],
      onMount(card) {
        const door = $(".safe-door", card);
        $$(".wheel", card).forEach((w, i) => {
          const turn = (d) => {
            if (state.solved.safe) return;
            wheels[i] = (wheels[i] + d + 10) % 10;
            sfx("tick");
            w.setAttribute("aria-label", `Wheel ${i + 1}: ${wheels[i]}`);
            const s = $("span", w);
            s.textContent = wheels[i];
            if (!reduced) {
              s.animate(
                [
                  { transform: `translateY(${d * 60}%)`, opacity: 0.2 },
                  { transform: "none", opacity: 1 },
                ],
                { duration: 140 },
              );
            }
          };
          w.addEventListener("click", () => turn(1));
          w.addEventListener(
            "wheel",
            (ev) => {
              ev.preventDefault();
              turn(ev.deltaY > 0 ? 1 : -1);
            },
            { passive: false },
          );
          w.addEventListener("keydown", (ev) => {
            if (/^[0-9]$/.test(ev.key)) {
              ev.preventDefault();
              turn(Number(ev.key) - wheels[i]);
            } else if (ev.key === "ArrowUp") {
              ev.preventDefault();
              ev.stopPropagation();
              turn(1);
            } else if (ev.key === "ArrowDown") {
              ev.preventDefault();
              ev.stopPropagation();
              turn(-1);
            }
          });
        });
        const grip = $(".safe-handle", card);
        grip.addEventListener("click", () => {
          if (state.solved.safe) return;
          if (wheels.join("") !== safeCode()) {
            keypadFails++;
            sfx("error");
            if (!reduced) {
              grip.animate(
                [{ transform: "none" }, { transform: "rotate(14deg)" }, { transform: "none" }],
                { duration: 260 },
              );
            }
            say([
              keypadFails < 2
                ? "It gives a little, then thinks better of it."
                : state.solved.radioDecoded
                  ? "The order is in the radio. Count again, and count honestly."
                  : "Four counts, in an order I have not been given yet.",
            ]);
            return;
          }
          state.solved.safe = true;
          saveState();
          grantMemory("safe");
          unlockClue("safe");
          sfx("lock");
          grip.classList.add("turned");
          refreshHotspotStates();
          window.clearTimeout(safeDoorTimer);
          safeDoorTimer = window.setTimeout(() => {
            safeDoorTimer = 0;
            if (!card.isConnected) return;
            sfx("door");
            door.classList.add("open");
            say(["The wall lets go of it.", "Behind me, wood creaks."]);
          }, 620);
        });
        const reel = $(".pickable", card);
        if (reel) {
          reel.addEventListener("click", () => {
            state.solved.reelTwo = true;
            saveState();
            pickUp(reel, "shard-two", () =>
              say(["The other half of the label: DO NOT PLAY TO THE END."]),
            );
          });
        }
      },
    });
  }

  function openTypewriter() {
    const solved = !!state.solved.typewriter;
    const plain = CODES.ANSWERS.cipherPlain.toLowerCase();
    closeup({
      scene: "letter",
      from: "hs-typewriter",
      label: "The page in the typewriter",
      stage: `
        <div class="typed" style="${box(580, 50, 730, 700)}">
          <p class="typed-date">14 July 1986. Still raining.</p>
          <p>It only moves when the <input class="letter-blank ${solved ? "filled" : ""}" value="${solved ? plain : ""}" ${solved ? "readonly" : ""} maxlength="12" size="9" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="The word the cipher hides"> cuts.</p>
          <p class="cipher-line">Enciphered with the lamp's word, repeated letter by letter:</p>
          <p class="cipher" aria-label="Ciphertext">${CODES.ANSWERS.cipherText.split("").join(" ")}</p>
          <p>There is no point of being afraid of something. You either can solve it or can't.</p>
        </div>`,
      lines: solved
        ? ["The carriage goes back by itself.", "Something is caught in the roller."]
        : ["The keys are warm.", "The line is enciphered. The key is a word you already have."],
      onMount(card) {
        unlockClue("typewriter");
        const blank = $(".letter-blank", card);
        if (solved) addPhoto(card);
        const finish = () => {
          if (state.solved.typewriter) return;
          state.solved.typewriter = true;
          saveState();
          blank.value = plain;
          blank.readOnly = true;
          blank.classList.add("filled");
          grantMemory("typewriter");
          grantMemory("sentence");
          unlockClue("last-word");
          sfx("carriage");
          refreshHotspotStates();
          trackModalTimer(window.setTimeout(() => addPhoto(card), 900));
          say(["The carriage goes back by itself.", "Something is caught in the roller."]);
        };
        const check = () => {
          if (!state.solved.typewriter && blank.value.trim().toLowerCase() === plain) finish();
        };
        blank.addEventListener("input", () => {
          sfx("type");
          check();
        });
        blank.addEventListener("keydown", (ev) => {
          if (ev.key !== "Enter") return;
          say([
            state.solved.typewriter ? "It is finished." : "That is not the word the cipher gives.",
          ]);
        });
        $(".typed", card).addEventListener("click", () => blank.focus({ preventScroll: true }));
        if (!solved && !window.matchMedia("(pointer: coarse)").matches)
          blank.focus({ preventScroll: true });
        // The machine has the keyboard while this page is open, wherever focus is.
        // Otherwise the browser starts a find-in-page with the first letter.
        const onKey = (ev) => {
          if (!card.isConnected) {
            window.removeEventListener("keydown", onKey, true);
            return;
          }
          if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.isComposing) return;
          if (ev.target === blank) return;
          if (ev.key === "Backspace" || (ev.key.length === 1 && ev.key !== " ")) {
            ev.preventDefault();
            if (blank.readOnly) return;
            blank.focus({ preventScroll: true });
            blank.value =
              ev.key === "Backspace"
                ? blank.value.slice(0, -1)
                : (blank.value + ev.key).slice(0, 12);
            sfx("type");
            check();
          }
        };
        window.addEventListener("keydown", onKey, true);
        onModalCleanup(() => window.removeEventListener("keydown", onKey, true));
      },
    });
  }

  // The photograph comes out of the roller once the cipher is solved, until it is taken.
  function addPhoto(card) {
    if (!card.isConnected || state.solved.photoTaken || hasItem("old-photo") || state.easel) return;
    const stage = $(".stage", card);
    if (!stage || $(".pickable", stage)) return;
    stage.insertAdjacentHTML(
      "beforeend",
      sprite("photo", 1345, 380, 420, 315, "pickable tucked", "Photograph"),
    );
    const photo = $(".pickable", stage);
    photo.addEventListener("click", () => {
      state.solved.photoTaken = true;
      saveState();
      pickUp(photo, "old-photo", () =>
        say([
          "This room, from behind whoever was typing.",
          "I should stand it up somewhere and look at it properly.",
        ]),
      );
    });
  }

  function openGramophone() {
    closeup({
      scene: "gramophone",
      from: "hs-gramophone",
      label: "The gramophone",
      stage: `${sprite("record", 490, 130, 820, 820, "record-disc")}${sprite("arm", 1330, 130, 200, 640, "tone-arm", "Tone arm")}`,
      lines: ["One record. No sleeve."],
      onMount(card) {
        const arm = $(".tone-arm", card);
        arm.addEventListener("click", () => {
          const playing = card.classList.toggle("playing");
          if (!playing) {
            sfx("click");
            say(["The room goes on sounding like the record."]);
            return;
          }
          window.setTimeout(() => sfx("gramophone"), 700);
          say([
            "A few bars of something slow.",
            "Then just a room. Rain. A clock. This room, with nobody in it.",
            "At the very end, wood creaks. Somebody has sat down to listen.",
          ]);
          if (!state.solved.gramophone) {
            state.solved.gramophone = true;
            saveState();
            unlockClue("gramophone");
            grantMemory("gramophone");
          }
        });
      },
    });
  }

  function touchLamp() {
    if (document.body.classList.contains("lamp-lit")) {
      document.body.classList.remove("lamp-lit");
      sfx("click");
      hint("You put the lamp out. Why would you put the lamp out?");
      return;
    }
    if (state.solved.lamp) {
      document.body.classList.add("lamp-lit");
      sfx("click");
      hint("The wick catches. Nothing has moved. Probably.");
      return;
    }
    if (!hasItem("matchbox")) {
      sfx("error");
      hint("An oil lamp, cold. There is still oil in it.");
      return;
    }
    state.solved.lamp = true;
    saveState();
    useItem("matchbox", $("#hs-lamp"), () => {
      document.body.classList.add("lamp-lit");
      sfx("match");
    });
    say([
      "The match catches.",
      "The room comes out of the dark all at once, as if it had been standing behind it.",
    ]);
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
      hint("Seven looks. The moon closes its eye, and the window is a switched-off screen.");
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
    const n = C.skills.length;
    const w = Math.min(230, 1560 / n);
    closeup({
      scene: "books",
      from: "hs-books",
      label: "The bookshelf",
      stage: C.skills
        .map(
          (g, i) =>
            `<button type="button" class="sprite book" style="${box(960 - (n * w) / 2 + i * w, 200, w - 8, 700)}" aria-label="${g.group}: ${g.items.join(", ")}"><img src="${ART}it-book${i % 6}.webp${VER}" alt="" draggable="false"><span>${g.group}</span></button>`,
        )
        .join(""),
      lines: ["Handbooks. The operator's successor reads a lot."],
      onMount(card) {
        const all = $$(".book", card);
        all.forEach((b, i) =>
          b.addEventListener("click", () => {
            sfx("page");
            all.forEach((o) => o.classList.toggle("pulled", o === b));
            say([`${C.skills[i].group}: ${C.skills[i].items.join(", ")}.`]);
          }),
        );
      },
    });
  }

  function openChest() {
    const done = !!state.solved.chest;
    closeup({
      scene: "chest",
      from: "hs-chest",
      label: "The player in the chest",
      className: done ? "loaded" : "",
      stage: `
        ${sprite("tape", 500, 250, 380, 380, "spool spool-a")}
        ${sprite("tape", 1040, 250, 380, 380, "spool spool-b")}
        <button type="button" class="sprite spindle" style="${box(490, 240, 940, 400)}" aria-label="Empty spindles"></button>
        <button type="button" class="sprite play-key" style="${box(850, 680, 220, 130)}" aria-label="Play"></button>
        ${sprite("chestlid", 290, 50, 1340, 980, "chest-lid", "Chest lid")}`,
      onMount(card) {
        const lid = $(".chest-lid", card);
        const reels = ["shard-one", "shard-two"];
        lid.addEventListener("click", () => {
          if (lid.classList.contains("open")) return;
          lid.classList.add("open");
          sfx("lid");
          say(
            state.solved.chest
              ? ["Rewound. I could watch it again."]
              : ["Not a chest. A machine, in a chest.", "The red light says it is recording."],
          );
        });
        trackModalTimer(
          window.setTimeout(
            () => card.isConnected && !lid.classList.contains("open") && lid.click(),
            reduced ? 0 : 900,
          ),
        );
        const load = () => {
          if (state.solved.chest || card.classList.contains("loaded")) return;
          const have = reels.filter(hasItem);
          if (have.length < 2) {
            sfx("error");
            say([have.length ? "Half a tape will not play half a night." : "No tape."]);
            return;
          }
          card.classList.add("loading");
          state.solved.chest = true;
          state.solved.cube = true;
          saveState();
          grantMemory("cube");
          useItem("shard-one", $(".spool-a", card), () => {});
          useItem("shard-two", $(".spool-a", card), () => {
            if (!card.isConnected) return;
            card.classList.add("loaded");
            sfx("assemble");
            addItem("cube");
            refreshHotspotStates();
            say([
              "The loose ends find each other before I can line them up.",
              "Whoever is in the chair leans forward.",
              "Play.",
            ]);
          });
        };
        $(".spindle", card).addEventListener("click", load);
        $(".play-key", card).addEventListener("click", () => {
          if (!card.classList.contains("loaded")) {
            load();
            return;
          }
          if (card.classList.contains("playing")) return;
          sfx("motor");
          card.classList.add("playing");
          say(["It has been waiting since 1986 to see how this ends."]);
          window.clearTimeout(chestPlayTimer);
          chestPlayTimer = window.setTimeout(
            () => {
              chestPlayTimer = 0;
              if (card.isConnected) startEnding();
            },
            reduced ? 300 : 3200,
          );
        });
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

  /* ---------------------------------------------------------------- journal */

  // Older saves may remember files that are no longer kept here.
  const filesRead = () => C.archive.filter((a) => state.viewedArchive.includes(a.id)).length;

  function markArchiveRead(id) {
    if (!id || state.viewedArchive.includes(id)) return;
    state.viewedArchive.push(id);
    saveState();
    if (filesRead() >= C.archive.length && !state.memories.includes("archivist")) {
      grantMemory("archivist");
      unlockClue("archivist");
    }
  }

  function openJournal(tab = "clues") {
    sfx("page");
    openModal({
      label: "The archive journal",
      className: "closeup closeup-book journal-modal",
      html: `<div class="stage" style="background-image:url(${ART}close-book.webp${VER})"><div class="pages">
        <p class="journal-sub">${state.memories.length} of ${C.memories.length} memories · ${state.clues.length} of ${Object.keys(C.clues).length} clues</p>
        <nav class="journal-tabs" role="tablist" aria-label="Journal sections">
          ${[
            ["clues", "Clues"],
            ["memories", "Memories"],
            ["archive", "Documents"],
            ["about", "The maker"],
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
        <button type="button" class="leaf-turn leaf-back" aria-label="Turn back a page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12L19 2v20z"/></svg></button>
        <button type="button" class="leaf-turn leaf-next" aria-label="Turn the page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12L5 2v20z"/></svg></button>
        <div class="journal-foot">
          <span>progress is kept in this browser</span>
          <button type="button" class="link-btn" id="journal-reset">burn the notebook</button>
        </div></div></div>
      `,
      onMount(card) {
        const content = $("#journal-content", card);
        // Nothing scrolls. Text runs on through columns the size of a page, and
        // turning a leaf moves along by one open spread.
        const back = $(".leaf-back", card);
        const next = $(".leaf-next", card);
        let spread = 0;
        let spreads = 1;
        const lay = () => {
          const leaf = $(".leaf", content);
          if (!leaf) return;
          const gap = parseFloat(getComputedStyle(leaf).columnGap) || 0;
          const step = leaf.clientWidth + gap;
          spreads = Math.max(1, Math.ceil((leaf.scrollWidth + gap - 4) / step));
          spread = Math.min(spread, spreads - 1);
          leaf.style.transform = `translateX(${-spread * step}px)`;
          back.hidden = spread === 0;
          next.hidden = spread >= spreads - 1;
          content.dataset.spread = `${spread + 1}/${spreads}`;
        };
        const turn = (d) => {
          const to = Math.max(0, Math.min(spreads - 1, spread + d));
          if (to === spread) return;
          spread = to;
          sfx("page");
          lay();
        };
        back.addEventListener("click", () => turn(-1));
        next.addEventListener("click", () => turn(1));
        card.addEventListener("keydown", (ev) => {
          const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[ev.key];
          if (!d) return;
          ev.preventDefault();
          turn(d);
        });
        // Tabbing to something on another page turns to that page.
        content.addEventListener("focusin", (ev) => {
          content.scrollLeft = 0;
          const leaf = $(".leaf", content);
          const x = ev.target.getBoundingClientRect().left - leaf.getBoundingClientRect().left;
          const gap = parseFloat(getComputedStyle(leaf).columnGap) || 0;
          const to = Math.floor((x + 2) / (leaf.clientWidth + gap));
          if (to !== spread) {
            spread = to;
            lay();
          }
        });
        let swipe = null;
        content.addEventListener("pointerdown", (ev) => (swipe = ev.clientX));
        content.addEventListener("pointerup", (ev) => {
          if (swipe !== null && Math.abs(ev.clientX - swipe) > 50)
            turn(ev.clientX < swipe ? 1 : -1);
          swipe = null;
        });
        if (window.ResizeObserver) {
          const ro = new ResizeObserver(lay);
          ro.observe(content);
          onModalCleanup(() => ro.disconnect());
        }
        if (document.fonts) document.fonts.ready.then(lay);
        const render = (which) => {
          if (!content) return;
          content.innerHTML = `<div class="leaf">${journalTabHTML(which)}</div>`;
          spread = 0;
          lay();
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
              lay();
              if (!opening) return;
              sfx("paper");
              markArchiveRead(btn.dataset.archiveRead);
              const countEl = content.querySelector(".archive-read-count");
              if (countEl) countEl.textContent = String(filesRead());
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
            if (!reset.dataset.sure) {
              reset.dataset.sure = "1";
              reset.textContent = "everything will be lost. burn it?";
            } else {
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
        <p class="journal-note archive-read-line">Files opened: <span class="archive-read-count">${filesRead()}</span> of ${C.archive.length}</p>
        ${C.archive
          .map(
            (a) => `
            <article class="archive-card">
              <p class="archive-year">${a.period}</p>
              <h3>${a.title}</h3>
              <p class="archive-issuer">${a.issuer}</p>
              <p class="archive-note">${a.note}</p>
              <button type="button" class="archive-read" data-archive-read="${a.id}" aria-expanded="false" aria-controls="archive-detail-${a.id}" aria-label="Read the back of ${a.title}">read the back →</button>
              <ul class="archive-detail" id="archive-detail-${a.id}" hidden>${a.points.map((x) => `<li>${x}</li>`).join("")}</ul>
            </article>`,
          )
          .join("")}
        <p class="journal-note archive-complete" ${filesRead() >= C.archive.length ? "" : "hidden"}>Every file has been opened. The archive remembers its keeper.</p>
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
                  ${C.clues[id].html || `<p>${C.clues[id].text}</p>`}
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

  // Hints get more pointed as the chain goes on, but none of them is an answer.
  function contextualHint() {
    const s = state.solved;
    const lit = document.body.classList.contains("lamp-lit");
    if (!state.clues.includes("primer")) {
      return "The frame in the workshop hangs crooked. Something behind it is written for the fingers.";
    }
    if (!s.jars)
      return "The jars are labelled in raised dots. Read them the way the primer teaches, and put them in order.";
    if (!s.lamp && !hasItem("matchbox"))
      return "Something on the shelf was hiding a match. Read the jars, and look behind them.";
    if (!s.lamp)
      return "Nothing can be read in the dark. You have one match, and the study has one lamp.";
    if (!lit) return "Light the lamp again. Please.";
    if (!s.typewriter)
      return "The operator's last page is still in the machine, enciphered with the word the shelf spelled.";
    if (!s.photoSeen) {
      return state.easel
        ? "The picture is standing on the easel. Look at it for longer than you think you need."
        : "The photograph has a place in the gallery, on the easel. Pick it up and put it down there.";
    }
    if (!s.clock)
      return "The clock on the wall and the clock in the picture disagree. Trust the picture.";
    if (!s.mirror) return "The reflection keeps time with you. It is holding something out.";
    if (!s.radio) return "A fuse goes into something that hums. The hum is in the workshop.";
    if (!s.radioDecoded)
      return "The radio is keying a message. Some of the letters are on the card, the rest you have to hear.";
    if (!s.drawer)
      return hasItem("brass-key")
        ? "One desk. One key."
        : "The desk is locked. Its key was behind the crooked picture.";
    if (!s.safe)
      return "Count the house, in the order the radio gave you. Doors, jars, frames, lanterns.";
    if (!s.chest) return "Both halves. The chest in the study is not a chest.";
    return "The tape is over. Anything you find now, you find for yourself.";
  }

  function openHelp() {
    closeup({
      scene: "paper",
      label: "Notes for the next operator",
      stage: `
        <article class="sheet" tabindex="0">
          <p class="sheet-kicker">Notes for the next operator</p>
          <h2>Keep the lamp lit</h2>
          <ul>${C.help.map((h) => `<li>${h}</li>`).join("")}</ul>
          <p class="sheet-sub">“There is no point of being afraid of something. You either can solve it or can't.”</p>
          <button class="sheet-link" type="button" id="help-hint">I am stuck. Think out loud.</button>
        </article>`,
      onMount(card) {
        $("#help-hint", card).addEventListener("click", () => {
          closeModal();
          window.setTimeout(() => say([contextualHint()]), 350);
        });
      },
    });
  }

  /* ----------------------------------------------------------------- modal */

  function pushIn(from) {
    const el = typeof from === "string" ? document.getElementById(from) : from;
    if (!el || reduced) return;
    const r = el.getBoundingClientRect();
    const v = roomView.getBoundingClientRect();
    if (!(r.width > 0 && r.height > 0 && v.width > 0 && v.height > 0)) return;
    const cx = r.left + r.width / 2 - v.left;
    const cy = r.top + r.height / 2 - v.top;
    scene.style.setProperty("--zx", `${v.width / 2 - cx}px`);
    scene.style.setProperty("--zy", `${v.height / 2 - cy}px`);
    scene.style.setProperty("--zoom-scale", "2.6");
    scene.style.transformOrigin = `${cx}px ${cy}px`;
    scene.classList.add("zoom", "pushed");
  }

  function pullBack() {
    if (scene.classList.contains("pushed")) scene.classList.remove("zoom", "pushed");
  }

  function openModal({ html, className = "", label = "Archive", wide = false, onMount, from }) {
    if (!modalRoot) return;
    if (modalOpen) closeModal(true);
    window.clearTimeout(modalTimer);
    sayQueue = [];
    nextLine();
    pushIn(from);
    lastFocus = document.activeElement;
    modalOpen = true;
    pauseMemoryToasts();
    document.body.classList.add("ui-modal");
    syncBackgroundInert();
    modalRoot.innerHTML = `
      <div class="modal-backdrop">
        <article class="modal-card ${className} ${wide ? "modal-wide" : ""}" tabindex="-1" role="dialog" aria-modal="true" aria-label="${label}">
          <button class="modal-close" type="button" aria-label="Step back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19L2 5h20z"/></svg></button>
          <div class="modal-body">${html}</div>
        </article>
      </div>
    `;
    modalRoot.hidden = false;
    void modalRoot.offsetWidth;
    modalRoot.classList.add("open");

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
      fitSheet(card);
      if (!card.contains(document.activeElement)) {
        const focusTarget = closeBtn || card.querySelector("button, a[href]");
        if (focusTarget) focusTarget.focus({ preventScroll: true });
      }
    }
  }

  // A sheet of paper does not scroll. The hand gets smaller instead.
  function fitSheet(card) {
    const sheet = $(".sheet", card);
    if (!sheet) return;
    const fit = () => {
      let size = 1;
      sheet.style.setProperty("--hand", size);
      while (sheet.scrollHeight > sheet.clientHeight + 1 && size > 0.6) {
        size -= 0.04;
        sheet.style.setProperty("--hand", size.toFixed(2));
      }
    };
    fit();
    if (document.fonts) document.fonts.ready.then(fit);
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(fit);
      ro.observe(card);
      onModalCleanup(() => ro.disconnect());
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
    clearModalResources();
    modalRoot.classList.remove("open");
    document.body.classList.remove("ui-modal");
    syncBackgroundInert();
    pullBack();
    // Nobody is watching the room from inside a close-up.
    if (started && window.Room) placeChair(window.Room.getState());
    const finish = () => {
      modalRoot.hidden = true;
      modalRoot.innerHTML = "";
    };
    if (immediate || reduced) finish();
    else modalTimer = window.setTimeout(finish, 380);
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
    syncBackgroundInert();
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
          <p class="ending-kicker">a shiny cube · night broadcast</p>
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
    endingTimers.forEach((t) => window.clearTimeout(t));
    endingTimers = [];
    endingEl.classList.remove("show");
    document.body.classList.remove("ending-open");
    syncBackgroundInert();
    window.setTimeout(() => {
      endingEl.hidden = true;
      endingEl.innerHTML = "";
    }, 500);
    hint("The chair is gone. The rain is only rain.", 6000);
    resumeMemoryToasts();
  }

  /* ---------------------------------------------------------- hotspot states */

  function updateTape() {
    const clock = $("#tape-clock");
    if (clock) clock.textContent = state.solved.clock ? "AM 3:15" : "AM --:--";
    const mode = $("#tape-mode");
    if (mode) mode.textContent = state.endingSeen ? "■ STOP" : "● REC";
  }

  function refreshHotspotStates() {
    updateTape();
    if (window.CubeAudio) {
      const steps = CHAIR_STEPS.filter((k) => state.solved[k]).length;
      window.CubeAudio.setMood({
        tension: state.solved.chest ? 0 : steps / CHAIR_STEPS.length,
        dark: !state.solved.lamp,
        over: !!state.endingSeen,
      });
    }
    for (const thing of LOOSE) if (thing.el) thing.el.hidden = !!thing.gone();
    const ajar = $(".safe-ajar");
    if (ajar) ajar.classList.toggle("show", !!state.solved.safe);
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

  const TYPED_SECRETS = ["cube", "static", "remember", "prakyath"];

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
    } else if (word.endsWith("static")) {
      typed = "";
      unlockClue("static");
      sfx("whisper");
      roomView.classList.add("ripple");
      setTimeout(() => roomView.classList.remove("ripple"), 1400);
      hint("Dead air. Every moth on the wall turns to face you.", 4800);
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

  const LOOSE = [];
  function buildLoose() {
    for (const thing of LOOSE) {
      const el = document.createElement("img");
      el.className = "loose";
      el.src = `${ART}it-${thing.art}.webp${VER}`;
      el.alt = "";
      el.draggable = false;
      el.style.cssText = `${box(...thing.at)};transform:rotate(${thing.turn}deg)`;
      layers[thing.layer].prepend(el);
      thing.el = el;
    }
    const ajar = document.createElement("div");
    ajar.className = "safe-ajar";
    ajar.style.cssText = box(1346, 318, 150, 193);
    ajar.innerHTML = `<img src="${ART}it-safedoor.webp${VER}" alt="">`;
    layers[3].prepend(ajar);
  }

  function buildLayers() {
    buildWorkshop();
    buildStudy();
    buildGallerySecret();
    buildCeiling();
    buildLoose();
    refreshHotspotStates();
  }

  function onRoomChange(ev) {
    endObserve();
    // A thought belongs to the room it was had in.
    const here = ev.detail ? `${ev.detail.type}${ev.detail.wall}` : "";
    if (here !== lastRoomKey && started) say([]);
    lastRoomKey = here;
    placeChair(ev.detail);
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
    updateTape();
    updateJournalCount();
    renderInventory();
    renderEasel();
    updateSoundUI();
    updateLayers(window.Room ? window.Room.getState() : null);
    updateLocation(window.Room ? window.Room.getState() : null);
    refreshHotspotStates();
    if (state.solved.lamp) document.body.classList.add("lamp-lit");
    placeChair(window.Room ? window.Room.getState() : null);
    // Fetch the close-ups quietly so the first push-in never shows a blank frame.
    window.setTimeout(() => {
      const names = ["frame", "shelf", "radio", "poster", "drawer", "clock", "mirror", "safe"];
      names.push("letter", "gramophone", "chest", "books", "paper", "book", "cloth");
      for (const name of names) new Image().src = `${ART}close-${name}.webp${VER}`;
      const loose = [
        "picture",
        "drawerfront",
        "reflection",
        "safedoor",
        "handle",
        "chestlid",
        "jar0",
        "jar1",
        "jar2",
        "jar3",
        "matchbox",
      ];
      for (const name of loose) new Image().src = `${ART}it-${name}.webp${VER}`;
    }, 1200);
    initAudioGesture();
    // Looking at the picture on the easel stops when the visitor looks elsewhere.
    scene.addEventListener(
      "click",
      (ev) => {
        if (!observing) return;
        if (ev.target.closest && ev.target.closest("#easel-photo, #hs-easel, .observe-caption"))
          return;
        endObserve();
      },
      true,
    );
    window.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && observing) endObserve();
    });
    scheduleAmbient();

    if (!state.memories.includes("first-step")) {
      state.memories.push("first-step");
      saveState();
    }
    updateJournalCount();

    const seenEnding = state.endingSeen || state.solved.chest;
    if (seenEnding && hasItem("cube")) {
      hint("The tape is over. The house is only a house. Stay as long as you like.", 5000);
    } else {
      hint("14 July 1986. The power is out, and something here is still recording.", 6200);
    }
  }

  function initAudioGesture() {
    if (audioGestureBound) return;
    audioGestureBound = true;
    const events = ["pointerdown", "touchend", "click", "keydown"];
    const cleanup = () => {
      for (const type of events) window.removeEventListener(type, unlock, true);
    };
    const unlock = (ev) => {
      if (!window.CubeAudio) return;
      if (window.CubeAudio.isMuted()) return;
      if (document.body.classList.contains("needs-rotate")) return;
      if (ev.target && ev.target.closest && ev.target.closest("#sound-btn")) return;
      if (
        ev.type === "keydown" &&
        typeof ev.key === "string" &&
        ev.key.toLowerCase() === "m" &&
        !ev.ctrlKey &&
        !ev.metaKey &&
        !ev.altKey
      ) {
        return;
      }
      window.CubeAudio.init();
      if (window.CubeAudio.isRunning && window.CubeAudio.isRunning()) {
        cleanup();
      }
    };
    for (const type of events) {
      window.addEventListener(type, unlock, { capture: true, passive: true });
    }
  }

  window.addEventListener("intro:complete", () => {
    setTimeout(start, 900);
  });

  window.addEventListener("room:change", onRoomChange);

  window.addEventListener("keydown", (ev) => {
    if (!started || document.body.classList.contains("needs-rotate")) return;

    // Letters belong to the room. Left alone, some browsers answer them by
    // opening a find-in-page bar. Space stays free so it can press buttons.
    const field = ev.target.closest && ev.target.closest("input, textarea");
    if (
      !field &&
      ev.key.length === 1 &&
      ev.key !== " " &&
      !ev.ctrlKey &&
      !ev.metaKey &&
      !ev.altKey
    ) {
      ev.preventDefault();
    }

    if (endingOpen) {
      if (ev.key === "Escape") closeEnding();
      return;
    }

    // Space moves the speech along, in the room as well as in a close-up.
    if (ev.key === " " && !modalOpen && sayQueue.length && ev.target.tagName !== "BUTTON") {
      ev.preventDefault();
      nextLine();
      return;
    }

    if (modalOpen) {
      if (ev.key === " " && sayQueue.length && ev.target.tagName !== "BUTTON") {
        ev.preventDefault();
        nextLine();
      } else if (ev.key === "Escape") {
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

  initAudioGesture();

  $("#journal-btn")?.addEventListener("click", () => openJournal());
  soundBtn?.addEventListener("click", toggleSound);
  $("#help-btn")?.addEventListener("click", openHelp);

  // Close-ups and monologue happen inside the picture, under the tape.
  roomView.appendChild(modalRoot);
  roomView.appendChild(hintToast);
  ensureHintUI();

  // Build the hotspot layers immediately so returning readers see the room
  // even if they replay the intro. HUD stays hidden until `intro:complete`.
  buildLayers();
  renderInventory();
  updateSoundUI();
  updateJournalCount();
})();
