"""
This problem was asked by Pivotal.

Write an algorithm that finds the total number of set bits in all integers
between 1 and N
"""


def count_set_bits_up_to(n):
    """
    Counts bit by bit instead of integer by integer. Bit i of the numbers
    0, 1, 2, ... is a repeating pattern of 2^i zeros followed by 2^i ones
    (period 2^(i+1)). Among the n + 1 numbers 0..n:
      - each COMPLETE period contributes 2^i ones;
      - the final partial period of r = (n + 1) mod 2^(i+1) numbers
        contributes max(0, r - 2^i) ones (its first 2^i are zeros).
    Summing over every bit position up to the highest set bit of n gives
    the total. Zero has no set bits, so 0..n and 1..n agree.

    N = 0 gives 0; negative N raises ValueError.

    Time Complexity: O(log N)
    Space Complexity: O(1)
    """
    if n < 0:
        raise ValueError("N must not be negative")
    total = 0
    bit = 0
    while (1 << bit) <= n:
        half = 1 << bit
        period = half << 1
        full_periods, remainder = divmod(n + 1, period)
        total += full_periods * half + max(0, remainder - half)
        bit += 1
    return total


def count_set_bits_by_recurrence(n):
    """
    Independent oracle for huge N. With 2^k <= n < 2^(k+1): the numbers
    below 2^k hold k * 2^(k-1) set bits in total, the numbers 2^k..n each
    carry the top bit (n - 2^k + 1 of them), and the rest of their bits are
    those of 0..(n - 2^k).
    """
    if n == 0:
        return 0
    k = n.bit_length() - 1
    power = 1 << k
    return k * (power >> 1) + (n - power + 1) + count_set_bits_by_recurrence(n - power)


# --- Test Suite ---

def run_tests():
    test_cases = [(0, 0), (1, 1), (2, 2), (3, 4), (4, 5), (7, 12), (8, 13), (10, 17), (15, 32), (16, 33)]
    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = count_set_bits_up_to(n)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | N={n} | Expected: {expected}, Got: {result}")

    test_number += 1
    running, bad = 0, []
    for n in range(0, 70_000):
        running += bin(n).count("1")
        if count_set_bits_up_to(n) != running:
            bad.append(n)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every N from 0 to 69999 equals the running total of bin(i).count('1') | Bad: {bad[:3]}")

    test_number += 1
    bad = [n for n in (2 ** 20 - 1, 2 ** 20, 2 ** 40 + 12345, 10 ** 12, 10 ** 18, 2 ** 64 - 1, 3 * 10 ** 30)
           if count_set_bits_up_to(n) != count_set_bits_by_recurrence(n)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | huge N (up to 3 * 10^30) matches the independent recurrence | Bad: {bad}")

    test_number += 1
    ok = all(count_set_bits_up_to(2 ** k - 1) == k * 2 ** (k - 1) for k in range(1, 64))
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | for N = 2^k - 1 the total is exactly k * 2^(k-1)")

    test_number += 1
    try:
        count_set_bits_up_to(-1)
        print(f"Test {test_number}: FAIL | N = -1 | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | negative N raises ValueError")


if __name__ == "__main__":
    run_tests()
