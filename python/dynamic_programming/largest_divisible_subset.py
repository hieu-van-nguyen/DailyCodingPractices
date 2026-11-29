"""
This problem was asked by Google.

Given a set of distinct positive integers, find the largest subset such
that every pair of elements in the subset (i, j) satisfies either
i % j = 0 or j % i = 0.

For example, given the set [3, 5, 10, 20, 21], you should return
[5, 10, 20]. Given [1, 3, 6, 24], return [1, 3, 6, 24]
"""


def largest_divisible_subset(nums):
    """
    Sort ascending. If a < b < c with a | b and b | c then a | c, so
    divisibility is transitive along a sorted chain, and it is enough to
    check each new element only against the last one chosen. That makes
    this a longest-chain DP: size[i] = longest valid subset ending with
    sorted[i] = 1 + max(size[j]) over j < i with sorted[i] % sorted[j] == 0,
    with `parent` links to rebuild the subset.

    Returns the subset in ascending order; if several subsets are tied
    for largest, one of them is returned. An empty input gives [].
    Elements must be distinct positive integers.

    Time Complexity: O(n^2)
    Space Complexity: O(n)
    """
    if any(not isinstance(x, int) or x <= 0 for x in nums):
        raise ValueError("all elements must be positive integers")

    ordered = sorted(nums)
    n = len(ordered)
    if n == 0:
        return []

    size = [1] * n
    parent = [-1] * n
    for i in range(n):
        for j in range(i):
            if ordered[i] % ordered[j] == 0 and size[j] + 1 > size[i]:
                size[i] = size[j] + 1
                parent[i] = j

    end = max(range(n), key=lambda i: size[i])
    subset = []
    while end != -1:
        subset.append(ordered[end])
        end = parent[end]
    return subset[::-1]


def largest_divisible_subset_size_brute_force(nums):
    """Independent oracle: size of the largest subset (by bitmask) whose pairs all divide one another."""
    n = len(nums)
    best = 0
    for mask in range(1 << n):
        chosen = [nums[i] for i in range(n) if mask >> i & 1]
        if all(a % b == 0 or b % a == 0 for i, a in enumerate(chosen) for b in chosen[i + 1:]):
            best = max(best, len(chosen))
    return best


# --- Test Suite ---

def run_tests():
    def valid(subset, nums):
        return (set(subset) <= set(nums) and len(set(subset)) == len(subset)
                and all(a % b == 0 or b % a == 0 for i, a in enumerate(subset) for b in subset[i + 1:]))

    result = largest_divisible_subset([3, 5, 10, 20, 21])
    print(f"Test 1: {'PASS' if result == [5, 10, 20] else 'FAIL'} | prompt example | Expected: [5, 10, 20], Got: {result}")

    result = largest_divisible_subset([1, 3, 6, 24])
    print(f"Test 2: {'PASS' if result == [1, 3, 6, 24] else 'FAIL'} | prompt example, every element | Expected: [1, 3, 6, 24], Got: {result}")

    print(f"Test 3: {'PASS' if largest_divisible_subset([]) == [] else 'FAIL'} | empty input")
    print(f"Test 4: {'PASS' if largest_divisible_subset([7]) == [7] else 'FAIL'} | single element")

    result = largest_divisible_subset([24, 6, 1, 3])
    print(f"Test 5: {'PASS' if result == [1, 3, 6, 24] else 'FAIL'} | unsorted input | Got: {result}")

    result = largest_divisible_subset([4, 6, 9, 14])
    ok = len(result) == 1 and result[0] in (4, 6, 9, 14)
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | no pair divides: any single element | Got: {result}")

    result = largest_divisible_subset([2, 3, 4, 8, 9, 27])
    ok = result in ([2, 4, 8], [3, 9, 27]) and len(result) == 3
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | two tied chains: one of them | Got: {result}")

    try:
        largest_divisible_subset([0, 2])
        print("Test 8: FAIL | zero | Expected: ValueError, Got: no exception")
    except ValueError:
        print("Test 8: PASS | non-positive element raises ValueError")

    import random
    rng = random.Random(24)
    bad = []
    for _ in range(300):
        nums = rng.sample(range(1, 31), rng.randint(0, 9))
        result = largest_divisible_subset(nums)
        if not valid(result, nums) or len(result) != largest_divisible_subset_size_brute_force(nums):
            bad.append((nums, result))
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | 300 seeded random sets: valid subset of the maximum size | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
