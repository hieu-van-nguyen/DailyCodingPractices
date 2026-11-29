"""
This problem was asked by Yahoo.

Write a function that returns the bitwise AND of all integers between M and
N, inclusive.
"""


def range_bitwise_and(m, n):
    """
    Walking from M up to N, every bit position that changes at some point
    ends up AND-ed with a 0 at some number in the range, so only the bits
    that never change survive: the COMMON LEFT PREFIX of M and N in binary
    (the lower bits all flip somewhere between them, and the first
    differing bit position forces everything below it to be both 0 and 1
    within the range). So drop the low bits of both numbers until they are
    equal, then put the zeros back.

    Needs 0 <= M <= N (otherwise ValueError). Works for arbitrarily large
    integers, and never loops over the range itself.

    Time Complexity: O(log N)
    Space Complexity: O(1)
    """
    if m < 0 or m > n:
        raise ValueError("need 0 <= M <= N")
    shift = 0
    while m != n:
        m >>= 1
        n >>= 1
        shift += 1
    return m << shift


def range_bitwise_and_kernighan(m, n):
    """
    Independent method: Brian Kernighan's trick n & (n - 1) clears the
    lowest set bit; clearing the lowest set bits of N until it is no longer
    above M leaves exactly the common prefix.
    """
    if m < 0 or m > n:
        raise ValueError("need 0 <= M <= N")
    while n > m:
        n &= n - 1
    return n


# --- Test Suite ---

def run_tests():
    test_cases = [
        ((5, 7), 4),
        ((0, 0), 0),
        ((5, 5), 5),
        ((12, 15), 12),
        ((1, 2), 0),
        ((6, 7), 6),
        ((26, 30), 24),
        ((0, 1000), 0),
        ((8, 15), 8),
        ((8, 16), 0),
    ]
    test_number = 0
    for (m, n), expected in test_cases:
        test_number += 1
        result = range_bitwise_and(m, n)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | M={m}, N={n} | Expected: {expected}, Got: {result}")

    from functools import reduce
    from operator import and_

    test_number += 1
    bad = [(m, n) for m in range(0, 130) for n in range(m, 140)
           if range_bitwise_and(m, n) != reduce(and_, range(m, n + 1))]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every 0 <= M <= N < 140 equals the AND of the whole range computed directly | Bad: {bad[:3]}")

    import random
    test_number += 1
    rng = random.Random(130)
    bad = []
    for _ in range(600):
        m = rng.getrandbits(rng.randint(1, 80))
        n = m + rng.getrandbits(rng.randint(0, 80))
        direct = reduce(and_, range(m, n + 1)) if n - m <= 2000 else None
        result = range_bitwise_and(m, n)
        if result != range_bitwise_and_kernighan(m, n) or (direct is not None and direct != result):
            bad.append((m, n))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 600 seeded random ranges with up to 160-bit numbers: the shift method equals Kernighan's, and equals the direct AND when the range is short | Bad: {bad[:2]}")

    test_number += 1
    big = (range_bitwise_and(2 ** 70 + 5, 2 ** 70 + 9) == 2 ** 70 and range_bitwise_and(2 ** 70 + 4, 2 ** 70 + 5) == 2 ** 70 + 4 and range_bitwise_and(2 ** 62 - 3, 2 ** 62 + 9) == 0
           and range_bitwise_and(2 ** 100, 2 ** 100) == 2 ** 100 and range_bitwise_and(1, 10 ** 30) == 0)
    print(f"Test {test_number}: {'PASS' if big else 'FAIL'} | huge ranges that cannot be looped over: a shared prefix survives, a range crossing a power of two gives 0")

    test_number += 1
    errors = []
    for args in ((5, 3), (-1, 4), (-5, -2)):
        try:
            range_bitwise_and(*args)
            errors.append(args)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | M > N and negative inputs raise ValueError | Accepted: {errors}")


if __name__ == "__main__":
    run_tests()
