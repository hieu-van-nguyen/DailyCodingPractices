"""
This problem was asked by Goldman Sachs.

You are given N identical eggs and access to a building with k floors.
Your task is to find the lowest floor that will cause an egg to break, if
dropped from that floor. Once an egg breaks, it cannot be dropped again.
If an egg breaks when dropped from the xth floor, you can assume it will
also break when dropped from any floor greater than x.

Write an algorithm that finds the minimum number of trial drops it will
take, in the worst case, to identify this floor.

For example, if N = 1 and k = 5, we will need to try dropping the egg at
every floor, beginning with the first, until we reach the fifth floor, so
our solution will be 5.
"""


def min_trials(eggs, floors):
    """
    Turn the question around: with m drops and e eggs, how many floors can
    be resolved? Let f(m, e) be that number. Drop an egg from some floor:
    if it breaks, the floors below are still to be settled with m - 1
    drops and e - 1 eggs; if it survives, the floors above with m - 1 drops
    and e eggs; and the floor dropped from is settled by this very drop:

        f(m, e) = f(m - 1, e - 1) + f(m - 1, e) + 1

    The answer is the smallest m with f(m, eggs) >= floors. The count grows
    quickly, so m stays small: at most `floors`, and about log2(floors)
    for plenty of eggs. Only one row of f is kept, updated for increasing m.

    Returns 0 for 0 floors. Raises ValueError if eggs < 1 or floors < 0.

    Time Complexity: O(eggs * m) where m is the answer (m <= floors)
    Space Complexity: O(eggs)
    """
    if eggs < 1 or floors < 0:
        raise ValueError("need at least one egg and a non-negative number of floors")

    covered = [0] * (eggs + 1)       # covered[e] = floors resolvable with the current m drops and e eggs
    drops = 0
    while covered[eggs] < floors:
        drops += 1
        for e in range(eggs, 0, -1):
            covered[e] = covered[e - 1] + covered[e] + 1
    return drops


def min_trials_classic(eggs, floors):
    """
    Independent oracle: the textbook O(eggs * floors^2) DP, choosing the
    floor to drop from and taking the worse of (egg breaks, egg survives).
    """
    table = [[0] * (floors + 1) for _ in range(eggs + 1)]
    for f in range(1, floors + 1):
        table[1][f] = f
    for e in range(2, eggs + 1):
        for f in range(1, floors + 1):
            table[e][f] = 1 + min(max(table[e - 1][x - 1], table[e][f - x]) for x in range(1, f + 1))
    return table[eggs][floors] if eggs >= 1 else 0


# --- Test Suite ---

def run_tests():
    test_cases = [
        (1, 5, 5),          # prompt example: linear search
        (1, 1, 1),
        (1, 100, 100),
        (2, 36, 8),         # 1 + 2 + ... + 8 = 36
        (2, 100, 14),       # the well-known answer
        (3, 14, 4),
        (2, 1, 1),
        (5, 0, 0),
        (10, 100, 7),       # enough eggs for plain binary search: ceil(log2(101)) = 7
        (100, 1000, 10),    # still binary search: ceil(log2(1001)) = 10
    ]

    test_number = 0
    for eggs, floors, expected in test_cases:
        test_number += 1
        result = min_trials(eggs, floors)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | eggs={eggs}, floors={floors} | Expected: {expected}, Got: {result}")

    test_number += 1
    bad = [(e, f) for e in range(1, 6) for f in range(0, 31) if min_trials(e, f) != min_trials_classic(e, f)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | eggs 1..5, floors 0..30 match the O(N k^2) textbook DP | Bad: {bad[:3]}")

    test_number += 1
    result = min_trials(2, 10 ** 9)
    ok = result * (result + 1) // 2 >= 10 ** 9 > (result - 1) * result // 2
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | two eggs, a billion floors: smallest m with m(m+1)/2 >= k | Got: {result}")

    for eggs, floors in ((0, 5), (2, -1)):
        test_number += 1
        try:
            min_trials(eggs, floors)
            print(f"Test {test_number}: FAIL | eggs={eggs}, floors={floors} | Expected: ValueError")
        except ValueError:
            print(f"Test {test_number}: PASS | eggs={eggs}, floors={floors} raises ValueError")


if __name__ == "__main__":
    run_tests()
