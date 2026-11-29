/*
 * Good morning! Here's your coding interview problem for today.
 *
 * Given a 2-D matrix representing an image, a location of a pixel in the
 * screen and a color C, replace the color of the given pixel and all
 * adjacent same colored pixels with C.
 *
 * For example, given the following matrix, and location pixel of (2, 2),
 * and 'G' for green:
 *
 * B B W
 * W W W
 * W W W
 * B B B
 *
 * Becomes
 *
 * B B G
 * G G G
 * G G G
 * B B B
 */

"use strict";

/**
 * Iterative DFS from the starting pixel through 4-directionally adjacent pixels that share the starting
 * pixel's original color, recoloring each as it is visited. Recoloring doubles as the visited marker, which is
 * why the case where the new color equals the old one returns immediately -- otherwise nothing would ever look
 * "visited" and the fill would never terminate.
 *
 * Mutates image (an Array of Arrays of 1-char strings) in place and returns it. A pixel outside the image
 * throws RangeError (Java: IndexOutOfBoundsException).
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(rows * cols) for the stack in the worst case
 */
function floodFill(image, pixel, color) {
  const row = pixel[0];
  const col = pixel[1];
  if (!(row >= 0 && row < image.length && col >= 0 && col < image[0].length)) {
    throw new RangeError("pixel [" + pixel.join(", ") + "] is outside the image");
  }

  const original = image[row][col];
  if (original === color) {
    return image;
  }

  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const stack = [[row, col]];
  image[row][col] = color;
  while (stack.length > 0) {
    const cell = stack.pop();
    for (const d of directions) {
      const nr = cell[0] + d[0];
      const nc = cell[1] + d[1];
      if (nr >= 0 && nr < image.length && nc >= 0 && nc < image[0].length && image[nr][nc] === original) {
        image[nr][nc] = color;
        stack.push([nr, nc]);
      }
    }
  }
  return image;
}

/** "BBW" -> ["B", "B", "W"] (Java: String.toCharArray()). */
function toCharArray(s) {
  return s.split("");
}

function freshImage() {
  return [toCharArray("BBW"), toCharArray("WWW"), toCharArray("WWW"), toCharArray("BBB")];
}

function show(image) {
  return "[" + image.map((row) => row.join("")).join(", ") + "]";
}

function deepEquals(a, b) {
  return a.length === b.length && a.every((row, i) => row.length === b[i].length && row.every((c, j) => c === b[i][j]));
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
  } catch (e) {
    return e instanceof ErrorClass;
  }
  return false;
}

function runTests() {
  let expected = [toCharArray("BBG"), toCharArray("GGG"), toCharArray("GGG"), toCharArray("BBB")];
  let image = freshImage();
  let result = floodFill(image, [2, 2], "G");
  check(1, deepEquals(result, expected) && result === image, "prompt example | Got: " + show(result));

  // Same color as the target: must terminate and leave the image alone.
  image = freshImage();
  result = floodFill(image, [2, 2], "W");
  check(2, deepEquals(result, freshImage()), "new color equals old color (must terminate, no change)");

  // Filling a region that is walled off by a different color.
  image = freshImage();
  floodFill(image, [0, 0], "X");
  expected = [toCharArray("XXW"), toCharArray("WWW"), toCharArray("WWW"), toCharArray("BBB")];
  check(3, deepEquals(image, expected), "fill stops at differently colored pixels | Got: " + show(image));

  // Diagonal neighbours are NOT adjacent.
  image = [toCharArray("AB"), toCharArray("BA")];
  floodFill(image, [0, 0], "Z");
  check(4, deepEquals(image, [toCharArray("ZB"), toCharArray("BA")]), "diagonal pixels are not connected | Got: " + show(image));

  // Single pixel image.
  image = [["A"]];
  floodFill(image, [0, 0], "B");
  check(5, deepEquals(image, [["B"]]), "1x1 image");

  // Fill the whole image.
  image = [toCharArray("AAA"), toCharArray("AAA")];
  floodFill(image, [1, 1], "C");
  check(6, deepEquals(image, [toCharArray("CCC"), toCharArray("CCC")]), "uniform image fills completely");

  check(7, throwsError(() => floodFill(freshImage(), [9, 9], "G"), RangeError), "pixel outside image raises RangeError");

  // The fixture builder returns a brand-new board each call, so earlier tests cannot leak mutations into later ones.
  const a = freshImage();
  const b = freshImage();
  floodFill(a, [2, 2], "G");
  check(8, deepEquals(b, freshImage()), "boards are independent copies");

  if (failures > 0) process.exitCode = 1;
}

runTests();
