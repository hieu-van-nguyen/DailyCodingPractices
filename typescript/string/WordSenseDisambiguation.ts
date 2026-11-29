/*
 * This problem was asked by Quora.
 *
 * Word sense disambiguation is the problem of determining which sense a word
 * takes on in a particular setting, if that word has multiple meanings. For
 * example, in the sentence "I went to get money from the bank", bank probably
 * means the place where people deposit money, not the land beside a river or
 * lake.
 *
 * Suppose you are given a list of meanings for several words, formatted like
 * so:
 *
 * {
 *     "word_1": ["meaning one", "meaning two", ...],
 *     ...
 *     "word_n": ["meaning one", "meaning two", ...]
 * }
 *
 * Given a sentence, most of whose words are contained in the meaning list
 * above, create an algorithm that determines the likely sense of each possibly
 * ambiguous word.
 *
 * (In TypeScript the meaning list is a Map<string, string[]>.)
 */

export {};

const STOP_WORDS: Set<string> = new Set(
  ("a an the of to in on at by for with from and or but is are was were be been am i you he she it we they "
    + "my your his her its our their this that these those as if then so not no do does did have has had")
    .split(" "));

function tokenize(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9']+/g) ?? [];
}

function contentWords(words: string[]): Set<string> {
  const result = new Set<string>();
  for (const word of words) {
    if (!STOP_WORDS.has(word)) {
      result.add(word);
    }
  }
  return result;
}

/**
 * A simplified Lesk algorithm. A word's sense is judged by the company it keeps: for every ambiguous word of
 * the sentence, score each of its meanings by how many content words (everything except common function
 * words like "the" and "of") the meaning's text shares with the REST of the sentence, and pick the meaning
 * with the highest overlap. The word being decided is excluded from its own context, but other ambiguous
 * words count, so "bank" is helped by "money" and "deposit".
 *
 * Ties (including no overlap at all) go to the FIRST listed meaning, so list the most common sense first,
 * the usual dictionary convention.
 *
 * `meanings` maps word to a list of meaning texts; matching is case-insensitive. Returns a map (in
 * order of first occurrence in the sentence) from word to chosen meaning for the words of the sentence that
 * appear in `meanings` (words with an empty list of meanings are skipped; a word appearing twice is
 * decided once).
 *
 * Time Complexity: O(W * M * L) for W sentence words, M meanings each, L words per meaning
 * Space Complexity: O(L)
 */
function disambiguate(sentence: string, meanings: Map<string, string[]>): Map<string, string> {
  const table = new Map<string, string[]>();
  for (const [key, value] of meanings) {
    if (value.length > 0) {
      table.set(key.toLowerCase(), value);
    }
  }
  const words = tokenize(sentence);
  const chosen = new Map<string, string>();
  for (let position = 0; position < words.length; position++) {
    const word = words[position];
    const options = table.get(word);
    if (options === undefined || chosen.has(word)) {
      continue;
    }
    const rest = words.slice(0, position).concat(words.slice(position + 1));
    const context = contentWords(rest);
    let bestScore = -1;
    let bestMeaning = "";
    for (const meaning of options) {
      let overlap = 0;
      for (const w of contentWords(tokenize(meaning))) {
        if (context.has(w)) {
          overlap++;
        }
      }
      if (overlap > bestScore) {
        bestScore = overlap;
        bestMeaning = meaning;
      }
    }
    chosen.set(word, bestMeaning);
  }
  return chosen;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

/** Java Map.toString() style: {a=b, c=d}. */
function fmtMap(m: Map<string, string>): string {
  return `{${[...m].map(([k, v]) => `${k}=${v}`).join(", ")}}`;
}

function startsWith(s: string | undefined, prefix: string): boolean {
  return s !== undefined && s.startsWith(prefix);
}

function main(): void {
  const meanings = new Map<string, string[]>();
  meanings.set("bank", ["a financial institution where people deposit and borrow money",
    "the land beside a river or lake"]);
  meanings.set("bat", ["a flying nocturnal mammal that lives in caves",
    "a wooden club used to hit the ball in baseball"]);
  meanings.set("spring", ["the season after winter with new flowers",
    "a coiled piece of metal that returns to its shape", "a source of water from the ground"]);
  meanings.set("money", ["currency used to buy things"]);

  let result = disambiguate("I went to get money from the bank", meanings);
  check(1, startsWith(result.get("bank"), "a financial institution"),
    `prompt example: bank next to money means the financial institution | Got: ${result.get("bank")}`);

  result = disambiguate("We sat on the bank of the river and watched the lake", meanings);
  check(2, "the land beside a river or lake" === result.get("bank"),
    `river and lake point to the land beside water | Got: ${result.get("bank")}`);

  check(3, startsWith(disambiguate("He swung the bat and hit the ball", meanings).get("bat"), "a wooden club"),
    "hit the ball selects the baseball bat");

  const reversedBat = [...(meanings.get("bat") as string[])].reverse();
  const reordered = new Map<string, string[]>();
  reordered.set("bat", reversedBat);
  result = disambiguate("The bat is a nocturnal mammal that sleeps in caves", reordered);
  check(4, startsWith(result.get("bat"), "a flying"),
    "the animal sense is chosen even when it is listed second (nocturnal, mammal and caves overlap with it)"
    + ` | Got: ${result.get("bat")}`);

  check(5, startsWith(disambiguate("The spring was cold, with winter flowers", meanings).get("spring"), "the season")
    && startsWith(disambiguate("Water came from a spring in the ground", meanings).get("spring"), "a source of water"),
  "three senses: season (winter, flowers), water source (water, ground)");

  result = disambiguate("Nothing here is ambiguous", meanings);
  check(6, result.size === 0, "sentences with no listed word give no decisions");

  result = disambiguate("bank", meanings);
  check(7, startsWith(result.get("bank"), "a financial"),
    "no context at all: ties go to the first listed (most common) sense");

  result = disambiguate("Bank money, BANK river", meanings);
  const keys = [...result.keys()];
  check(8, keys.length === 2 && keys[0] === "bank" && keys[1] === "money",
    `case-insensitive, and a word that occurs twice is decided once | Got: [${keys.join(", ")}]`);

  const withBat = new Map<string, string[]>(meanings);
  withBat.set("bat", ["a flying mammal", "a club to hit the ball"]);
  result = disambiguate("I saw the bat near the bank where people deposit money", withBat);
  check(9, startsWith(result.get("bank"), "a financial") && "a flying mammal" === result.get("bat"),
    `several ambiguous words in one sentence are each decided | Got: ${fmtMap(result)}`);

  const emptyMeanings = new Map<string, string[]>();
  emptyMeanings.set("bank", []);
  check(10, disambiguate("the bank", emptyMeanings).size === 0 && disambiguate("", meanings).size === 0,
    "words with no meanings, and an empty sentence, are skipped");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
