"""
This problem was asked by PagerDuty.

Given a positive integer N, find the smallest number of steps it will take
to reach 1.

There are two kinds of permitted steps:

You may decrement N to N - 1.
If a * b = N, you may decrement N to the larger of a and b.
For example, given 100, you can reach 1 in five steps with the following
route: 100 -> 10 -> 9 -> 3 -> 2 -> 1
"""


def shortest_route(n):
    """
    Dynamic programming over 1..n. steps[m] is the fewest steps to get from
    m down to 1, with steps[1] = 0. From m the allowed moves are m - 1, and
    for every factorisation m = a * b with 2 <= a <= b, the move to b.
    Because every move goes to a SMALLER number, each steps[m] depends only
    on values below m, so the table can be filled in increasing order. It
    is done as a "push": when m is final, it improves every number
    t = m * a (a from 2 to m) that can step down to it. Each m has at
    most min(m, n / m) multiples to update, O(n log n) work overall.

    A factor of 1 is not a real move (it would go from m to m) and is
    ignored. Returns the list of values visited, from n down to 1, so its
    length minus one is the number of steps. Where several routes are
    equally short, one of them is returned: for 100 it is
    [100, 10, 5, 4, 2, 1], which has the same five steps as the prompt's
    route [100, 10, 9, 3, 2, 1] (10 -> 5 and 5 -> 4 instead of 10 -> 9 and
    9 -> 3). n must be a positive integer, otherwise ValueError.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    if not isinstance(n, int) or n < 1:
        raise ValueError("n must be a positive integer")
    infinity = float("inf")
    steps = [infinity] * (n + 1)
    next_value = [0] * (n + 1)
    steps[1] = 0
    for m in range(1, n + 1):
        if m > 1 and steps[m - 1] + 1 < steps[m]:
            steps[m] = steps[m - 1] + 1
            next_value[m] = m - 1
        a = 2
        while a <= m and m * a <= n:
            target = m * a
            if steps[m] + 1 < steps[target]:
                steps[target] = steps[m] + 1
                next_value[target] = m
            a += 1
    route = [n]
    while route[-1] != 1:
        route.append(next_value[route[-1]])
    return route


def min_steps_to_one(n):
    """The number of steps the prompt asks for."""
    return len(shortest_route(n)) - 1


def min_steps_by_bfs(n):
    """Independent oracle: breadth-first search from n over the moves, looking at every divisor pair."""
    from collections import deque
    distance = {n: 0}
    queue = deque([n])
    while queue:
        current = queue.popleft()
        if current == 1:
            return distance[1]
        moves = [current - 1] if current > 1 else []
        for a in range(2, int(current ** 0.5) + 1):
            if current % a == 0:
                moves.append(max(a, current // a))
        for nxt in moves:
            if nxt not in distance:
                distance[nxt] = distance[current] + 1
                queue.append(nxt)
    return distance[1]


# --- Test Suite ---

def run_tests():
    route = shortest_route(100)
    print(f"Test 1: {'PASS' if route == [100, 10, 5, 4, 2, 1] else 'FAIL'} | prompt example: 100 reaches 1 in five steps (a different route from the prompt's, equally short) | Got: {route}")

    def legal(route):
        for x, y in zip(route, route[1:]):
            by_factor = any(x % a == 0 and max(a, x // a) == y for a in range(2, x))
            if y != x - 1 and not by_factor:
                return False
        return route[-1] == 1

    print(f"Test 2: {'PASS' if legal(route) and route[0] == 100 else 'FAIL'} | the route returned uses only permitted steps")
    print(f"Test 3: {'PASS' if legal([100, 10, 9, 3, 2, 1]) and not legal([100, 50, 1]) else 'FAIL'} | sanity check of the legality test itself (the prompt's route is legal; 100 -> 50 -> 1 is not)")

    test_cases = [(1, 0), (2, 1), (3, 2), (4, 2), (5, 3), (6, 3), (9, 3), (10, 4), (100, 5)]
    test_number = 3
    for n, expected in test_cases:
        test_number += 1
        result = min_steps_to_one(n)
        print(f"Test {test_number}: {'PASS' if result == expected == min_steps_by_bfs(n) else 'FAIL'} | N={n} | Expected: {expected}, Got: {result}, BFS: {min_steps_by_bfs(n)}")

    test_number += 1
    bad = [n for n in range(1, 801) if min_steps_to_one(n) != min_steps_by_bfs(n) or not legal(shortest_route(n))]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every N from 1 to 800 matches breadth-first search and gives a legal route | Bad: {bad[:3]}")

    import random
    test_number += 1
    rng = random.Random(133)
    sample = [rng.randint(801, 20_000) for _ in range(40)]
    bad = [n for n in sample if min_steps_to_one(n) != min_steps_by_bfs(n)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 40 seeded random N up to 20000 match breadth-first search | Bad: {bad[:3]}")

    test_number += 1
    route = shortest_route(200_000)
    print(f"Test {test_number}: {'PASS' if legal(route) and len(route) - 1 == min_steps_by_bfs(200_000) else 'FAIL'} | N = 200000: {len(route) - 1} steps, legal, and equal to the BFS answer")

    test_number += 1
    errors = []
    for bad_input in (0, -4, 2.5, "7"):
        try:
            shortest_route(bad_input)
            errors.append(bad_input)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | zero, negative and non-integer input raise ValueError | Accepted: {errors}")


if __name__ == "__main__":
    run_tests()
