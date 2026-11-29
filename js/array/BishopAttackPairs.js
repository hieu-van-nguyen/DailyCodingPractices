/**
 * This problem was asked by Google.
 *
 * On our special chessboard, two bishops attack each other if they share
 * the same diagonal. This includes bishops that have another bishop
 * located between them, i.e. bishops can attack through pieces.
 *
 * You are given N bishops, represented as {row, col} tuples on a M by M chessboard. Write a function to count the number of pairs of bishops that attack each other. The ordering of the pair doesn't matter: (1, 2) is considered the same as (2, 1).
 */

/**
 * Counts the pairs of bishops that share a diagonal.
 *
 * @param {Array<{r: number, c: number}>} bishops An array of bishop positions.
 * @returns {number} The total number of attacking pairs.
 *
 * Time Complexity: O(n), where n is the number of bishops
 * Space Complexity: O(n), for the diagonal group counts
 */
function countAttackingPairs(bishops) {
    // Keys: row - col (main diagonal), row + col (anti-diagonal)
    const diag1Counts = new Map();
    const diag2Counts = new Map();

    for (const bishop of bishops) {
        // diag1: row - col
        let key1 = bishop.r - bishop.c;
        let count1 = diag1Counts.get(key1) || 0;
        diag1Counts.set(key1, count1 + 1);

        // diag2: row + col
        let key2 = bishop.r + bishop.c;
        let count2 = diag2Counts.get(key2) || 0;
        diag2Counts.set(key2, count2 + 1);
    }

    let total = 0;

    // Count pairs for diag1 (row - col)
    for (const count of diag1Counts.values()) {
        total += combinations(count);
    }

    // Count pairs for diag2 (row + col)
    for (const count of diag2Counts.values()) {
        total += combinations(count);
    }

    return total;
}

/**
 * Calculates combinations (n choose 2) = n * (n - 1) / 2.
 * @param {number} count The group size.
 * @returns {number} The number of pairs.
 */
function combinations(count) {
    // Since count is small (max N), regular number math is fine.
    return Math.floor(count * (count - 1) / 2);
}

// --- Test Suite ---

let failures = 0;

/**
 * Helper to check test results and count failures.
 * @param {number} number Test number.
 * @param {boolean} ok Pass/fail status.
 * @param {string} description Test description.
 */
function check(number, ok, description) {
    console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
    if (!ok) {
        failures++;
    }
}

/**
 * Runs all built-in tests for countAttackingPairs.
 */
function runTests() {
    global.failures = 0;
    console.log("--- Starting countAttackingPairs Tests ---");

    // Test 1: Prompt example
    const bishops1 = [
        { r: 0, c: 0 }, // Group 1: r-c=0, r+c=0
        { r: 1, c: 2 }, // Group 2: r-c=-1, r+c=3
        { r: 2, c: 2 }, // Group 3: r-c=0, r+c=4
        { r: 4, c: 0 }  // Group 4: r-c=4, r+c=4
    ];
    // Diag1: {0: 2 (0,0 and 2,2), -1: 1, 4: 1} -> pairs: 1 + 0 + 0 = 1
    // Diag2: {0: 1, 3: 1, 4: 2 (1,2 and 4,0)} -> pairs: 0 + 0 + 1 = 1. WAIT: (2,2) and (4,0) are not on the same anti-diag.
    // Let's manually check the example pairs:
    // 1. (0, 0) and (2, 2): r-c=0 (Count 2). Pairs = 1.
    // 2. (1, 2) and (2, 2): No shared diagonal.
    // 3. (4, 0) and (0, 0): r+c=4 (Count 2). Pairs = 1.
    // Total expected: 2.

    // Let's re-trace the example's pairs:
    // Bishops: B1(0,0), B2(1,2), B3(2,2), B4(4,0)
    // Diag1 (r-c): 0: {B1, B3}, -1: {B2}, 4: {B4}. Pairs: (2*1/2) + 0 + 0 = 1.
    // Diag2 (r+c): 0: {B1}, 3: {B2}, 4: {B3, B4}. Pairs: 0 + 0 + (2*1/2) = 1.
    // Total = 1 + 1 = 2. The logic is correct.

    let result1 = countAttackingPairs(bishops1);
    check(1, result1 === 2, `Prompt example | Expected: 2, Got: ${result1}`);

    // Test 2: No shared diagonals
    const noPairs = [
        { r: 0, c: 0 },
        { r: 0, c: 3 },
        { r: 3, c: 1 }
    ];
    let result2 = countAttackingPairs(noPairs);
    check(2, result2 === 0, `No shared diagonals | Expected: 0, Got: ${result2}`);

    // Test 3: 4 bishops on one diagonal (r-c=0)
    const sameDiag = [
        { r: 0, c: 0 },
        { r: 1, c: 1 },
        { r: 2, c: 2 },
        { r: 3, c: 3 }
    ];
    let result3 = countAttackingPairs(sameDiag);
    check(3, result3 === 6, `4 bishops on one diagonal | Expected: 6, Got: ${result3}`);

    // Test 4: Single bishop
    check(4, countAttackingPairs([{ r: 0, c: 0 }]) === 0, "Single bishop | Expected: 0");

    // Test 5: No bishops
    check(5, countAttackingPairs([]) === 0, "No bishops | Expected: 0");
}

// Run tests when the script is executed
runTests();