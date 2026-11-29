"""
This problem was asked by Dropbox.

Spreadsheets often use this alphabetical encoding for its columns: "A",
"B", "C", ..., "AA", "AB", ..., "ZZ", "AAA", "AAB", ....

Given a column number, return its alphabetical column id. For example,
given 1, return "A". Given 27, return "AA"
"""

import string


def column_id(number):
    """
    Bijective base 26: the digits are A..Z standing for 1..26, and there
    is no zero digit, which is why "Z" is followed by "AA" rather than
    "BA". Peel off the last letter with (number - 1) % 26 and continue
    with (number - 1) // 26; subtracting 1 first is what shifts the digit
    range from 1..26 to 0..25.

    Raises ValueError for numbers below 1.

    Time Complexity: O(log26 number)
    Space Complexity: O(log26 number)
    """
    if number < 1:
        raise ValueError("column numbers start at 1")

    letters = []
    while number > 0:
        number, remainder = divmod(number - 1, 26)
        letters.append(string.ascii_uppercase[remainder])
    return "".join(reversed(letters))


def column_number(column):
    """The inverse: "AA" -> 27. Used to verify the round trip."""
    if not column or not column.isalpha() or not column.isupper():
        raise ValueError("column id must be upper-case letters")
    number = 0
    for letter in column:
        number = number * 26 + (ord(letter) - ord("A") + 1)
    return number


# --- Test Suite ---

def run_tests():
    test_cases = [
        (1, "A"),
        (2, "B"),
        (26, "Z"),
        (27, "AA"),
        (28, "AB"),
        (52, "AZ"),
        (53, "BA"),
        (702, "ZZ"),
        (703, "AAA"),
        (704, "AAB"),
        (16384, "XFD"),        # the last column of a modern spreadsheet
    ]

    test_number = 0
    for number, expected in test_cases:
        test_number += 1
        result = column_id(number)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {number} | Expected: {expected}, Got: {result}")

    test_number += 1
    bad = [n for n in range(1, 20000) if column_number(column_id(n)) != n]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | round trip through column_number for 1..19999 | Bad: {bad[:3]}")

    test_number += 1
    ids = [column_id(n) for n in range(1, 1000)]
    ok = len(set(ids)) == len(ids) and all(
        (len(a), a) < (len(b), b) for a, b in zip(ids, ids[1:]))       # shorter first, then alphabetical
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | ids are unique and ordered by (length, alphabetical)")

    for number in (0, -3):
        test_number += 1
        try:
            column_id(number)
            print(f"Test {test_number}: FAIL | {number} | Expected: ValueError")
        except ValueError:
            print(f"Test {test_number}: PASS | {number} raises ValueError")


if __name__ == "__main__":
    run_tests()
