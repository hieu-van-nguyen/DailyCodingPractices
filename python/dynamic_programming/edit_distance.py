"""
This problem was asked by Google.

The edit distance between two strings refers to the minimum number of
character insertions, deletions, and substitutions required to change one
string to the other. For example, the edit distance between "kitten" and
"sitting" is three: substitute the "k" for "s", substitute the "e" for
"i", and append a "g".

Given two strings, compute the edit distance between them.
"""


def edit_distance(a, b):
    """
    Bottom-up DP where dp[i][j] is the edit distance between a[:i] and
    b[:j]. Matching characters cost nothing (diagonal carry-over);
    otherwise the cheapest of substitute/delete/insert plus one.
    Only two rows are kept at a time since each row only depends on the
    row above it.

    Time Complexity: O(len(a) * len(b))
    Space Complexity: O(len(b))
    """
    if a == b:
        return 0

    prev = list(range(len(b) + 1))

    for i in range(1, len(a) + 1):
        curr = [i] + [0] * len(b)
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                curr[j] = prev[j - 1]
            else:
                curr[j] = 1 + min(prev[j - 1], prev[j], curr[j - 1])
        prev = curr

    return prev[len(b)]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("kitten", "sitting", 3),
        ("", "", 0),
        ("", "abc", 3),
        ("abc", "", 3),
        ("abc", "abc", 0),
        ("horse", "ros", 3),
        ("intention", "execution", 5),
    ]

    for i, (a, b, expected) in enumerate(test_cases, 1):
        result = edit_distance(a, b)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | a={a!r}, b={b!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
