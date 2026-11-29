"""
This problem was asked by Dropbox.

Create an algorithm to efficiently compute the approximate median of a list
of numbers.

More precisely, given an unordered list of N numbers, find an element whose
rank is between N / 4 and 3 * N / 4, with a high level of certainty, in
less than O(N) time.
"""

import math
import random


def sample_size(failure_probability):
    """
    How many random elements to sample so that the sample's median fails to
    land in the middle half of the data with probability at most
    `failure_probability`.

    A sample median has rank below N/4 only if at least half the samples
    (s/2 of s) come from the lowest N/4 elements; each sample does so
    independently with probability 1/4. Hoeffding's inequality bounds that
    by exp(-2 s (1/4)^2) = exp(-s/8), and the same for the top side, so the
    total failure chance is at most 2 exp(-s/8). Solving for s gives
    s >= 8 ln(2 / failure_probability). The bound does not depend on N at all.
    The result is rounded up to an odd number so the sample has a single middle element.
    """
    if not 0 < failure_probability < 1:
        raise ValueError("failure_probability must be strictly between 0 and 1")
    size = math.ceil(8 * math.log(2 / failure_probability))
    return size + 1 if size % 2 == 0 else size


def approximate_median(numbers, failure_probability=1e-6, rng=random):
    """
    Pick a fixed number of elements uniformly at random, with replacement,
    and return the median of that small sample. With the sample size from
    `sample_size` the returned element's rank is between N/4 and 3N/4 with
    probability at least 1 - failure_probability. For the default of one
    in a million that is 117 samples: reading 117 elements and sorting them
    is O(1) in N, i.e. less than O(N), which an exact median (needing a
    pass over everything) cannot be.

    If the list is no longer than the sample would be, the exact median is
    returned instead (sampling would not save anything). The list is
    never modified. `rng` is any object with a randrange method (a
    random.Random instance, for reproducible runs). The list must not be empty.

    Time Complexity: O(s log s) with s the sample size: independent of N
    Space Complexity: O(s)
    """
    n = len(numbers)
    if n == 0:
        raise ValueError("cannot take the median of an empty list")
    size = sample_size(failure_probability)
    if n <= size:
        return sorted(numbers)[(n - 1) // 2]
    sample = sorted(numbers[rng.randrange(n)] for _ in range(size))
    return sample[size // 2]


def rank_range(numbers, value):
    """
    The positions (1-based, in sorted order) that `value` can occupy:
    from (count of smaller elements + 1) to (count of elements <= value).
    With ties an element covers several ranks; it counts as "in the middle
    half" if any of them is.
    """
    smaller = sum(1 for x in numbers if x < value)
    at_most = sum(1 for x in numbers if x <= value)
    return smaller + 1, at_most


def is_approximate_median(numbers, value):
    """True if some rank of `value` lies in [N/4, 3N/4]."""
    low, high = rank_range(numbers, value)
    n = len(numbers)
    return low <= 3 * n / 4 and high >= n / 4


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
    sizes = [sample_size(p) for p in (0.5, 0.1, 1e-3, 1e-6, 1e-12)]
    print(f"Test 1: {'PASS' if sizes[3] == 117 and sizes == sorted(sizes) and all(s % 2 for s in sizes) else 'FAIL'} | the sample size grows slowly as the allowed failure shrinks (odd, 117 for one in a million) | Got: {sizes}")

    print(f"Test 2: {'PASS' if approximate_median([5]) == 5 and approximate_median([3, 1, 2]) == 2 and approximate_median([4, 1, 3, 2]) == 2 else 'FAIL'} | short lists get the exact (lower) median")

    try:
        approximate_median([])
        print("Test 3: FAIL | empty list | Expected: ValueError")
    except ValueError:
        print("Test 3: PASS | an empty list raises ValueError")

    errors = []
    for p in (0, 1, -0.5, 2):
        try:
            sample_size(p)
            errors.append(p)
        except ValueError:
            pass
    print(f"Test 4: {'PASS' if not errors else 'FAIL'} | a failure probability outside (0, 1) raises ValueError | Accepted: {errors}")

    rng = random.Random(134)
    numbers = list(range(10_000))
    rng.shuffle(numbers)
    original = list(numbers)
    failures = 0
    for _ in range(2000):
        if not is_approximate_median(numbers, approximate_median(numbers, rng=rng)):
            failures += 1
    print(f"Test 5: {'PASS' if failures == 0 and numbers == original else 'FAIL'} | 2000 seeded runs on 10000 numbers at the default 1e-6 failure rate: every answer has a rank in [N/4, 3N/4] ({failures} misses), and the list is untouched")

    # A loose guarantee (failure up to 20%) really does fail sometimes, but never more often than promised.
    loose, trials, misses = 0.2, 4000, 0
    for _ in range(trials):
        if not is_approximate_median(numbers, approximate_median(numbers, failure_probability=loose, rng=rng)):
            misses += 1
    print(f"Test 6: {'PASS' if misses / trials <= loose else 'FAIL'} | with the failure bound loosened to {loose} ({sample_size(loose)} samples) the measured miss rate {misses / trials:.4f} stays within the promised bound")

    small, large = CountingList(list(range(10_000))), CountingList(list(range(2_000_000)))
    approximate_median(small, rng=rng)
    approximate_median(large, rng=rng)
    print(f"Test 7: {'PASS' if small.reads == large.reads == sample_size(1e-6) else 'FAIL'} | the number of elements read does not depend on N: {small.reads} reads for 10000 elements and {large.reads} for 2 million")

    skewed = [0] * 9_000 + list(range(1, 1_001))
    rng.shuffle(skewed)
    ok = all(is_approximate_median(skewed, approximate_median(skewed, rng=rng)) for _ in range(300))
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | heavily duplicated data (90% zeros): the value returned still occupies a rank in the middle half")

    sorted_input = list(range(100_000))
    ok = all(is_approximate_median(sorted_input, approximate_median(sorted_input, rng=rng)) for _ in range(300))
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | already-sorted input works as well (the sampling is random, not positional)")

    ok = rank_range([1, 2, 2, 2, 5], 2) == (2, 4) and is_approximate_median(list(range(8)), 0) is False and is_approximate_median(list(range(8)), 3)
    print(f"Test 10: {'PASS' if ok else 'FAIL'} | the rank helpers: a tied value spans ranks 2-4, and the minimum of 8 numbers (rank 1 < N/4 = 2) is not an approximate median")

if __name__ == "__main__":
    run_tests()
