"""
This problem was asked by Stripe.

Given an integer n, return the length of the longest consecutive run of
1s in its binary representation.

For example, given 156, you should return 3
"""


def longest_run_of_ones(n):
    """
    156 is 10011100 in binary. The trick: n & (n << 1) shortens every run
    of 1s by one, because each 1 survives only if the bit to its right
    (after the shift) is also 1. Repeating until n is 0 therefore takes as
    many rounds as the longest run is long, with no per-bit scanning.

    Raises ValueError for negative n (Python integers have no fixed width,
    so a negative number's binary form is infinite).

    Time Complexity: O(L) for a longest run of length L, at most O(log n)
    Space Complexity: O(1)
    """
    if n < 0:
        raise ValueError("n must be non-negative")

    rounds = 0
    while n:
        n &= n << 1
        rounds += 1
    return rounds


def longest_run_of_ones_by_scanning(n):
    """Independent oracle: walk the bits, tracking the current and best run."""
    best = current = 0
    while n:
        if n & 1:
            current += 1
            best = max(best, current)
        else:
            current = 0
        n >>= 1
    return best


# --- Test Suite ---

def run_tests():
    test_cases = [
        (156, 3),          # 10011100
        (0, 0),
        (1, 1),
        (2, 1),            # 10
        (7, 3),
        (8, 1),
        (255, 8),
        (256, 1),
        (0b1011101111, 4),
        (0b110111011111, 5),
        ((1 << 100) - 1, 100),   # one hundred 1s
    ]

    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = longest_run_of_ones(n)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | n={n} ({bin(n)[2:] if n < 4096 else '...'}) | Expected: {expected}, Got: {result}")

    test_number += 1
    bad = [n for n in range(0, 50000) if longest_run_of_ones(n) != longest_run_of_ones_by_scanning(n)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 0..49999 match the bit-scanning oracle | Bad: {bad[:3]}")

    test_number += 1
    try:
        longest_run_of_ones(-1)
        print(f"Test {test_number}: FAIL | negative input | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | negative input raises ValueError")


if __name__ == "__main__":
    run_tests()
