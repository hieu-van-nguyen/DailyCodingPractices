"""
This problem was asked by Robinhood.

Given an array of strings, group anagrams together.

For example, given the following array:

```python
['eat', 'ate', 'apt', 'pat', 'tea', 'now']
```

Return:

```python
[['eat', 'ate', 'tea'],
 ['apt', 'pat'],
 ['now']]
```
"""

from collections import defaultdict


def group_anagrams(words):
    """
    Two words are anagrams exactly when they have the same letters in some
    order, i.e. the same sorted letters. Use the sorted letters as a
    dictionary key and collect words under it. Python dicts keep insertion
    order, so groups appear in the order their first word appeared and
    words inside a group keep input order: for the prompt's list this
    reproduces its answer exactly. Repeated words are kept (each occurrence
    is listed). Matching is case sensitive.

    Time Complexity: O(n * k log k) for n words of length up to k
    Space Complexity: O(n * k)
    """
    groups = defaultdict(list)
    for word in words:
        groups["".join(sorted(word))].append(word)
    return list(groups.values())


def group_anagrams_by_counts(words):
    """
    Same grouping with an O(k) key per word instead of sorting: a tuple of
    letter counts (for any characters, a sorted tuple of (character, count)).
    Used as the independent check.
    """
    from collections import Counter
    groups = defaultdict(list)
    for word in words:
        groups[tuple(sorted(Counter(word).items()))].append(word)
    return list(groups.values())


# --- Test Suite ---

def run_tests():
    import random

    words = ["eat", "ate", "apt", "pat", "tea", "now"]
    result = group_anagrams(words)
    print(f"Test 1: {'PASS' if result == [['eat', 'ate', 'tea'], ['apt', 'pat'], ['now']] else 'FAIL'} | prompt example | Got: {result}")

    test_cases = [
        ([], []), (["a"], [["a"]]), (["", ""], [["", ""]]), (["ab", "ba", "ab"], [["ab", "ba", "ab"]]),
        (["abc", "abd"], [["abc"], ["abd"]]), (["Ab", "bA", "ab"], [["Ab", "bA"], ["ab"]]), (["aab", "aba", "abb"], [["aab", "aba"], ["abb"]]),
    ]
    test_number = 1
    for items, expected in test_cases:
        test_number += 1
        result = group_anagrams(items)
        print(f"Test {test_number}: {'PASS' if result == expected == group_anagrams_by_counts(items) else 'FAIL'} | {items} | Expected: {expected}, Got: {result}")

    test_number += 1
    rng = random.Random(195)
    bad = []
    for _ in range(1500):
        items = ["".join(rng.choice("abc") for _ in range(rng.randint(0, 4))) for _ in range(rng.randint(0, 12))]
        result = group_anagrams(items)
        flat = sorted(w for group in result for w in group)
        same_group_ok = all(sorted(w) == sorted(g[0]) for g in result for w in g)
        distinct_groups_ok = len({tuple(sorted(g[0])) for g in result}) == len(result)
        if result != group_anagrams_by_counts(items) or flat != sorted(items) or not same_group_ok or not distinct_groups_ok:
            bad.append(items)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1500 seeded random word lists: every word appears once, each group holds true anagrams, no two groups are anagrams of each other, and the count-key method agrees | Bad: {bad[:1]}")

    test_number += 1
    words = ["".join(random.Random(i % 500).sample("abcdefghij", 6)) for i in range(50_000)]
    print(f"Test {test_number}: {'PASS' if sum(len(g) for g in group_anagrams(words)) == 50_000 else 'FAIL'} | 50000 words are all placed")


if __name__ == "__main__":
    run_tests()
