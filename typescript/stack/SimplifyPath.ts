/*
 * This problem was asked by Quora.
 *
 * Given an absolute pathname that may have . or .. as part of it, return
 * the shortest standardized path.
 *
 * For example, given "/usr/bin/../bin/./scripts/../", return "/usr/bin/"
 */

export {};

/**
 * Process the components left to right with a stack: "" and "." change nothing (they come from doubled
 * slashes and the current directory), ".." pops the last directory if there is one (at the root it stays at
 * the root, as in a real file system), and anything else is pushed. Joining the stack gives the result.
 *
 * The prompt's expected output keeps a trailing slash ("/usr/bin/"). By default (trailingSlash is null)
 * the slash is kept only when the input shows it was written as a directory, i.e. it ends in "/", "/." or
 * "/..", so a result is never longer than it needs to be: "/a/b/c" stays "/a/b/c". Pass true or false to
 * force either form. The root is always "/".
 *
 * Throws an Error when the path is not absolute.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
function simplifyPath(path: string, trailingSlash: boolean | null = null): string {
  if (!path.startsWith("/")) {
    throw new Error("path must be absolute");
  }

  const keepSlash: boolean =
    trailingSlash !== null
      ? trailingSlash
      : path.endsWith("/") || path.endsWith("/.") || path.endsWith("/..");

  const stack: string[] = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") {
      continue;
    }
    if (part === "..") {
      if (stack.length > 0) {
        stack.pop();
      }
    } else {
      stack.push(part);
    }
  }

  if (stack.length === 0) {
    return "/";
  }
  return "/" + stack.join("/") + (keepSlash ? "/" : "");
}

/**
 * Independent oracle: a port of Python's `posixpath.normpath` for absolute paths (never produces a
 * trailing slash).
 */
function posixNormpath(path: string): string {
  let initialSlashes = path.startsWith("/") ? 1 : 0;
  // POSIX gives exactly two leading slashes a special meaning; three or more collapse to one.
  if (initialSlashes === 1 && path.startsWith("//") && !path.startsWith("///")) {
    initialSlashes = 2;
  }
  const newComps: string[] = [];
  for (const comp of path.split("/")) {
    if (comp === "" || comp === ".") {
      continue;
    }
    const lastIsDots = newComps.length > 0 && newComps[newComps.length - 1] === "..";
    if (comp !== ".." || (initialSlashes === 0 && newComps.length === 0) || lastIsDots) {
      newComps.push(comp);
    } else if (newComps.length > 0) {
      newComps.pop();
    }
  }
  let joined = newComps.join("/");
  if (initialSlashes > 0) {
    joined = "/".repeat(initialSlashes) + joined;
  }
  return joined === "" ? "." : joined;
}

// --- Test Suite ---

// mulberry32 PRNG (stream differs from java.util.Random).
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

// List.toString() style: [a, b]
function fmt(items: unknown[]): string {
  return "[" + items.join(", ") + "]";
}

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function main(): void {
  const cases: [string, string][] = [
    ["/usr/bin/../bin/./scripts/../", "/usr/bin/"],
    ["/", "/"],
    ["/a/b/c", "/a/b/c"], // no trailing slash in, none out
    ["/a/./b/./c/", "/a/b/c/"],
    ["/a//b///c", "/a/b/c"],
    ["/..", "/"], // cannot go above the root
    ["/../../a", "/a"],
    ["/a/b/../../..", "/"],
    ["/a/b/..", "/a/"], // ends in "..": written as a directory
    ["/a/b/.", "/a/b/"],
    ["/a/../b/../c", "/c"],
    ["/home/./user/../docs/./notes.txt", "/home/docs/notes.txt"],
    ["/a/.../b", "/a/.../b"], // "..." is an ordinary name
  ];

  let testNumber = 0;
  for (const c of cases) {
    testNumber++;
    const result = simplifyPath(c[0]);
    check(testNumber, result === c[1], `"${c[0]}" | Expected: "${c[1]}", Got: "${result}"`);
  }

  testNumber++;
  const forcedOff = simplifyPath("/usr/bin/../bin/./scripts/../", false);
  const forcedOn = simplifyPath("/a/b", true);
  check(
    testNumber,
    forcedOff === "/usr/bin" && forcedOn === "/a/b/",
    `trailingSlash can be forced either way | Expected: (/usr/bin, /a/b/), Got: (${forcedOff}, ${forcedOn})`,
  );

  testNumber++;
  try {
    simplifyPath("usr/bin");
    check(testNumber, false, "relative path | Expected: Error");
  } catch (e: unknown) {
    check(testNumber, e instanceof Error, "relative path raises Error");
  }

  testNumber++;
  const rng = mulberry32(42);
  const choices = ["a", "b", "c", ".", "..", ""];
  const bad: string[] = [];
  for (let round = 0; round < 500; round++) {
    const count = nextInt(rng, 10);
    // Same as Python's "/" + "/".join(parts): each part is preceded by a slash, and no parts gives "/".
    let sb = "";
    for (let i = 0; i < count; i++) {
      sb += "/" + choices[nextInt(rng, choices.length)];
    }
    const path = count === 0 ? "/" : sb;
    if (path.startsWith("//") && !path.startsWith("///")) {
      continue; // POSIX gives exactly two leading slashes a special meaning
    }
    const expected = posixNormpath(path);
    if (simplifyPath(path, false) !== expected) {
      bad.push(path + " -> " + expected);
    }
  }
  check(
    testNumber,
    bad.length === 0,
    `500 seeded random paths match posixpath.normpath | Bad: ${fmt(bad.slice(0, Math.min(2, bad.length)))}`,
  );

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
