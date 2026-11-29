"""
This problem was asked by Twitter.

You are given an array of length 24, where each element represents the
number of new subscribers during the corresponding hour. Implement a data
structure that efficiently supports the following:

update(hour: int, value: int): Increment the element at index hour by
value.
query(start: int, end: int): Retrieve the number of subscribers that have
signed up between start and end (inclusive).

You can assume that all values get cleared at the end of the day, and
that you will not be asked for start and end values that wrap around
midnight
"""


class HourlySubscribers:
    """
    A Fenwick (binary indexed) tree over the 24 hours. Each tree slot holds
    the sum of a block of hours whose size is the lowest set bit of the
    slot's index, so both an update and a prefix sum touch only O(log 24)
    slots; a range query is the difference of two prefix sums. For only 24
    hours a plain array would also be fast, but the tree keeps both
    operations logarithmic if the number of buckets grows (for example
    minutes instead of hours).

    update(hour, value): O(log n); query(start, end): O(log n); Space: O(n)
    """

    HOURS = 24

    def __init__(self, hours=HOURS):
        self._size = hours
        self._tree = [0] * (hours + 1)               # 1-based; slot 0 unused

    def update(self, hour, value):
        """Adds `value` to the given hour (0..23)."""
        self._check(hour)
        index = hour + 1
        while index <= self._size:
            self._tree[index] += value
            index += index & -index

    def query(self, start, end):
        """Total subscribers for hours start..end inclusive."""
        self._check(start)
        self._check(end)
        if start > end:
            raise ValueError("start must not be after end (no wrapping past midnight)")
        return self._prefix(end + 1) - self._prefix(start)

    def clear(self):
        """Resets every hour to 0 (the end-of-day reset)."""
        self._tree = [0] * (self._size + 1)

    def _prefix(self, count):
        """Sum of the first `count` hours."""
        total = 0
        while count > 0:
            total += self._tree[count]
            count -= count & -count
        return total

    def _check(self, hour):
        if not 0 <= hour < self._size:
            raise ValueError(f"hour must be between 0 and {self._size - 1}")


# --- Test Suite ---

def run_tests():
    subs = HourlySubscribers()
    subs.update(3, 5)
    subs.update(4, 2)
    subs.update(3, 1)
    ok = subs.query(3, 3) == 6 and subs.query(3, 4) == 8 and subs.query(0, 23) == 8 and subs.query(5, 10) == 0
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | updates accumulate and ranges are inclusive | Got: {subs.query(3, 3)}, {subs.query(3, 4)}, {subs.query(0, 23)}")

    subs.update(0, 1)
    subs.update(23, 4)
    ok = subs.query(0, 0) == 1 and subs.query(23, 23) == 4 and subs.query(0, 23) == 13
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | the first and last hours work | Got: {subs.query(0, 0)}, {subs.query(23, 23)}, {subs.query(0, 23)}")

    subs.update(3, -2)
    print(f"Test 3: {'PASS' if subs.query(3, 3) == 4 else 'FAIL'} | negative updates (corrections) | Expected: 4, Got: {subs.query(3, 3)}")

    subs.clear()
    print(f"Test 4: {'PASS' if subs.query(0, 23) == 0 else 'FAIL'} | clear() resets the whole day")

    errors = []
    for name, call in (("hour 24", lambda: subs.update(24, 1)),
                       ("hour -1", lambda: subs.update(-1, 1)),
                       ("query with start > end", lambda: subs.query(5, 2)),
                       ("query past 23", lambda: subs.query(0, 24))):
        try:
            call()
            errors.append(name)
        except ValueError:
            pass
    print(f"Test 5: {'PASS' if not errors else 'FAIL'} | invalid hours and ranges raise ValueError | Not rejected: {errors}")

    import random
    rng = random.Random(62)
    subs, reference, bad = HourlySubscribers(), [0] * 24, []
    for _ in range(3000):
        if rng.random() < 0.5:
            hour, value = rng.randrange(24), rng.randint(-5, 20)
            subs.update(hour, value)
            reference[hour] += value
        else:
            start = rng.randrange(24)
            end = rng.randrange(start, 24)
            if subs.query(start, end) != sum(reference[start:end + 1]):
                bad.append((start, end))
    print(f"Test 6: {'PASS' if not bad else 'FAIL'} | 3000 seeded random operations match a plain list | Bad: {bad[:3]}")

    wide = HourlySubscribers(hours=1000)
    for i in range(1000):
        wide.update(i, i)
    print(f"Test 7: {'PASS' if wide.query(10, 19) == sum(range(10, 20)) and wide.query(0, 999) == sum(range(1000)) else 'FAIL'} | the same structure scales to 1000 buckets")


if __name__ == "__main__":
    run_tests()
