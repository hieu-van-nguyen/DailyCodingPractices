"""
This problem was asked by Facebook.

Given an array of numbers of length N, find both the minimum and maximum
using less than 2 * (N - 2) comparisons
"""


def find_min_max(nums):
    """
    Process the numbers in PAIRS. Comparing the two members of a pair
    first tells which is the smaller and which the larger; only the smaller
    can set a new minimum and only the larger a new maximum, so a pair
    costs 3 comparisons instead of the 4 that testing each number against
    both extremes would take. (An odd length starts from the first element
    as both extremes; an even length starts from the first pair's single
    comparison.) The total is ceil(3N / 2) - 2 comparisons.

    Only the < operator is used, so every comparison made is counted by a
    caller who wraps the numbers in a counting class (see the tests).

    About the prompt's bound: ceil(3N/2) - 2 is below 2(N - 2) only from
    N = 6 on. For N <= 5 the prompt's bound (2 or less for N = 3, and so
    on) is smaller than what any algorithm can achieve, since finding both
    extremes needs at least ceil(3N/2) - 2 comparisons in the worst case.

    Returns (minimum, maximum); an empty list raises ValueError.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    n = len(nums)
    if n == 0:
        raise ValueError("array is empty")

    if n % 2:
        smallest = largest = nums[0]
        start = 1
    else:
        if nums[1] < nums[0]:
            smallest, largest = nums[1], nums[0]
        else:
            smallest, largest = nums[0], nums[1]
        start = 2

    for i in range(start, n, 2):
        a, b = nums[i], nums[i + 1]
        low, high = (a, b) if a < b else (b, a)
        if low < smallest:
            smallest = low
        if largest < high:
            largest = high
    return smallest, largest


# --- Test Suite ---

class Counted:
    """A number that counts every < comparison made on it, across all instances."""
    comparisons = 0

    def __init__(self, value):
        self.value = value

    def __lt__(self, other):
        Counted.comparisons += 1
        return self.value < other.value


def run_tests():
    test_cases = [
        ([3, 1, 4, 1, 5, 9, 2, 6], (1, 9)),
        ([7], (7, 7)),
        ([2, 1], (1, 2)),
        ([5, 5, 5], (5, 5)),
        ([-3, -8, 0, 12, -1], (-8, 12)),
        ([1, 2, 3, 4, 5, 6, 7], (1, 7)),
        ([7, 6, 5, 4, 3, 2, 1], (1, 7)),
    ]

    test_number = 0
    for nums, expected in test_cases:
        test_number += 1
        result = find_min_max(nums)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | nums={nums} | Expected: {expected}, Got: {result}")

    import random
    rng = random.Random(54)
    test_number += 1
    bad = []
    for n in range(1, 60):
        for _ in range(5):
            nums = [rng.randint(-20, 20) for _ in range(n)]
            Counted.comparisons = 0
            low, high = find_min_max([Counted(x) for x in nums])
            used = Counted.comparisons
            ceil_bound = (3 * n + 1) // 2 - 2
            if (low.value, high.value) != (min(nums), max(nums)) or used != ceil_bound:
                bad.append((n, used, ceil_bound))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | N = 1..59: correct extremes using exactly ceil(3N/2) - 2 comparisons | Bad: {bad[:3]}")

    test_number += 1
    bad = []
    for n in range(6, 200):
        Counted.comparisons = 0
        find_min_max([Counted(rng.random()) for _ in range(n)])
        if not Counted.comparisons < 2 * (n - 2):
            bad.append(n)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | the prompt's bound (< 2(N - 2)) holds for every N from 6 to 199 | Bad: {bad[:3]}")

    test_number += 1
    small = {}
    for n in range(1, 6):
        Counted.comparisons = 0
        find_min_max([Counted(i) for i in range(n)])
        small[n] = (Counted.comparisons, 2 * (n - 2))
    ok = all(used >= bound for used, bound in small.values() if bound > 0)
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | for N = 1..5 the prompt's bound cannot be met (used, bound): {small}")

    test_number += 1
    try:
        find_min_max([])
        print(f"Test {test_number}: FAIL | empty list | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | empty list raises ValueError")


if __name__ == "__main__":
    run_tests()
