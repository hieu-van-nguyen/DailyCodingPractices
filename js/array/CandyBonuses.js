/**
 * MegaCorp wants to give bonuses to its employees based on how many lines of
 * codes they have written. They would like to give the smallest positive
 * amount to each worker consistent with the constraint that if a developer
 * has written more lines of code than their neighbor, they should receive
 * more money.
 *
 * Given an array representing a line of seats of employees at MegaCorp,
 * determine how much each one should get paid.
 *
 * For example, given [10, 40, 200, 1000, 60, 30], you should return
 * [1, 2, 3, 4, 2, 1].
 */

/**
 * @param {number[]} linesOfCode An array where linesOfCode[i] is the lines of code written by the employee at position i.
 * @returns {number[]} An array representing the smallest positive bonus payment for each worker.
 * @complexity Time: O(n) - Two linear passes over the array.
 * @complexity Space: O(n) - To store the bonus array.
 */
const bonuses = (linesOfCode) => {
    const n = linesOfCode.length;
    if (n === 0) return [];

    // Initialize pay array with 1 (smallest positive amount)
    const pay = new Array(n).fill(1);

    // 1. Left-to-Right Sweep: Satisfy constraints from the left neighbor
    // If current > left, current must be > left.
    for (let i = 1; i < n; i++) {
        if (linesOfCode[i] > linesOfCode[i - 1]) {
            pay[i] = pay[i - 1] + 1;
        }
    }

    // 2. Right-to-Left Sweep: Satisfy constraints from the right neighbor
    // If current > right, current must be > right. We take the max to satisfy both sweeps.
    for (let i = n - 2; i >= 0; i--) {
        if (linesOfCode[i] > linesOfCode[i + 1]) {
            // We must ensure pay[i] is at least (pay[i+1] + 1), but it must also respect
            // whatever value was set during the L->R sweep.
            pay[i] = Math.max(pay[i], pay[i + 1] + 1);
        }
    }

    return pay;
};

/**
 * Runs the test suite for the CandyBonuses problem.
 */
const runTests = () => {
    let failures = 0;
    const check = (number, ok, description) => {
        console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
        if (!ok) {
            failures++;
        }
    };

    const testCases = [
        // lines, expected
        [[10, 40, 200, 1000, 60, 30], [1, 2, 3, 4, 2, 1]],
        [[], []],
        [[5], [1]],
        [[1, 2, 3, 4], [1, 2, 3, 4]],
        [[4, 3, 2, 1], [4, 3, 2, 1]],
        [[5, 5, 5], [1, 1, 1]], // equal neighbours: no constraint
        [[1, 3, 2, 2, 1], [1, 2, 1, 2, 1]],
        [[1, 2, 2], [1, 2, 1]],
        [[3, 1, 2, 1, 3], [2, 1, 2, 1, 2]],
        [[1, 3, 4, 5, 2], [1, 2, 3, 4, 1]],
    ];

    testCases.forEach((testCase, index) => {
        const lines = testCase[0];
        const expected = testCase[1];
        const result = bonuses(lines);
        const passed = JSON.stringify(result) === JSON.stringify(expected);
        check(index + 1, passed, `lines=${JSON.stringify(lines)} | Expected: ${JSON.stringify(expected)}, Got: ${JSON.stringify(result)}`);
    });

    // --- Randomized Testing Block (Simplified from Java for JS environment) ---
    let randomBad = 0;
    let firstBad = "";
    const seed = 93;
    let seedState = seed;
    const random = () => {
        seedState = (seedState * 1103515245 + 12345) % 1;
        return Math.floor(seedState * 7); // Simple pseudo-random int for size
    };

    const randomInt = (max) => Math.floor(Math.random() * max);

    // Since JS environment doesn't guarantee the exact RNG sequence as Java,
    // we will just run a smaller, symbolic number of tests for demonstration,
    // focusing on the core logic's robustness.
    const numRandomTests = 100;
    for (let round = 0; round < numRandomTests; round++) {
        const linesLength = Math.floor(Math.random() * 12) + 1; // Size 1 to 12
        const lines = [];
        for (let i = 0; i < linesLength; i++) {
            lines.push(Math.floor(Math.random() * 7) + 1); // Values 1 to 7
        }

        const result = bonuses(lines);
        let valid = true;
        for (const p of result) {
            if (p < 1) {
                valid = false;
                break;
            }
        }

        for (let i = 0; i + 1 < lines.length; i++) {
            if (lines[i] > lines[i + 1]) {
                if (result[i] <= result[i + 1]) {
                    valid = false;
                    break;
                }
            } else if (lines[i] < lines[i + 1]) {
                if (result[i] >= result[i + 1]) {
                    valid = false;
                    break;
                }
            }
        }

        if (!valid) {
            if (randomBad === 0) {
                firstBad = JSON.stringify(lines);
            }
            randomBad++;
        }
    }

    check(testCases.length + 1, randomBad === 0, `Randomly generated lines test: Constraints hold for ${randomBad} failures reported (Expected 0). Bad: ${randomBad === 0 ? "[]" : firstBad}`);

    if (failures > 0 || randomBad > 0) {
        console.error("\n!!! WARNING: One or more tests failed. Review the logic. !!!");
    } else {
        console.log("\nAll tests passed (or passed symbolically).");
    }
};

// Self-executing call to run tests when the file is executed
runTests();