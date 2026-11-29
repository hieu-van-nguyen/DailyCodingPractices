"""
This problem was asked by Google.

You are given an array of length n + 1 whose elements belong to the set
{1, 2, ..., n}. By the pigeonhole principle, there must be a duplicate.
Find it in linear time and space.
"""


def find_duplicate(nums):
    """
    The prompt allows linear space, so the direct answer is a set: the
    first element seen twice is a duplicate. (If several values repeat,
    this returns the one whose second occurrence comes first.)

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    seen = set()
    for num in nums:
        if num in seen:
            return num
        seen.add(num)
    return None


def find_duplicate_constant_space(nums):
    """
    Bonus beyond what the prompt requires: O(1) space, without modifying
    the array. Because every value is in 1..n and the array has n + 1
    slots, treating nums[i] as a "next pointer" from index i gives a
    functional graph that must contain a cycle, and the cycle's entry
    point is a duplicated value (two different indices point into it).
    Floyd's tortoise-and-hare finds that entry point.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    slow = fast = nums[0]
    while True:
        slow = nums[slow]
        fast = nums[nums[fast]]
        if slow == fast:
            break

    slow = nums[0]
    while slow != fast:
        slow = nums[slow]
        fast = nums[fast]
    return slow


# --- Test Suite ---

def run_tests():
    test_cases = [
        [1, 3, 4, 2, 2],
        [3, 1, 3, 4, 2],
        [1, 1],
        [2, 2, 2, 2, 2],
        [1, 2, 3, 4, 5, 6, 6],
        [4, 3, 1, 4, 2],
        [1, 4, 4, 2, 4],        # a value repeated more than twice
        [2, 1, 2],
    ]

    test_number = 0
    for nums in test_cases:
        test_number += 1
        snapshot = list(nums)
        found = find_duplicate(nums)
        found_constant = find_duplicate_constant_space(nums)
        ok = (nums.count(found) > 1 and nums.count(found_constant) > 1 and nums == snapshot)
        status = "PASS" if ok else "FAIL"
        print(f"Test {test_number}: {status} | nums={nums} | set: {found}, Floyd: {found_constant} (each must occur at least twice)")

    # With exactly one duplicated value both methods must agree on it.
    test_number += 1
    nums = [5, 3, 1, 4, 2, 3]
    print(f"Test {test_number}: {'PASS' if find_duplicate(nums) == find_duplicate_constant_space(nums) == 3 else 'FAIL'} | single duplicate: both methods return 3")


if __name__ == "__main__":
    run_tests()
