"""
This problem was recently asked by Google.

Given a list of numbers and a number k, return whether any two numbers from the list add up to k.

For example, given [10, 15, 3, 7] and k of 17, return true since 10 + 7 is 17.

Bonus: Can you do this in one pass?

(has_two_sum below is the one-pass version: it checks each number against the set of numbers seen before it.)
"""

def has_two_sum(nums, k):
    """
    Checks if any two numbers in the list sum up to k.
    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    seen = set()
    for num in nums:
        target = k - num
        if target in seen:
            return True
        seen.add(num)
    return False

# --- Test Suite ---

def run_tests():
    test_cases = [
        # (list, k, expected_result)
        ([10, 15, 3, 7], 17, True),    # Standard case (10 + 7)
        ([10, 15, 3, 7], 19, False),   # No pair exists
        ([1, 2, 3, 9], 8, False),      # No pair exists
        ([4, 4], 8, True),             # Duplicate numbers forming the sum
        ([-1, 5, 10], 4, True),        # Handling negative numbers
        ([], 10, False),               # Empty list
        ([5], 5, False),               # Single element (cannot pair with itself)
    ]

    for i, (nums, k, expected) in enumerate(test_cases):
        result = has_two_sum(nums, k)
        status = "PASSED" if result == expected else "FAILED"
        print(f"Test {i+1}: Input={nums}, k={k} | Expected={expected}, Result={result} | {status}")

if __name__ == "__main__":
    run_tests()