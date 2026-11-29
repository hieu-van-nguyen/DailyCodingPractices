"""
This problem was asked by Facebook.

Given an integer n, find the next biggest integer with the same number of
1-bits on. For example, given the number 6 (0110 in binary), return 9
(1001)
"""


def next_with_same_bit_count(n):
    """
    Gosper's hack. Look at the lowest block of consecutive 1s in n; the
    next larger number with the same number of 1s moves the top bit of that
    block one position up (turning the 0 above it into a 1) and slides the
    block's remaining 1s down to the very bottom:
        rightmost = n & -n                  # lowest set bit
        ripple    = n + rightmost           # the lowest block of 1s becomes 0s, carrying a 1 above it
        ones      = ((n ^ ripple) >> 2) // rightmost    # the leftover 1s of the block, pushed to the bottom
        result    = ripple | ones
    For 6 = 0110: rightmost = 0010, ripple = 1000, n ^ ripple = 1110,
    >> 2 = 0011, // rightmost = 0001, result = 1001 = 9.

    Python integers are unbounded, so a larger number always exists for
    n > 0. For n = 0 there is no number with zero 1-bits above it: None is
    returned. Negative n raises ValueError.

    Time Complexity: O(1) word operations
    Space Complexity: O(1)
    """
    if n < 0:
        raise ValueError("n must not be negative")
    if n == 0:
        return None
    rightmost = n & -n
    ripple = n + rightmost
    ones = ((n ^ ripple) >> 2) // rightmost
    return ripple | ones


def next_with_same_bit_count_by_search(n):
    """Independent oracle: count up from n + 1 until the number of 1-bits matches."""
    target = bin(n).count("1")
    candidate = n + 1
    while bin(candidate).count("1") != target:
        candidate += 1
    return candidate


# --- Test Suite ---

def run_tests():
    test_cases = [(6, 9), (1, 2), (2, 4), (3, 5), (5, 6), (7, 11), (9, 10), (12, 17), (8, 16), (14, 19), (0b1011, 0b1101)]
    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = next_with_same_bit_count(n)
        print(f"Test {test_number}: {'PASS' if result == expected == next_with_same_bit_count_by_search(n) else 'FAIL'} | n={n} ({n:b}) | Expected: {expected}, Got: {result}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if next_with_same_bit_count(0) is None else 'FAIL'} | zero has no larger number with zero 1-bits | Expected: None")

    test_number += 1
    bad = [n for n in range(1, 20_000) if next_with_same_bit_count(n) != next_with_same_bit_count_by_search(n)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every n from 1 to 19999 matches counting upwards | Bad: {bad[:3]}")

    test_number += 1
    big = 2 ** 200 + 2 ** 100 + 7
    result = next_with_same_bit_count(big)
    print(f"Test {test_number}: {'PASS' if result > big and bin(result).count('1') == bin(big).count('1') else 'FAIL'} | a 201-bit number keeps its bit count and grows | Got bit count {bin(result).count('1')}")

    test_number += 1
    try:
        next_with_same_bit_count(-1)
        print(f"Test {test_number}: FAIL | n = -1 | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | negative n raises ValueError")


if __name__ == "__main__":
    run_tests()
