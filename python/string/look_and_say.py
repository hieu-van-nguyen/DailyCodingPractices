"""
This problem was asked by Epic.

The "look and say" sequence is defined as follows: beginning with the term
1, each subsequent term visually describes the digits appearing in the
previous term. The first few terms are as follows:

1
11
21
1211
111221

As an example, the fourth term is 1211, since the third term consists of
one 2 and one 1.

Given an integer N, print the Nth term of this sequence.
"""

from itertools import groupby


def next_term(term):
    """Reads a term aloud: each run of equal digits becomes (run length)(digit)."""
    return "".join(str(len(list(run))) + digit for digit, run in groupby(term))


def look_and_say(n):
    """
    The 1st term is "1"; each later term is `next_term` of the one before.
    Returns the Nth term as a string (it grows by about 30% per step, and
    quickly outgrows any integer type, so a string is the natural type).
    Raises ValueError for N < 1.

    Time Complexity: O(total length of all terms up to N), about O(1.3^N)
    Space Complexity: O(length of the Nth term)
    """
    if n < 1:
        raise ValueError("N must be at least 1")
    term = "1"
    for _ in range(n - 1):
        term = next_term(term)
    return term


def print_nth_term(n):
    """Prints the Nth term, as the prompt asks."""
    print(look_and_say(n))


def look_and_say_by_regex(n):
    """Independent oracle: the same rewrite done with a regular expression."""
    import re
    term = "1"
    for _ in range(n - 1):
        term = re.sub(r"((\d)\2*)", lambda match: str(len(match.group(1))) + match.group(2), term)
    return term


# --- Test Suite ---

def run_tests():
    expected_terms = ["1", "11", "21", "1211", "111221", "312211", "13112221", "1113213211", "31131211131221"]
    for number, expected in enumerate(expected_terms, start=1):
        result = look_and_say(number)
        print(f"Test {number}: {'PASS' if result == expected else 'FAIL'} | term {number} | Expected: {expected}, Got: {result}")

    result = look_and_say(4)
    print(f"Test 10: {'PASS' if result == '1211' else 'FAIL'} | prompt: the fourth term is 1211 (one 2, one 1 read off '21')")

    print(f"Test 11: {'PASS' if next_term('3322') == '2322' else 'FAIL'} | one run of 3s and one run of 2s: 'two 3s, two 2s'")
    print(f"Test 12: {'PASS' if next_term('1' * 12) == '121' else 'FAIL'} | a run longer than 9 is written with its full count ('12' then '1')")

    import io
    from contextlib import redirect_stdout
    buffer = io.StringIO()
    with redirect_stdout(buffer):
        print_nth_term(5)
    print(f"Test 13: {'PASS' if buffer.getvalue() == '111221' + chr(10) else 'FAIL'} | print_nth_term prints the term")

    bad = [n for n in range(1, 31) if look_and_say(n) != look_and_say_by_regex(n)]
    print(f"Test 14: {'PASS' if not bad else 'FAIL'} | terms 1..30 match the regex implementation | Bad: {bad}")

    lengths = [len(look_and_say(n)) for n in range(1, 21)]
    expected_lengths = [1, 2, 2, 4, 6, 6, 8, 10, 14, 20, 26, 34, 46, 62, 78, 102, 134, 176, 226, 302]
    print(f"Test 15: {'PASS' if lengths == expected_lengths else 'FAIL'} | the known term lengths (OEIS A005341) for 1..20 | Got: {lengths}")

    digits = set("".join(look_and_say(n) for n in range(1, 31)))
    ratio = len(look_and_say(41)) / len(look_and_say(40))
    print(f"Test 16: {'PASS' if digits == set('123') and abs(ratio - 1.30357726903429) < 0.01 else 'FAIL'} | only digits 1, 2, 3 ever occur, and the length ratio approaches Conway's constant 1.3036 | Digits: {sorted(digits)}, ratio: {ratio:.4f}")

    for offset, number in enumerate((0, -3)):
        try:
            look_and_say(number)
            print(f"Test {17 + offset}: FAIL | N={number} | Expected: ValueError")
        except ValueError:
            print(f"Test {17 + offset}: PASS | N={number} raises ValueError")

if __name__ == "__main__":
    run_tests()
