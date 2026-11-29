"""
This problem was asked by Amazon.

Given an integer k and a string s, find the length of the longest substring
that contains at most k distinct characters.

For example, given s = "abcba" and k = 2, the longest substring with k
distinct characters is "bcb".

This problem was asked by Google.

A girl is walking along an apple orchard with a bag in each hand. She
likes to pick apples from each tree as she goes along, but is meticulous
about not putting different kinds of apples in the same bag.

Given an input describing the types of apples she will pass on her path,
in order, determine the length of the longest portion of her path that
consists of just two types of apple trees.

For example, given the input [2, 1, 2, 3, 3, 1, 3, 5], the longest
portion will involve types 1 and 3, with a length of four.

(The orchard is the same problem with k = 2 and a list of tree types
instead of a string: the function only indexes and iterates, so any
sequence of hashable items works.)
"""

from collections import defaultdict


def longest_substring_k_distinct(s, k):
    """
    Classic variable-size sliding window: expand the right edge, and while
    the window holds more than k distinct characters, shrink from the left
    until it's back within budget.

    Time Complexity: O(n)
    Space Complexity: O(k) for the character-count window
    """
    if k <= 0 or not s:
        return 0

    counts = defaultdict(int)
    left = 0
    best = 0

    for right, ch in enumerate(s):
        counts[ch] += 1

        while len(counts) > k:
            left_ch = s[left]
            counts[left_ch] -= 1
            if counts[left_ch] == 0:
                del counts[left_ch]
            left += 1

        best = max(best, right - left + 1)

    return best


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("abcba", 2, 3),      # "bcb"
        ("aa", 1, 2),
        ("", 2, 0),
        ("abc", 0, 0),
        ("eceba", 2, 3),      # "ece"
        ("aaaa", 5, 4),       # k larger than distinct chars present
    ]

    for i, (s, k, expected) in enumerate(test_cases, 1):
        result = longest_substring_k_distinct(s, k)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | s: {s!r}, k: {k} | Expected: {expected}, Got: {result}")

    orchard_cases = [
        ([2, 1, 2, 3, 3, 1, 3, 5], 2, 4),      # the prompt: trees 1 and 3
        ([1, 2, 1], 2, 3),
        ([0, 1, 2, 2], 2, 3),
        ([1, 2, 3, 2, 2], 2, 4),
        ([7], 2, 1),
        ([], 2, 0),
    ]
    number = len(test_cases)
    for trees, k, expected in orchard_cases:
        number += 1
        result = longest_substring_k_distinct(trees, k)
        print(f"Test {number}: {'PASS' if result == expected else 'FAIL'} | orchard {trees}, k={k} | Expected: {expected}, Got: {result}")

    import random
    rng = random.Random(81)
    bad = []
    for _ in range(500):
        trees = [rng.randint(0, 4) for _ in range(rng.randint(0, 12))]
        k = rng.randint(1, 3)
        expected = max((j - i for i in range(len(trees)) for j in range(i, len(trees) + 1)
                        if len(set(trees[i:j])) <= k), default=0)
        if longest_substring_k_distinct(trees, k) != expected:
            bad.append((trees, k))
    number += 1
    print(f"Test {number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random orchards match checking every window | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
