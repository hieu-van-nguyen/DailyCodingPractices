"""
This problem was asked by Apple.

Implement the function fib(n), which returns the nth number in the
Fibonacci sequence, using only O(1) space.
"""


def fib(n):
    """
    Keep just the last two numbers and slide them forward, so memory use
    is two integers however large n is (no list, no recursion stack, no
    memo table). Indexing: fib(0) = 0, fib(1) = 1, fib(2) = 1, ...

    Raises ValueError for negative n.

    Time Complexity: O(n) additions
    Space Complexity: O(1) (the numbers themselves grow, but only two are held)
    """
    if n < 0:
        raise ValueError("n must be non-negative")

    previous, current = 0, 1
    for _ in range(n):
        previous, current = current, previous + current
    return previous


def fib_fast_doubling(n):
    """
    O(log n) steps, still O(1) extra space. Uses the identities
        F(2k)     = F(k) * (2 * F(k + 1) - F(k))
        F(2k + 1) = F(k)^2 + F(k + 1)^2
    and walks the bits of n from the most significant down: the pair
    (F(k), F(k + 1)) is doubled for every bit, then advanced by one when
    that bit is 1.

    Time Complexity: O(log n) multiplications
    Space Complexity: O(1)
    """
    if n < 0:
        raise ValueError("n must be non-negative")

    a, b = 0, 1                                  # F(0), F(1)
    for bit in bin(n)[2:]:
        a, b = a * (2 * b - a), a * a + b * b    # now (F(2k), F(2k + 1))
        if bit == "1":
            a, b = b, a + b
    return a


# --- Test Suite ---

def run_tests():
    import math
    known = [(0, 0), (1, 1), (2, 1), (3, 2), (10, 55), (20, 6765), (50, 12586269025), (90, 2880067194370816120)]
    test_number = 0
    for n, expected in known:
        test_number += 1
        result = fib(n)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | fib({n}) | Expected: {expected}, Got: {result}")

    test_number += 1
    sequence = [0, 1]
    for _ in range(300):
        sequence.append(sequence[-1] + sequence[-2])        # a list-based reference
    bad = [n for n in range(301) if fib(n) != sequence[n] or fib_fast_doubling(n) != sequence[n]]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | both versions match a list-built sequence for n = 0..300 | Bad: {bad[:3]}")

    test_number += 1
    ok = fib(20000) == fib_fast_doubling(20000)
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | the loop and fast doubling agree at n = 20000")

    test_number += 1
    n = 10 ** 6
    value = fib_fast_doubling(n)
    # Binet's formula gives the digit count without converting the huge integer to text:
    # F(n) is about phi^n / sqrt(5), so it has floor(n*log10(phi) - log10(sqrt(5))) + 1 digits.
    digits = int(n * math.log10((1 + math.sqrt(5)) / 2) - math.log10(math.sqrt(5))) + 1
    expected_digits = (value.bit_length() * math.log10(2))
    ok = digits == 208988 and abs(expected_digits - digits) < 1.5
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | fast doubling reaches n = 1,000,000 almost instantly; digit count agrees with Binet's formula | Digits: {digits}")

    test_number += 1
    try:
        fib(-1)
        print(f"Test {test_number}: FAIL | negative n | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | negative n raises ValueError")


if __name__ == "__main__":
    run_tests()
