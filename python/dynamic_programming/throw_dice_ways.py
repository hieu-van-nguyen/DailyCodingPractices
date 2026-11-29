"""
This problem was asked by Spotify.

Write a function, throw_dice(N, faces, total), that determines how many
ways it is possible to throw N dice with some number of faces each to get a
specific total.

For example, throw_dice(3, 6, 7) should equal 15
"""


def throw_dice(n, faces, total):
    """
    Counts ordered outcomes (the dice are distinguishable: 1+2 and 2+1 are
    different throws), which is what gives 15 for three six-sided dice
    summing to 7.

    DP over the number of dice: ways[t] = number of ways the dice thrown so
    far sum to t. One more die adds a value 1..faces, so
        new[t] = ways[t-1] + ways[t-2] + ... + ways[t-faces],
    a window sum maintained incrementally (add the entering entry, drop the
    leaving one) instead of re-summed, so one die costs O(total) rather
    than O(total * faces). Sums above `total` are never needed and are not
    stored.

    n = 0 dice has exactly one way to make a total of 0 and none to make
    anything else. Raises ValueError for negative n or faces.

    Time Complexity: O(n * total)
    Space Complexity: O(total)
    """
    if n < 0 or faces < 0:
        raise ValueError("n and faces must not be negative")
    if total < 0:
        return 0

    ways = [0] * (total + 1)
    ways[0] = 1
    for _ in range(n):
        new = [0] * (total + 1)
        window = 0                                   # sum of ways[t - faces .. t - 1]
        for t in range(total + 1):
            new[t] = window
            window += ways[t]
            if t - faces >= 0:
                window -= ways[t - faces]
        ways = new
    return ways[total]


def throw_dice_brute_force(n, faces, total):
    """Independent oracle: enumerate every outcome with itertools.product."""
    from itertools import product
    return sum(1 for roll in product(range(1, faces + 1), repeat=n) if sum(roll) == total)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ((3, 6, 7), 15),
        ((2, 6, 7), 6),
        ((1, 6, 3), 1),
        ((1, 6, 7), 0),
        ((2, 6, 12), 1),
        ((2, 6, 13), 0),
        ((3, 6, 10), 27),
        ((3, 6, 3), 1),
        ((3, 6, 18), 1),
        ((3, 6, 2), 0),
        ((4, 6, 14), 146),
        ((2, 2, 3), 2),
        ((5, 1, 5), 1),
        ((0, 6, 0), 1),
        ((0, 6, 1), 0),
        ((3, 0, 0), 0),
        ((2, 6, -1), 0),
    ]

    test_number = 0
    for (n, faces, total), expected in test_cases:
        test_number += 1
        result = throw_dice(n, faces, total)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | throw_dice({n}, {faces}, {total}) | Expected: {expected}, Got: {result}")

    test_number += 1
    bad = [(n, faces, total) for n in range(0, 5) for faces in range(0, 6) for total in range(-1, 27)
           if throw_dice(n, faces, total) != throw_dice_brute_force(n, faces, total)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | n 0..4, faces 0..5, every total: matches full enumeration | Bad: {bad[:3]}")

    test_number += 1
    bad = [(n, faces, total) for n in range(1, 7) for faces in range(1, 8) for total in range(0, n * faces + 3)
           if throw_dice(n, faces, total) != throw_dice(n, faces, n * (faces + 1) - total)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | symmetry: total t and N*(faces+1) - t have equally many ways | Bad: {bad[:3]}")

    test_number += 1
    n, faces = 60, 6
    everything = sum(throw_dice(n, faces, total) for total in range(0, n * faces + 1))
    print(f"Test {test_number}: {'PASS' if everything == faces ** n else 'FAIL'} | 60 dice: counts over all totals add up to exactly 6^60")

    test_number += 1
    for number, args in ((test_number, (-1, 6, 3)), (test_number + 1, (2, -1, 3))):
        try:
            throw_dice(*args)
            print(f"Test {number}: FAIL | {args} | Expected: ValueError")
        except ValueError:
            print(f"Test {number}: PASS | {args} raises ValueError")


if __name__ == "__main__":
    run_tests()
