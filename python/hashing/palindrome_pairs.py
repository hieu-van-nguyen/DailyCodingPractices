"""
This problem was asked by Airbnb.

Given a list of words, find all pairs of unique indices such that the
concatenation of the two words is a palindrome.

For example, given the list ["code", "edoc", "da", "d"], return
[(0, 1), (1, 0), (2, 3)]
"""

import random


def _is_palindrome(s):
    return s == s[::-1]


def palindrome_pairs(words):
    """
    Pairs are ordered: (i, j) means words[i] + words[j] is a palindrome,
    and both (0, 1) and (1, 0) are reported when both orders work. The
    words are assumed distinct (a duplicate word would collapse in the
    lookup table).

    For each word, try every split into (left, right). If `left` is
    itself a palindrome, then any other word equal to reverse(right),
    placed *before* this word, completes a palindrome:
    reverse(right) + left + right. Symmetrically, if `right` is a
    palindrome, a word equal to reverse(left) placed *after* works:
    left + right + reverse(left). The lookup is a hash map from word to
    index, so each candidate is O(1). Results are collected in a set
    (some pairs are discovered from both sides) and returned sorted.

    Time Complexity: O(n * k^2), where k is the maximum word length
    Space Complexity: O(n * k)
    """
    index_of = {word: i for i, word in enumerate(words)}
    pairs = set()

    for i, word in enumerate(words):
        for cut in range(len(word) + 1):
            left, right = word[:cut], word[cut:]
            if _is_palindrome(left):
                j = index_of.get(right[::-1])
                if j is not None and j != i:
                    pairs.add((j, i))
            if _is_palindrome(right):
                j = index_of.get(left[::-1])
                if j is not None and j != i:
                    pairs.add((i, j))

    return sorted(pairs)


def palindrome_pairs_brute_force(words):
    """Independent O(n^2 * k) oracle used only to cross-check small inputs."""
    return sorted((i, j) for i in range(len(words)) for j in range(len(words))
                  if i != j and _is_palindrome(words[i] + words[j]))


# --- Test Suite ---

def run_tests():
    test_cases = [
        (["code", "edoc", "da", "d"], [(0, 1), (1, 0), (2, 3)]),
        ([], []),
        (["a"], []),
        (["abc"], []),
        (["bat", "tab", "cat"], [(0, 1), (1, 0)]),
        (["abcd", "dcba", "lls", "s", "sssll"], [(0, 1), (1, 0), (2, 4), (3, 2)]),
        (["a", ""], [(0, 1), (1, 0)]),             # the empty word pairs with any palindrome, both orders
        (["race", "car"], [(0, 1)]),               # only one direction works: racecar, not carrace
    ]

    test_number = 0
    for words, expected in test_cases:
        test_number += 1
        result = palindrome_pairs(words)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | words={words} | Expected: {expected}, Got: {result}")

    test_number += 1
    rng = random.Random(8)
    mismatches = []
    for _ in range(300):
        pool = {''.join(rng.choice('ab') for _ in range(rng.randint(0, 4))) for _ in range(rng.randint(0, 8))}
        words = list(pool)
        rng.shuffle(words)
        if palindrome_pairs(words) != palindrome_pairs_brute_force(words):
            mismatches.append(words)
    status = "PASS" if not mismatches else "FAIL"
    print(f"Test {test_number}: {status} | 300 seeded random distinct-word lists match the brute-force oracle | Mismatches: {mismatches[:3]}")


if __name__ == "__main__":
    run_tests()
