"""
This problem was asked by Facebook.

Given an array of integers in which two elements appear exactly once and
all other elements appear exactly twice, find the two elements that
appear only once.

For example, given the array [2, 4, 6, 8, 10, 2, 6, 10], return 4 and 8.
The order does not matter.

Follow-up: Can you do this in linear time and constant space?
"""


def find_two_singles(nums):
    """
    Linear time, constant space (this is the follow-up solution).
    XOR of the whole array cancels every pair and leaves a ^ b, where a
    and b are the two singles; a != b so that value is non-zero. Any set
    bit of a ^ b is a bit where a and b differ, so use the lowest set
    bit to split the numbers into two groups: those with the bit set and
    those without. a and b land in different groups, and every duplicate
    pair stays together in one group, so XOR-ing each group separately
    cancels the pairs and leaves exactly one single per group.

    Returns the two numbers as a sorted tuple (the order is arbitrary in
    the prompt; sorting makes the result deterministic).

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    xor_all = 0
    for num in nums:
        xor_all ^= num

    lowest_bit = xor_all & -xor_all

    a = b = 0
    for num in nums:
        if num & lowest_bit:
            a ^= num
        else:
            b ^= num
    return tuple(sorted((a, b)))


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([2, 4, 6, 8, 10, 2, 6, 10], (4, 8)),
        ([1, 2], (1, 2)),
        ([0, 1], (0, 1)),                       # one single is 0
        ([5, 5, 3, 9, 3, 7], (7, 9)),
        ([-1, 2, -1, 3], (2, 3)),               # negative duplicates
        ([-4, 6, 6, 8], (-4, 8)),               # negative single
        ([1, 1, 2, 2, 3, 4, 3, 5], (4, 5)),
    ]

    for i, (nums, expected) in enumerate(test_cases, 1):
        result = find_two_singles(nums)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | nums={nums} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
