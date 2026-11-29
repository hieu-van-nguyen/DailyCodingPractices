/*
 * This problem was asked by Microsoft.
 *
 * Implement a URL shortener with the following methods:
 *
 * shorten(url), which shortens the url into a six-character alphanumeric
 * string, such as zLg6wl.
 * restore(short), which expands the shortened string into the original
 * url. If no such shortened string exists, return null.
 *
 * Hint: What if we enter the same URL twice?
 */

export {};

const ALPHABET: string = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const CODE_LENGTH: number = 6;

function randomCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += ALPHABET.charAt(Math.floor(Math.random() * ALPHABET.length));
  }
  return code;
}

class UrlShortener {
  private readonly urlToCode: Map<string, string> = new Map();
  private readonly codeToUrl: Map<string, string> = new Map();
  private readonly codeGenerator: () => string;

  /**
   * Not a hashing-based scheme (there is no hash of the URL -- just a random code with collision detection and
   * retry); it lives alongside FileSyncDelta under hashing/ because both solve "two resources need a short,
   * collision-aware mapping between each other."
   *
   * Keeps two maps so both directions are O(1): url -> short code, and short code -> url. shorten() is
   * idempotent per the prompt's hint -- shortening the same url twice returns the same code instead of minting
   * (and leaking) a new one.
   *
   * Uses the given generator for new codes (tests force collisions this way); null/undefined means random codes.
   *
   * Time Complexity: O(1) expected per call (random-code collisions are rare; the retry loop terminates in
   * O(1) expected tries)
   * Space Complexity: O(n), one entry pair per shortened url
   */
  constructor(codeGenerator: (() => string) | null = null) {
    this.codeGenerator = codeGenerator !== null ? codeGenerator : randomCode;
  }

  /** Returns the six-character code for the url; the same url always gets the same code. */
  shorten(url: string): string {
    const existing = this.urlToCode.get(url);
    if (existing !== undefined) {
      return existing;
    }

    let code = this.codeGenerator();
    while (this.codeToUrl.has(code)) {
      code = this.codeGenerator();
    }

    this.urlToCode.set(url, code);
    this.codeToUrl.set(code, url);
    return code;
  }

  /** Returns the original url for the code, or null if no such code was issued. */
  restore(shortCode: string): string | null {
    const url = this.codeToUrl.get(shortCode);
    return url === undefined ? null : url;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function isValidCode(code: string): boolean {
  if (code.length !== CODE_LENGTH) {
    return false;
  }
  for (const c of code) {
    if (ALPHABET.indexOf(c) < 0) {
      return false;
    }
  }
  return true;
}

function main(): void {
  const shortener = new UrlShortener();

  const code1 = shortener.shorten("https://example.com/a");
  check(1, isValidCode(code1), `shorten() returns a 6-char alphanumeric code | Got: ${code1}`);

  const restored1 = shortener.restore(code1);
  check(2, "https://example.com/a" === restored1, `restore() round-trips | Expected: https://example.com/a, Got: ${restored1}`);

  const code2 = shortener.shorten("https://example.com/a");
  check(3, code2 === code1, `shorten() is idempotent | Expected: ${code1}, Got: ${code2}`);

  const missing = shortener.restore("zzzzzz");
  check(4, missing === null, `restore(unknown) | Expected: null, Got: ${missing}`);

  const forced: string[] = ["AAAAAA", "AAAAAA", "BBBBBB"];
  const collisionShortener = new UrlShortener(() => forced.shift() as string);
  const firstCode: string = collisionShortener.shorten("https://a.com");
  const secondCode: string = collisionShortener.shorten("https://b.com");
  const collisionHandled = secondCode !== firstCode && firstCode === "AAAAAA" && secondCode === "BBBBBB";
  check(5, collisionHandled, `Collision retry yields distinct codes | first=${firstCode}, second=${secondCode}`);
  check(6, "https://b.com" === collisionShortener.restore("BBBBBB"), "Second url restores correctly after collision retry");

  const many = new UrlShortener();
  const codes = new Set<string>();
  let allValid = true;
  let allRestore = true;
  for (let i = 0; i < 20_000; i++) {
    const url = `https://example.com/page/${i}`;
    const code = many.shorten(url);
    allValid = allValid && isValidCode(code);
    allRestore = allRestore && url === many.restore(code);
    codes.add(code);
  }
  check(7, allValid && allRestore && codes.size === 20_000,
    `20000 distinct urls get 20000 distinct valid codes that all restore | Distinct: ${codes.size}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
