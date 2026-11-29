/*
 * This problem was asked by Facebook.
 *
 * Given the mapping a = 1, b = 2, ... z = 26, and an encoded message, count
 * the number of ways it can be decoded.
 *
 * For example, the message '111' would give 3, since it could be decoded as
 * 'aaa', 'ka', and 'ak'.
 *
 * You can assume that the messages are decodable. For example, '001' is not
 * allowed.
 */

export {};

/**
 * Bottom-up DP where dp[i] is the number of ways to decode message[:i]. At each position, a single digit
 * contributes dp[i-1] ways if it is nonzero (a lone '0' can't stand alone), and the last two digits
 * contribute dp[i-2] ways if they form a valid 10-26 pair.
 *
 * A null or empty message gives 0. The result is a 64-bit bigint like Java's long (it grows like a
 * Fibonacci number, so it is exact for messages of up to about 90 digits; beyond that it wraps as in Java).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1) (two rolling variables instead of a full dp array)
 */
function decodeWays(message: string | null): bigint {
  if (message === null || message.length === 0) {
    return 0n;
  }

  const n = message.length;
  // dp[i-2], dp[i-1] rolled into twoBack / oneBack
  let twoBack = 1n; // dp[0]: empty prefix, one way
  let oneBack = message.charAt(0) !== "0" ? 1n : 0n; // dp[1]

  for (let i = 2; i <= n; i++) {
    let ways = 0n;
    const oneDigit = message.charAt(i - 1);
    const twoDigit = message.substring(i - 2, i);

    if (oneDigit !== "0") {
      ways += oneBack;
    }

    if (twoDigit >= "10" && twoDigit <= "26") {
      ways += twoBack;
    }

    twoBack = oneBack;
    oneBack = BigInt.asIntN(64, ways);
  }

  return oneBack;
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
  // The problem guarantees inputs are always decodable (e.g. '001' is
  // disallowed), so every case below is a well-formed encoded message.
  const messages: string[] = ["111", "12", "226", "10", "27", "1", ""];
  const expected: bigint[] = [3n, 2n, 3n, 1n, 1n, 1n, 0n];
  for (let i = 0; i < messages.length; i++) {
    const result = decodeWays(messages[i]);
    check(i + 1, result === expected[i], `Input: '${messages[i]}' | Expected: ${expected[i]}, Got: ${result}`);
  }

  check(messages.length + 1, decodeWays(null) === 0n, "null message is treated like the empty message | Expected: 0");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
