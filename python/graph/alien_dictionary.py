"""
This problem was asked by Airbnb.

You come across a dictionary of sorted words in a language you've never
seen before. Write a program that returns the correct order of letters in
this language.

For example, given ['xww', 'wxyz', 'wxyw', 'ywx', 'ywz'], you should
return ['x', 'z', 'w', 'y']
"""

from collections import deque


def alien_order(words):
    """
    Each pair of ADJACENT words reveals at most one ordering fact: at the
    first position where they differ, the letter in the earlier word comes
    before the letter in the later one. Letters after that position say
    nothing. Collect these facts as edges, then topologically sort the
    letters (Kahn's algorithm). Letters never compared with anything are
    still part of the language and are placed by their first appearance in
    the words, which also decides ties between independent letters, so
    the output is deterministic.

    Raises ValueError for an impossible dictionary: a word followed by
    its own proper prefix ("abc" before "ab" can't be sorted), or facts
    that contradict each other (a cycle).

    Time Complexity: O(total characters)
    Space Complexity: O(alphabet size^2) in the worst case for edges
    """
    letters = list(dict.fromkeys(ch for word in words for ch in word))   # first-appearance order
    after = {ch: set() for ch in letters}
    in_degree = {ch: 0 for ch in letters}

    for earlier, later in zip(words, words[1:]):
        for a, b in zip(earlier, later):
            if a != b:
                if b not in after[a]:
                    after[a].add(b)
                    in_degree[b] += 1
                break
        else:
            if len(earlier) > len(later):
                raise ValueError(f"{earlier!r} cannot come before its own prefix {later!r}")

    queue = deque(ch for ch in letters if in_degree[ch] == 0)
    order = []
    while queue:
        ch = queue.popleft()
        order.append(ch)
        for nxt in sorted(after[ch], key=letters.index):
            in_degree[nxt] -= 1
            if in_degree[nxt] == 0:
                queue.append(nxt)

    if len(order) != len(letters):
        raise ValueError("the ordering facts contradict each other")
    return order


def is_sorted_under(words, order):
    """Independent check: are the words in non-decreasing order when letters are ranked by `order`?"""
    rank = {ch: i for i, ch in enumerate(order)}
    keys = [[rank[ch] for ch in word] for word in words]
    return all(a <= b for a, b in zip(keys, keys[1:]))


# --- Test Suite ---

def run_tests():
    words = ["xww", "wxyz", "wxyw", "ywx", "ywz"]
    result = alien_order(words)
    print(f"Test 1: {'PASS' if result == ['x', 'z', 'w', 'y'] else 'FAIL'} | prompt example | Expected: ['x', 'z', 'w', 'y'], Got: {result}")

    print(f"Test 2: {'PASS' if alien_order([]) == [] else 'FAIL'} | no words")
    print(f"Test 3: {'PASS' if alien_order(['abc']) == ['a', 'b', 'c'] else 'FAIL'} | one word: letters in order of appearance")

    result = alien_order(["wrt", "wrf", "er", "ett", "rftt"])
    ok = result == ["w", "e", "r", "t", "f"] and is_sorted_under(["wrt", "wrf", "er", "ett", "rftt"], result)
    print(f"Test 4: {'PASS' if ok else 'FAIL'} | classic example | Expected: ['w', 'e', 'r', 't', 'f'], Got: {result}")

    result = alien_order(["abc", "abd"])
    print(f"Test 5: {'PASS' if result == ['a', 'b', 'c', 'd'] else 'FAIL'} | only c < d is known; the rest keeps first-appearance order | Got: {result}")

    result = alien_order(["ab", "abc"])
    print(f"Test 6: {'PASS' if result == ['a', 'b', 'c'] else 'FAIL'} | a prefix may come before the longer word | Got: {result}")

    for number, name, bad in ((7, "a word before its own prefix", ["abc", "ab"]),
                              (8, "a cycle (a < b < a)", ["ab", "ba", "ab"]),
                              (9, "a three-letter cycle", ["a", "b", "c", "a"])):
        try:
            alien_order(bad)
            print(f"Test {number}: FAIL | {name} | Expected: ValueError")
        except ValueError:
            print(f"Test {number}: PASS | {name} raises ValueError")

    import random
    rng = random.Random(45)
    bad_cases = []
    for _ in range(400):
        alphabet = rng.sample("abcdef", rng.randint(1, 6))
        rank = {ch: i for i, ch in enumerate(alphabet)}
        generated = {"".join(rng.choice(alphabet) for _ in range(rng.randint(1, 4))) for _ in range(rng.randint(0, 8))}
        words = sorted(generated, key=lambda w: [rank[ch] for ch in w])
        result = alien_order(words)
        if sorted(result) != sorted({ch for w in words for ch in w}) or not is_sorted_under(words, result):
            bad_cases.append((alphabet, words, result))
    print(f"Test 10: {'PASS' if not bad_cases else 'FAIL'} | 400 seeded random dictionaries: the order contains every letter and sorts the words | Bad: {bad_cases[:1]}")


if __name__ == "__main__":
    run_tests()
