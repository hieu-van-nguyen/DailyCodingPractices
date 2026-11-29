"""
This problem was asked by Microsoft.

Given a string and a pattern, find the starting indices of all
occurrences of the pattern in the string. For example, given the string
"abracadabra" and the pattern "abr", you should return [0, 7]

This problem was asked by Dropbox.

Implement an efficient string matching algorithm.

That is, given a string of length N and a pattern of length k, write a
program that searches for the pattern in the string with less than
O(N * k) worst-case time complexity.

If the pattern is found, return the start index of its location. If not,
return False.

(The second prompt is the same KMP search, stopping at the first match:
`find_first_occurrence`.)
"""


def _failure_table(pattern):
    """fail[i] = length of the longest proper prefix of pattern[:i + 1] that is also its suffix."""
    fail = [0] * len(pattern)
    k = 0
    for i in range(1, len(pattern)):
        while k and pattern[i] != pattern[k]:
            k = fail[k - 1]
        if pattern[i] == pattern[k]:
            k += 1
        fail[i] = k
    return fail


def find_all_occurrences(text, pattern):
    """
    Knuth-Morris-Pratt. First build `fail`, where fail[i] is the length of
    the longest proper prefix of pattern[:i + 1] that is also its suffix.
    While scanning the text, a mismatch falls back to fail[matched - 1]
    instead of restarting, so no text character is examined twice. After a
    full match, fall back the same way so overlapping occurrences are
    found too ("aa" occurs three times in "aaaa").

    Returns the start indices in increasing order. An empty pattern is
    rejected with ValueError because it matches at every position and
    the intended answer is unclear.

    Time Complexity: O(n + m)
    Space Complexity: O(m)
    """
    if not pattern:
        raise ValueError("pattern must not be empty")

    fail = _failure_table(pattern)

    matches, matched = [], 0
    for i, char in enumerate(text):
        while matched and char != pattern[matched]:
            matched = fail[matched - 1]
        if char == pattern[matched]:
            matched += 1
        if matched == len(pattern):
            matches.append(i - len(pattern) + 1)
            matched = fail[matched - 1]
    return matches


def find_first_occurrence(text, pattern):
    """
    The same Knuth-Morris-Pratt scan, stopping at the first full match, so
    the worst case stays O(N + k) (never O(N * k)) and a match near the
    start returns without reading the rest of the text. Returns the start
    index of the first occurrence, or False when there is none. An empty
    pattern raises ValueError, as in find_all_occurrences.

    Note that index 0 == False in Python, so callers must test the result
    with `is False` rather than by truthiness.

    Time Complexity: O(N + k)
    Space Complexity: O(k)
    """
    if not pattern:
        raise ValueError("pattern must not be empty")

    fail = _failure_table(pattern)
    matched = 0
    for i, char in enumerate(text):
        while matched and char != pattern[matched]:
            matched = fail[matched - 1]
        if char == pattern[matched]:
            matched += 1
        if matched == len(pattern):
            return i - len(pattern) + 1
    return False


def find_all_occurrences_brute_force(text, pattern):
    """Independent oracle: compare the pattern at every start position."""
    return [i for i in range(len(text) - len(pattern) + 1) if text[i:i + len(pattern)] == pattern]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("abracadabra", "abr", [0, 7]),
        ("abracadabra", "a", [0, 3, 5, 7, 10]),
        ("aaaa", "aa", [0, 1, 2]),                  # overlapping matches
        ("abcdef", "xyz", []),
        ("abc", "abc", [0]),
        ("abc", "abcd", []),                        # pattern longer than text
        ("", "a", []),
        ("ababababab", "abab", [0, 2, 4, 6]),
        ("aabaaabaaac", "aabaaac", [4]),            # forces KMP fallbacks
        ("mississippi", "issi", [1, 4]),
    ]

    test_number = 0
    for text, pattern, expected in test_cases:
        test_number += 1
        result = find_all_occurrences(text, pattern)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | text={text!r}, pattern={pattern!r} | Expected: {expected}, Got: {result}")

    test_number += 1
    try:
        find_all_occurrences("abc", "")
        print(f"Test {test_number}: FAIL | empty pattern | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | empty pattern raises ValueError")

    import random
    test_number += 1
    rng = random.Random(36)
    bad = []
    for _ in range(600):
        text = "".join(rng.choice("ab") for _ in range(rng.randint(0, 16)))
        pattern = "".join(rng.choice("ab") for _ in range(rng.randint(1, 5)))
        if find_all_occurrences(text, pattern) != find_all_occurrences_brute_force(text, pattern):
            bad.append((text, pattern))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 600 seeded random cases match the brute-force scan | Bad: {bad[:2]}")

    cases = [("abracadabra", "cad", 4), ("abracadabra", "abr", 0), ("abracadabra", "xyz", False),
             ("aaaa", "aa", 0), ("mississippi", "issip", 4), ("abc", "abcd", False), ("", "a", False)]
    for text, pattern, expected in cases:
        test_number += 1
        result = find_first_occurrence(text, pattern)
        ok = (result is False) if expected is False else (result == expected and result is not False)
        print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | first occurrence of {pattern!r} in {text!r} | Expected: {expected}, Got: {result}")

    test_number += 1
    bad = []
    for _ in range(600):
        text = "".join(rng.choice("ab") for _ in range(rng.randint(0, 16)))
        pattern = "".join(rng.choice("ab") for _ in range(rng.randint(1, 5)))
        expected = text.find(pattern)
        result = find_first_occurrence(text, pattern)
        if (result is False) != (expected == -1) or (expected != -1 and result != expected):
            bad.append((text, pattern))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 600 seeded random cases match str.find, with False (not 0) for no match | Bad: {bad[:2]}")

    test_number += 1
    # Worst case for a naive scan: "aaaa...ab" against "aaaa...b" re-reads the pattern at every start.
    text, pattern = "a" * 200000, "a" * 1000 + "b"
    import time
    started = time.perf_counter()
    result = find_first_occurrence(text, pattern)
    elapsed = time.perf_counter() - started
    print(f"Test {test_number}: {'PASS' if result is False and elapsed < 2 else 'FAIL'} | a naive-scan worst case (200000 x 1001) finishes in linear time | {elapsed:.3f}s")

    test_number += 1
    try:
        find_first_occurrence("abc", "")
        print(f"Test {test_number}: FAIL | empty pattern | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | empty pattern raises ValueError")


if __name__ == "__main__":
    run_tests()
