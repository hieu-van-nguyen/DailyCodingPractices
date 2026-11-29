"""
This problem was asked by Microsoft.

A number is considered perfect if its digits sum up to exactly 10.

Given a positive integer n, return the n-th perfect number.

For example, given 1, you should return 19. Given 2, you should return
28.
"""


def digit_sum(num):
    total = 0
    while num > 0:
        total += num % 10
        num //= 10
    return total


def nth_perfect_number(n):
    """
    Brute force: walk positive integers in order, keep a running count of
    how many have had a digit sum of exactly 10, and stop on the n-th
    one. Perfect numbers (by this digit-sum-10 definition) are dense
    enough among the integers that this converges quickly for any
    reasonably sized n.

    Time Complexity: O(k), where k is the value of the n-th perfect
    number found (each candidate costs O(log k) to sum its digits)
    Space Complexity: O(1)
    """
    count = 0
    candidate = 0
    while count < n:
        candidate += 1
        if digit_sum(candidate) == 10:
            count += 1
    return candidate


# --- Test Suite ---

def run_tests():
    test_cases = [
        (1, 19),
        (2, 28),
        (3, 37),
        (10, 109),
    ]

    for i, (n, expected) in enumerate(test_cases, 1):
        result = nth_perfect_number(n)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | nth_perfect_number({n}) | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
