/*
 * This problem was asked by Nvidia.
 *
 * You are given a list of N points (x1, y1), (x2, y2), ..., (xN, yN)
 * representing a polygon. You can assume these points are given in order;
 * that is, you can construct the polygon by connecting point 1 to point 2,
 * point 2 to point 3, and so on, finally looping around to connect point N
 * to point 1.
 *
 * Determine if a new point p lies inside this polygon. (If p is on the
 * boundary of the polygon, you should return False)
 *
 * (In TypeScript a point is a number[] [x, y] and a polygon is a number[][] of such points; "False" is false.)
 */

export {};

type ExactPoint = [bigint, bigint];

/**
 * Ray casting. Shoot a horizontal ray from p towards +x and count the polygon edges it crosses; an odd count
 * means inside. Two details make it robust:
 * - Half-open rule: an edge counts only when exactly one of its ends is strictly above the ray's height
 *   ((a.y > p.y) != (b.y > p.y)). A vertex lying exactly on the ray is then counted once or twice
 *   consistently, and horizontal edges are never counted.
 * - Exact arithmetic: "is the crossing to the right of p?" is decided by the sign of a cross product, with
 *   no division. Python used exact ints/Fractions; here every double is converted exactly to a bigint
 *   (the double times 2^1074, which is an integer for every finite double) and all products and differences are
 *   exact, so the answers are exact for any finite double coordinates (no rounding in the cross product).
 *   Every cross-product term carries the same scale factor 2^2148, so signs and comparisons are unaffected.
 *
 * The boundary is checked first and returns false, as the prompt asks (vertices and edge points are on the
 * boundary).
 *
 * The polygon may be concave and given clockwise or counter-clockwise. At least 3 points are required
 * (RangeError otherwise, as is any non-finite coordinate).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n) for the exact copies of the coordinates (O(1) beyond that)
 */
function pointStrictlyInside(polygon: number[][], p: number[]): boolean {
  if (polygon.length < 3) {
    throw new RangeError("a polygon needs at least 3 points");
  }
  const poly = exactPoints(polygon);
  const pt = exactPoint(p);
  const n = poly.length;

  for (let i = 0; i < n; i++) {
    if (onSegment(poly[i], poly[(i + 1) % n], pt)) {
      return false;
    }
  }

  let inside = false;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const aAbove = a[1] > pt[1];
    const bAbove = b[1] > pt[1];
    if (aAbove !== bAbove) {
      const cross = (b[0] - a[0]) * (pt[1] - a[1]) - (b[1] - a[1]) * (pt[0] - a[0]);
      const crossPositive = cross > 0n;
      const goesUp = b[1] > a[1];
      if (crossPositive === goesUp) { // the crossing lies to the right of p
        inside = !inside;
      }
    }
  }
  return inside;
}

function bigMin(x: bigint, y: bigint): bigint {
  return x < y ? x : y;
}

function bigMax(x: bigint, y: bigint): bigint {
  return x > y ? x : y;
}

function onSegment(a: ExactPoint, b: ExactPoint, p: ExactPoint): boolean {
  const cross = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  if (cross !== 0n) {
    return false; // not on the line through a and b
  }
  return bigMin(a[0], b[0]) <= p[0] && p[0] <= bigMax(a[0], b[0]) &&
    bigMin(a[1], b[1]) <= p[1] && p[1] <= bigMax(a[1], b[1]);
}

/**
 * Independent oracle: the winding number (Sunday's version). Walk the edges and add +1 for each upward edge
 * with p on its left, -1 for each downward edge with p on its right; a non-zero total is inside. Boundary
 * points are screened out the same way as above.
 */
function windingNumberInside(polygon: number[][], p: number[]): boolean {
  const poly = exactPoints(polygon);
  const pt = exactPoint(p);
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    if (onSegment(poly[i], poly[(i + 1) % n], pt)) {
      return false;
    }
  }
  let winding = 0;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const side = (b[0] - a[0]) * (pt[1] - a[1]) - (pt[0] - a[0]) * (b[1] - a[1]);
    if (a[1] <= pt[1] && pt[1] < b[1] && side > 0n) {
      winding++;
    } else if (b[1] <= pt[1] && pt[1] < a[1] && side < 0n) {
      winding--;
    }
  }
  return winding !== 0;
}

function exactPoints(points: number[][]): ExactPoint[] {
  return points.map((point) => exactPoint(point));
}

function exactPoint(point: number[]): ExactPoint {
  if (point.length !== 2) {
    throw new RangeError("a point needs exactly two coordinates");
  }
  const result: bigint[] = [0n, 0n];
  for (let i = 0; i < 2; i++) {
    if (!Number.isFinite(point[i])) {
      throw new RangeError("coordinates must be finite numbers");
    }
    result[i] = exactScaled(point[i]);
  }
  return [result[0], result[1]];
}

const scratch = new DataView(new ArrayBuffer(8));

