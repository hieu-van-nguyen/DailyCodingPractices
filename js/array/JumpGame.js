/**
 * This problem was asked by Pinterest.
 *
 * Given an integer array where each number represents the maximum number of hops
 * you can make from that index, determine whether you can reach the last index starting
 * at index 0.
 *
 * For example, [2, 0, 1, 0] should return true, while [1, 1, 0, 1] should return false.
 *
 * This problem was asked by Google.
 *
 * You are given an array of nonnegative integers. Let's say you start at
 * the beginning of the array and are trying to advance to the end. You can
 * advance at most, the number of steps that you're currently on. Determine
 * whether you can get to the end of the array.
 *
 * For example, given the array [1, 3, 1, 2, 0, 1], we can go from indices
 * 0 -> 1 -> 3 -> 5, so return true.
 *
 * Given the array [1, 2, 1, 0, 0], we can't reach the end, so return false.
 */

/**
 * Determines if the last index of the array is reachable from index 0.
 * Uses a greedy approach by tracking the maximum reachable index (farthest).
 *
 * @param {number[]} nums The array where nums[i] is the max hop count from index i.
 * @returns {boolean} True if the end is reachable, false otherwise.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
function canReachEnd(nums) {
    if (nums.length <= 1) {
        return true;
    }

    let farthest = 0;
    const lastIndex = nums.length - 1;

    for (let i = 0; i < nums.length; i++) {
        // If the current index 'i' is beyond the farthest point we could reach,
        // it means we are stuck and cannot proceed.
        if (i > farthest) {
            return false;
        }

        // Update the farthest reach: it's the max of the current farthest,
        // or the reach from the current position (i + nums[i]).
        farthest = Math.max(farthest, i + nums[i]);

        // If our reach covers or passes the last index, we succeeded.
        if (farthest >= lastIndex) {
            return true;
        }
    }

    return false;
}

// --- Test Suite ---
function runTests() {
    let failures = 0;
    const testCases = [
        // { nums: [2, 0, 1, 0], expected: true, description: "Basic case: can reach end" }
        { nums: [2, 0, 1, 0], expected: true, description: "Basic case: can reach end" },
        // { nums: [1, 1, 0, 1], expected: false, description: "Cannot reach end" }
        { nums: [1, 1, 0, 1], expected: false, description: "Cannot reach end" },
        // { nums: [0], expected: true, description: "Single element array" }
        { nums: [0], expected: true, description: "Single element array" },
        // { nums: [], expected: true, description: "Empty array (conceptually true)" }
        { nums: [], expected: true, description: "Empty array" },
        // { nums: [3, 2, 1, 0, 4], expected: false, description: "Stalls at 0" }
        { nums: [3, 2, 1, 0, 4], expected: false, description: "Stalls at 0" },
        // { nums: [2, 3, 1, 1, 4], expected: true, description: "Reaches end early" }
        { nums: [2, 3, 1, 1, 4], expected: true, description: "Reaches end early" },
        // { nums: [1, 0], expected: true, description: "Reaches end (only 2 elements)" }
        { nums: [1, 0], expected: true, description: "Reaches end (only 2 elements)" },
        // { nums: [0, 1], expected: false, description: "Stuck at index 0" }
        { nums: [0, 1], expected: false, description: "Stuck at index 0" },
        // { nums: [1, 3, 1, 2, 0, 1], expected: true, description: "Example from problem statement" },
        { nums: [1, 3, 1, 2, 0, 1], expected: true, description: "Example path: 0->1->3->5" },
        // { nums: [1, 2, 1, 0, 0], expected: false, description: "Cannot reach end (internal zero gap)" }
        { nums: [1, 2, 1, 0, 0], expected: false, description: "Cannot reach end" }
    ];

    console.log("--- Running JumpGame Tests ---");
    let passedCount = 0;

    testCases.forEach((test, index) => {
        const result = canReachEnd(test.nums);
        const passed = result === test.expected;
        const status = passed ? "PASS" : "FAIL";
        console.log(`Test ${index + 1}: ${status} | ${test.description} | Expected: ${test.expected}, Got: ${result}`);
        if (passed) {
            passedCount++;
        } else {
            failures++;
        }
    });

    console.log("\n--- Test Summary ---");
    console.log(`Passed: ${passedCount}/${testCases.length}`);
    if (failures > 0) {
        console.error(`FAILURES: ${failures} test(s) failed.`);
        // Mimic exit failure for clarity
        process.exit(1);
    } else {
        console.log("All tests passed successfully!");
    }
}

// Execute the tests when the file is run
runTests();