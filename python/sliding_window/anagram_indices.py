"""
This problem was asked by Google.

Given a word W and a string S, find all starting indices in S which are
anagrams of W.

For example, given that W is "ab", and S is "abxaba", return 0, 3, and 4.
"""

from collections import Counter


def find_anagram_indices(w, s):
    """
    Fixed-size sliding window of length len(W) over S. Keep a character
    count for the window and update it incrementally (add the entering
    character, drop the leaving one) instead of recounting from scratch;
    the window is an anagram whenever its counts equal W's. Zero counts
    are deleted so Counter equality compares only real entries.

    An empty W has no meaningful anagram positions, so it returns [].

    Time Complexity: O(n * k) in the worst case where k is the number of
    distinct characters (each step compares two small count tables)
    Space Complexity: O(k)
    """
    size = len(w)
    if size == 0 or size > len(s):
        return []

    need = Counter(w)
    window = Counter(s[:size])
    indices = []

    for start in range(len(s) - size + 1):
        if start > 0:
            leaving = s[start - 1]
            window[leaving] -= 1
            if window[leaving] == 0:
                del window[leaving]
            window[s[start + size - 1]] += 1
        if window == need:
            indices.append(start)

    return indices


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("ab", "abxaba", [0, 3, 4]),
        ("aa", "aaaa", [0, 1, 2]),           # overlapping matches
        ("abc", "ab", []),                   # W longer than S
        ("", "abc", []),
        ("a", "", []),
        ("abc", "cbaebabacd", [0, 6]),
        ("ab", "abab", [0, 1, 2]),
    ]

    for i, (w, s, expected) in enumerate(test_cases, 1):
        result = find_anagram_indices(w, s)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | W={w!r}, S={s!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
