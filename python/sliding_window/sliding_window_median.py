"""
This problem was asked by Microsoft.

Given an array of numbers arr and a window of size k, print out the median of each window of size k starting from the left and moving right by one position each time.

For example, given the following array and k = 3:

[-1, 5, 13, 8, 2, 3, 3, 1]
Your function should print out the following:

5 <- median of [-1, 5, 13]
8 <- median of [5, 13, 8]
8 <- median of [13, 8, 2]
3 <- median of [8, 2, 3]
3 <- median of [2, 3, 3]
3 <- median of [3, 3, 1]
Recall that the median of an even-sized list is the average of the two middle numbers.
"""

import heapq
from collections import defaultdict


def sliding_window_medians(arr, k):
    """
    Two heaps hold the current window: `low` is a max-heap (values negated)
    with the smaller half and `high` a min-heap with the larger half, kept
    so that low has either as many items as high or one more. The median
    is then low's top (odd k) or the average of both tops (even k).
    Sliding the window by one adds the new element to the right heap, removes
    the old one and rebalances. Removing from the middle of a heap is O(k),
    so removal is LAZY: the outgoing value is only recorded in a `delayed`
    counter and its stale entry is discarded when it reaches the top of its
    heap; the heap sizes that matter are tracked separately as counts of
    live (non-delayed) items. Each element is pushed and popped at most
    once.

    Returns the list of medians (floats for even k, otherwise the
    element itself); print_window_medians prints them in the prompt's
    format. k must be a positive integer; if k is larger than the array
    the result is empty.

    Time Complexity: O(n log k)
    Space Complexity: O(k) live items, plus stale entries awaiting removal
    """
    if not isinstance(k, int) or isinstance(k, bool) or k < 1:
        raise ValueError("k must be a positive integer")
    n = len(arr)
    if k > n:
        return []

    low, high = [], []                          # low holds negated values
    delayed = defaultdict(int)
    low_size = high_size = 0                    # live items in each heap

    def prune(heap, sign):
        while heap and delayed[sign * heap[0]] > 0:
            delayed[sign * heap[0]] -= 1
            heapq.heappop(heap)

    def rebalance():
        nonlocal low_size, high_size
        if low_size > high_size + 1:
            heapq.heappush(high, -heapq.heappop(low))
            low_size -= 1
            high_size += 1
            prune(low, -1)
        elif low_size < high_size:
            heapq.heappush(low, -heapq.heappop(high))
            high_size -= 1
            low_size += 1
            prune(high, 1)

    def add(value):
        nonlocal low_size, high_size
        if not low or value <= -low[0]:
            heapq.heappush(low, -value)
            low_size += 1
        else:
            heapq.heappush(high, value)
            high_size += 1
        rebalance()

    def remove(value):
        nonlocal low_size, high_size
        delayed[value] += 1
        if value <= -low[0]:
            low_size -= 1
            if value == -low[0]:
                prune(low, -1)
        else:
            high_size -= 1
            if high and value == high[0]:
                prune(high, 1)
        rebalance()

    def median():
        return -low[0] if k % 2 == 1 else (-low[0] + high[0]) / 2

    for value in arr[:k]:
        add(value)
    result = [median()]
    for i in range(k, n):
        add(arr[i])
        remove(arr[i - k])
        result.append(median())
    return result


def print_window_medians(arr, k):
    """Print each median with the window it belongs to, as in the prompt."""
    for start, value in enumerate(sliding_window_medians(arr, k)):
        shown = int(value) if value == int(value) else value
        print(f"{shown} <- median of {arr[start:start + k]}")


def sliding_window_medians_by_sorting(arr, k):
    """Independent oracle: sort every window."""
    result = []
    for start in range(len(arr) - k + 1):
        window = sorted(arr[start:start + k])
        result.append(window[k // 2] if k % 2 == 1 else (window[k // 2 - 1] + window[k // 2]) / 2)
    return result


# --- Test Suite ---

def run_tests():
    import io
    import random
    from contextlib import redirect_stdout

    arr = [-1, 5, 13, 8, 2, 3, 3, 1]
    result = sliding_window_medians(arr, 3)
    print(f"Test 1: {'PASS' if result == [5, 8, 8, 3, 3, 3] else 'FAIL'} | prompt example, k=3 | Expected: [5, 8, 8, 3, 3, 3], Got: {result}")

    buffer = io.StringIO()
    with redirect_stdout(buffer):
        print_window_medians(arr, 3)
    expected = "5 <- median of [-1, 5, 13]\n8 <- median of [5, 13, 8]\n8 <- median of [13, 8, 2]\n3 <- median of [8, 2, 3]\n3 <- median of [2, 3, 3]\n3 <- median of [3, 3, 1]\n"
    print(f"Test 2: {'PASS' if buffer.getvalue() == expected else 'FAIL'} | the printed output matches the prompt line by line")

    test_cases = [
        ([1, 2, 3, 4], 2, [1.5, 2.5, 3.5]),
        ([1, 2, 3, 4], 4, [2.5]),
        ([5], 1, [5]),
        ([4, 4, 4, 4], 2, [4, 4, 4]),
        ([1, 2], 3, []),
        ([], 1, []),
        ([2 ** 31 - 1, 2 ** 31 - 1], 2, [2 ** 31 - 1]),
        ([1, 3, -1, -3, 5, 3, 6, 7], 3, [1, -1, -1, 3, 5, 6]),
    ]
    test_number = 2
    for values, k, expected in test_cases:
        test_number += 1
        result = sliding_window_medians(values, k)
        print(f"Test {test_number}: {'PASS' if result == expected == sliding_window_medians_by_sorting(values, k) else 'FAIL'} | {values}, k={k} | Expected: {expected}, Got: {result}")

    test_number += 1
    errors = []
    for k in (0, -2, 1.5, "3", None):
        try:
            sliding_window_medians([1, 2, 3], k)
            errors.append(k)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | k below 1 or not an integer raises ValueError | Accepted: {errors}")

    test_number += 1
    rng = random.Random(183)
    bad = []
    for _ in range(2000):
        values = [rng.randint(-6, 6) for _ in range(rng.randint(0, 25))]
        k = rng.randint(1, 8)
        if sliding_window_medians(values, k) != sliding_window_medians_by_sorting(values, k):
            bad.append((values, k))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 2000 seeded random arrays (many duplicate values) match sorting each window | Bad: {bad[:1]}")

    test_number += 1
    values = [rng.uniform(-100, 100) for _ in range(300)]
    ok = all(sliding_window_medians(values, k) == sliding_window_medians_by_sorting(values, k) for k in (1, 2, 5, 50, 299, 300))
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | floats, window sizes from 1 to the whole array")

    test_number += 1
    n = 100_000
    values = [(i * 7919) % 10007 for i in range(n)]
    result = sliding_window_medians(values, 1001)
    print(f"Test {test_number}: {'PASS' if len(result) == n - 1000 and result[0] == sliding_window_medians_by_sorting(values[:1001], 1001)[0] and result[-1] == sliding_window_medians_by_sorting(values[-1001:], 1001)[0] else 'FAIL'} | {n} elements with a window of 1001 in O(n log k) (first and last windows checked)")


if __name__ == "__main__":
    run_tests()
