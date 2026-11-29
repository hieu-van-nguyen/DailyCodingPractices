"""
This problem was asked by Flipkart.

Starting from 0 on a number line, you would like to make a series of jumps that lead to the integer N.

On the ith jump, you may move exactly i places to the left or right.

Find a path with the fewest number of jumps required to get from 0 to N.
"""


def min_jump_path(n):
    """
    Returns the signed jumps, e.g. [+1, +2, -3, +4] (jump i has size i and
    a direction), of a shortest path from 0 to n.
      1. Reaching the distance |n| in k jumps, all to the right, covers
         1 + 2 + ... + k = k(k+1)/2. Flipping the direction of jump j changes the total
         by 2j, so with k jumps the reachable totals are exactly the values
         k(k+1)/2 - 2 * (a subset sum of 1..k), which means: at least |n|,
         and with the same parity as |n|.
      2. So take the smallest k with k(k+1)/2 >= |n| and
         (k(k+1)/2 - |n|) even. This needs at most two more jumps than the
         first k that reaches |n|, and no smaller k can work (fewer jumps
         cannot reach |n| at all, and a k with the wrong parity cannot hit
         it exactly).
      3. The excess d = (k(k+1)/2 - |n|) / 2 must be formed as a subset of
         1..k to flip: go from k down, taking j whenever j <= what is still
         needed. For consecutive integers this greedy always lands exactly
         on d (every value from 0 to the full sum is a subset sum).
    A negative n is the mirror image (all directions reversed); n = 0 needs no
    jumps. n must be an integer, otherwise ValueError.

    Time Complexity: O(sqrt(|n|))
    Space Complexity: O(sqrt(|n|)) for the path
    """
    if isinstance(n, bool) or not isinstance(n, int):
        raise ValueError("n must be an integer")
    target = abs(n)
    k, total = 0, 0
    while total < target or (total - target) % 2:
        k += 1
        total += k
    flip = (total - target) // 2
    jumps = []
    for size in range(k, 0, -1):
        if size <= flip:
            flip -= size
            jumps.append(-size)
        else:
            jumps.append(size)
    jumps.reverse()
    return jumps if n >= 0 else [-j for j in jumps]


def min_jump_count_by_bfs(n):
    """Independent oracle: breadth-first over the set of reachable positions after 1, 2, 3, ... jumps."""
    positions = {0}
    jumps = 0
    while n not in positions:
        jumps += 1
        positions = {p + s * jumps for p in positions for s in (1, -1)}
    return jumps


# --- Test Suite ---

def run_tests():
    test_cases = [(0, 0), (1, 1), (2, 3), (3, 2), (4, 3), (5, 5), (6, 3), (7, 5), (8, 4), (9, 5), (10, 4), (-3, 2), (-7, 5)]
    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        path = min_jump_path(n)
        valid = sum(path) == n and all(abs(j) == i for i, j in enumerate(path, 1))
        print(f"Test {test_number}: {'PASS' if len(path) == expected == min_jump_count_by_bfs(abs(n)) and valid else 'FAIL'} | N={n} | Expected {expected} jumps, Got: {path}")

    test_number += 1
    bad = []
    for n in range(-120, 121):
        path = min_jump_path(n)
        if sum(path) != n or any(abs(j) != i for i, j in enumerate(path, 1)) or len(path) != min_jump_count_by_bfs(abs(n)):
            bad.append(n)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every N from -120 to 120: a valid path (jump i has size i, total is N) with the fewest jumps found by breadth-first search | Bad: {bad[:5]}")

    test_number += 1
    n = 10 ** 12 + 7
    path = min_jump_path(n)
    print(f"Test {test_number}: {'PASS' if sum(path) == n and all(abs(j) == i for i, j in enumerate(path, 1)) and len(path) < 1_500_000 else 'FAIL'} | N = 10^12 + 7 in O(sqrt N) steps: {len(path)} jumps, valid")

    test_number += 1
    errors = []
    for bad_input in (2.5, "3", None, True):
        try:
            min_jump_path(bad_input)
            errors.append(bad_input)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | non-integer input raises ValueError | Accepted: {errors}")


if __name__ == "__main__":
    run_tests()
