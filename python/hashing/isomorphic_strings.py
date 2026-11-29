"""
This problem was asked by Bloomberg.

Determine whether there exists a one-to-one character mapping from one
string s1 to another s2.

For example, given s1 = abc and s2 = bcd, return true since we can map a
to b, b to c, and c to d.

Given s1 = foo and s2 = bar, return false since the o cannot map to two
characters
"""


def has_one_to_one_mapping(s1, s2):
    """
    Walk both strings together, recording the forward mapping
    (s1 char -> s2 char) and the reverse mapping (s2 char -> s1 char).
    Both must stay consistent: a character may never map to two
    different characters (foo -> bar fails on the second 'o'), and two
    different characters may never map to the same one (ab -> cc fails,
    since "one-to-one" also forbids merging). Strings of different
    lengths can't be mapped position by position.

    Time Complexity: O(n)
    Space Complexity: O(k), k = distinct characters
    """
    if len(s1) != len(s2):
        return False

    forward, backward = {}, {}
    for a, b in zip(s1, s2):
        if forward.setdefault(a, b) != b or backward.setdefault(b, a) != a:
            return False
    return True


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("abc", "bcd", True),
        ("foo", "bar", False),          # 'o' would map to both 'a' and 'r'
        ("egg", "add", True),
        ("ab", "cc", False),            # two characters can't map to one
        ("aa", "bb", True),
        ("", "", True),
        ("abc", "ab", False),           # lengths differ
        ("a", "a", True),               # identity mapping
        ("paper", "title", True),
        ("badc", "baba", False),
        ("ab", "ba", True),             # a swap is still one-to-one
    ]

    for i, (s1, s2, expected) in enumerate(test_cases, 1):
        result = has_one_to_one_mapping(s1, s2)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | s1={s1!r}, s2={s2!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
