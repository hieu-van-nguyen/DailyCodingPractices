"""
This problem was asked by Microsoft.

Given a string, generate all possible subsequences of the string.

For example, given the string xyz, return an array or set with the following strings:

```
x
y
z
xy
xz
yz
xyz
```

Note that zx is not a valid subsequence since it is not in the order of the given string.
"""

from itertools import combinations


def subsequences(s):
    """
    A subsequence keeps some of the characters in their original order, so it
    is a choice of positions: for each length 1..n take every combination of
    that many positions (combinations yields them in increasing position
    order, which preserves the string's order). Results come out by length,
    then left to right, exactly as listed in the prompt for 'xyz'.

    The empty subsequence is left out, as in the prompt. When characters
    repeat ('aab') different position sets can spell the same text, so
    duplicates are dropped, keeping the first occurrence; the result is the
    set of DISTINCT non-empty subsequences. A string of n different
    characters has 2^n - 1 of them, so n beyond about 20 is impractical.

    Time Complexity: O(n * 2^n)
    Space Complexity: O(n * 2^n) for the result
    """
    seen = set()
    result = []
    for length in range(1, len(s) + 1):
        for positions in combinations(range(len(s)), length):
            text = "".join(s[i] for i in positions)
            if text not in seen:
                seen.add(text)
                result.append(text)
    return result


def subsequences_by_bitmask(s):
    """Independent oracle: every bitmask over the positions selects one subsequence; collect the distinct non-empty ones as a set."""
    return {"".join(s[i] for i in range(len(s)) if mask >> i & 1) for mask in range(1, 1 << len(s))}


def is_subsequence(candidate, s):
    """True if candidate's characters appear in s in the same order."""
    iterator = iter(s)
    return all(char in iterator for char in candidate)


# --- Test Suite ---

def run_tests():
    import random

    result = subsequences("xyz")
    print(f"Test 1: {'PASS' if result == ['x', 'y', 'z', 'xy', 'xz', 'yz', 'xyz'] else 'FAIL'} | prompt example in the prompt's order | Got: {result}")

    print(f"Test 2: {'PASS' if 'zx' not in result and not is_subsequence('zx', 'xyz') and is_subsequence('xz', 'xyz') else 'FAIL'} | zx is not a subsequence (order matters)")

    test_cases = [("", []), ("a", ["a"]), ("ab", ["a", "b", "ab"]), ("aa", ["a", "aa"]), ("aab", ["a", "b", "aa", "ab", "aab"])]
    test_number = 2
    for text, expected in test_cases:
        test_number += 1
        result = subsequences(text)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {text!r} | Expected: {expected}, Got: {result}")

    test_number += 1
    sizes = [len(subsequences("abcdefghij"[:n])) for n in range(0, 11)]
    print(f"Test {test_number}: {'PASS' if sizes == [2 ** n - 1 for n in range(0, 11)] else 'FAIL'} | n distinct characters give 2^n - 1 subsequences (n = 0..10) | Got: {sizes}")

    test_number += 1
    rng = random.Random(185)
    bad = []
    for _ in range(500):
        text = "".join(rng.choice("abc") for _ in range(rng.randint(0, 9)))
        result = subsequences(text)
        if set(result) != subsequences_by_bitmask(text) or len(result) != len(set(result)) or not all(is_subsequence(x, text) for x in result):
            bad.append(text)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random strings (many repeated letters): the same set as the bitmask method, no duplicates, and every item is a real subsequence | Bad: {bad[:3]}")

    test_number += 1
    lengths = [len(x) for x in subsequences("abcdefgh")]
    print(f"Test {test_number}: {'PASS' if lengths == sorted(lengths) else 'FAIL'} | results are ordered by length")


if __name__ == "__main__":
    run_tests()
