"""
This problem was asked by Two Sigma.

Given two sorted iterators, merge it into one iterator.

For example, given these two iterators:

```python
foo = iter([5, 10, 15])
bar = iter([3, 8, 9])
```

You should be able to do:

```python
for num in merge_iterators(foo, bar):
    print(num)

# 3
# 5
# 8
# 9
# 10
# 15
```

Bonus: Make it work without pulling in the contents of the iterators in memory.
"""

_DONE = object()


def merge_iterators(first, second):
    """
    A generator holding just ONE look-ahead value from each iterator (the
    two-pointer merge, with the "pointers" being the iterators themselves).
    Each step yields the smaller of the two heads and advances only that
    iterator, so the inputs are consumed lazily, one element at a time: the
    bonus is satisfied (O(1) memory, and it works on infinite sorted
    streams). On equal heads the first iterator's element comes first
    (stable). When one iterator ends, the rest of the other is passed through.

    Time Complexity: O(n + m) total, O(1) per element produced
    Space Complexity: O(1)
    """
    first, second = iter(first), iter(second)
    a, b = next(first, _DONE), next(second, _DONE)
    while a is not _DONE and b is not _DONE:
        if b < a:
            yield b
            b = next(second, _DONE)
        else:
            yield a
            a = next(first, _DONE)
    if a is not _DONE:
        yield a
        yield from first
    elif b is not _DONE:
        yield b
        yield from second


# --- Test Suite ---

def run_tests():
    from itertools import count, islice
    import random

    result = list(merge_iterators(iter([5, 10, 15]), iter([3, 8, 9])))
    print(f"Test 1: {'PASS' if result == [3, 5, 8, 9, 10, 15] else 'FAIL'} | prompt example | Got: {result}")

    test_cases = [([], [], []), ([1], [], [1]), ([], [2], [2]), ([1, 2], [3, 4], [1, 2, 3, 4]), ([3, 4], [1, 2], [1, 2, 3, 4]),
                  ([1, 1], [1], [1, 1, 1]), ([1, 3, 5, 7], [2], [1, 2, 3, 5, 7]), ([0, 0], [-1, 0], [-1, 0, 0, 0])]
    test_number = 1
    for a, b, expected in test_cases:
        test_number += 1
        result = list(merge_iterators(iter(a), iter(b)))
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {a} + {b} | Expected: {expected}, Got: {result}")

    test_number += 1
    evens, odds = count(0, 2), count(1, 2)
    result = list(islice(merge_iterators(evens, odds), 10))
    print(f"Test {test_number}: {'PASS' if result == list(range(10)) else 'FAIL'} | two infinite sorted streams merge lazily (first 10 of evens and odds) | Got: {result}")

    test_number += 1
    pulled = {"a": 0, "b": 0}

    def tracked(name, values):
        for v in values:
            pulled[name] += 1
            yield v

    merged = merge_iterators(tracked("a", range(0, 1000, 2)), tracked("b", range(1, 1000, 2)))
    taken = [next(merged) for _ in range(5)]
    print(f"Test {test_number}: {'PASS' if taken == [0, 1, 2, 3, 4] and pulled['a'] + pulled['b'] <= 7 else 'FAIL'} | after taking 5 items only {pulled['a'] + pulled['b']} source elements were read (nothing is loaded up front)")

    test_number += 1
    ties = list(merge_iterators(iter([(1, "a"), (2, "a")]), iter([(1, "b"), (2, "b")])))
    keyed = list(merge_iterators(iter([1, 2]), iter([1, 2])))
    print(f"Test {test_number}: {'PASS' if keyed == [1, 1, 2, 2] and ties[0] == (1, 'a') and ties[1] == (1, 'b') else 'FAIL'} | equal values keep the first iterator's element first (stable) | Got: {ties}")

    test_number += 1
    rng = random.Random(172)
    bad = []
    for _ in range(1000):
        a = sorted(rng.randint(-20, 20) for _ in range(rng.randint(0, 15)))
        b = sorted(rng.randint(-20, 20) for _ in range(rng.randint(0, 15)))
        if list(merge_iterators(iter(a), iter(b))) != sorted(a + b):
            bad.append((a, b))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1000 seeded random sorted inputs equal sorted(a + b) | Bad: {bad[:1]}")

    test_number += 1
    words = list(merge_iterators(iter(["apple", "melon"]), iter("banana cherry zebra".split())))
    print(f"Test {test_number}: {'PASS' if words == ['apple', 'banana', 'cherry', 'melon', 'zebra'] else 'FAIL'} | works for any comparable items, e.g. strings | Got: {words}")

    test_number += 1
    n = 300_000
    total = sum(1 for _ in merge_iterators(iter(range(0, n, 2)), iter(range(1, n, 2))))
    print(f"Test {test_number}: {'PASS' if total == n else 'FAIL'} | {n} elements streamed through without building a list")


if __name__ == "__main__":
    run_tests()
