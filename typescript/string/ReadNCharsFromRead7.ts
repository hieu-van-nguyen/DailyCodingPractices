/*
 * This problem was asked by Microsoft.
 *
 * Using a read7() method that returns 7 characters from a file, implement
 * readN(n) which reads n characters.
 *
 * For example, given a file with the content "Hello world", three read7()
 * returns "Hello w", "orld" and then "".
 */

export {};

/**
 * Wraps a read7()-like primitive and buffers whatever it over-reads so later readN() calls can pick up
 * exactly where the previous one left off. The buffer is the crux of the problem: a read7() chunk rarely
 * lines up with the caller's requested n, so leftover characters from one call must persist as state into
 * the next.
 *
 * Time Complexity: O(n) per readN(n) call (amortized across read7() calls, each character is buffered
 * and consumed exactly once)
 * Space Complexity: O(1) extra beyond the up-to-6-character buffer
 */
class FileReader {
  private readonly read7: () => string | null;
  private buffer: string = "";
  private exhausted: boolean = false;

  constructor(read7: () => string | null) {
    this.read7 = read7;
  }

  /** Reads up to n characters (fewer only when the file ends); n <= 0 returns "". */
  readN(n: number): string {
    let result = "";
    let remaining = n;

    while (remaining > 0) {
      if (this.buffer.length > 0) {
        const count = Math.min(remaining, this.buffer.length);
        result += this.buffer.substring(0, count);
        this.buffer = this.buffer.substring(count);
        remaining -= count;
      } else if (!this.exhausted) {
        const chunk = this.read7();
        if (chunk === null || chunk.length === 0) {
          this.exhausted = true;
        } else {
          this.buffer = chunk;
        }
      } else {
        break;
      }
    }

    return result;
  }
}

/** Builds a read7()-like function that walks through a fixed string. */
function makeRead7(content: string): () => string {
  let position = 0;
  return (): string => {
    const end = Math.min(content.length, position + 7);
    const chunk = content.substring(position, end);
    position += chunk.length;
    return chunk;
  };
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  // Reproduces the prompt's exact read7() sequence: "Hello w", "orld", "".
  const prompt = makeRead7("Hello world");
  check(
    1,
    prompt() === "Hello w" && prompt() === "orld" && prompt() === "",
    'makeRead7 yields the prompt\'s chunks "Hello w", "orld", ""',
  );

  const reader = new FileReader(makeRead7("Hello world"));

  const result1 = reader.readN(3);
  check(2, result1 === "Hel", `readN(3) | Expected: Hel, Got: "${result1}"`);

  // Leftover "lo w" from the first read7() call must carry over.
  const result2 = reader.readN(3);
  check(3, result2 === "lo ", `readN(3) (buffered leftover) | Expected: 'lo ', Got: "${result2}"`);

  // Remaining content is "world" (5 chars); asking for 10 should yield just those 5.
  const result3 = reader.readN(10);
  check(4, result3 === "world", `readN(10) past end of file | Expected: world, Got: "${result3}"`);

  // Further reads after exhaustion return empty.
  const result4 = reader.readN(5);
  check(5, result4 === "", `readN(5) after exhaustion | Expected: '', Got: "${result4}"`);

  // A single readN() call spanning multiple read7() calls.
  const reader2 = new FileReader(makeRead7("abcdefghij"));
  const result5 = reader2.readN(9);
  check(6, result5 === "abcdefghi", `readN(9) spanning two read7() calls | Expected: abcdefghi, Got: "${result5}"`);

  // Extra: n = 0 and negative n read nothing and consume nothing.
  const reader3 = new FileReader(makeRead7("abc"));
  check(
    7,
    reader3.readN(0) === "" && reader3.readN(-2) === "" && reader3.readN(5) === "abc",
    'readN(0) and readN(-2) return "" without consuming input',
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
