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
