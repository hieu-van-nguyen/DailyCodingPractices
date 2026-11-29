/*
 * This problem was asked by Cisco.
 *
 * Given an unsigned 8-bit integer, swap its even and odd bits. The 1st and
 * 2nd bit should be swapped, the 3rd and 4th bit should be swapped, and so
 * on.
 *
 * For example, 10101010 should be 01010101. 11100010 should be 11010001.
 *
 * Bonus: Can you do this in one line?
 */

export {};

/**
 * Swaps the even and odd bits of an unsigned 8-bit integer.
 *
 * 0xAA (10101010) selects the odd-position bits and 0x55 (01010101) the even-position ones. Shifting the
 * first group right by one and the second left by one swaps each adjacent pair; OR-ing recombines them.
 * Masking before shifting keeps the result inside 8 bits. (The body is the one-line bonus solution.)
 *
 * The value is passed as a number in 0..255 (there is no unsigned byte type); throws an Error
 * (the Java IllegalArgumentException) if n is outside that range.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function swapEvenOddBits(n: number): number {
  if (n < 0 || n > 0xff) {
    throw new Error("n must be an unsigned 8-bit integer (0..255)");
  }
  return ((n & 0xaa) >> 1) | ((n & 0x55) << 1);
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function bin8(v: number): string {
  return v.toString(2).padStart(8, "0");
}

function main(): void {
  const cases: number[][] = [
    [0b10101010, 0b01010101],
    [0b11100010, 0b11010001],
    [0b00000000, 0b00000000],
    [0b11111111, 0b11111111],
    [0b00000001, 0b00000010],
    [0b00000010, 0b00000001],
    [0b01000000, 0b10000000],
    [0b00001111, 0b00001111],
  ];

  let number = 0;
  for (const c of cases) {
    number++;
    const result = swapEvenOddBits(c[0]);
    check(number, result === c[1], `n=${bin8(c[0])} | Expected: ${bin8(c[1])}, Got: ${bin8(result)}`);
  }

  for (const bad of [256, -1]) {
    number++;
    try {
      swapEvenOddBits(bad);
      check(number, false, `n=${bad} | Expected: IllegalArgumentException, Got: no exception`);
    } catch (expected: unknown) {
      check(number, expected instanceof Error, `n=${bad} raises IllegalArgumentException`);
    }
  }

  // Extra Java check: exhaustive over all 256 inputs against a bit-by-bit swap.
  number++;
  let mismatches = 0;
  for (let n = 0; n < 256; n++) {
    let expected = 0;
    for (let pair = 0; pair < 4; pair++) {
      const low = (n >> (2 * pair)) & 1;
      const high = (n >> (2 * pair + 1)) & 1;
      expected |= (low << (2 * pair + 1)) | (high << (2 * pair));
    }
    if (swapEvenOddBits(n) !== expected) {
      mismatches++;
    }
  }
  check(number, mismatches === 0, `all 256 inputs match a pair-by-pair swap | Mismatches: ${mismatches}`);

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
