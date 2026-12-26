/* THE FOUR WALLS: codes.
 * One lookup table each for Braille and Morse, the cipher, and every answer the
 * puzzles check against. Clues on screen are drawn from these constants, so a
 * clue cannot drift away from its answer. tests/codes.test.js encodes each
 * answer and decodes it back.
 */
(() => {
  "use strict";

  /* ---------------------------------------------------------------- Braille
   * Six dots in two columns. Dots 1-2-3 run down the left, 4-5-6 down the right.
   * A cell is the string of its raised dots, so "123" is the cell for L. */
  const FIRST_TEN = {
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

  const addDots = (cell, extra) => [...new Set([...cell, ...extra])].sort().join("");

  const BRAILLE = { ...FIRST_TEN };
  // k to t are the first ten letters with dot three added.
  [...Object.keys(FIRST_TEN)].forEach((ch, i) => {
    BRAILLE["klmnopqrst"[i]] = addDots(FIRST_TEN[ch], "3");
  });
  // u v x y z are a to e with dots three and six added. w will not follow the rule.
  ["a", "b", "c", "d", "e"].forEach((ch, i) => {
    BRAILLE["uvxyz"[i]] = addDots(FIRST_TEN[ch], "36");
  });
  BRAILLE.w = "2456";

  const DOT_AT = { 1: [0, 0], 2: [0, 1], 3: [0, 2], 4: [1, 0], 5: [1, 1], 6: [1, 2] };

  // A 2x3 cell as an inline SVG. Raised dots are solid; the rest are a faint ring.
  function brailleCellSVG(cell, cls = "") {
    const raised = new Set(cell.split(""));
    const dots = [1, 2, 3, 4, 5, 6]
      .map((n) => {
        const [col, row] = DOT_AT[n];
        const cx = Number((3.4 + col * 5.4).toFixed(1));
        const cy = Number((3.2 + row * 5.4).toFixed(1));
        return raised.has(String(n))
          ? `<circle cx="${cx}" cy="${cy}" r="2.1" class="dot-up"/>`
          : `<circle cx="${cx}" cy="${cy}" r="1.5" class="dot-flat"/>`;
      })
      .join("");
    return `<svg class="braille-cell ${cls}" viewBox="0 0 12 17" aria-hidden="true">${dots}</svg>`;
  }

  function decodeBraille(cell) {
    return Object.keys(BRAILLE).find((ch) => BRAILLE[ch] === cell) || null;
  }

  // The primer shows a to j in full and gives the rule for the rest.
  function brailleChartHTML(letters) {
    return `<div class="primer-grid">${letters
      .map((ch) => `<span class="primer-cell">${brailleCellSVG(BRAILLE[ch])}<b>${ch}</b></span>`)
      .join("")}</div>`;
  }

  /* ----------------------------------------------------------------- Morse */
  const MORSE = {
    a: ".-",
    b: "-...",
    c: "-.-.",
    d: "-..",
    e: ".",
    f: "..-.",
    g: "--.",
    h: "....",
    i: "..",
    j: ".---",
    k: "-.-",
    l: ".-..",
    m: "--",
    n: "-.",
    o: "---",
    p: ".--.",
    q: "--.-",
    r: ".-.",
    s: "...",
    t: "-",
    u: "..-",
    v: "...-",
    w: ".--",
    x: "-..-",
    y: "-.--",
    z: "--..",
  };

  const MORSE_BY_CODE = Object.fromEntries(Object.entries(MORSE).map(([ch, code]) => [code, ch]));

  // Letters are separated by a single space, words by " / ".
  function encodeMorse(text) {
    return text
      .toLowerCase()
      .split(/\s+/)
      .map((word) =>
        word
          .split("")
          .map((ch) => MORSE[ch])
          .filter(Boolean)
          .join(" "),
      )
      .filter(Boolean)
      .join(" / ");
  }

  function decodeMorseLetter(code) {
    return MORSE_BY_CODE[code] || null;
  }

  // A torn card: the common letters are printed, a few are missing.
  function morseCardHTML(missing) {
    return `<div class="morse-card">${Object.keys(MORSE)
      .filter((ch) => !missing.includes(ch))
      .map((ch) => `<span><b>${ch.toUpperCase()}</b> ${MORSE[ch]}</span>`)
      .join("")}</div>`;
  }

  /* ---------------------------------------------------------------- Cipher
   * Vigenère on letters only. The key repeats, one letter per letter. */
  const A = "A".charCodeAt(0);
  function vigenere(text, key, sign = 1) {
    const k = key.toUpperCase();
    let j = 0;
    return text
      .toUpperCase()
      .replace(/[^A-Z]/g, "")
      .split("")
      .map((ch) => {
        const shift = (k.charCodeAt(j++ % k.length) - A) * sign;
        return String.fromCharCode(A + ((((ch.charCodeAt(0) - A + shift) % 26) + 26) % 26));
      })
      .join("");
  }

  /* -------------------------------------------------------------- Answers */
  const ANSWERS = {
    // The four jars, read left to right, spell the word the operator kept for a lamp.
    jarWord: "LAMP",
    // The typewriter page is enciphered with that word, repeated.
    cipherKey: "LAMP",
    cipherPlain: "PICTURE",
    cipherText: vigenere("PICTURE", "LAMP"),
    // The radio's message. Its words, in order, are the order to count the house.
    message: "COUNT DOORS JARS FRAMES LANTERNS",
    get order() {
      return this.message.split(" ").slice(1);
    },
    // Letters that are missing from the torn Morse card on the radio pad.
    missingFromCard: ["c", "u", "j", "f", "l"],
    // The photograph's clock, read by eye: the short hand has just passed the three.
    photoTime: { h: 3, m: 15 },
  };

  const CODES = {
    BRAILLE,
    MORSE,
    brailleCellSVG,
    brailleChartHTML,
    decodeBraille,
    encodeMorse,
    decodeMorseLetter,
    morseCardHTML,
    vigenere,
    ANSWERS,
  };

  if (typeof window !== "undefined") window.CODES = CODES;
  if (typeof module !== "undefined") module.exports = CODES;
})();
