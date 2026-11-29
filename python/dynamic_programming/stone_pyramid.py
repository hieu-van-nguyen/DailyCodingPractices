"""
This problem was asked by Uber.

You have N stones in a row, and would like to create from them a pyramid.
This pyramid should be constructed such that the height of each stone
increases by one until reaching the tallest stone, after which the heights
decrease by one. In addition, the start and end stones of the pyramid
should each be one stone high.

You can change the height of any stone by paying a cost of 1 unit to lower
its height by 1, as many times as necessary. Given this information,
determine the lowest cost method to produce this pyramid.

For example, given the stones [1, 1, 3, 3, 2, 1], the optimal solution is
to pay 2 to create [0, 1, 2, 3, 2, 1].
"""


def min_pyramid_cost(stones):
    """
    Reading of the prompt that matches its example: the finished pyramid
    is a run of consecutive stones with heights 1, 2, ..., H, ..., 2, 1
    (start and end stones one high), and every stone outside the run is
    lowered to 0 (the example turns the first stone 1 into 0). A stone can
    only be lowered, so the stone at distance j from the peak needs height at
    least H - j. The pyramid of peak height H uses exactly H^2 units of
    height, so the cost is sum(stones) - H^2 and the task is to find the
    largest feasible H.

    Two sweeps find it. `rise[i]` is the tallest ascending staircase 1, 2,
    ... that can end at stone i: rise[i] = min(stones[i], rise[i-1] + 1)
    (starting from rise[-1] = 0). `fall[i]` is the same from the right.
    A pyramid of height H peaks at stone i exactly when both are at least
    H, so H = max over i of min(rise[i], fall[i]).

    Stone heights must be non-negative integers. With no positive stone
    nothing needs paying: the answer is 0.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    if any(not isinstance(s, int) or s < 0 for s in stones):
        raise ValueError("stone heights must be non-negative integers")
    n = len(stones)
    rise = [0] * n
    for i in range(n):
        rise[i] = min(stones[i], (rise[i - 1] if i else 0) + 1)
    fall = [0] * n
    for i in range(n - 1, -1, -1):
        fall[i] = min(stones[i], (fall[i + 1] if i + 1 < n else 0) + 1)
    peak = max((min(r, f) for r, f in zip(rise, fall)), default=0)
    return sum(stones) - peak * peak


def pyramid_target(stones):
    """The final heights for the best pyramid (the leftmost optimal one), as in the prompt's [0, 1, 2, 3, 2, 1]."""
    n = len(stones)
    rise = [0] * n
    for i in range(n):
        rise[i] = min(stones[i], (rise[i - 1] if i else 0) + 1)
    fall = [0] * n
    for i in range(n - 1, -1, -1):
        fall[i] = min(stones[i], (fall[i + 1] if i + 1 < n else 0) + 1)
    best, peak_index = 0, None
    for i in range(n):
        if min(rise[i], fall[i]) > best:
            best, peak_index = min(rise[i], fall[i]), i
    target = [0] * n
    if peak_index is not None:
        for j in range(-(best - 1), best):
            target[peak_index + j] = best - abs(j)
    return target


def min_pyramid_cost_brute_force(stones):
    """
    Independent oracle for small inputs: enumerate EVERY way of lowering
    the stones, keep the results that really are a pyramid (or all zeros),
    and take the cheapest.
    """
    from itertools import product

    def is_pyramid(heights):
        nonzero = [i for i, h in enumerate(heights) if h]
        if not nonzero:
            return True
        if nonzero != list(range(nonzero[0], nonzero[-1] + 1)):
            return False
        run = [heights[i] for i in nonzero]
        peak = max(run)
        top = run.index(peak)
        return run == list(range(1, peak + 1)) + list(range(peak - 1, 0, -1)) and top == peak - 1

    best = None
    for heights in product(*(range(s + 1) for s in stones)):
        if is_pyramid(heights):
            cost = sum(stones) - sum(heights)
            best = cost if best is None else min(best, cost)
    return best


# --- Test Suite ---

def run_tests():
    result = min_pyramid_cost([1, 1, 3, 3, 2, 1])
    print(f"Test 1: {'PASS' if result == 2 else 'FAIL'} | prompt example | Expected: 2, Got: {result}")

    result = pyramid_target([1, 1, 3, 3, 2, 1])
    print(f"Test 2: {'PASS' if result == [0, 1, 2, 3, 2, 1] else 'FAIL'} | the prompt's final shape | Expected: [0, 1, 2, 3, 2, 1], Got: {result}")

    test_cases = [
        ([], 0),
        ([0, 0, 0], 0),
        ([1], 0),
        ([5], 4),                       # lower one stone to height 1
        ([1, 2, 1], 0),                 # already a pyramid
        ([1, 2, 3, 2, 1], 0),
        ([3, 3, 3], 5),                 # best is 1, 2, 1: 4 of the 9 units are kept
        ([1, 1, 1, 1], 3),              # H = 1: only a single stone of height 1 survives
        ([4, 4, 4, 4, 4], 11),          # best is 1,2,3,2,1 = 9 units of 20
        ([1, 5, 1], 3),                 # lower the 5 to 2: the pyramid 1, 2, 1
        ([2, 2], 3),                    # 1, 2 is not a pyramid (it must come back down): one stone of height 1
    ]
    test_number = 2
    for stones, expected in test_cases:
        test_number += 1
        result = min_pyramid_cost(stones)
        oracle = min_pyramid_cost_brute_force(stones) if len(stones) <= 5 and max(stones, default=0) <= 5 else None
        ok = result == expected and (oracle is None or oracle == expected)
        print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | stones={stones} | Expected: {expected}, Got: {result}, brute force: {oracle}")

    test_number += 1
    errors = []
    for stones in ([-1, 2], [1.5], ["a"]):
        try:
            min_pyramid_cost(stones)
            errors.append(stones)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | negative and non-integer heights raise ValueError | Accepted: {errors}")

    import random
    test_number += 1
    rng = random.Random(113)
    bad = []
    for _ in range(600):
        stones = [rng.randint(0, 4) for _ in range(rng.randint(0, 6))]
        target = pyramid_target(stones)
        if (min_pyramid_cost(stones) != min_pyramid_cost_brute_force(stones)
                or sum(stones) - sum(target) != min_pyramid_cost(stones)
                or any(t > s for t, s in zip(target, stones))):
            bad.append(stones)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 600 seeded random rows match exhaustive search, and the target shape is a legal lowering with that cost | Bad: {bad[:2]}")

    test_number += 1
    big = [10 ** 6] * 200_001
    print(f"Test {test_number}: {'PASS' if min_pyramid_cost(big) == 200_001 * 10 ** 6 - 100_001 ** 2 else 'FAIL'} | 200001 tall stones: the pyramid peaks at 100001, so the cost is sum - 100001^2")


if __name__ == "__main__":
    run_tests()
