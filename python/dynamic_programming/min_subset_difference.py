"""
This problem was asked by Microsoft.

Given an array of positive integers, divide the array into two subsets
such that the difference between the sum of the subsets is as small as
possible.

For example, given [5, 10, 15, 20, 25], return the sets {10, 25} and
{5, 15, 20}, which has a difference of 5, which is the smallest possible
difference.
"""


def min_subset_difference(nums):
    """
    Subset-sum DP. If one subset has sum s, the other has total - s, and
    the difference is total - 2s; so find the reachable s <= total / 2
    that is largest. `how[s]` stores the index of the item whose
    processing first made sum s reachable; the previous sum s - nums[i]
    was reachable *before* item i, so walking back through `how`
    uses each item at most once and recovers an actual subset.

    Returns (smaller_subset, larger_subset, difference), each subset
    listed in the original order. The split is one optimal answer; when
    several exist, which one is returned is not specified. Elements must
    be positive integers.

    Time Complexity: O(n * total)
    Space Complexity: O(total)
    """
    if any(not isinstance(x, int) or x <= 0 for x in nums):
        raise ValueError("all elements must be positive integers")

    total = sum(nums)
    half = total // 2
    how = {0: -1}
    for i, x in enumerate(nums):
        for s in sorted(how, reverse=True):     # snapshot of sums reachable before item i
            new_sum = s + x
            if new_sum <= half and new_sum not in how:
                how[new_sum] = i

    best = max(how)
    chosen, s = set(), best
    while s > 0:
        i = how[s]
        chosen.add(i)
        s -= nums[i]

    smaller = [x for i, x in enumerate(nums) if i in chosen]
    larger = [x for i, x in enumerate(nums) if i not in chosen]
    return smaller, larger, total - 2 * best


def min_subset_difference_brute_force(nums):
    """Independent oracle: try every subset."""
    total = sum(nums)
    return min(abs(total - 2 * sum(x for k, x in enumerate(nums) if mask >> k & 1))
               for mask in range(1 << len(nums)))


# --- Test Suite ---

def run_tests():
    def is_partition(nums, a, b):
        return sorted(a + b) == sorted(nums)

    nums = [5, 10, 15, 20, 25]
    a, b, diff = min_subset_difference(nums)
    ok = diff == 5 and is_partition(nums, a, b) and sorted((sum(a), sum(b))) == [35, 40] and sum(b) - sum(a) == diff
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | prompt example: sums 35 and 40, difference 5 | Got: {a}, {b}, {diff}")

    a, b, diff = min_subset_difference([])
    print(f"Test 2: {'PASS' if (a, b, diff) == ([], [], 0) else 'FAIL'} | empty array | Got: {a}, {b}, {diff}")

    a, b, diff = min_subset_difference([7])
    print(f"Test 3: {'PASS' if (a, b, diff) == ([], [7], 7) else 'FAIL'} | single element | Got: {a}, {b}, {diff}")

    a, b, diff = min_subset_difference([4, 4])
    print(f"Test 4: {'PASS' if diff == 0 and a == [4] and b == [4] else 'FAIL'} | perfect split | Got: {a}, {b}, {diff}")

    nums = [1, 2, 3, 9]
    a, b, diff = min_subset_difference(nums)
    ok = diff == 3 and is_partition(nums, a, b) and sorted(b) == [9]
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | one huge element dominates | Got: {a}, {b}, {diff}")

    nums = [3, 1, 4, 2, 2]
    a, b, diff = min_subset_difference(nums)
    ok = diff == 0 and is_partition(nums, a, b) and sum(a) == sum(b) == 6
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | duplicates, perfect split to 6 and 6 | Got: {a}, {b}, {diff}")

    for number, bad in ((7, [1, -2]), (8, [0, 3])):
        try:
            min_subset_difference(bad)
            print(f"Test {number}: FAIL | {bad} | Expected: ValueError, Got: no exception")
        except ValueError:
            print(f"Test {number}: PASS | non-positive element {bad} raises ValueError")

    import random
    rng = random.Random(6)
    bad = []
    for _ in range(300):
        nums = [rng.randint(1, 12) for _ in range(rng.randint(0, 9))]
        a, b, diff = min_subset_difference(nums)
        if (diff != min_subset_difference_brute_force(nums) or not is_partition(nums, a, b)
                or sum(b) - sum(a) != diff or diff < 0):
            bad.append(nums)
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | 300 seeded random arrays: optimal difference, valid partition | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
