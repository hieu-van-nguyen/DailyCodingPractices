"""
This problem was asked by Jane Street.

Given integers M and N, write a program that counts how many positive
integer pairs (a, b) satisfy the following conditions:

a + b = M
a XOR b = N
"""


def count_pairs(m, n):
    """
    Uses the identity a + b = (a XOR b) + 2 * (a AND b): XOR is addition
    without carries, and the AND bits are exactly the carries, each worth
    double. So a valid pair needs
        and_part = (M - N) / 2, a non-negative whole number, with
        and_part AND N == 0   (a bit cannot be both "same" and "different").
    Then a and b are determined bit by bit: every bit of and_part is set in
    both numbers, and every bit of N is set in exactly one of them. Each of
    the popcount(N) bits of N can go to a or to b, giving 2^popcount(N)
    ordered pairs (a, b) -- (1, 2) and (2, 1) count separately.
    These include the pair where a or b is 0, which is not positive; that
    happens only when and_part = 0 (then a = 0, b = N and a = N, b = 0), so
    two are removed in that case.

    M and N must be non-negative. Returns the number of ordered pairs of
    positive integers (0 if there are none).

    Time Complexity: O(log M)
    Space Complexity: O(1)
    """
    if m < 0 or n < 0:
        raise ValueError("M and N must not be negative")
    difference = m - n
    if difference < 0 or difference % 2:
        return 0
    and_part = difference // 2
    if and_part & n:
        return 0
    count = 1 << bin(n).count("1")
    if and_part == 0:
        count -= 2                               # drop (0, N) and (N, 0)
    return max(count, 0)


def count_pairs_by_enumeration(m, n):
    """Independent oracle: try every a from 1 to M - 1."""
    return sum(1 for a in range(1, m) if a ^ (m - a) == n)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ((4, 2), 2),          # (1, 3) and (3, 1)
        ((10, 4), 2),         # (3, 7) and (7, 3)
        ((3, 3), 2),          # (1, 2) and (2, 1)
        ((2, 0), 1),          # (1, 1)
        ((0, 0), 0),
        ((5, 6), 0),          # M < N
        ((7, 2), 0),          # odd difference
        ((6, 6), 2),          # (2, 4) and (4, 2)
        ((12, 4), 0),         # difference 8 -> and part 4 collides with N = 4
    ]
    test_number = 0
    for (m, n), expected in test_cases:
        test_number += 1
        result = count_pairs(m, n)
        oracle = count_pairs_by_enumeration(m, n)
        print(f"Test {test_number}: {'PASS' if result == expected == oracle else 'FAIL'} | M={m}, N={n} | Expected: {expected}, Got: {result}, enumeration: {oracle}")

    test_number += 1
    bad = [(m, n) for m in range(0, 160) for n in range(0, 160) if count_pairs(m, n) != count_pairs_by_enumeration(m, n)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every 0 <= M, N < 160 matches enumerating a | Bad: {bad[:3]}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if count_pairs(2 ** 60 + 12, 2 ** 60) == 2 and count_pairs(10 ** 18, 0) == 1 else 'FAIL'} | huge values need no loop (N = 2^60 with M = N + 12 gives 2 pairs; M = 10^18, N = 0 gives the single pair (5*10^17, 5*10^17))")

    test_number += 1
    try:
        count_pairs(-1, 0)
        print(f"Test {test_number}: FAIL | negative M | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | negative input raises ValueError")


if __name__ == "__main__":
    run_tests()
