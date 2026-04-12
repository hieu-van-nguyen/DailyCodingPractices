/*

Given a list of integers and a number K, return which contiguous elements of the list sum to K.
For example, if the list is [1, 2, 3, 4, 5] and K is 9, then it should return [2, 3, 4], since 2 + 3 + 4 = 9

*/

function findSubarrayWithSum(arr, k) {
  let left = 0;
  let sum = 0;

  for (let right = 0; right < arr.length; right++) {
    sum += arr[right];

    // Shrink window if sum > k
    while (sum > k && left <= right) {
      sum -= arr[left];
      left++;
    }

    // Check if we found the target sum
    if (sum === k) {
      return arr.slice(left, right + 1);
    }
  }

  return null; // no subarray found
}

function runTests() {
  const tests = [
    {
      input: { arr: [1, 2, 3, 4, 5], k: 9 },
      expected: [2, 3, 4],
    },
    {
      input: { arr: [1, 1, 1, 1, 1], k: 3 },
      expected: [1, 1, 1],
    },
    {
      input: { arr: [5, 1, 2, 3, 7], k: 6 },
      expected: [5, 1],
    },
    {
      input: { arr: [2, 4, 6], k: 5 },
      expected: null,
    },
    {
      input: { arr: [3, 3, 3], k: 3 },
      expected: [3],
    },
    {
      input: { arr: [], k: 0 },
      expected: null,
    },
  ];

  tests.forEach(({ input, expected }, i) => {
    const result = findSubarrayWithSum(input.arr, input.k);

    const pass =
      JSON.stringify(result) === JSON.stringify(expected);

    console.log(
      `Test ${i + 1}: ${pass ? "PASS" : "FAIL"}`
    );

    if (!pass) {
      console.log("  Input:", input);
      console.log("  Expected:", expected);
      console.log("  Got:", result);
    }
  });
}

runTests();