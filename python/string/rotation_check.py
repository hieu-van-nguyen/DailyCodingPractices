"""
This problem was asked by Google.

Given two strings A and B, return whether or not A can be shifted some
number of times to get B.

For example, if A is abcde and B is cdeab, return true. If A is abc and
B is acb, return false.
"""


def can_shift_to(a, b):
    """
    Every rotation of A appears as a contiguous substring of A + A, and
    every length-len(A) substring of A + A is a rotation of A. So B is a
    rotation of A exactly when the lengths match and B occurs in A + A.
    Zero shifts counts as "some number of times", so a string is a
    rotation of itself.

    Time Complexity: O(n) with a linear-time substring search (CPython's
    `in` is O(n * m) worst case, typically near-linear)
    Space Complexity: O(n)
    """
    return len(a) == len(b) and b in a + a


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("abcde", "cdeab", True),
        ("abc", "acb", False),          # same letters, not a rotation
        ("", "", True),
        ("a", "a", True),
        ("abc", "abcd", False),         # different lengths
        ("abab", "baba", True),         # periodic string
        ("aab", "aba", True),
        ("abcde", "abced", False),
    ]

    for i, (a, b, expected) in enumerate(test_cases, 1):
        result = can_shift_to(a, b)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | A={a!r}, B={b!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
