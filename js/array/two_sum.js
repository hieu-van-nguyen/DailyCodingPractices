/*

Given a list of numbers and a number k, return whether any two numbers from the list add up to k.
For example, given [10, 15, 3, 7] and k of 17, return true since 10 + 7 is 17.

*/

function hasPairWithSum(nums, k) {
  const seen = new Set();

  for (const num of nums) {
    const complement = k - num;

    if (seen.has(complement)) {
      return true;
    }

    seen.add(num);
  }

  return false;
}

function runTests() {
  const tests = [
    {
      nums: [10, 15, 3, 7],
      k: 17,
      expected: true, // 10 + 7
    },
    {
      nums: [1, 2, 3, 4],
      k: 8,
      expected: false,
    },
    {
      nums: [5, 5],
      k: 10,
      expected: true, // 5 + 5
    },
    {
      nums: [],
      k: 5,
      expected: false,
    },
    {
      nums: [0, -1, 2, -3, 1],
      k: -2,
      expected: true, // -3 + 1
    },
    {
      nums: [1],
      k: 2,
      expected: false,
    },
    {
      nums: [2, 4, 6, 8],
      k: 12,
      expected: true, // 4 + 8
    },
  ];

  tests.forEach(({ nums, k, expected }, index) => {
    const result = hasPairWithSum(nums, k);
    console.log(
      `Test ${index + 1}:`,
      result === expected ? "PASS" : "FAIL",
      `| Expected: ${expected}, Got: ${result}`
    );
  });
}

runTests();