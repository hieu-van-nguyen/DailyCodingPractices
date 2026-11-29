"""
This problem was asked by Facebook.

Given a number in Roman numeral format, convert it to decimal.

The values of Roman numerals are as follows:

{
    'M': 1000,
    'D': 500,
    'C': 100,
    'L': 50,
    'X': 10,
    'V': 5,
    'I': 1
}

In addition, note that the Roman numeral system uses subtractive notation
for numbers such as IV and XL.

For the input XIV, for instance, you should return 14
"""

ROMAN_VALUES = {'M': 1000, 'D': 500, 'C': 100, 'L': 50, 'X': 10, 'V': 5, 'I': 1}


def roman_to_decimal(numeral):
    """
    Scan from the right, remembering the largest symbol value seen so
    far. A symbol smaller than that value is subtracted (the subtractive
    notation: IV = 5 - 1, XC = 100 - 10); otherwise it is added. Going
    right to left means everything to the right is already known, so a
    single pass suffices.

    Only the seven symbols are checked: the result for non-canonical
    numerals like "IIII" or "VX" is whatever the rule above yields, and the
    function does not verify that the input is a properly formed numeral.
    Lower-case or unknown characters, and the empty string, raise
    ValueError.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if not numeral:
        raise ValueError("numeral must not be empty")

    total, previous = 0, 0
    for symbol in reversed(numeral):
        if symbol not in ROMAN_VALUES:
            raise ValueError(f"invalid Roman numeral symbol {symbol!r}")
        value = ROMAN_VALUES[symbol]
        total += value if value >= previous else -value
        previous = max(previous, value)
    return total


def decimal_to_roman(number):
    """Independent encoder (greedy over the standard value table) used by the round-trip test."""
    table = [(1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"),
             (50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]
    parts = []
    for value, symbol in table:
        count, number = divmod(number, value)
        parts.append(symbol * count)
    return "".join(parts)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("XIV", 14),
        ("I", 1),
        ("III", 3),
        ("IV", 4),
        ("IX", 9),
        ("LVIII", 58),
        ("XL", 40),
        ("XC", 90),
        ("CD", 400),
        ("CM", 900),
        ("MCMXCIV", 1994),
        ("MMXXVI", 2026),
        ("MMMCMXCIX", 3999),
    ]

    test_number = 0
    for numeral, expected in test_cases:
        test_number += 1
        result = roman_to_decimal(numeral)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {numeral} | Expected: {expected}, Got: {result}")

    test_number += 1
    bad = [n for n in range(1, 4000) if roman_to_decimal(decimal_to_roman(n)) != n]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | round trip for every number 1..3999 | Bad: {bad[:3]}")

    for text in ("", "ABC", "xiv"):
        test_number += 1
        try:
            roman_to_decimal(text)
            print(f"Test {test_number}: FAIL | {text!r} | Expected: ValueError")
        except ValueError:
            print(f"Test {test_number}: PASS | {text!r} raises ValueError")


if __name__ == "__main__":
    run_tests()
