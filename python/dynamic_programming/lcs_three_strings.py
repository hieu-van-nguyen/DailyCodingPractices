"""
This problem was asked by YouTube.

Write a program that computes the length of the longest common
subsequence of three given strings. For example, given "epidemiologist",
"refrigeration", and "supercalifragilisticexpialodocious", it should
return 5, since the longest common subsequence is "eieio"
"""

from itertools import combinations


def lcs3_length(a, b, c):
    """
    The two-string LCS recurrence with one more dimension. Let
    L[i][j][k] be the LCS length of the prefixes a[:i], b[:j], c[:k]:

        if a[i-1] == b[j-1] == c[k-1]:  L[i][j][k] = L[i-1][j-1][k-1] + 1
        else: the best of dropping the last character of one string:
              max(L[i-1][j][k], L[i][j-1][k], L[i][j][k-1])

    Row i only needs row i - 1, so just two (len(b)+1) x (len(c)+1) layers
    are kept.

    Time Complexity: O(n * m * p)
    Space Complexity: O(m * p)
    """
    m, p = len(b), len(c)
    previous = [[0] * (p + 1) for _ in range(m + 1)]
    for i in range(1, len(a) + 1):
        current = [[0] * (p + 1) for _ in range(m + 1)]
        for j in range(1, m + 1):
            for k in range(1, p + 1):
                if a[i - 1] == b[j - 1] == c[k - 1]:
                    current[j][k] = previous[j - 1][k - 1] + 1
                else:
                    current[j][k] = max(previous[j][k], current[j - 1][k], current[j][k - 1])
        previous = current
    return previous[m][p]


def lcs3_brute_force(a, b, c):
    """Independent oracle: longest subsequence of the shortest string that is also one of the others."""
    shortest, *others = sorted((a, b, c), key=len)

    def is_subsequence(small, big):
        it = iter(big)
        return all(ch in it for ch in small)

    for length in range(len(shortest), 0, -1):
        for indices in combinations(range(len(shortest)), length):
            candidate = "".join(shortest[i] for i in indices)
            if all(is_subsequence(candidate, other) for other in others):
                return length
    return 0


# --- Test Suite ---

def run_tests():
    result = lcs3_length("epidemiologist", "refrigeration", "supercalifragilisticexpialodocious")
    print(f"Test 1: {'PASS' if result == 5 else 'FAIL'} | prompt example (eieio) | Expected: 5, Got: {result}")

    test_cases = [
        ("abc", "abc", "abc", 3),
        ("abc", "def", "ghi", 0),
        ("", "abc", "abc", 0),
        ("abcd", "acbd", "abdc", 3),                # "abd" is in all three
        ("aaaa", "aa", "aaa", 2),
        ("xyz", "xyz", "", 0),
        ("axbycz", "abc", "aabbcc", 3),
    ]
    test_number = 1
    for a, b, c, expected in test_cases:
        test_number += 1
        result = lcs3_length(a, b, c)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {a!r}, {b!r}, {c!r} | Expected: {expected}, Got: {result}")

    test_number += 1
    ok = lcs3_length("abcde", "bdxe", "xbde") == lcs3_length("xbde", "abcde", "bdxe") == lcs3_length("bdxe", "xbde", "abcde") == 3
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | argument order does not matter (bde) | Expected: 3")

    import random
    test_number += 1
    rng = random.Random(35)
    bad = []
    for _ in range(300):
        strings = ["".join(rng.choice("abc") for _ in range(rng.randint(0, 7))) for _ in range(3)]
        if lcs3_length(*strings) != lcs3_brute_force(*strings):
            bad.append(strings)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 300 seeded random triples match the subsequence-enumeration oracle | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
