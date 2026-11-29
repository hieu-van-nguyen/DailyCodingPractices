"""
This problem was asked by Google.

Given a string, return the first recurring character in it, or null if
there is no recurring character.

For example, given the string "acbbac", return "b". Given the string
"abcdef", return null
"""


def first_recurring_char(s):
    """
    "First recurring" means the character whose *second* occurrence
    comes earliest in the string -- so "acbbac" gives 'b' (its repeat at
    index 3 comes before the repeats of 'a' and 'c' at indices 4 and 5),
    even though 'a' appeared first overall. Scan left to right with a
    set of characters seen so far and return the first one already in
    it.

    Time Complexity: O(n)
    Space Complexity: O(k), where k is the number of distinct characters
    """
    seen = set()
    for ch in s:
        if ch in seen:
            return ch
        seen.add(ch)
    return None


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("acbbac", "b"),
        ("abcdef", None),
        ("", None),
        ("a", None),
        ("aa", "a"),
        ("abcba", "b"),            # 'b' repeats (idx 3) before 'a' does (idx 4)
        ("abab", "a"),             # 'a' repeats at idx 2, 'b' at idx 3
        ("Aa", None),              # case-sensitive
        ("1231", "1"),
        ("  ", " "),               # whitespace counts as a character
    ]

    for i, (s, expected) in enumerate(test_cases, 1):
        result = first_recurring_char(s)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | s={s!r} | Expected: {expected!r}, Got: {result!r}")


if __name__ == "__main__":
    run_tests()
