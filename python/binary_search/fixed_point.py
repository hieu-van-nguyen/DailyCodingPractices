"""
This problem was asked by Apple.

A fixed point in an array is an element whose value is equal to its index.

Given a sorted array of distinct elements, return a fixed point, if one
exists. Otherwise, return False.

For example, given [-6, 0, 2, 40], you should return 2. Given [1, 5, 7, 8],
you should return False

This problem was asked by Amazon.

Given a sorted array arr of distinct integers, return the lowest index i for which arr[i] == i. Return null if there is no such index.

For example, given the array [-5, -3, 2, 3], return 2 since arr[2] == 2. Even though arr[3] == 3, we return 2 since it's the lowest index.
"""


def find_fixed_point(sorted_distinct):
    """
    Binary search on a[i] - i. For a sorted array of DISTINCT INTEGERS the
    neighbours differ by at least 1, so a[i+1] - (i+1) >= a[i] - i: the
    difference never decreases. A fixed point is where it equals 0, so:
      - a[mid] - mid < 0  (a[mid] < mid): every fixed point is to the right;
      - a[mid] - mid > 0: every fixed point is to the left;
      - equal: found.
    Since the difference is non-decreasing the zeros, if any, form one
    contiguous run (e.g. [0, 1, 2] is all fixed points); any one of them
    is a valid answer, and this returns whichever the search hits first.

    Returns the fixed point's value (which equals its index), or False.
    Note that 0 == False in Python, so a fixed point at index 0 returns 0:
    compare with `is False` rather than by truthiness.

    Time Complexity: O(log n)
    Space Complexity: O(1)
    """
    low, high = 0, len(sorted_distinct) - 1
    while low <= high:
        mid = (low + high) // 2
        value = sorted_distinct[mid]
        if value == mid:
            return mid
        if value < mid:
            low = mid + 1
        else:
            high = mid - 1
    return False


def find_fixed_points_linear(values):
    """Independent oracle: every index whose value equals it."""
    return [i for i, v in enumerate(values) if v == i]


def find_lowest_fixed_point(sorted_distinct):
    """
    The same monotone difference a[i] - i, but now searching for the LOWEST
    index where it is 0. Because the difference never decreases, the first
    index with a[i] - i >= 0 is the only candidate: if its difference is 0 it
    is the lowest fixed point, and if it is above 0 then every later index is
    above 0 too, so there is none. A leftmost binary search finds that index.

    Returns the index (which equals the value there) or None. Index 0 is a
    valid answer, so compare with `is None`.

    Time Complexity: O(log n)
    Space Complexity: O(1)
    """
    low, high = 0, len(sorted_distinct)
    while low < high:
        mid = (low + high) // 2
        if sorted_distinct[mid] - mid >= 0:
            high = mid
        else:
            low = mid + 1
    if low < len(sorted_distinct) and sorted_distinct[low] == low:
        return low
    return None


# --- Test Suite ---

def run_tests():
    result = find_fixed_point([-6, 0, 2, 40])
    print(f"Test 1: {'PASS' if result == 2 and result is not False else 'FAIL'} | prompt example | Expected: 2, Got: {result!r}")

    result = find_fixed_point([1, 5, 7, 8])
    print(f"Test 2: {'PASS' if result is False else 'FAIL'} | prompt example with no fixed point | Expected: False, Got: {result!r}")

    result = find_fixed_point([0, 5])
    print(f"Test 3: {'PASS' if result == 0 and result is not False else 'FAIL'} | a fixed point at index 0 is the integer 0, not False | Got: {result!r}")

    result = find_fixed_point([])
    print(f"Test 4: {'PASS' if result is False else 'FAIL'} | empty array | Got: {result!r}")

    result = find_fixed_point([-3, -1, 2, 7])
    print(f"Test 5: {'PASS' if result == 2 else 'FAIL'} | negatives before the fixed point | Got: {result!r}")

    result = find_fixed_point([-5, -4, -3, 3])
    print(f"Test 6: {'PASS' if result == 3 else 'FAIL'} | fixed point at the last index | Got: {result!r}")

    result = find_fixed_point([0, 1, 2, 3])
    print(f"Test 7: {'PASS' if result in (0, 1, 2, 3) and result is not False else 'FAIL'} | every element is a fixed point; any one will do | Got: {result!r}")

    print(f"Test 8: {'PASS' if find_fixed_point([5]) is False and find_fixed_point([0]) == 0 else 'FAIL'} | single elements")
    print(f"Test 9: {'PASS' if find_fixed_point([2, 3, 4]) is False and find_fixed_point([-3, -2, -1]) is False else 'FAIL'} | all values above or all below their index")

    import random
    rng = random.Random(99)
    bad, found, missing = [], 0, 0
    for _ in range(3000):
        size = rng.randint(0, 9)
        values = sorted(rng.sample(range(-8, 14), size))
        result = find_fixed_point(values)
        expected = find_fixed_points_linear(values)
        if expected:
            found += 1
            wrong = result is False or result not in expected
        else:
            missing += 1
            wrong = result is not False
        if wrong:
            bad.append((values, result))
    ok = not bad and found > 300 and missing > 300
    print(f"Test 10: {'PASS' if ok else 'FAIL'} | 3000 seeded random sorted distinct arrays: finds a true fixed point exactly when one exists ({found} with, {missing} without) | Bad: {bad[:2]}")

    print(f"Test 11: {'PASS' if find_fixed_point(list(range(-10**6, 0))) is False and find_fixed_point(list(range(10**6))) in range(10**6) else 'FAIL'} | a million elements")

    # --- second prompt: the LOWEST fixed point, None when absent ---
    result = find_lowest_fixed_point([-5, -3, 2, 3])
    print(f"Test 12: {'PASS' if result == 2 else 'FAIL'} | second prompt: [-5, -3, 2, 3] has fixed points 2 and 3; the lowest is 2 | Got: {result!r}")

    ok = find_lowest_fixed_point([]) is None and find_lowest_fixed_point([1, 5, 7]) is None and find_lowest_fixed_point([0, 5]) == 0 \
        and find_lowest_fixed_point([0, 1, 2, 3]) == 0 and find_lowest_fixed_point([-2, -1, 0, 3]) == 3 and find_lowest_fixed_point([-3, -2, -1]) is None
    print(f"Test 13: {'PASS' if ok else 'FAIL'} | empty, none, index 0 (returned as 0, not None), a run of fixed points (the first one) and the last index")

    bad = []
    for _ in range(3000):
        values = sorted(rng.sample(range(-8, 14), rng.randint(0, 9)))
        expected = find_fixed_points_linear(values)
        if find_lowest_fixed_point(values) != (expected[0] if expected else None):
            bad.append(values)
    print(f"Test 14: {'PASS' if not bad else 'FAIL'} | 3000 seeded random sorted distinct arrays: the lowest fixed point equals the first hit of a linear scan | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
