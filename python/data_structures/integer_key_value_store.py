"""
This problem was asked by Google.

Implement a key value store, where keys and values are integers, with the following methods:

update(key, vl): updates the value at key to val, or sets it if doesn't exist
get(key): returns the value with key, or None if no such value exists
max_key(val): returns the largest key with value val, or None if no key with that value exists
For example, if we ran the following calls:

kv.update(1, 1)
kv.update(2, 1)
And then called kv.max_key(1), it should return 2, since it's the largest key with value 1
"""

import heapq


class KeyValueStore:
    """
    A dict key -> value answers get in O(1). For max_key we also keep, for
    every value, a max-heap of the keys that have been given that value (keys
    are stored negated, since heapq is a min-heap).

    update(key, v) writes the dict and, if the value changed, pushes the key
    onto v's heap. It does NOT remove the key from its old value's heap
    (that would be O(n)); instead stale entries are discarded lazily: when
    max_key(v) looks at the top of v's heap, it pops entries whose key no
    longer holds value v (or that are duplicates of an already seen
    state) until the top is genuine. Each pushed entry is popped at most
    once, so the cost is amortised O(log n) per operation.

    Time Complexity: get O(1); update and max_key O(log n) amortised
    Space Complexity: O(number of updates) because stale entries wait to be purged
    """

    def __init__(self):
        self._values = {}
        self._keys_by_value = {}

    def update(self, key, val):
        if self._values.get(key) == val and key in self._values:
            return
        self._values[key] = val
        heapq.heappush(self._keys_by_value.setdefault(val, []), -key)

    def get(self, key):
        return self._values.get(key)

    def max_key(self, val):
        heap = self._keys_by_value.get(val)
        if heap is None:
            return None
        while heap and self._values.get(-heap[0]) != val:
            heapq.heappop(heap)
        if not heap:
            del self._keys_by_value[val]
            return None
        return -heap[0]


# --- Test Suite ---

def run_tests():
    import random

    kv = KeyValueStore()
    kv.update(1, 1)
    kv.update(2, 1)
    print(f"Test 1: {'PASS' if kv.max_key(1) == 2 else 'FAIL'} | prompt example: keys 1 and 2 hold 1, so max_key(1) is 2 | Got: {kv.max_key(1)}")

    print(f"Test 2: {'PASS' if kv.get(1) == 1 and kv.get(2) == 1 and kv.get(3) is None else 'FAIL'} | get returns the value, or None for a missing key")

    print(f"Test 3: {'PASS' if kv.max_key(99) is None and KeyValueStore().max_key(0) is None else 'FAIL'} | max_key of a value nobody holds is None")

    kv.update(2, 5)
    print(f"Test 4: {'PASS' if kv.max_key(1) == 1 and kv.max_key(5) == 2 and kv.get(2) == 5 else 'FAIL'} | updating a key moves it to its new value (max_key(1) falls back to 1) | Got: {kv.max_key(1)}, {kv.max_key(5)}")

    kv.update(2, 1)
    kv.update(2, 1)
    print(f"Test 5: {'PASS' if kv.max_key(1) == 2 and kv.max_key(5) is None else 'FAIL'} | a key moving back to a value is found again, and repeating an update changes nothing")

    kv.update(-4, 1)
    kv.update(0, 1)
    print(f"Test 6: {'PASS' if kv.max_key(1) == 2 and kv.get(-4) == 1 else 'FAIL'} | negative keys and zero are fine; the largest key still wins")

    kv = KeyValueStore()
    kv.update(7, 0)
    print(f"Test 7: {'PASS' if kv.get(7) == 0 and kv.max_key(0) == 7 and kv.get(8) is None else 'FAIL'} | a stored value of 0 is a real value, not 'missing'")

    test_number = 7
    for seed, key_range, value_range in ((173, 6, 3), (174, 40, 5), (175, 500, 20)):
        test_number += 1
        rng = random.Random(seed)
        kv, oracle, bad = KeyValueStore(), {}, None
        for step in range(5000):
            key, val = rng.randint(-key_range, key_range), rng.randint(0, value_range)
            kv.update(key, val)
            oracle[key] = val
            query = rng.randint(0, value_range + 1)
            holders = [k for k, v in oracle.items() if v == query]
            if kv.max_key(query) != (max(holders) if holders else None) or kv.get(key) != val or kv.get(10 ** 9) is not None:
                bad = f"mismatch at step {step}"
                break
        print(f"Test {test_number}: {'PASS' if bad is None else 'FAIL'} | 5000 seeded random updates and queries ({2 * key_range + 1} keys, {value_range + 1} values) match a plain dict scan | {bad or ''}")

    test_number += 1
    kv = KeyValueStore()
    n = 100_000
    for k in range(n):
        kv.update(k, 1)
    for k in range(n):
        kv.update(k, 2)
    ok = kv.max_key(1) is None and kv.max_key(2) == n - 1
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | {n} keys moved from value 1 to 2: stale entries are purged lazily and the answers stay right")


if __name__ == "__main__":
    run_tests()
