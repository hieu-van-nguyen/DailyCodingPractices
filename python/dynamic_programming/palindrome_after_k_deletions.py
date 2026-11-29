"""
This problem was asked by Google.

Given a string which we can delete at most k, return whether you can
make a palindrome.

For example, given 'waterrfetawx' and a k of 2, you could delete f and x
to get 'waterretaw'
"""


def can_make_palindrome(s, k):
    """
    The fewest deletions that turn s into a palindrome is
    len(s) - LPS(s), where LPS is the length of the longest palindromic
    *subsequence* (keep that subsequence, delete everything else). LPS(s)
    equals the longest common subsequence of s and its reverse, computed
    here with a single rolling DP row.

    Time Complexity: O(n^2)
    Space Complexity: O(n)
    """
    n = len(s)
    reversed_s = s[::-1]

    previous = [0] * (n + 1)
    for i in range(1, n + 1):
        current = [0] * (n + 1)
        for j in range(1, n + 1):
            if s[i - 1] == reversed_s[j - 1]:
                current[j] = previous[j - 1] + 1
            else:
                current[j] = max(previous[j], current[j - 1])
        previous = current

    lps = previous[n]
    return n - lps <= k


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("waterrfetawx", 2, True),
        ("waterrfetawx", 1, False),     # needs both the f and the x removed
        ("abc", 2, True),
        ("abc", 1, False),
        ("", 0, True),
        ("racecar", 0, True),           # already a palindrome
        ("ab", 0, False),
        ("abcdeca", 2, True),           # keep "acdca"
        ("abcdeca", 1, False),
    ]

    for i, (s, k, expected) in enumerate(test_cases, 1):
        result = can_make_palindrome(s, k)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | s={s!r}, k={k} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
