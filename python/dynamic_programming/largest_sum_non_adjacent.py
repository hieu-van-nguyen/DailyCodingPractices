"""
This problem was asked by Airbnb.

Given a list of integers, write a function that returns the largest sum of
non-adjacent numbers. Numbers can be 0 or negative.

For example, [2, 4, 6, 2, 5] should return 13, since we pick 2, 6, and 5.
[5, 1, 1, 5] should return 10, since we pick 5 and 5.

Follow-up: Can you do this in O(N) time and constant space?

Design note: picking zero numbers is a valid (empty) selection, so an
all-negative input returns 0 rather than the least-negative element.
"""


def largest_sum_non_adjacent(nums):
    """
    Classic "house robber" recurrence, kept to two rolling variables instead
    of a dp array to satisfy the O(N) time / O(1) space follow-up:

    incl = best sum of a selection that ends by taking the current number
    excl = best sum of a selection that skips the current number

    Both start at 0, which is what allows the empty selection (and thus a
    result of 0 for all-negative inputs).

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    incl, excl = 0, 0

    for num in nums:
        incl, excl = excl + num, max(incl, excl)

    return max(incl, excl)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([2, 4, 6, 2, 5], 13),
        ([5, 1, 1, 5], 10),
        ([], 0),
        ([-1, -2, -3], 0),          # all negative -> empty selection wins
        ([0, 0, 0], 0),
        ([5], 5),
        ([3, -5, 3, -5, 3], 9),     # negatives force skipping alternates anyway
    ]

    for i, (nums, expected) in enumerate(test_cases, 1):
        result = largest_sum_non_adjacent(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {nums} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
