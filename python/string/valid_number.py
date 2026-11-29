"""
This problem was asked by LinkedIn.

Given a string, return whether it represents a number. Here are the
different kinds of numbers:

- "10", a positive integer
- "-10", a negative integer
- "10.1", a positive real number
- "-10.1", a negative real number
- "1e5", a number in scientific notation

And here are examples of non-numbers:

- "a"
- "x 1"
- "a -2"
- "-"
"""

DIGITS = "0123456789"


def is_number(s):
    """
    Hand-written scanner for:  [sign] digits-with-optional-dot [e [sign] digits]

    Decisions where the prompt is silent: a leading '+' is allowed; "5."
    and ".5" are numbers but "." alone is not (at least one digit must
    appear around the dot); 'e' or 'E' must be followed by an optionally
    signed run of at least one digit; no whitespace is tolerated. The
    scanner is deliberately not float(), which would also accept things
    like "inf", "nan" and "1_0".

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    i, n = 0, len(s)

    if i < n and s[i] in "+-":
        i += 1

    digits_before = 0
    while i < n and s[i] in DIGITS:
        i += 1
        digits_before += 1

    digits_after = 0
    if i < n and s[i] == ".":
        i += 1
        while i < n and s[i] in DIGITS:
            i += 1
            digits_after += 1

    if digits_before + digits_after == 0:
        return False

    if i < n and s[i] in "eE":
        i += 1
        if i < n and s[i] in "+-":
            i += 1
        exponent_digits = 0
        while i < n and s[i] in DIGITS:
            i += 1
            exponent_digits += 1
        if exponent_digits == 0:
            return False

    return i == n


# --- Test Suite ---

def run_tests():
    valid = ["10", "-10", "10.1", "-10.1", "1e5", "+3", "5.", ".5", "1e+5", "-1.5E-3", "0"]
    invalid = ["a", "x 1", "a -2", "-", "", ".", " 1", "1 ", "1e", "e5", "1e5.5",
               "--1", "1_0", "inf", "nan", "+.", "1.2.3", "-e3", "1e-"]

    test_number = 0
    for s in valid:
        test_number += 1
        result = is_number(s)
        status = "PASS" if result is True else "FAIL"
        print(f"Test {test_number}: {status} | is_number({s!r}) | Expected: True, Got: {result}")

    for s in invalid:
        test_number += 1
        result = is_number(s)
        status = "PASS" if result is False else "FAIL"
        print(f"Test {test_number}: {status} | is_number({s!r}) | Expected: False, Got: {result}")


if __name__ == "__main__":
    run_tests()
