"""
This problem was asked by Facebook.

A builder is looking to build a row of N houses that can be of K different
colors. He has a goal of minimizing cost while ensuring that no two
neighboring houses are of the same color.

Given an N by K matrix where the nth row and kth column represents the cost
to build the nth house with kth color, return the minimum cost which
achieves this goal.

Design note: if N > 1 and K == 1, there is no valid coloring (every house
would be forced to share the one available color with its neighbor), so
this implementation raises ValueError rather than returning a bogus number.
"""


def paint_house(costs):
    """
    Row-by-row DP. For each house, the best cost to paint it color c is
    costs[i][c] plus the best previous-row cost among colors != c. Rather
    than scanning all K previous colors for every color (O(K^2) per row),
    we only need the previous row's smallest cost and, for the one color
    that achieves it, the second-smallest -- both computable in O(K) per
    row.

    Time Complexity: O(N * K)
    Space Complexity: O(K) (rolling previous-row costs)
    """
    if not costs:
        return 0

    n = len(costs)
    k = len(costs[0])

    if n > 1 and k == 1:
        raise ValueError("no valid coloring: N > 1 houses but only 1 color available")

    prev = list(costs[0])

    for i in range(1, n):
        min1_idx = min(range(k), key=lambda j: prev[j])
        min1 = prev[min1_idx]
        min2 = min((prev[j] for j in range(k) if j != min1_idx), default=float("inf"))

        curr = [0] * k
        for color in range(k):
            base = min2 if color == min1_idx else min1
            curr[color] = costs[i][color] + base
        prev = curr

    return min(prev)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([[17, 2, 17], [16, 16, 5], [14, 3, 19]], 10),  # 2 + 5 + 3
        ([[5]], 5),                                      # single house, single color
        ([], 0),                                         # no houses
        ([[1, 2], [2, 1], [1, 2]], 3),                   # 1 + 1 + 1 (alternate colors)
        ([[7, 3], [2, 6]], 5),                           # 3 + 2
    ]

    for i, (costs, expected) in enumerate(test_cases, 1):
        result = paint_house(costs)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Expected: {expected}, Got: {result}")

    # N > 1, K == 1: no valid coloring exists.
    try:
        paint_house([[5], [5]])
        print("Test 6: FAIL | Expected ValueError, none raised")
    except ValueError:
        print("Test 6: PASS | ValueError raised for N>1, K=1")


if __name__ == "__main__":
    run_tests()
