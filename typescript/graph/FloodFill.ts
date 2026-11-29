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

export {};

/**
 * Iterative DFS from the starting pixel through 4-directionally adjacent pixels that share the starting
 * pixel's original color, recoloring each as it is visited. Recoloring doubles as the visited marker, which is
 * why the case where the new color equals the old one returns immediately -- otherwise nothing would ever look
 * "visited" and the fill would never terminate.
 *
 * The image is an array of rows, each pixel a one-character string. Mutates `image` in place and returns it.
 * A pixel outside the image throws RangeError.
 *
 * Time Complexity: O(rows * cols)
 * Space Complexity: O(rows * cols) for the stack in the worst case
 */
function floodFill(image: string[][], pixel: [number, number], color: string): string[][] {
  const row = pixel[0];
  const col = pixel[1];
  if (!(row >= 0 && row < image.length && col >= 0 && col < image[0].length)) {
    throw new RangeError(`pixel [${pixel.join(", ")}] is outside the image`);
  }

  const original = image[row][col];
  if (original === color) {
    return image;
  }

  const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const stack: [number, number][] = [[row, col]];
  image[row][col] = color;
  while (stack.length > 0) {
    const cell = stack.pop() as [number, number];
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

function toImage(...rows: string[]): string[][] {
  return rows.map((r) => r.split(""));
}

function freshImage(): string[][] {
  return toImage("BBW", "WWW", "WWW", "BBB");
}

function show(image: string[][]): string {
  return `[${image.map((r) => r.join("")).join(", ")}]`;
}

function imagesEqual(a: string[][], b: string[][]): boolean {
  return a.length === b.length && a.every((row, i) => row.length === b[i].length && row.every((p, j) => p === b[i][j]));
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
  let expected = toImage("BBG", "GGG", "GGG", "BBB");
  let image = freshImage();
  let result = floodFill(image, [2, 2], "G");
  check(1, imagesEqual(result, expected) && result === image, `prompt example | Got: ${show(result)}`);

  // Same color as the target: must terminate and leave the image alone.
  image = freshImage();
  result = floodFill(image, [2, 2], "W");
  check(2, imagesEqual(result, freshImage()), "new color equals old color (must terminate, no change)");

  // Filling a region that is walled off by a different color.
  image = freshImage();
  floodFill(image, [0, 0], "X");
  expected = toImage("XXW", "WWW", "WWW", "BBB");
  check(3, imagesEqual(image, expected), `fill stops at differently colored pixels | Got: ${show(image)}`);

  // Diagonal neighbours are NOT adjacent.
  image = toImage("AB", "BA");
  floodFill(image, [0, 0], "Z");
  check(4, imagesEqual(image, toImage("ZB", "BA")), `diagonal pixels are not connected | Got: ${show(image)}`);

  // Single pixel image.
  image = [["A"]];
  floodFill(image, [0, 0], "B");
  check(5, imagesEqual(image, [["B"]]), "1x1 image");

  // Fill the whole image.
  image = toImage("AAA", "AAA");
  floodFill(image, [1, 1], "C");
  check(6, imagesEqual(image, toImage("CCC", "CCC")), "uniform image fills completely");

  try {
    floodFill(freshImage(), [9, 9], "G");
    check(7, false, "pixel outside image | Expected: RangeError, Got: no exception");
  } catch (e: unknown) {
    check(7, e instanceof RangeError, "pixel outside image raises RangeError");
  }

  // The fixture builder returns a brand-new board each call, so earlier tests cannot leak mutations into later ones.
  const a = freshImage();
  const b = freshImage();
  floodFill(a, [2, 2], "G");
  check(8, imagesEqual(b, freshImage()), "boards are independent copies");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
