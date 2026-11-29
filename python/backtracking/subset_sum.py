"""
This problem was asked by Google.

Given a list of integers S and a target number k, write a function that
returns a subset of S that adds up to k. If such a subset cannot be
made, then return null.

Integers can appear more than once in the list. You may assume all
numbers in the list are positive.

For example, given S = [12, 1, 61, 5, 9, 2] and k = 24, return
[12, 9, 2, 1] since it sums up to 24.
"""


def subset_sum(nums, k):
    """
    Backtracking over "include this element or don't" for each index in
    turn, pruning as soon as the running remainder goes negative (valid
    since every number is positive, so remaining choices can only add
    more). Returns the first valid subset found; any correct subset is
    acceptable per the problem statement.

    Time Complexity: O(2^n) worst case, pruned in practice by the
        remaining-sum check
    Space Complexity: O(n) recursion stack / current subset
    """
    result = []

    def backtrack(index, remaining):
        if remaining == 0:
            return True
        if remaining < 0 or index == len(nums):
            return False

        result.append(nums[index])
        if backtrack(index + 1, remaining - nums[index]):
            return True
        result.pop()

        return backtrack(index + 1, remaining)

    if backtrack(0, k):
        return result
    return None


# --- Test Suite ---

def run_tests():
    def is_valid_subset(nums, k, result):
        if result is None:
            return False
        if sum(result) != k:
            return False
        remaining = list(nums)
        for val in result:
            if val not in remaining:
                return False
            remaining.remove(val)
        return True

    test_cases = [
        ([12, 1, 61, 5, 9, 2], 24, True),
        ([1, 2, 3], 100, False),
        ([5, 5, 5], 10, True),
        ([], 0, True),
        ([], 5, False),
        ([7], 7, True),
    ]

    for i, (nums, k, should_exist) in enumerate(test_cases, 1):
        result = subset_sum(nums, k)
        if should_exist:
            ok = is_valid_subset(nums, k, result)
        else:
            ok = result is None
        status = "PASS" if ok else "FAIL"
        print(f"Test {i}: {status} | nums={nums}, k={k} | Got: {result}")


if __name__ == "__main__":
    run_tests()
