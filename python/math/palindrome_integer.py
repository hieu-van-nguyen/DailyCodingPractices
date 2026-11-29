"""
This problem was asked by Palantir.

Write a program that checks whether an integer is a palindrome. For
example, 121 is a palindrome, as well as 888. 678 is not a palindrome. Do
not convert the integer into a string.
"""


def is_palindrome_number(n):
    """
    Reverse only the second half of the digits and compare it with the
    first half. Repeatedly move the last digit of n onto `reversed_half`
    until reversed_half >= n, which happens after half the digits have
    moved; an odd digit count leaves the middle digit in reversed_half,
    so drop it with // 10 before comparing. Reversing just half also means
    there is no overflow risk in languages with fixed-width integers.

    Negative numbers are not palindromes (the minus sign has no mirror).
    A number ending in 0 can't be one either, unless it is 0 itself.

    Time Complexity: O(log10 n)
    Space Complexity: O(1)
    """
    if n < 0 or (n % 10 == 0 and n != 0):
        return False

    reversed_half = 0
    while n > reversed_half:
        reversed_half = reversed_half * 10 + n % 10
        n //= 10
    return n == reversed_half or n == reversed_half // 10


# --- Test Suite ---

def run_tests():
    test_cases = [
        (121, True),
        (888, True),
        (678, False),
        (0, True),
        (7, True),
        (10, False),                # would read 01
        (100, False),
        (11, True),
        (12, False),
        (1221, True),
        (12321, True),
        (123321, True),
        (-121, False),
        (1000021, False),
        (2147447412, True),         # larger than a 32-bit-safe full reversal
        (1000000000000000001, True),
    ]

    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = is_palindrome_number(n)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | n={n} | Expected: {expected}, Got: {result}")

    test_number += 1
    # The prompt forbids converting to a string *in the solution*; a string oracle is fine in a test.
    bad = [n for n in range(-50, 20000) if is_palindrome_number(n) != (n >= 0 and str(n) == str(n)[::-1])]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every integer from -50 to 19999 matches a string-based oracle | Bad: {bad[:5]}")


if __name__ == "__main__":
    run_tests()
