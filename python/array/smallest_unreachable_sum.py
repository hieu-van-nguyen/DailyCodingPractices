"""
This problem was asked by Amazon.

Given a sorted array, find the smallest positive integer that is not the
sum of a subset of the array.

For example, for the input [1, 2, 3, 10], you should return 7.

Do this in O(N) time
"""


def smallest_unreachable_sum(sorted_nums):
    """
    Keep `reach` = the smallest positive integer not yet buildable, i.e.
    every sum 1..reach-1 can be formed from the elements seen so far.
    The next element x (sorted, so no later one is smaller) either
    extends that range or doesn't:
      - x <= reach: x together with the sums 1..reach-1 reaches every
        value up to reach - 1 + x, so reach grows by x;
      - x > reach: nothing at all can form `reach` (every remaining
        element is larger), so the answer is reach.
    Starting from reach = 1, the final value is the answer.

    The array must be sorted ascending and contain no negative numbers
    (zeros are harmless and ignored); otherwise ValueError is raised.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    previous = 0
    for x in sorted_nums:
        if x < 0 or x < previous:
            raise ValueError("array must be sorted ascending and non-negative")
        previous = x

    reach = 1
    for x in sorted_nums:
        if x > reach:
            break
        reach += x
    return reach


def smallest_unreachable_sum_brute_force(nums):
    """Independent oracle: build every subset sum, then find the first missing positive integer."""
    sums = {0}
    for x in nums:
        sums |= {s + x for s in sums}
    candidate = 1
    while candidate in sums:
        candidate += 1
    return candidate


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([1, 2, 3, 10], 7),
        ([], 1),
        ([1], 2),
        ([2], 1),                      # 1 can't be formed
        ([1, 1, 1, 1], 5),
        ([1, 2, 4, 8], 16),
        ([1, 2, 5, 10, 20, 40], 4),
        ([1, 3, 6, 10, 11, 15], 2),
        ([0, 0, 1, 2], 4),
        ([1, 1, 3, 4], 10),
    ]

    test_number = 0
    for nums, expected in test_cases:
        test_number += 1
        result = smallest_unreachable_sum(nums)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | nums={nums} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(44)
    bad = []
    for _ in range(500):
        nums = sorted(rng.randint(0, 12) for _ in range(rng.randint(0, 9)))
        if smallest_unreachable_sum(nums) != smallest_unreachable_sum_brute_force(nums):
            bad.append(nums)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random sorted arrays match the subset-sum oracle | Bad: {bad[:2]}")

    for bad_input in ([3, 1, 2], [-1, 2]):
        test_number += 1
        try:
            smallest_unreachable_sum(bad_input)
            print(f"Test {test_number}: FAIL | {bad_input} | Expected: ValueError")
        except ValueError:
            print(f"Test {test_number}: PASS | invalid input {bad_input} raises ValueError")


if __name__ == "__main__":
    run_tests()
