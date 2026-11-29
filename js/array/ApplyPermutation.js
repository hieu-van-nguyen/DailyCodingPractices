/**
 * This problem was asked by Twitter.
 *
 * A permutation can be specified by an array P, where P[i] represents the
 * location of the element at i in the permutation. For example, [2, 1, 0]
 * represents the permutation where elements at the index 0 and 2 are
 * swapped.
 *
 * Given an array and a permutation, apply the permutation to the array. For
 * example, given the array ["a", "b", "c"] and the permutation [2, 1, 0],
 * return ["c", "b", "a"]
 */

/**
 * Applies the permutation to the items and returns a new array.
 *
 * @param {Array<any>} items The original items array.
 * @param {number[]} permutation The permutation array (permutation[i] is the NEW position of the element currently at index i).
 * @returns {Array<any>} A new array with elements reordered by the permutation.
 * @throws {Error} If the lengths differ or the permutation is not a rearrangement of 0..n-1.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 * @template T
 */
function applyPermutation(items, permutation) {
    const n = items.length;

    if (permutation.length !== n) {
        throw new Error("Permutation and items must have the same length.");
    }
    if (!isRearrangement(permutation, n)) {
        throw new Error("Permutation must contain each index 0..n-1 exactly once.");
    }

    // Initialize result array with placeholder values
    const result = new Array(n).fill(undefined);

    // result[permutation[i]] = items[i]
    for (let i = 0; i < n; i++) {
        const destination = permutation[i];
        result[destination] = items[i];
    }
    return result;
}

/**
 * Checks if the permutation array is a valid rearrangement of 0 to n-1.
 * @param {number[]} permutation
 * @param {number} n
 * @returns {boolean}
 */
function isRearrangement(permutation, n) {
    if (permutation.length !== n) return false;

    const seen = new Array(n).fill(false);
    for (const destination of permutation) {
        if (destination < 0 || destination >= n || seen[destination]) {
            return false;
        }
        seen[destination] = true;
    }
    return true;
}

/**
 * The permutation that undoes {@code permutation}: inverse[permutation[i]] = i.
 * @param {number[]} permutation
 * @returns {number[]} The inverse permutation.
 */
function invertPermutation(permutation) {
    const n = permutation.length;
    const inverse = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
        const destination = permutation[i];
        inverse[destination] = i;
    }
    return inverse;
}

// --- Test Suite ---

/**
 * Helper to check test results and count failures.
 * @param {number} number Test number.
 * @param {boolean} ok Pass/fail status.
 * @param {string} description Test description.
 */
function check(number, ok, description) {
    console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
    if (!ok) {
        global.failures++;
    }
}

/**
 * Runs all built-in tests for ApplyPermutation.
 * Note: Using global.failures to accumulate results.
 */
function runTests() {
    global.failures = 0;
    console.log("--- Starting ApplyPermutation Tests ---");

    // Test 1: Prompt example
    let result1 = applyPermutation(["a", "b", "c"], [2, 1, 0]);
    check(1, JSON.stringify(result1) === JSON.stringify(["c", "b", "a"]), `prompt example | Expected: ["c", "b", "a"], Got: ${JSON.stringify(result1)}`);

    // Test 2: 3-cycle
    let result2 = applyPermutation(["a", "b", "c"], [1, 2, 0]);
    check(2, JSON.stringify(result2) === JSON.stringify(["c", "a", "b"]), "a 3-cycle: a -> 1, b -> 2, c -> 0 | Expected: [c, a, b], Got: " + JSON.stringify(result2));

    // Test 3: Empty list
    check(3, applyPermutation([], []).length === 0, "empty");

    // Test 4: Identity permutation
    check(4, JSON.stringify(applyPermutation([5, 6, 7], [0, 1, 2])) === JSON.stringify([5, 6, 7]), "identity permutation");

    // Test 5: Inverse permutation restores original
    let letters = ["w", "x", "y", "z"];
    let permutation = [3, 0, 2, 1];
    let result5 = applyPermutation(applyPermutation(letters, permutation), invertPermutation(permutation));
    let ok5 = JSON.stringify(result5) === JSON.stringify(letters);
    check(5, ok5, "the inverse permutation restores the original");

    // Test 6: Input is not modified
    let source = ["a", "b", "c"];
    applyPermutation(source, [2, 1, 0]);
    let ok6 = JSON.stringify(source) === JSON.stringify(["a", "b", "c"]);
    check(6, ok6, "input is not modified");

    // Test 7-12: Invalid permutations
    const badItems = [[1, 2, 3], [1, 2, 3], [1, 2]];
    const badPermutations = [[0, 0, 1], [0, 1], [1, 2]];
    for (let c = 0; c < badItems.length; c++) {
        const number = 7 + c;
        const items = badItems[c];
        const bad = badPermutations[c];
        try {
            applyPermutation(items, bad);
            check(number, false, `invalid permutation ${JSON.stringify(bad)} | Expected: Error`);
        } catch (e) {
            if (e.message.includes("Permutation must contain each index")) {
                check(number, true, `invalid permutation ${JSON.stringify(bad)} raises Error`);
            } else {
                 check(number, false, `invalid permutation ${JSON.stringify(bad)} raised wrong error: ${e.message}`);
            }
        }
    }

    // Test 13: Random checks (Seed 32)
    let bad = 0;
    let firstBad = "[]";
    for (let round = 0; round < 200; round++) {
        const n = Math.floor(Math.random() * 10);
        const items = Array.from({ length: n }, () => Math.floor(Math.random() * 100));

        // Create a random permutation
        const order = Array.from({ length: n }, (_, i) => i);
        // Simple shuffle logic
        for (let i = n - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]];
        }
        const p = order;

        // Apply permutation and verify
        let placed;
        try {
            placed = applyPermutation(items, p);
        } catch (e) {
             // Should not happen if order is generated correctly
             continue;
        }

        let good = true;
        for (let i = 0; i < n; i++) {
            // Check if result[p[i]] == items[i]
            if (placed[p[i]] !== items[i]) {
                good = false;
                break;
            }
        }

        if (!good) {
            if (bad === 0) {
                firstBad = `items${JSON.stringify(items)} with ${JSON.stringify(p)}`;
            }
            bad++;
        }
    }
    check(10, bad === 0, `200 seeded random permutations place every element where P says | Bad: ${JSON.stringify(bad === 0 ? "[]" : firstBad)}`);
}

// Run tests when the script is executed
runTests();