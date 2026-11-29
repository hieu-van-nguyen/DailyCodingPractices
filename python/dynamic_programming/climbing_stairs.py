"""
This problem was asked by Amazon.

There exists a staircase with N steps, and you can climb up either 1 or 2
steps at a time. Given N, write a function that returns the number of
unique ways you can climb the staircase. The order of the steps matters.

For example, if N is 4, then there are 5 unique ways:

1, 1, 1, 1
2, 1, 1
1, 2, 1
1, 1, 2
2, 2

What if, instead of being able to climb 1 or 2 steps at a time, you could
climb any number from a set of positive integers X? For example, if
X = {1, 3, 5}, you could climb 1, 3, or 5 steps at a time.
"""


def climb_stairs(n):
    """
    Base case: ways(n) = ways(n-1) + ways(n-2), i.e. Fibonacci-shaped.
    Kept to two rolling variables since only the last two values matter.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if n < 0:
        return 0

    prev, curr = 1, 0  # ways(0) = 1 (one way: take no steps), ways(-1) = 0
    for _ in range(n):
        prev, curr = curr + prev, prev

    return prev


def climb_stairs_with_steps(n, steps):
    """
    Generalized follow-up: at each point you may climb any amount in
    `steps` (a set of positive integers). dp[i] = sum(dp[i - s] for s in
    steps if i - s >= 0), with dp[0] = 1.

    Time Complexity: O(n * len(steps))
    Space Complexity: O(n)
    """
    if n < 0:
        return 0

    dp = [0] * (n + 1)
    dp[0] = 1

    for i in range(1, n + 1):
        dp[i] = sum(dp[i - s] for s in steps if i - s >= 0)

    return dp[n]


# --- Test Suite ---

def run_tests():
    test_cases = [
        (4, 5),
        (1, 1),
        (2, 2),
        (0, 1),
        (5, 8),
    ]

    for i, (n, expected) in enumerate(test_cases, 1):
        result = climb_stairs(n)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | N: {n} | Expected: {expected}, Got: {result}")

    # Follow-up: arbitrary step set X
    follow_up_cases = [
        (4, {1, 2}, 5),          # same as the base problem
        (4, {1, 3, 5}, 3),       # 1+1+1+1, 1+3, 3+1
        (0, {1, 3, 5}, 1),
        (2, {3, 5}, 0),          # can't reach 2 with only 3s and 5s
        (6, {1, 3, 5}, 8),       # f(6)=f(5)+f(3)+f(1)=5+2+1=8
    ]

    for i, (n, steps, expected) in enumerate(follow_up_cases, 1):
        result = climb_stairs_with_steps(n, steps)
        status = "PASS" if result == expected else "FAIL"
        print(f"Follow-up {i}: {status} | N: {n}, X: {steps} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
