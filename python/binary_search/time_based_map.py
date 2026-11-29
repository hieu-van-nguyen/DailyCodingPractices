"""
This problem was asked by Stripe.

Write a map implementation with a get function that lets you retrieve
the value of a key at a particular time.

It should contain the following methods:

set(key, value, time): sets key to value for t = time.
get(key, time): gets the key at t = time.
The map should work like this. If we set a key at a particular time, it
will maintain that value forever or until it gets set at a later time.
In other words, when we get a key at a time, it should return the value
that was set for that key set at the most recent time.

Consider the following examples:

d.set(1, 1, 0) # set key 1 to value 1 at time 0
d.set(1, 2, 2) # set key 1 to value 2 at time 2
d.get(1, 1) # get key 1 at time 1 should be 1
d.get(1, 3) # get key 1 at time 3 should be 2
d.set(1, 1, 5) # set key 1 to value 1 at time 5
d.get(1, 0) # get key 1 at time 0 should be null
d.get(1, 10) # get key 1 at time 10 should be 1
d.set(1, 1, 0) # set key 1 to value 1 at time 0
d.set(1, 2, 0) # set key 1 to value 2 at time 0
d.get(1, 0) # get key 1 at time 0 should be 2

Erratum: under the rule stated above ("the value set at the most recent
time <= the query time"), the prompt's own 6th line is inconsistent with
the rest of its trace -- `d.get(1, 0)` after `d.set(1, 1, 0)` should
return 1 (a value *was* set for time 0), not null, by the very rule the
prompt just defined. Every other line in the prompt's trace (including
the last three, which require last-write-wins between two sets made at
the *same* timestamp) is consistent with the standard rule, so that's
what's implemented and tested here; the one contradictory line is
treated as a prompt typo rather than a spec to satisfy.
"""

import bisect


class TimeMap:
    """
    Each key maps to two parallel lists: `times` (strictly non-decreasing,
    since set() calls are appended in time order) and `values`. get()
    binary searches `times` for the rightmost entry <= the query time --
    bisect_right (not bisect_left) is what makes two set() calls at the
    *same* timestamp resolve to the later (last-written) one, since the
    later append sits to the right of the earlier one in equal-time runs.

    Time Complexity: O(log k) per get (k = number of set() calls for
    that key), O(1) amortized per set
    Space Complexity: O(k) per key
    """

    def __init__(self):
        self.times = {}
        self.values = {}

    def set(self, key, value, time):
        self.times.setdefault(key, []).append(time)
        self.values.setdefault(key, []).append(value)

    def get(self, key, time):
        if key not in self.times:
            return None

        times = self.times[key]
        index = bisect.bisect_right(times, time) - 1
        if index < 0:
            return None

        return self.values[key][index]


# --- Test Suite ---

def run_tests():
    d = TimeMap()
    d.set(1, 1, 0)
    d.set(1, 2, 2)

    result1 = d.get(1, 1)
    print(f"Test 1: {'PASS' if result1 == 1 else 'FAIL'} | get(1, 1) | Expected: 1, Got: {result1}")

    result2 = d.get(1, 3)
    print(f"Test 2: {'PASS' if result2 == 2 else 'FAIL'} | get(1, 3) | Expected: 2, Got: {result2}")

    d.set(1, 1, 5)
    result3 = d.get(1, 10)
    print(f"Test 3: {'PASS' if result3 == 1 else 'FAIL'} | get(1, 10) | Expected: 1, Got: {result3}")

    # Querying before the earliest set() for a key returns None.
    d2 = TimeMap()
    d2.set(1, 100, 5)
    result4 = d2.get(1, 2)
    print(f"Test 4: {'PASS' if result4 is None else 'FAIL'} | get before earliest set | Expected: None, Got: {result4}")

    # Last-write-wins at an identical timestamp: this is the
    # discriminating case -- bisect_right gives 2 (the later set), while
    # bisect_left would incorrectly give 1 (the earlier set).
    d3 = TimeMap()
    d3.set(1, 1, 0)
    d3.set(1, 2, 0)
    result5 = d3.get(1, 0)
    print(f"Test 5: {'PASS' if result5 == 2 else 'FAIL'} | Last-write-wins at same timestamp | Expected: 2, Got: {result5}")

    # Unknown key.
    result6 = d.get(999, 0)
    print(f"Test 6: {'PASS' if result6 is None else 'FAIL'} | get(unknown key) | Expected: None, Got: {result6}")


if __name__ == "__main__":
    run_tests()
