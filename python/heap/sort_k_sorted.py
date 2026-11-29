"""
This problem was asked by Palantir.

You are given a list of N numbers, in which each number is located at most
k places away from its sorted position. For example, if k = 1, a given
element at index 4 might end up at indices 3, 4, or 5.

Come up with an algorithm that sorts this list in O(N log k) time.
"""

import heapq


def sort_k_sorted(values, k):
    """
    The element that belongs at sorted position i started at most k places
    away, so it is somewhere in the first i + k + 1 elements. Keep a
    min-heap holding a sliding window of k + 1 elements. The smallest of
    the window is guaranteed to be the next element of the sorted output:
    anything smaller would have to come from later than k places ahead,
    which the guarantee rules out. Repeatedly: push the next input element
    and pop the minimum (one combined heappushpop), then drain the heap at
    the end.

    A heap of at most k + 1 elements makes each operation O(log k), so the
    whole sort is O(N log k), against O(N log N) for an ordinary sort (and
    O(N) when k = 0).

    Returns a new sorted list. If the input is NOT k-sorted the output is
    not guaranteed to be sorted. Raises ValueError for k < 0.

    Time Complexity: O(N log k)
    Space Complexity: O(k)
    """
    if k < 0:
        raise ValueError("k must not be negative")
    window = list(values[:k + 1])
    heapq.heapify(window)
    result = []
    for value in values[k + 1:]:
        result.append(heapq.heappushpop(window, value))
    while window:
        result.append(heapq.heappop(window))
    return result


def max_displacement(values):
    """
    The smallest k for which `values` is k-sorted: how far an element must
    travel to reach its place, taking equal elements in their original
    order (a stable sort decides each element's sorted position).
    """
    order = sorted(range(len(values)), key=lambda i: values[i])
    return max((abs(target - source) for target, source in enumerate(order)), default=0)


# --- Test Suite ---

class Counted:
    """A number that counts every comparison made on it."""
    comparisons = 0

    def __init__(self, value):
        self.value = value

    def __lt__(self, other):
        Counted.comparisons += 1
        return self.value < other.value


def run_tests():
    result = sort_k_sorted([2, 1, 4, 3, 6, 5], 1)
    print(f"Test 1: {'PASS' if result == [1, 2, 3, 4, 5, 6] else 'FAIL'} | the prompt's k = 1 case (each element one place off) | Got: {result}")

    test_cases = [
        ([], 3, []),
        ([5], 0, [5]),
        ([1, 2, 3], 0, [1, 2, 3]),
        ([3, 1, 2], 2, [1, 2, 3]),
        ([3, 2, 1], 5, [1, 2, 3]),                  # k larger than the list: still a full sort
        ([2, 1, 2, 1, 3, 3], 1, [1, 1, 2, 2, 3, 3]),
        ([-1, -3, -2, 0, 5, 4], 1, [-3, -2, -1, 0, 4, 5]),
    ]
    test_number = 1
    for values, k, expected in test_cases:
        test_number += 1
        result = sort_k_sorted(values, k)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | values={values}, k={k} | Expected: {expected}, Got: {result}")

    test_number += 1
    original = [2, 1, 4, 3]
    sort_k_sorted(original, 1)
    print(f"Test {test_number}: {'PASS' if original == [2, 1, 4, 3] else 'FAIL'} | the input list is not modified")

    test_number += 1
    try:
        sort_k_sorted([1, 2], -1)
        print(f"Test {test_number}: FAIL | k = -1 | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | negative k raises ValueError")

    import math
    import random
    rng = random.Random(121)

    def k_sorted_list(n, k, distinct=True):
        pool = rng.sample(range(10 * n + 10), n) if distinct else [rng.randint(0, n // 3 + 1) for _ in range(n)]
        pool.sort()
        shuffled = []
        for start in range(0, n, k + 1):
            block = pool[start:start + k + 1]
            rng.shuffle(block)                         # within a block of k + 1, nobody moves more than k places
            shuffled.extend(block)
        return shuffled

    test_number += 1
    bad = []
    for _ in range(1000):
        n, k = rng.randint(0, 40), rng.randint(0, 6)
        values = k_sorted_list(n, k, distinct=rng.random() < 0.5)
        if max_displacement(values) > k or sort_k_sorted(values, k) != sorted(values):
            bad.append((values, k))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1000 seeded random k-sorted lists (with and without duplicates) come out exactly sorted | Bad: {bad[:1]}")

    test_number += 1
    n, k = 20_000, 3
    values = [Counted(v) for v in k_sorted_list(n, k)]
    Counted.comparisons = 0
    result = sort_k_sorted(values, k)
    used = Counted.comparisons
    full_sort_bound = n * math.log2(n)
    ok = [item.value for item in result] == sorted(item.value for item in values) and used < 5 * n * math.log2(k + 1) + 10 * n and used < full_sort_bound / 2
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | N = {n}, k = {k}: {used} comparisons, well under the ~{int(full_sort_bound)} an N log N sort needs")


if __name__ == "__main__":
    run_tests()
