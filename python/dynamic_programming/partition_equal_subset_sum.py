"""
This problem was asked by Facebook.

Given a multiset of integers, return whether it can be partitioned into
two subsets whose sums are the same.

For example, given the multiset {15, 5, 20, 10, 35, 15, 10}, it would
return true, since we can split it up into {15, 5, 10, 15, 10} and
{20, 35}, which both add up to 55.

Given the multiset {15, 5, 20, 10, 35}, it would return false, since we
can't split it up into two subsets that add up to the same sum.
"""


def can_partition(nums):
    """
    An odd total can never be split into two equal halves, so bail out
    immediately. Otherwise this reduces to subset-sum: can some subset
    of nums add up to exactly total // 2? (The complement subset then
    automatically sums to the other half.) `reachable` tracks every sum
    achievable using the elements processed so far; iterating sums in
    descending order while updating in place keeps each number from
    being counted more than once per pass (0/1 knapsack style).

    Time Complexity: O(n * total_sum)
    Space Complexity: O(total_sum)
    """
    total = sum(nums)
    if total % 2 != 0:
        return False

    target = total // 2
    reachable = {0}
    for num in nums:
        for existing in list(reachable):
            new_sum = existing + num
            if new_sum == target:
                return True
            if new_sum < target:
                reachable.add(new_sum)

    return target in reachable


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([15, 5, 20, 10, 35, 15, 10], True),
        ([15, 5, 20, 10, 35], False),      # odd total (85) -- can't split evenly
        ([1, 1], True),
        ([1], False),
        ([], True),                        # two empty subsets, both sum to 0
        ([1, 5, 11, 5], True),             # {11} and {5, 5, 1}, both sum to 11
        ([1, 2, 3, 5], False),             # total=11, odd -- can't split evenly
    ]

    for i, (nums, expected) in enumerate(test_cases, 1):
        result = can_partition(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | nums={nums} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
