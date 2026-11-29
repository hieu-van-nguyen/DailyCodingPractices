"""
This problem was asked by Spotify.

You are the technical director of WSPT radio, serving listeners nationwide.
For simplicity's sake we can consider each listener to live along a
horizontal line stretching from 0 (west) to 1000 (east).

Given a list of N listeners, and a list of M radio towers, each placed at
various locations along this line, determine what the minimum broadcast
range would have to be in order for each listener's home to be covered.

For example, suppose listeners = [1, 5, 11, 20], and towers = [4, 8, 15]. In
this case the minimum range would be 5, since that would be required for
the tower at position 15 to reach the listener at position 20
"""

import bisect


def minimum_range(listeners, towers):
    """
    Every tower has the same range R, so a listener is covered exactly when
    their NEAREST tower is within R. The smallest R that covers everyone is
    therefore the largest "distance to the nearest tower" over all
    listeners. Sort the towers once; for each listener a binary search finds
    the two towers on either side of them (the nearest tower must be one of
    those two).

    No listeners need no range (0). Listeners with no towers at all cannot be
    covered by any range: ValueError. Positions can be ints or floats (the
    0..1000 limit in the prompt is not enforced).

    Time Complexity: O((N + M) log M)
    Space Complexity: O(M)
    """
    if not listeners:
        return 0
    if not towers:
        raise ValueError("there are no towers to cover the listeners")
    ordered = sorted(towers)
    farthest = 0
    for listener in listeners:
        index = bisect.bisect_left(ordered, listener)
        nearest = min(abs(listener - ordered[j]) for j in (index - 1, index) if 0 <= j < len(ordered))
        farthest = max(farthest, nearest)
    return farthest


def minimum_range_by_search_on_answer(listeners, towers):
    """
    Independent oracle: binary search on the range itself. "Everyone is
    covered with range R" is false for small R and true for large R, so find
    the smallest integer R for which it is true. (Integer positions only.)
    """
    if not listeners:
        return 0

    def covered(radius):
        return all(any(abs(listener - tower) <= radius for tower in towers) for listener in listeners)

    low, high = 0, max(max(listeners), max(towers)) - min(min(listeners), min(towers))
    while low < high:
        mid = (low + high) // 2
        if covered(mid):
            high = mid
        else:
            low = mid + 1
    return low


# --- Test Suite ---

def run_tests():
    result = minimum_range([1, 5, 11, 20], [4, 8, 15])
    print(f"Test 1: {'PASS' if result == 5 else 'FAIL'} | prompt example: the listener at 20 is 5 from the tower at 15 | Expected: 5, Got: {result}")

    test_cases = [
        (([], [4]), 0),
        (([7], [7]), 0),
        (([7], [3, 100]), 4),
        (([0, 1000], [500]), 500),
        (([10], [4, 12]), 2),
        (([1, 2, 3], [2]), 1),
        (([5, 5, 5], [1, 9]), 4),
        (([0, 10, 20, 30], [0, 10, 20, 30]), 0),
        (([2.5], [1, 4]), 1.5),
    ]
    test_number = 1
    for (listeners, towers), expected in test_cases:
        test_number += 1
        result = minimum_range(listeners, towers)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | listeners={listeners}, towers={towers} | Expected: {expected}, Got: {result}")

    test_number += 1
    try:
        minimum_range([1, 2], [])
        print(f"Test {test_number}: FAIL | no towers | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | listeners but no towers raises ValueError")

    test_number += 1
    listeners, towers = [11, 1, 20, 5], [15, 4, 8]
    minimum_range(listeners, towers)
    print(f"Test {test_number}: {'PASS' if listeners == [11, 1, 20, 5] and towers == [15, 4, 8] else 'FAIL'} | the input lists are not reordered")

    import random
    test_number += 1
    rng = random.Random(127)
    bad = []
    for _ in range(1000):
        listeners = [rng.randint(0, 1000) for _ in range(rng.randint(0, 12))]
        towers = [rng.randint(0, 1000) for _ in range(rng.randint(1, 6))]
        brute = max((min(abs(l - t) for t in towers) for l in listeners), default=0)
        result = minimum_range(listeners, towers)
        if result != brute or result != minimum_range_by_search_on_answer(listeners, towers):
            bad.append((listeners, towers))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1000 seeded random layouts match both the brute-force nearest tower and a binary search on the range | Bad: {bad[:1]}")

    test_number += 1
    listeners = [rng.randint(0, 10 ** 9) for _ in range(100_000)]
    towers = [rng.randint(0, 10 ** 9) for _ in range(50_000)]
    result = minimum_range(listeners, towers)
    # Every listener must be covered by the returned range, and some listener must need exactly it.
    ordered = sorted(towers)
    distances = [min(abs(l - ordered[j]) for j in (max(0, bisect.bisect_left(ordered, l) - 1), min(len(ordered) - 1, bisect.bisect_left(ordered, l)))) for l in listeners]
    print(f"Test {test_number}: {'PASS' if result == max(distances) and distances.count(result) >= 1 else 'FAIL'} | 100000 listeners and 50000 towers (range {result})")

if __name__ == "__main__":
    run_tests()
