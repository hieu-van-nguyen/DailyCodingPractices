/*
 * This problem was asked by Google.
 *
 * Suppose we represent our file system by a string in the following manner:
 *
 * The string "dir\n\tsubdir1\n\tsubdir2\n\t\tfile.ext" represents:
 *
 * dir
 *     subdir1
 *     subdir2
 *         file.ext
 *
 * The directory dir contains an empty sub-directory subdir1 and a
 * sub-directory subdir2 containing a file file.ext.
 *
 * The string "dir\n\tsubdir1\n\t\tfile1.ext\n\t\tsubsubdir1\n\tsubdir2\n\t\tsubsubdir2\n\t\t\tfile2.ext"
 * represents:
 *
 * dir
 *     subdir1
 *         file1.ext
 *         subsubdir1
 *     subdir2
 *         subsubdir2
 *             file2.ext
 *
 * The directory dir contains two sub-directories subdir1 and subdir2.
 * subdir1 contains a file file1.ext and an empty second-level sub-directory
 * subsubdir1. subdir2 contains a second-level sub-directory subsubdir2
 * containing a file file2.ext.
 *
 * We are interested in finding the longest (number of characters) absolute
 * path to a file within our file system. For example, in the second example
 * above, the longest absolute path is "dir/subdir2/subsubdir2/file2.ext", and
 * its length is 32 (not including the double quotes).
 *
 * Given a string representing the file system in the above format, return
 * the length of the longest absolute path to a file in the abstracted file
 * system. If there is no file in the system, return 0.
 *
 * Note:
 * The name of a file contains at least a period and an extension.
 * The name of a directory or sub-directory will not contain a period.
 */

"use strict";

/** Counterpart of Java's NoSuchElementException / Python's KeyError. */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

/**
 * Each line's indentation depth (count of leading tabs) tells us where it sits in the tree. We track, per
 * depth, the cumulative path length built so far (a "stack" keyed by depth rather than a literal stack,
 * since a line can jump back to any shallower depth). Directories extend the length at depth+1 (name + a
 * separator); files are only ever candidates for the answer, never extended further.
 *
 * A line indented deeper than any directory seen so far (a malformed file system) throws
 * NoSuchElementError, the counterpart of the Python KeyError.
 *
 * Time Complexity: O(total characters in fs)
 * Space Complexity: O(max depth)
 */
function longestAbsoluteFilePath(fs) {
  if (fs.length === 0) {
    return 0;
  }

  let maxLen = 0;
  const pathLenAtDepth = new Map();
  pathLenAtDepth.set(0, 0);

  for (const line of fs.split("\n")) {
    let depth = 0;
    while (depth < line.length && line[depth] === "\t") {
      depth++;
    }
    const name = line.substring(depth);

    const parentLength = pathLenAtDepth.get(depth);
    if (parentLength === undefined) {
      throw new NoSuchElementError("no directory at depth " + (depth - 1));
    }
    if (name.indexOf(".") >= 0) {
      maxLen = Math.max(maxLen, parentLength + name.length);
    } else {
      pathLenAtDepth.set(depth + 1, parentLength + name.length + 1);
    }
  }

  return maxLen;
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function runTests() {
  const inputs = [
    "dir\n\tsubdir1\n\tsubdir2\n\t\tfile.ext",
    "dir\n\tsubdir1\n\t\tfile1.ext\n\t\tsubsubdir1\n\tsubdir2\n\t\tsubsubdir2\n\t\t\tfile2.ext",
    "dir\n\tsubdir1\n\tsubdir2",       // no files anywhere
    "",
    "a.txt",                           // single file at the root
  ];
  const expecteds = ["dir/subdir2/file.ext".length, 32, 0, 0, "a.txt".length];

  for (let i = 0; i < inputs.length; i++) {
    const result = longestAbsoluteFilePath(inputs[i]);
    check(i + 1, result === expecteds[i], "Expected: " + expecteds[i] + ", Got: " + result);
  }

  // Extra: a malformed indentation jump is reported like the Python KeyError.
  const threw = throwsError(() => longestAbsoluteFilePath("dir\n\t\tfile.ext"), NoSuchElementError);
  check(6, threw, "indentation deeper than any known directory throws NoSuchElementException");

  if (failures > 0) process.exitCode = 1;
}

runTests();
