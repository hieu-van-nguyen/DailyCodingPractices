"""
This problem was asked by Google.

Given a string, return the length of the longest palindromic subsequence in the string.

For example, given the following string:

MAPTPTMTPA
Return 7, since the longest palindromic subsequence in the string is APTMTPA. Recall that a subsequence of a string does not have to be contiguous!

Your algorithm should run in O(n^2) time and space.
"""


def longest_palindromic_subsequence(s):
    """
    Interval DP. best[i][j] is the length of the longest palindromic
    subsequence of s[i..j] (inclusive):
      i == j            -> 1 (a single character);
      s[i] == s[j]      -> 2 + best[i+1][j-1] (both ends can wrap the best
                           palindrome of the inside);
      otherwise         -> max(best[i+1][j], best[i][j-1]) (drop one end).
    An empty inside counts as 0. Rows are filled from the bottom (i going
    down from n-1) so the cells needed are always ready; the answer is
    best[0][n-1]. An empty string gives 0.

    Time Complexity: O(n^2)
    Space Complexity: O(n^2)
    """
    n = len(s)
    if n == 0:
        return 0
    best = [[0] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        best[i][i] = 1
        for j in range(i + 1, n):
            if s[i] == s[j]:
                best[i][j] = 2 + (best[i + 1][j - 1] if i + 1 <= j - 1 else 0)
            else:
                best[i][j] = max(best[i + 1][j], best[i][j - 1])
    return best[0][n - 1]


def palindromic_subsequence(s):
    """The same DP, then walk the table from the outer corner to recover one longest palindromic subsequence itself."""
    n = len(s)
    if n == 0:
        return ""
    best = [[0] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        best[i][i] = 1
        for j in range(i + 1, n):
            best[i][j] = 2 + (best[i + 1][j - 1] if i + 1 <= j - 1 else 0) if s[i] == s[j] else max(best[i + 1][j], best[i][j - 1])
    left, right, i, j = [], [], 0, n - 1
    while i <= j:
        if i == j:
            left.append(s[i])
            break
        if s[i] == s[j]:
            left.append(s[i])
            right.append(s[j])
            i, j = i + 1, j - 1
        elif best[i + 1][j] >= best[i][j - 1]:
            i += 1
        else:
            j -= 1
    return "".join(left) + "".join(reversed(right))


def longest_palindromic_subsequence_by_lcs(s):
    """Independent oracle: a longest palindromic subsequence is a longest common subsequence of s and its reverse."""
    reverse = s[::-1]
    previous = [0] * (len(s) + 1)
    for a in s:
        current = [0]
        for j, b in enumerate(reverse, 1):
            current.append(previous[j - 1] + 1 if a == b else max(previous[j], current[j - 1]))
        previous = current
    return previous[-1]


def longest_palindromic_subsequence_by_brute_force(s):
    """Second oracle for short strings: test every subsequence."""
    best = 0
    for mask in range(1 << len(s)):
        piece = [s[i] for i in range(len(s)) if mask >> i & 1]
        if piece == piece[::-1]:
            best = max(best, len(piece))
    return best


def is_subsequence(candidate, s):
    iterator = iter(s)
    return all(char in iterator for char in candidate)


# --- Test Suite ---

def run_tests():
    import random

    result = longest_palindromic_subsequence("MAPTPTMTPA")
    print(f"Test 1: {'PASS' if result == 7 else 'FAIL'} | prompt example | Expected: 7, Got: {result}")

    palindrome = palindromic_subsequence("MAPTPTMTPA")
    print(f"Test 2: {'PASS' if len(palindrome) == 7 and palindrome == palindrome[::-1] and is_subsequence(palindrome, 'MAPTPTMTPA') else 'FAIL'} | a 7-letter palindromic subsequence is recovered (the prompt shows APTMTPA) | Got: {palindrome}")

    test_cases = [("", 0), ("a", 1), ("ab", 1), ("aa", 2), ("aba", 3), ("abcba", 5), ("abcd", 1), ("bbbab", 4), ("cbbd", 2), ("character", 5), ("agbdba", 5), ("aaaa", 4)]
    test_number = 2
    for text, expected in test_cases:
        test_number += 1
        result = longest_palindromic_subsequence(text)
        print(f"Test {test_number}: {'PASS' if result == expected == longest_palindromic_subsequence_by_lcs(text) else 'FAIL'} | {text!r} | Expected: {expected}, Got: {result}")

    test_number += 1
    rng = random.Random(196)
    bad = []
    for _ in range(1500):
        text = "".join(rng.choice("abcd") for _ in range(rng.randint(0, 12)))
        length = longest_palindromic_subsequence(text)
        built = palindromic_subsequence(text)
        if length != longest_palindromic_subsequence_by_brute_force(text) or length != longest_palindromic_subsequence_by_lcs(text) \
                or len(built) != length or built != built[::-1] or not is_subsequence(built, text):
            bad.append(text)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1500 seeded random strings: the length equals brute force and the LCS-with-reverse method, and the recovered string is a real palindromic subsequence of that length | Bad: {bad[:3]}")

    test_number += 1
    text = "".join(rng.choice("abc") for _ in range(1500))
    print(f"Test {test_number}: {'PASS' if longest_palindromic_subsequence(text) == longest_palindromic_subsequence_by_lcs(text) else 'FAIL'} | a 1500-character string (2.25 million table cells) agrees with the LCS method")


if __name__ == "__main__":
    run_tests()
