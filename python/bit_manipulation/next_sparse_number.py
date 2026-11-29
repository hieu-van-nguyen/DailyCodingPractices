"""
This problem was asked by Oracle.

We say a number is sparse if there are no adjacent ones in its binary
representation. For example, 21 (10101) is sparse, but 22 (10110) is not.
For a given input N, find the smallest sparse number greater than or equal
to N.

Do this in faster than O(N log N) time
"""


def next_sparse(n):
    """
    Find the highest pair of adjacent 1s, at bits i + 1 and i. Every number
    from n up to the next multiple of 2^(i + 2) still contains that
    pair (the bits above are unchanged and the pair itself can only be
    cleared by carrying out of bit i + 1), so nothing in that range can
    be sparse; jump straight to the multiple by clearing all bits below
    i + 2 and adding 1 at bit i + 2. The carry may create a new adjacent
    pair higher up, so repeat. Each round moves the highest violation up by
    at least one bit, so there are at most about log2(n) rounds, each
    O(log n): O(log^2 n) overall, far faster than testing every number.

    Time Complexity: O(log^2 n)
    Space Complexity: O(1)
    """
    if n < 0:
        raise ValueError("n must be non-negative")

    while True:
        pair = n & (n >> 1)               # bit i is set where bits i and i + 1 are both 1
        if pair == 0:
            return n
        i = pair.bit_length() - 1         # highest such position
        shift = i + 2
        n = ((n >> shift) + 1) << shift


def is_sparse(n):
    return n & (n >> 1) == 0


def next_sparse_brute_force(n):
    """Independent oracle: test n, n + 1, ... in turn (the slow way the prompt wants to avoid)."""
    while bin(n).count("11") != 0:        # "11" occurs in the text of the binary form
        n += 1
    return n


# --- Test Suite ---

def run_tests():
    test_cases = [
        (21, 21),            # 10101 already sparse
        (22, 32),            # 10110 -> next sparse is 100000
        (0, 0),
        (1, 1),
        (2, 2),
        (3, 4),              # 11 -> 100
        (6, 8),              # 110 -> 1000
        (11, 16),            # 1011
        (12, 16),            # 1100
        (38, 40),            # 100110 -> 101000
        (44, 64),            # 101100 -> 1000000 (the carry makes a new 11 on the way)
        (1 << 40, 1 << 40),
        ((1 << 40) - 1, 1 << 40),   # forty 1s
    ]

    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = next_sparse(n)
        print(f"Test {test_number}: {'PASS' if result == expected and is_sparse(result) else 'FAIL'} | n={n} | Expected: {expected}, Got: {result}")

    test_number += 1
    bad = [n for n in range(0, 40000) if next_sparse(n) != next_sparse_brute_force(n)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 0..39999 match the incrementing oracle | Bad: {bad[:3]}")

    test_number += 1
    big = (1 << 200) - 1
    result = next_sparse(big)
    print(f"Test {test_number}: {'PASS' if result == 1 << 200 else 'FAIL'} | a 200-bit input is handled instantly without scanning")

    test_number += 1
    try:
        next_sparse(-1)
        print(f"Test {test_number}: FAIL | negative | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | negative input raises ValueError")


if __name__ == "__main__":
    run_tests()
