"""
This problem was asked by Flexport.

Given a string s, rearrange the characters so that any two adjacent characters are not the same. If this is not possible, return null.

For example, if s = yyz then return yzy. If s = yyy then return null
"""

import heapq
from collections import Counter


def reorganize(s):
    """
    Greedy with a max-heap of (remaining count, character). Repeatedly take
    the most frequent character that is not the one just placed: pop the
    top, append it, and hold it back for one step (so it can't be chosen
    twice in a row) before pushing it back with its count reduced. If the heap
    is empty while a character is still held back with count left, the same
    character would have to be adjacent to itself: return None.
    A rearrangement exists exactly when the most frequent character occurs
    at most ceil(n / 2) times, i.e. count <= (n + 1) // 2; the greedy
    achieves it. Ties between characters are broken alphabetically so the
    result is deterministic (for yyz it is yzy).

    Time Complexity: O(n log k) for k distinct characters
    Space Complexity: O(n)
    """
    heap = [(-count, char) for char, count in Counter(s).items()]
    heapq.heapify(heap)
    result = []
    held = None                                  # (negative count, char) of the last placed character
    while heap:
        count, char = heapq.heappop(heap)
        result.append(char)
        if held is not None:
            heapq.heappush(heap, held)
        held = (count + 1, char) if count + 1 < 0 else None
    if held is not None:
        return None
    return "".join(result)


def has_no_equal_neighbours(text):
    return all(a != b for a, b in zip(text, text[1:]))


def can_reorganize_by_brute_force(s):
    """Independent oracle: try every distinct permutation."""
    from itertools import permutations
    return any(has_no_equal_neighbours(p) for p in set(permutations(s)))


# --- Test Suite ---

def run_tests():
    result = reorganize("yyz")
    print(f"Test 1: {'PASS' if result == 'yzy' else 'FAIL'} | prompt example: yyz -> yzy | Got: {result}")

    result = reorganize("yyy")
    print(f"Test 2: {'PASS' if result is None else 'FAIL'} | prompt example: yyy -> null | Got: {result}")

    test_cases = [("", ""), ("a", "a"), ("ab", "ab"), ("aab", "aba"), ("aaab", None), ("aabb", "abab"), ("aaabb", "ababa"), ("aaaaabbc", None), ("aaaabbc", "ababaca")]
    test_number = 2
    for text, expected in test_cases:
        test_number += 1
        result = reorganize(text)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {text!r} | Expected: {expected!r}, Got: {result!r}")

    import random
    test_number += 1
    rng = random.Random(171)
    bad, solvable = [], 0
    for _ in range(1500):
        text = "".join(rng.choice("abcd"[:rng.randint(1, 4)]) for _ in range(rng.randint(0, 7)))
        result = reorganize(text)
        expected = can_reorganize_by_brute_force(text)
        solvable += expected
        if (result is not None) != expected or (result is not None and (sorted(result) != sorted(text) or not has_no_equal_neighbours(result))):
            bad.append(text)
    print(f"Test {test_number}: {'PASS' if not bad and solvable > 300 else 'FAIL'} | 1500 seeded random strings: possible/impossible matches brute force ({solvable} possible) and every answer is a valid rearrangement | Bad: {bad[:3]}")

    test_number += 1
    text = "ab" * 50_000 + "c" * 49_999
    result = reorganize(text)
    ok = result is not None and sorted(result) == sorted(text) and has_no_equal_neighbours(result)
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 150000 characters on the feasibility boundary (a character filling every other slot) in n log k")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if reorganize('c' * 50_002 + 'ab' * 25_000) is None else 'FAIL'} | one character just over the limit (50002 of 100002) is impossible")


if __name__ == "__main__":
    run_tests()
