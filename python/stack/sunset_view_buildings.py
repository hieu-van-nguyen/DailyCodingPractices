"""
This problem was asked by Mailchimp.

You are given an array representing the heights of neighboring buildings on
a city street, from east to west. The city assessor would like you to write
an algorithm that returns how many of these buildings have a view of the
setting sun, in order to properly value the street.

For example, given the array [3, 7, 8, 3, 6, 1], you should return 3, since
the top floors of the buildings with heights 8, 6, and 1 all have an
unobstructed view to the west.

Can you do this using just one forward pass through the array?
"""


def count_sunset_views(heights):
    """
    The array runs east to west, so the sun sets beyond the END of the
    array and a building sees it only if it is strictly taller than every
    building after it (a building of equal height blocks the view of its
    top floor).

    One forward pass with a monotonic stack of the buildings that still
    have a view so far. A new building blocks every earlier building that
    is not taller than it, so pop those, then push the new one. The buildings
    left on the stack at the end are exactly those nothing later blocks, so
    the answer is the stack's size. The stack is strictly decreasing from
    bottom to top.

    Time Complexity: O(n); each building is pushed and popped at most once
    Space Complexity: O(n)
    """
    stack = []
    for height in heights:
        while stack and stack[-1] <= height:
            stack.pop()
        stack.append(height)
    return len(stack)


def count_sunset_views_by_scanning(heights):
    """Independent oracle: for each building, look at everything to its west."""
    return sum(all(heights[j] < heights[i] for j in range(i + 1, len(heights))) for i in range(len(heights)))


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([3, 7, 8, 3, 6, 1], 3),
        ([], 0),
        ([5], 1),
        ([1, 2, 3, 4], 1),               # only the westernmost building sees the sun
        ([4, 3, 2, 1], 4),               # a staircase down towards the west: everyone sees it
        ([5, 5, 5], 1),                  # equal heights block each other
        ([2, 2, 3], 1),
        ([3, 2, 2], 2),
        ([1, 3, 2, 4, 1], 2),
        ([9, 1, 9], 1),
    ]

    test_number = 0
    for heights, expected in test_cases:
        test_number += 1
        result = count_sunset_views(heights)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | heights={heights} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(107)
    bad = []
    for _ in range(1000):
        heights = [rng.randint(1, 8) for _ in range(rng.randint(0, 12))]
        if count_sunset_views(heights) != count_sunset_views_by_scanning(heights):
            bad.append(heights)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1000 seeded random streets match the look-at-everything-west oracle | Bad: {bad[:2]}")

    test_number += 1
    n = 200_000
    print(f"Test {test_number}: {'PASS' if count_sunset_views(range(n, 0, -1)) == n and count_sunset_views(range(n)) == 1 else 'FAIL'} | {n} buildings, strictly falling and strictly rising")


if __name__ == "__main__":
    run_tests()
