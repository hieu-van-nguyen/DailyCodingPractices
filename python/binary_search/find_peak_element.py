"""
This problem was asked by Sumo Logic.

Given an unsorted array, in which all elements are distinct, find a "peak"
element in O(log N) time.

An element is considered a peak if it is greater than both its left and
right neighbors. It is guaranteed that the first and last elements are
lower than all others
"""


def find_peak_index(values):
    """
    Binary search on the slope. Look at the middle element:
      - if it is greater than both neighbours, it is a peak;
      - if it is smaller than its right neighbour, the sequence is rising
        there. Since the last element is lower than everything else, it
        must come back down somewhere to the right, so a peak exists in
        the right half;
      - otherwise it is falling to the right (and not a peak, so its left
        neighbour is higher): the first element is lower than everything,
        so the sequence climbs from there to a peak somewhere in the left half.
    Each step discards half of the candidates. The first and last elements
    are never candidates (they cannot exceed a neighbour they lack).

    Returns the index of a peak (there may be several; any one is correct).
    Needs at least 3 elements. If the promised guarantees do not hold and
    the search runs out of candidates, ValueError is raised.

    Time Complexity: O(log N)
    Space Complexity: O(1)
    """
    if len(values) < 3:
        raise ValueError("need at least three elements")
    low, high = 1, len(values) - 2
    while low <= high:
        mid = (low + high) // 2
        if values[mid - 1] < values[mid] > values[mid + 1]:
            return mid
        if values[mid] < values[mid + 1]:
            low = mid + 1
        else:
            high = mid - 1
    raise ValueError("no peak found: the array breaks the stated guarantees")


def find_peak(values):
    """The peak element itself rather than its index."""
    return values[find_peak_index(values)]


def all_peak_indices(values):
    """Independent oracle: every index that beats both neighbours, by a plain scan."""
    return [i for i in range(1, len(values) - 1) if values[i - 1] < values[i] > values[i + 1]]


# --- Test Suite ---

class CountingList:
    """Wraps a list and counts how many elements are read."""

    def __init__(self, data):
        self.data = data
        self.reads = 0

    def __len__(self):
        return len(self.data)

    def __getitem__(self, index):
        self.reads += 1
        return self.data[index]


def run_tests():
    values = [1, 3, 5, 4, 2, 0]
    result = find_peak_index(values)
    print(f"Test 1: {'PASS' if result == 2 and find_peak(values) == 5 else 'FAIL'} | a single mountain | Expected index 2 (value 5), Got: {result}")

    values = [0, 5, 2, 8, 3, 1]
    result = find_peak_index(values)
    print(f"Test 2: {'PASS' if result in (1, 3) else 'FAIL'} | two peaks: either is acceptable | Got index {result}, value {values[result]}")

    print(f"Test 3: {'PASS' if find_peak_index([0, 9, 1]) == 1 else 'FAIL'} | the smallest valid array")
    print(f"Test 4: {'PASS' if find_peak([0, 1, 2, 3, 4, 5, 6, 2, 1]) == 6 else 'FAIL'} | strictly rising then falling")

    errors = []
    for bad in ([], [1], [1, 2], [5, 4, 3, 2, 1], [1, 2, 3, 4, 5]):
        try:
            find_peak_index(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test 5: {'PASS' if not errors else 'FAIL'} | too short, or breaking the end-point guarantee (monotone), raises ValueError | Accepted: {errors}")

    from itertools import permutations
    bad, checked = [], 0
    for n in range(3, 8):
        for middle in permutations(range(2, n)):
            for ends in ((0, 1), (1, 0)):
                values = [ends[0], *middle, ends[1]]
                checked += 1
                if find_peak_index(values) not in all_peak_indices(values):
                    bad.append(values)
    print(f"Test 6: {'PASS' if not bad else 'FAIL'} | every valid array of 3 to 7 elements ({checked} of them): the index returned really is a peak | Bad: {bad[:2]}")

    import math
    import random
    rng = random.Random(125)
    bad = []
    for _ in range(1000):
        n = rng.randint(3, 60)
        middle = rng.sample(range(10, 10 + 5 * n), n - 2)
        values = [rng.choice((0, 1)), *middle]
        values.append(1 - values[0])
        if find_peak_index(values) not in all_peak_indices(values):
            bad.append(values)
    print(f"Test 7: {'PASS' if not bad else 'FAIL'} | 1000 seeded random valid arrays (up to 60 elements, values spread out) | Bad: {bad[:1]}")

    n = 1_000_000
    middle = rng.sample(range(2, 10 * n), n - 2)
    big = CountingList([0, *middle, 1])
    index = find_peak_index(big)
    reads_for_search = big.reads
    limit = 3 * math.ceil(math.log2(n)) + 6
    ok = index in all_peak_indices(big.data) and reads_for_search <= limit
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | a random array of a million elements: only {reads_for_search} reads (limit {limit}, a scan would need {n})")


if __name__ == "__main__":
    run_tests()
