// Run with: node --test tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const CODES = require("../js/codes.js");

const ROOT = path.resolve(__dirname, "..");

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function loadContent() {
  const sandbox = { window: { CODES }, CODES };
  vm.runInNewContext(read("js/content.js"), sandbox, { filename: "js/content.js" });
  return sandbox.window.CONTENT;
}

test("content: archive count matches archivist clue copy and spelling is unified", () => {
  const C = loadContent();
  assert.ok(C, "CONTENT loaded");
  assert.equal(C.archive.length, 5);
  assert.match(C.clues.archivist.text, /\bfive\b/i);
  assert.doesNotMatch(C.clues.archivist.text, /\bten\b/i);
  assert.doesNotMatch(read("js/content.js"), /\bBangalore\b/);
});

test("content: required skills group, unique IDs, and completionist memory exist", () => {
  const C = loadContent();
  assert.ok(
    C.skills.some((s) => s.group === "Tiny worlds"),
    'skills contains "Tiny worlds"',
  );

  for (const [label, arr] of [
    ["projects", C.projects],
    ["archive", C.archive],
    ["memories", C.memories],
  ]) {
    const ids = arr.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, `${label} IDs are unique`);
    for (const entry of arr) {
      assert.ok(entry.id && typeof entry.id === "string", `${label} entry has string id`);
    }
  }

  assert.ok(
    C.memories.some((m) => m.id === "completionist"),
    "completionist memory exists",
  );
  assert.ok(Object.keys(C.clues).length >= 20, "clues map is populated");
});

