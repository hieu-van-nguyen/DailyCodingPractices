"""
This problem was asked by Square.

Given a string and a set of characters, return the shortest substring
containing all the characters in the set.

For example, given the string "figehaeci" and the set of characters
{a, e, i}, you should return "aeci".

If there is no substring containing all the characters in the set,
return null.
"""


def shortest_substring(s, chars):
    """
    Variable-size sliding window. Expand `right` one character at a time,
    tracking how many times each needed character appears in the window
    and how many *distinct* needed characters are currently covered
    (`formed`). Whenever every needed character is covered, record the
    window if it's the shortest so far, then shrink from `left` until
    coverage breaks, and keep expanding.

    An empty character set is trivially satisfied by the empty string.
    Ties for shortest return the leftmost window.

    Time Complexity: O(n)
    Space Complexity: O(k), where k is the size of the character set
    """
    need = set(chars)
    if not need:
        return ""

    counts = {}
    formed = 0
    best = None
    left = 0

    for right, ch in enumerate(s):
        if ch in need:
            counts[ch] = counts.get(ch, 0) + 1
            if counts[ch] == 1:
                formed += 1

        while formed == len(need):
            if best is None or right - left + 1 < best[1] - best[0]:
                best = (left, right + 1)
            left_ch = s[left]
            if left_ch in need:
                counts[left_ch] -= 1
                if counts[left_ch] == 0:
                    formed -= 1
            left += 1

    return None if best is None else s[best[0]:best[1]]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("figehaeci", {'a', 'e', 'i'}, "aeci"),
        ("abc", {'z'}, None),                       # no solution
        ("a", {'a'}, "a"),
        ("aab", {'a', 'b'}, "ab"),                  # shrinks past the duplicate 'a'
        ("", {'a'}, None),
        ("abc", set(), ""),                         # empty set -> empty string
        ("ADOBECODEBANC", {'A', 'B', 'C'}, "BANC"),
    ]

    for i, (s, chars, expected) in enumerate(test_cases, 1):
        result = shortest_substring(s, chars)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | s={s!r}, chars={sorted(chars)} | Expected: {expected!r}, Got: {result!r}")


if __name__ == "__main__":
    run_tests()
