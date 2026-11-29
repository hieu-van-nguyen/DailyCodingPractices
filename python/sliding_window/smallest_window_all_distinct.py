"""
This problem was asked by Amazon.

Given a string, find the length of the smallest window that contains every
distinct character. Characters may appear more than once in the window.

For example, given "jiujitsu", you should return 5, corresponding to the
final five letters.
"""


def smallest_window(text):
    """
    Variable-size sliding window. Let D be the number of distinct
    characters in the whole string. Grow the window on the right, counting
    how many distinct characters it currently contains; whenever it holds
    all D, record its size and then shrink it from the left as far as it
    still holds all D (dropping a character that occurs more than once in
    the window keeps it valid; dropping the last copy of one breaks it, which
    ends the shrinking). Every character is added once and removed at most
    once.

    Returns (length, window) for the shortest window, the leftmost one if
    several tie (for the prompt's "jiujitsu" that is 'ujits'; the final five
    letters 'jitsu' are an equally short window); an empty string gives (0, "").

    Time Complexity: O(n)
    Space Complexity: O(D)
    """
    distinct = len(set(text))
    counts = {}
    held = 0
    best_length, best_start = float("inf"), 0
    left = 0
    for right, char in enumerate(text):
        counts[char] = counts.get(char, 0) + 1
        if counts[char] == 1:
            held += 1
        while held == distinct:
            if right - left + 1 < best_length:
                best_length, best_start = right - left + 1, left
            counts[text[left]] -= 1
            if counts[text[left]] == 0:
                held -= 1
            left += 1
    if not text:
        return 0, ""
    return best_length, text[best_start:best_start + best_length]


def smallest_window_length(text):
    """The number the prompt asks for."""
    return smallest_window(text)[0]


def smallest_window_by_brute_force(text):
    """Independent oracle: examine every substring from shortest to longest and take the first that has every distinct character."""
    distinct = set(text)
    for length in range(1, len(text) + 1):
        for start in range(len(text) - length + 1):
            if set(text[start:start + length]) == distinct:
                return length, text[start:start + length]
    return 0, ""


# --- Test Suite ---

def run_tests():
    result = smallest_window("jiujitsu")
    ok = result == (5, "ujits") and set("jitsu") == set("jiujitsu") and len("jitsu") == result[0]
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | prompt example: length 5. The prompt's window (the final five letters, 'jitsu') is one of two shortest; the leftmost, 'ujits', is returned | Got: {result}")

    test_cases = [
        ("", (0, "")),
        ("a", (1, "a")),
        ("aaaa", (1, "a")),
        ("abc", (3, "abc")),
        ("abcabc", (3, "abc")),
        ("aabcbcdbca", (4, "dbca")),
        ("abbbbbbbc", (9, "abbbbbbbc")),
        ("aaabbbaaa", (2, "ab")),
        ("xyyzyzyx", (3, "zyx")),
        ("aabbaabb", (2, "ab")),
    ]
    test_number = 1
    for text, expected in test_cases:
        test_number += 1
        result = smallest_window(text)
        oracle = smallest_window_by_brute_force(text)
        print(f"Test {test_number}: {'PASS' if result[0] == oracle[0] and result == expected else 'FAIL'} | {text!r} | Expected: {expected}, Got: {result}, brute force: {oracle}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if smallest_window_length('jiujitsu') == 5 else 'FAIL'} | the length helper returns just the number")

    import random
    test_number += 1
    rng = random.Random(132)
    bad = []
    for _ in range(1500):
        text = "".join(rng.choice("abcde"[:rng.randint(1, 5)]) for _ in range(rng.randint(0, 14)))
        if smallest_window(text) != smallest_window_by_brute_force(text):
            bad.append(text)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1500 seeded random strings match trying every substring (length and leftmost window) | Bad: {bad[:3]}")

    test_number += 1
    big = "ab" * 100_000 + "c" + "ba" * 100_000
    print(f"Test {test_number}: {'PASS' if smallest_window(big)[0] == 3 else 'FAIL'} | a 400001-character string is handled in linear time")


if __name__ == "__main__":
    run_tests()