test("assets: every referenced image exists and every file in images/ is valid and used", () => {
  const indexHtml = read("index.html");
  const jsFiles = fs
    .readdirSync(path.join(ROOT, "js"))
    .filter((f) => f.endsWith(".js"))
    .map((f) => read(path.join("js", f)));
  const cssFiles = fs
    .readdirSync(path.join(ROOT, "css"))
    .filter((f) => f.endsWith(".css"))
    .map((f) => read(path.join("css", f)));

  const allSources = [indexHtml, ...jsFiles, ...cssFiles].join("\n");
  const referenced = new Set();

  // Direct literal references like images/foo.webp
  for (const m of allSources.matchAll(/images\/([A-Za-z0-9._-]+\.(?:webp|png|svg|jpe?g))/g)) {
    referenced.add(m[1]);
  }

  // Dynamic helpers in js/mystery.js
  const mysteryJs = read("js/mystery.js");
  // `${ART}foo.webp` direct interpolations
  for (const m of mysteryJs.matchAll(/\$\{ART\}([A-Za-z0-9._-]+\.(?:webp|png|svg|jpe?g))/g)) {
    referenced.add(m[1]);
  }
  // closeup({ scene: "name" }) -> close-<name>.webp
  for (const m of mysteryJs.matchAll(/\bscene:\s*["']([a-z0-9-]+)["']/g)) {
    referenced.add(`close-${m[1]}.webp`);
  }
  // sprite("name", ...) -> it-<name>.webp
  for (const m of mysteryJs.matchAll(/\bsprite\(\s*["']([a-z0-9-]+)["']/g)) {
    referenced.add(`it-${m[1]}.webp`);
  }
  // ITEM_ART map values and LOOSE art properties -> it-<name>.webp
  const itemArtMatch = mysteryJs.match(/ITEM_ART\s*=\s*\{([\s\S]*?)\};/);
  if (itemArtMatch) {
    for (const m of itemArtMatch[1].matchAll(/:\s*["']([a-z0-9-]+)["']/g)) {
      referenced.add(`it-${m[1]}.webp`);
    }
  }
  for (const m of mysteryJs.matchAll(/\bart:\s*["']([a-z0-9-]+)["']/g)) {
    referenced.add(`it-${m[1]}.webp`);
  }
  // Indexed sprites: it-jar0..3.webp and it-book0..5.webp
  if (mysteryJs.includes("it-jar${i}.webp")) {
    for (let i = 0; i < 4; i++) referenced.add(`it-jar${i}.webp`);
  }
  if (mysteryJs.includes("it-book${i % 6}.webp")) {
    for (let i = 0; i < 6; i++) referenced.add(`it-book${i}.webp`);
  }
  // Chair sprites constructed via `${ART}${spot.sitter ? "chair-sitter" : "chair"}.webp${VER}`
  if (mysteryJs.includes('"chair-sitter"')) referenced.add("chair-sitter.webp");
  if (mysteryJs.includes('"chair"')) referenced.add("chair.webp");

  const onDisk = fs
    .readdirSync(path.join(ROOT, "images"))
    .filter((f) => !f.startsWith("."))
    .sort();
  const onDiskSet = new Set(onDisk);

  for (const img of referenced) {
    assert.ok(onDiskSet.has(img), `referenced image exists on disk: images/${img}`);
  }

  // Verify no stray unreferenced files remain in images/
  for (const file of onDisk) {
    assert.ok(referenced.has(file), `disk image is referenced in app: images/${file}`);
  }

  // Validate magic bytes match extension for every image on disk
  for (const file of onDisk) {
    const buf = fs.readFileSync(path.join(ROOT, "images", file));
    const ext = path.extname(file).toLowerCase();
    if (ext === ".webp") {
      assert.equal(buf.subarray(0, 4).toString("ascii"), "RIFF", `${file} RIFF header`);
      assert.equal(buf.subarray(8, 12).toString("ascii"), "WEBP", `${file} WEBP signature`);
    } else if (ext === ".png") {
      assert.deepEqual(
        [...buf.subarray(0, 8)],
        [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
        `${file} PNG signature`,
      );
    } else if (ext === ".svg") {
      const head = buf.toString("utf8", 0, 256).trimStart();
      assert.ok(head.startsWith("<svg") || head.startsWith("<?xml"), `${file} SVG header`);
    } else if (ext === ".jpg" || ext === ".jpeg") {
      assert.deepEqual([...buf.subarray(0, 3)], [0xff, 0xd8, 0xff], `${file} JPEG signature`);
    } else {
      assert.fail(`Unexpected image extension: ${file}`);
    }
  }
});

test("versioning and security: cache-busters match and YouTube uses nocookie embeds", () => {
  const indexHtml = read("index.html");
  const roomJs = read("js/room.js");
  const mysteryJs = read("js/mystery.js");

  const roomVer = roomJs.match(/ASSET_VER\s*=\s*["']([^"']+)["']/);
  const mysteryVer = mysteryJs.match(/VER\s*=\s*["']\?v=([^"']+)["']/);
  assert.ok(roomVer, "ASSET_VER defined in js/room.js");
  assert.ok(mysteryVer, "VER defined in js/mystery.js");
  assert.equal(roomVer[1], mysteryVer[1], "room.js and mystery.js asset versions match");

  const htmlVers = [...indexHtml.matchAll(/\?v=([0-9-]+)"/g)].map((m) => m[1]);
  assert.ok(htmlVers.length >= 10, "index.html uses versioned asset URLs");
  for (const v of htmlVers) {
    assert.equal(v, roomVer[1], `index.html ?v=${v} matches ASSET_VER=${roomVer[1]}`);
  }

  assert.match(indexHtml, /http-equiv="Content-Security-Policy"/);
  assert.match(indexHtml, /https:\/\/www\.youtube-nocookie\.com/);
  assert.match(roomJs, /https:\/\/www\.youtube-nocookie\.com\/embed\//);
  assert.doesNotMatch(roomJs, /[?&]si=/);
});

test("docs: README.md and docs/DEVELOPMENT.md contain no em-dashes or en-dashes", () => {
  for (const rel of ["README.md", "docs/DEVELOPMENT.md"]) {
    const text = read(rel);
    assert.doesNotMatch(text, /[—–]/, `${rel} has no em/en-dashes`);
  }
});
