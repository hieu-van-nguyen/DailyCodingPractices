"""
This problem was asked by Twitter.

Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.

For example, given the string tweet, return tteew. eettw would also be acceptable

This problem was asked by Twitter.

Given a string, sort it in decreasing order based on the frequency of characters. If there are multiple possible solutions, return any of them.

For example, given the string tweet, return tteew. eettw would also be acceptable
"""

from collections import Counter


def sort_by_frequency(s):
    """
    Count the characters, then write each character repeated by its count,
    most frequent first. Equal counts are ordered by first appearance in
    the input (the prompt allows any order), which makes the output
    deterministic: 'tweet' -> 'tteew' (t and e both occur twice, t came first).
    All copies of a character stay together, as in the prompt's examples.

    Time Complexity: O(n + k log k) for k distinct characters
    Space Complexity: O(n)
    """
    counts = Counter(s)                                  # insertion order = first appearance
    ordered = sorted(counts, key=lambda char: -counts[char])   # sorted is stable, keeping first-appearance order on ties
    return "".join(char * counts[char] for char in ordered)


def is_valid_frequency_sort(original, result):
    """True if result is a rearrangement of original with each character's copies together and counts never increasing."""
    if sorted(original) != sorted(result):
        return False
    counts = Counter(original)
    groups = []
    for char in result:
        if not groups or groups[-1] != char:
            groups.append(char)
    return len(groups) == len(set(result)) and all(counts[a] >= counts[b] for a, b in zip(groups, groups[1:]))


# --- Test Suite ---

def run_tests():
    import random

    result = sort_by_frequency("tweet")
    print(f"Test 1: {'PASS' if result == 'tteew' else 'FAIL'} | prompt example: tweet -> tteew | Got: {result}")

    print(f"Test 2: {'PASS' if is_valid_frequency_sort('tweet', 'tteew') and is_valid_frequency_sort('tweet', 'eettw') and not is_valid_frequency_sort('tweet', 'tewet') and not is_valid_frequency_sort('tweet', 'wtteee') else 'FAIL'} | sanity check of the validator (the prompt's two answers are valid; split groups and wrong letters are not)")

    test_cases = [("", ""), ("a", "a"), ("aab", "aab"), ("baa", "aab"), ("abc", "abc"), ("cccaaa", "cccaaa"), ("Aabb", "bbAa"), ("112233", "112233"), ("mississippi", "iiiissssppm")]
    test_number = 2
    for text, expected in test_cases:
        test_number += 1
        result = sort_by_frequency(text)
        print(f"Test {test_number}: {'PASS' if result == expected and is_valid_frequency_sort(text, result) else 'FAIL'} | {text!r} | Expected: {expected!r}, Got: {result!r}")

    test_number += 1
    rng = random.Random(189)
    bad = []
    for _ in range(2000):
        text = "".join(rng.choice("abcdeAB 1") for _ in range(rng.randint(0, 30)))
        if not is_valid_frequency_sort(text, sort_by_frequency(text)):
            bad.append(text)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 2000 seeded random strings give a valid frequency ordering | Bad: {bad[:2]}")

    test_number += 1
    text = "".join(chr(97 + i % 26) * (i % 26 + 1) for i in range(26)) * 400
    result = sort_by_frequency(text)
    print(f"Test {test_number}: {'PASS' if is_valid_frequency_sort(text, result) and result[0] == 'z' else 'FAIL'} | {len(text)} characters in O(n + k log k)")


if __name__ == "__main__":
    run_tests()