/** Exact value of a finite double times 2^1074, as a bigint (the smallest subnormal is 2^-1074). */
function exactScaled(x: number): bigint {
  scratch.setFloat64(0, x);
  const bits = scratch.getBigUint64(0);
  const negative = (bits >> 63n) === 1n;
  const exponent = Number((bits >> 52n) & 0x7ffn);
  const fraction = bits & ((1n << 52n) - 1n);
  let mantissa: bigint;
  let shift: number;
  if (exponent === 0) {
    mantissa = fraction; // subnormal: value = fraction * 2^-1074
    shift = 0;
  } else {
    mantissa = fraction | (1n << 52n); // value = mantissa * 2^(exponent - 1075)
    shift = exponent - 1075 + 1074;
  }
  const magnitude = mantissa << BigInt(shift);
  return negative ? -magnitude : magnitude;
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function throwsRangeError(fn: () => void): boolean {
  try {
    fn();
    return false;
  } catch (e: unknown) {
    return e instanceof RangeError;
  }
}

/** Small seeded PRNG (mulberry32); Java's Random stream cannot be reproduced. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rand: () => number, bound: number): number {
  return Math.floor(rand() * bound);
}

function main(): void {
  const square: number[][] = [[0, 0], [4, 0], [4, 4], [0, 4]];
  // A concave "L": the notch is the square from (2, 2) to (4, 4).
  const lShape: number[][] = [[0, 0], [4, 0], [4, 2], [2, 2], [2, 4], [0, 4]];
  const reversedSquare: number[][] = [[0, 4], [4, 4], [4, 0], [0, 0]];
  const triangle: number[][] = [[0, 0], [6, 0], [3, 6]];
  const unitSquare: number[][] = [[0, 0], [1, 0], [1, 1], [0, 1]];

  const names: string[] = [
    "square: centre", "square: outside", "square: on an edge", "square: on the left edge", "square: on a vertex",
    "square: just inside a corner", "square: level with the top edge but outside",
    "square: below the polygon, ray misses",
    "L-shape: inside the vertical arm", "L-shape: inside the horizontal arm", "L-shape: in the notch, outside",
    "L-shape: ray runs along the notch's horizontal edge", "L-shape: on the inner corner",
    "L-shape: ray passes through vertices, outside to the left", "clockwise square: centre", "triangle: inside",
    "triangle: outside, same height as the apex", "rational coordinates",
  ];
  const polygons: number[][][] = [
    square, square, square, square, square, square, square, square,
    lShape, lShape, lShape, lShape, lShape, lShape, reversedSquare, triangle, triangle, unitSquare,
  ];
  const points: number[][] = [
    [2, 2], [5, 2], [4, 2], [0, 3], [0, 0], [1, 1], [6, 4], [2, -1],
    [1, 3], [3, 1], [3, 3], [1, 2], [2, 2], [-1, 2], [2, 2], [3, 2], [7, 6], [0.5, 0.5],
  ];
  const expected: boolean[] = [
    true, false, false, false, false, true, false, false,
    true, true, false, true, false, false, true, true, false, true,
  ];

  let number = 0;
  for (let i = 0; i < names.length; i++) {
    number++;
    const result = pointStrictlyInside(polygons[i], points[i]);
    check(number, result === expected[i], `${names[i]} (${points[i][0]}, ${points[i][1]}) | Expected: ` +
      `${expected[i]}, Got: ${result}`);
  }

  number++;
  check(number, throwsRangeError(() => pointStrictlyInside([[0, 0], [1, 1]], [0, 0])),
    "fewer than 3 points raises RangeError (IllegalArgumentException in Java)");

  number++;
  const rng = mulberry32(55);
  let bad = 0;
  let insideSeen = 0;
  let outsideSeen = 0;
  for (let round = 0; round < 300; round++) {
    // A star-shaped (hence simple) polygon: points at increasing angles, random radii.
    const count = nextInt(rng, 7) + 3;
    const angles: number[] = new Array<number>(count);
    for (let i = 0; i < count; i++) {
      angles[i] = rng() * 2 * Math.PI;
    }
    angles.sort((x, y) => x - y);
    const polygon: number[][] = new Array<number[]>(count);
    const distinct = new Set<string>();
    for (let i = 0; i < count; i++) {
      const r = nextInt(rng, 8) + 2;
      polygon[i] = [Math.round(Math.cos(angles[i]) * r) + 0, Math.round(Math.sin(angles[i]) * r) + 0]; // + 0 turns -0 into 0
      distinct.add(`${polygon[i][0]},${polygon[i][1]}`);
    }
    if (distinct.size < 3) {
      continue;
    }
    for (let j = 0; j < 20; j++) {
      const point = [nextInt(rng, 21) - 10, nextInt(rng, 21) - 10];
      const result = pointStrictlyInside(polygon, point);
      if (result) {
        insideSeen++;
      } else {
        outsideSeen++;
      }
      if (result !== windingNumberInside(polygon, point)) {
        bad++;
      }
    }
  }
  const ok = bad === 0 && insideSeen > 100 && outsideSeen > 100;
  check(number, ok, `random polygons: ray casting equals the winding-number oracle (${insideSeen} inside, ` +
    `${outsideSeen} outside) | Bad: ${bad}`);

  number++;
  const big = 1e18;
  const huge: number[][] = [[0, 0], [big, 0], [big, big], [0, big]];
  let hugeOk = pointStrictlyInside(huge, [big / 2, big / 2]) &&
    !pointStrictlyInside(huge, [big, big / 2]) &&
    !pointStrictlyInside(huge, [big + 128, big / 2]);
  // A long, nearly flat edge: (5e17, 0.5) lies exactly on it, (1, 0.9) is inside the sliver.
  const sliver: number[][] = [[0, 0], [big, 1], [0, 1]];
  hugeOk = hugeOk && !pointStrictlyInside(sliver, [big / 2, 0.5]) && pointStrictlyInside(sliver, [1, 0.9]);
  check(number, hugeOk, "very large coordinates are handled exactly");

  number++;
  check(number, throwsRangeError(() => pointStrictlyInside(square, [NaN, 1])),
    "a NaN coordinate raises RangeError (IllegalArgumentException in Java)");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
