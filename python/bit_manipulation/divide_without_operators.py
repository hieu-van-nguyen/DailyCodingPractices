"""
This problem was asked by ContextLogic.

Implement division of two positive integers without using the division,
multiplication, or modulus operators. Return the quotient as an integer,
ignoring the remainder.

This problem was asked by Nextdoor.

Implement integer division without using the division operator. 

Your function should return a tuple of (dividend, remainder) and it should take two numbers, the product and divisor.

For example, calling divide(10, 3) should return (3, 1) since the divisor is 3 and the remainder is 1.

Bonus: Can you do it in O(log n) time?

(The second prompt's "(dividend, remainder)" and "the product" mean (quotient, remainder) and the dividend.)
"""


def divide(dividend, divisor):
    """
    Positive integers only, per the prompt (divisor == 0 raises
    ZeroDivisionError, matching Python's own `/` behavior rather than
    silently returning a sentinel).

    Repeated-subtraction-by-doubling: instead of subtracting the divisor
    one at a time (O(dividend / divisor)), double the divisor (via a
    left shift) each round to find the largest multiple that still fits
    in what's left, subtract that chunk, add the corresponding power of
    two to the quotient, and repeat on the remainder.

    Time Complexity: O(log(dividend) ^ 2) -- O(log dividend) outer
    rounds, each scanning up to O(log dividend) shifts
    Space Complexity: O(1)
    """
    if divisor == 0:
        raise ZeroDivisionError("division by zero")
    if dividend <= 0:
        return 0

    quotient = 0
    remaining = dividend

    while remaining >= divisor:
        chunk = divisor
        multiple = 1
        while (chunk << 1) <= remaining:
            chunk <<= 1
            multiple <<= 1
        remaining -= chunk
        quotient += multiple

    return quotient


def divide_with_remainder(dividend, divisor):
    """
    Returns (quotient, remainder) for non-negative integers without using /,
    // or %, and in O(log n) steps: binary long division. Walk the bits of
    the dividend from the most significant down; shift the running
    remainder left, bring in the next bit, and whenever it is at least the
    divisor subtract it and set that bit of the quotient. That is exactly
    school long division in base 2, one step per bit. Only shifts,
    comparisons, additions and subtractions are used.

    divisor == 0 raises ZeroDivisionError; negative or non-integer
    arguments raise ValueError.

    Time Complexity: O(log dividend)
    Space Complexity: O(1)
    """
    for value in (dividend, divisor):
        if isinstance(value, bool) or not isinstance(value, int) or value < 0:
            raise ValueError("dividend and divisor must be non-negative integers")
    if divisor == 0:
        raise ZeroDivisionError("division by zero")
    quotient = remainder = 0
    for bit in range(dividend.bit_length() - 1, -1, -1):
        remainder = (remainder << 1) | ((dividend >> bit) & 1)
        if remainder >= divisor:
            remainder -= divisor
            quotient |= 1 << bit
    return quotient, remainder


# --- Test Suite ---

def run_tests():
    test_cases = [
        (10, 2, 5),
        (7, 2, 3),
        (1, 1, 1),
        (0, 5, 0),
        (3, 10, 0),      # dividend < divisor -> 0
        (100, 3, 33),
        (1000000, 7, 142857),
    ]

    for i, (dividend, divisor, expected) in enumerate(test_cases, 1):
        result = divide(dividend, divisor)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | divide({dividend}, {divisor}) | Expected: {expected}, Got: {result}")

    # Division by zero raises, matching Python's own `/` semantics.
    try:
        divide(5, 0)
        print("Test 8: FAIL | divide(5, 0) | Expected: ZeroDivisionError, Got: no exception")
    except ZeroDivisionError:
        print("Test 8: PASS | divide(5, 0) raises ZeroDivisionError")

    # --- second prompt: quotient AND remainder in O(log n) ---
    import random

    result = divide_with_remainder(10, 3)
    print(f"Test 9: {'PASS' if result == (3, 1) else 'FAIL'} | second prompt: divide(10, 3) -> (3, 1) | Got: {result}")

    cases = [(0, 5, (0, 0)), (3, 10, (0, 3)), (7, 7, (1, 0)), (1, 1, (1, 0)), (100, 1, (100, 0)), (2 ** 64, 3, divmod(2 ** 64, 3)), (10 ** 30 + 7, 10 ** 15, divmod(10 ** 30 + 7, 10 ** 15))]
    ok = all(divide_with_remainder(a, b) == expected for a, b, expected in cases)
    print(f"Test 10: {'PASS' if ok else 'FAIL'} | zero, dividend below divisor, equal values, huge integers")

    errors = 0
    for args, error in (((5, 0), ZeroDivisionError), ((-5, 2), ValueError), ((5, -2), ValueError), ((5.0, 2), ValueError), ((True, 2), ValueError)):
        try:
            divide_with_remainder(*args)
        except error:
            errors += 1
    print(f"Test 11: {'PASS' if errors == 5 else 'FAIL'} | zero divisor raises ZeroDivisionError; negative, float and bool arguments raise ValueError")

    rng = random.Random(380)
    bad = []
    for _ in range(5000):
        a, b = rng.randint(0, 10 ** rng.randint(1, 40)), rng.randint(1, 10 ** rng.randint(1, 20))
        quotient, remainder = divide_with_remainder(a, b)
        if (quotient, remainder) != divmod(a, b) or quotient != divide(a, b):
            bad.append((a, b))
    print(f"Test 12: {'PASS' if not bad else 'FAIL'} | 5000 seeded random pairs up to 40 digits agree with divmod and with divide() | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
