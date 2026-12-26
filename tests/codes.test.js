// Run with: node --test tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../js/codes.js");

const { BRAILLE, MORSE, ANSWERS } = C;

test("braille: a to j are the printed first row", () => {
  const row = {
    a: "1",
    b: "12",
    c: "14",
    d: "145",
    e: "15",
    f: "124",
    g: "1245",
    h: "125",
    i: "24",
    j: "245",
  };
  for (const [ch, cell] of Object.entries(row)) assert.equal(BRAILLE[ch], cell, ch);
});

test("braille: the rule for k to z, against the standard cells", () => {
  const standard = {
    k: "13",
    l: "123",
    m: "134",
    n: "1345",
    o: "135",
    p: "1234",
    q: "12345",
    r: "1235",
    s: "234",
    t: "2345",
    u: "136",
    v: "1236",
    x: "1346",
    y: "13456",
    z: "1356",
    w: "2456",
  };
  for (const [ch, cell] of Object.entries(standard)) assert.equal(BRAILLE[ch], cell, ch);
});

test("braille: every letter encodes and decodes back", () => {
  for (const ch of "abcdefghijklmnopqrstuvwxyz") {
    assert.equal(C.decodeBraille(BRAILLE[ch]), ch, ch);
  }
});

test("braille: the jar word is spelled by cells the primer teaches", () => {
  const cells = ANSWERS.jarWord
    .toLowerCase()
    .split("")
    .map((ch) => BRAILLE[ch]);
  assert.deepEqual(cells, ["123", "1", "134", "1234"]);
  assert.equal(ANSWERS.jarWord, "LAMP");
});

test("morse: every letter encodes and decodes back", () => {
  for (const ch of "abcdefghijklmnopqrstuvwxyz") {
    assert.equal(C.decodeMorseLetter(MORSE[ch]), ch, ch);
  }
});

test("morse: the radio message encodes and decodes back", () => {
  const tx = C.encodeMorse(ANSWERS.message);
  const words = tx.split(" / ").map((w) =>
    w
      .split(" ")
      .map((code) => C.decodeMorseLetter(code))
      .join(""),
  );
  assert.equal(words.join(" ").toUpperCase(), ANSWERS.message);
});

test("morse: the card leaves out exactly the letters the message needs and the card lacks", () => {
  const needed = new Set(ANSWERS.message.toLowerCase().replace(/ /g, "").split(""));
  for (const ch of ANSWERS.missingFromCard) assert.ok(needed.has(ch), `${ch} is in the message`);
  const onCard = Object.keys(MORSE).filter((ch) => !ANSWERS.missingFromCard.includes(ch));
  assert.ok(onCard.length >= 20);
});

test("cipher: the typewriter line decrypts back to the answer", () => {
  assert.equal(ANSWERS.cipherText, "AIOIFRQ");
  assert.equal(C.vigenere(ANSWERS.cipherText, ANSWERS.cipherKey, -1), ANSWERS.cipherPlain);
  assert.equal(C.vigenere(ANSWERS.cipherPlain, ANSWERS.cipherKey), ANSWERS.cipherText);
});

test("order: the radio's words are exactly the four things to count", () => {
  assert.deepEqual(ANSWERS.order, ["DOORS", "JARS", "FRAMES", "LANTERNS"]);
});

test("braille: SVG cell viewBox encloses every dot without clipping or float noise", () => {
  const svg = C.brailleCellSVG("123456");
  const vb = svg.match(/viewBox="0 0 (\d+(?:\.\d+)?) (\d+(?:\.\d+)?)"/);
  assert.ok(vb, "SVG has viewBox");
  const [, w, h] = vb.map(Number);
  const circles = [...svg.matchAll(/cx="([^"]+)" cy="([^"]+)" r="([^"]+)"/g)];
  assert.equal(circles.length, 6);
  for (const [, cxStr, cyStr, rStr] of circles) {
    assert.ok(!cxStr.includes("0000"), `clean cx: ${cxStr}`);
    assert.ok(!cyStr.includes("0000"), `clean cy: ${cyStr}`);
    const [cx, cy, r] = [Number(cxStr), Number(cyStr), Number(rStr)];
    assert.ok(cx - r >= 0 && cx + r <= w, `dot x=${cx} r=${r} within width ${w}`);
    assert.ok(cy - r >= 0 && cy + r <= h, `dot y=${cy} r=${r} within height ${h}`);
  }
});

test("morse: unknown characters and extra whitespace never emit undefined", () => {
  const encoded = C.encodeMorse("  SOS!  123  OK? ");
  assert.equal(encoded, "... --- ... / --- -.-");
  assert.ok(!encoded.includes("undefined"));
});

test("morse: missingFromCard has unique valid letters omitted from morseCardHTML", () => {
  const unique = new Set(ANSWERS.missingFromCard);
  assert.equal(unique.size, ANSWERS.missingFromCard.length);
  const html = C.morseCardHTML(ANSWERS.missingFromCard);
  for (const ch of Object.keys(MORSE)) {
    const present = html.includes(`<b>${ch.toUpperCase()}</b>`);
    assert.equal(present, !unique.has(ch), `card presence for ${ch}`);
  }
});

test("decoders and vigenere handle invalid or mixed-case input cleanly", () => {
  assert.equal(C.decodeBraille("999"), null);
  assert.equal(C.decodeMorseLetter("........"), null);
  const enc = C.vigenere("Hello, World! 1986", "Lamp");
  assert.equal(C.vigenere(enc, "LAMP", -1), "HELLOWORLD");
});
