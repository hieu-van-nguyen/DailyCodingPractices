"""
This problem was asked by Yahoo.

You are given a string of length N and a parameter k. The string can be
manipulated by taking one of the first k letters and moving it to the end.

Write a program to determine the lexicographically smallest string that can
be created after an unlimited number of moves.

For example, suppose we are given the string daily and k = 1. The best we
can create in this case is ailyd
"""


def smallest_string(text, k):
    """
    Two cases.
      - k = 1: the only move takes the FIRST letter to the end, i.e. a
        rotation, and repeated moves reach every rotation. So the answer is
        the smallest rotation. It is found in linear time with the
        classic two-candidate scan (like comparing two rotation starts i
        and j and skipping ahead past a common prefix).
      - k >= 2: any letter among the first two can be sent to the end, which
        is enough to perform an adjacent swap anywhere (rotate so the pair
        sits at the front, send them to the end in the order wanted, rotate
        back), so every permutation is reachable and the answer is just
        the letters sorted. A larger k only adds moves.
    k larger than the string is treated as the string's length. k < 1 raises
    ValueError.

    Time Complexity: O(N) for k = 1, O(N log N) for k >= 2
    Space Complexity: O(N)
    """
    if k < 1:
        raise ValueError("k must be at least 1")
    n = len(text)
    if n < 2:
        return text
    if k >= 2:
        return "".join(sorted(text))

    i, j, length = 0, 1, 0                      # candidate starts i and j, `length` matched characters so far
    while i < n and j < n and length < n:
        a, b = text[(i + length) % n], text[(j + length) % n]
        if a == b:
            length += 1
            continue
        if a > b:
            i += length + 1
        else:
            j += length + 1
        if i == j:
            j += 1
        length = 0
    start = min(i, j)
    return text[start:] + text[:start]


def smallest_string_by_search(text, k):
    """Independent oracle: breadth-first search over every string reachable by the moves."""
    seen = {text}
    frontier = [text]
    while frontier:
        nxt = []
        for current in frontier:
            for index in range(min(k, len(current))):
                moved = current[:index] + current[index + 1:] + current[index]
                if moved not in seen:
                    seen.add(moved)
                    nxt.append(moved)
        frontier = nxt
    return min(seen)


# --- Test Suite ---

def run_tests():
    result = smallest_string("daily", 1)
    print(f"Test 1: {'PASS' if result == 'ailyd' else 'FAIL'} | prompt example: daily, k = 1 | Expected: ailyd, Got: {result}")

    result = smallest_string("daily", 2)
    print(f"Test 2: {'PASS' if result == 'adily' else 'FAIL'} | k = 2 allows any order: the letters sorted | Expected: adily, Got: {result}")

    test_cases = [
        (("", 1), ""), (("a", 1), "a"), (("ba", 1), "ab"), (("cba", 1), "acb"), (("cba", 2), "abc"),
        (("aaaa", 1), "aaaa"), (("abab", 1), "abab"), (("baba", 1), "abab"), (("zzza", 1), "azzz"),
        (("dcba", 100), "abcd"),
    ]
    test_number = 2
    for (text, k), expected in test_cases:
        test_number += 1
        result = smallest_string(text, k)
        print(f"Test {test_number}: {'PASS' if result == expected == smallest_string_by_search(text, min(k, max(len(text), 1))) else 'FAIL'} | {text!r}, k={k} | Expected: {expected!r}, Got: {result!r}")

    test_number += 1
    errors = []
    try:
        smallest_string("abc", 0)
        errors.append("k=0")
    except ValueError:
        pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | k < 1 raises ValueError")

    import random
    test_number += 1
    rng = random.Random(154)
    bad = []
    for _ in range(1500):
        text = "".join(rng.choice("abc"[:rng.randint(1, 3)]) for _ in range(rng.randint(0, 7)))
        k = rng.randint(1, 4)
        if smallest_string(text, k) != smallest_string_by_search(text, k):
            bad.append((text, k))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1500 seeded random strings and values of k match the exhaustive search over reachable strings | Bad: {bad[:2]}")

    test_number += 1
    big = "".join(rng.choice("ab") for _ in range(200_000))
    rotation = smallest_string(big, 1)
    print(f"Test {test_number}: {'PASS' if len(rotation) == len(big) and rotation in big + big and rotation <= big else 'FAIL'} | 200000 characters, k = 1, in linear time: a rotation no larger than the original")


if __name__ == "__main__":
    run_tests()
