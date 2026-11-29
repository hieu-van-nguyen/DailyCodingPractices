"""
This problem was asked by Google.

Given an array of integers where every integer occurs three times except
for one integer, which only occurs once, find and return the
non-duplicated integer.

For example, given [6, 1, 3, 3, 3, 6, 6], return 1. Given
[13, 19, 13, 13], return 19.

Do this in O(N) time and O(1) space.

Note: this implementation assumes non-negative integers. Python integers
are arbitrary-precision, so the bitwise trick below (which relies on a
fixed-width two's-complement representation) would need an explicit width
mask to also support negative inputs correctly.
"""


def single_number(nums):
    """
    Tracks, per bit position, how many numbers seen so far have that bit
    set -- but only modulo 3, using two accumulators instead of 32
    separate counters. `ones` holds bits that have appeared exactly once
    (mod 3) since being last cleared; `twos` holds bits that have
    appeared exactly twice (mod 3). A bit cycles ones -> twos -> cleared
    as it's seen a 1st, 2nd, and 3rd time, so any bit still set in `ones`
    after processing every number belongs to the singleton.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    ones, twos = 0, 0

    for num in nums:
        ones = (ones ^ num) & ~twos
        twos = (twos ^ num) & ~ones

    return ones


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([6, 1, 3, 3, 3, 6, 6], 1),
        ([13, 19, 13, 13], 19),
        ([0, 0, 0, 5], 5),
        ([42], 42),
        ([2, 2, 2, 7, 7, 7, 9], 9),
    ]

    for i, (nums, expected) in enumerate(test_cases, 1):
        result = single_number(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {nums} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
