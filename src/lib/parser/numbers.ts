/**
 * Hungarian number words -> numbers. Handles compounds written as one word
 * ("huszonöt", "kétszázötven", "ezerkétszáz"), "fél", "másfél", and "X és fél".
 */

const ONES: [string, number][] = [
  ["kettő", 2],
  ["kettö", 2],
  ["egy", 1],
  ["két", 2],
  ["három", 3],
  ["négy", 4],
  ["öt", 5],
  ["hat", 6],
  ["hét", 7],
  ["nyolc", 8],
  ["kilenc", 9],
];

const TENS: [string, number][] = [
  ["tizen", 10],
  ["tíz", 10],
  ["huszon", 20],
  ["húsz", 20],
  ["harminc", 30],
  ["negyven", 40],
  ["ötven", 50],
  ["hatvan", 60],
  ["hetven", 70],
  ["nyolcvan", 80],
  ["kilencven", 90],
];

function parseBelowHundred(s: string): [number, string] {
  let rest = s;
  let total = 0;
  for (const [w, v] of TENS) {
    if (rest.startsWith(w)) {
      total += v;
      rest = rest.slice(w.length);
      break;
    }
  }
  for (const [w, v] of ONES) {
    if (rest.startsWith(w)) {
      total += v;
      rest = rest.slice(w.length);
      break;
    }
  }
  return [total, rest];
}

function parseBelowThousand(s: string): [number, string] {
  let rest = s;
  let total = 0;
  // "kétszáz", "száz", "háromszáz"
  const [mult, afterMult] = parseBelowHundred(rest);
  if (afterMult.startsWith("száz")) {
    total += (mult || 1) * 100;
    rest = afterMult.slice(4);
  }
  const [small, afterSmall] = parseBelowHundred(rest);
  total += small;
  rest = afterSmall;
  return [total, rest];
}

/** Parses a single word ("huszonöt") to a number, or null if it is not a pure number word. */
export function parseNumberWord(word: string): number | null {
  const w = word.toLowerCase();
  if (!w) return null;
  if (w === "fél") return 0.5;
  if (w === "másfél") return 1.5;
  if (w === "nulla") return 0;
  let rest = w;
  let total = 0;
  // thousands: "ezer", "kétezer", "ezerkétszáz"
  const [th, afterTh] = parseBelowThousand(rest);
  if (afterTh.startsWith("ezer")) {
    total += (th || 1) * 1000;
    rest = afterTh.slice(4);
    const [r, after] = parseBelowThousand(rest);
    total += r;
    rest = after;
  } else {
    total = th;
    rest = afterTh;
  }
  // "kétszázat", "ötöt", "hármat" style accusative endings are rare in dictation of quantities; allow trailing "-t"/"-at"/"-et"/"-öt"
  if (rest && !/^[aeoö]?t$/.test(rest)) return null;
  if (total === 0) return null;
  return total;
}

/**
 * Replaces number words in a sentence with digits, e.g.
 * "huszonöt négyzetméter" -> "25 négyzetméter", "két és fél óra" -> "2.5 óra".
 */
export function replaceNumberWords(text: string): string {
  // "két és fél" / "három és fél" -> handled before single words
  let out = text.replace(/(\p{L}+)\s+és\s+fél\b/giu, (m, w: string) => {
    const n = parseNumberWord(w);
    return n != null ? String(n + 0.5) : m;
  });
  out = out.replace(/\p{L}+/gu, (w) => {
    const n = parseNumberWord(w);
    return n != null ? String(n) : w;
  });
  return out;
}
