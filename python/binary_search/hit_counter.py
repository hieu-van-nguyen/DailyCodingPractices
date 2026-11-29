"""
This question was asked by Riot Games.

Design and implement a HitCounter class that keeps track of requests (or
hits). It should support the following operations:

record(timestamp): records a hit that happened at timestamp
total(): returns the total number of hits recorded
range(lower, upper): returns the number of hits that occurred between
timestamps lower and upper (inclusive)
Follow-up: What if our system has limited memory
"""

import bisect


class HitCounter:
    """
    Hits are kept in a sorted list of timestamps. Timestamps normally
    arrive in order, so record() is an O(1) append; an out-of-order
    timestamp is placed with insort so the list stays sorted.
    range(lower, upper) is then two binary searches: the number of
    timestamps <= upper minus the number < lower.

    Limited-memory follow-up (not implemented here): store counts per
    time bucket (e.g. one counter per second/minute) instead of one entry
    per hit, and drop buckets older than the retention window. Memory
    becomes proportional to the window length, at the cost of range()
    answers being exact only at bucket boundaries.

    Time Complexity: record O(1) amortized (O(n) if out of order),
    total O(1), range O(log n)
    Space Complexity: O(n)
    """

    def __init__(self):
        self._timestamps = []

    def record(self, timestamp):
        if self._timestamps and timestamp < self._timestamps[-1]:
            bisect.insort(self._timestamps, timestamp)
        else:
            self._timestamps.append(timestamp)

    def total(self):
        return len(self._timestamps)

    def range(self, lower, upper):
        if lower > upper:
            return 0
        return (bisect.bisect_right(self._timestamps, upper)
                - bisect.bisect_left(self._timestamps, lower))


# --- Test Suite ---

def run_tests():
    counter = HitCounter()
    print(f"Test 1: {'PASS' if counter.total() == 0 and counter.range(0, 100) == 0 else 'FAIL'} | empty counter")

    for t in [1, 2, 2, 5, 9, 9, 9, 20]:
        counter.record(t)

    print(f"Test 2: {'PASS' if counter.total() == 8 else 'FAIL'} | total after 8 hits | Expected: 8, Got: {counter.total()}")

    cases = [
        (2, 9, 6, "both ends inclusive, duplicates counted"),
        (3, 8, 1, "only the hit at 5"),
        (10, 19, 0, "empty window between hits"),
        (0, 100, 8, "window covering everything"),
        (9, 9, 3, "single-timestamp window"),
        (20, 20, 1, "last timestamp"),
        (9, 2, 0, "lower > upper"),
    ]
    test_number = 2
    for lower, upper, expected, name in cases:
        test_number += 1
        result = counter.range(lower, upper)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | range({lower}, {upper}) {name} | Expected: {expected}, Got: {result}")

    # Out-of-order arrival must not break later range queries.
    test_number += 1
    counter.record(4)
    ok = counter.total() == 9 and counter.range(3, 5) == 2 and counter.range(2, 9) == 7
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | out-of-order record(4) keeps ranges correct")


if __name__ == "__main__":
    run_tests()
