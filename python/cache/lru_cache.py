"""
This problem was asked by Google.

Implement an LRU (Least Recently Used) cache. It should be able to be
initialized with a cache size n, and contain the following methods:

set(key, value): sets key to value. If there are already n items in the
cache and we are adding a new item, then it should also remove the least
recently used item.
get(key): gets the value at key. If no such key exists, return null.
Each operation should run in O(1) time.
"""

from collections import OrderedDict


class LRUCache:
    """
    Backed by an OrderedDict, which maintains insertion order and
    supports O(1) move-to-end and O(1) pop-from-front -- exactly what's
    needed to track recency without a manual doubly linked list.

    get(key): O(1) -- move the accessed key to the "most recent" end.
    set(key, value): O(1) -- update/insert, then evict the front (least
    recently used) entry if the cache is over capacity.
    """

    def __init__(self, n):
        self.capacity = n
        self.cache = OrderedDict()

    def get(self, key):
        if key not in self.cache:
            return None
        self.cache.move_to_end(key)
        return self.cache[key]

    def set(self, key, value):
        if key in self.cache:
            self.cache.move_to_end(key)
        self.cache[key] = value
        if len(self.cache) > self.capacity:
            self.cache.popitem(last=False)


# --- Test Suite ---

def run_tests():
    cache = LRUCache(2)
    cache.set(1, 'a')
    cache.set(2, 'b')
    result1 = cache.get(1)
    print(f"Test 1: {'PASS' if result1 == 'a' else 'FAIL'} | get(1) | Expected: a, Got: {result1}")

    # Test 1's get(1) above already made 2 the LRU; inserting 3 should
    # evict 2, not 1.
    cache.set(3, 'c')
    result = cache.get(2)
    print(f"Test 2: {'PASS' if result is None else 'FAIL'} | get(2) after eviction | Expected: None, Got: {result}")

    result = cache.get(1)
    print(f"Test 3: {'PASS' if result == 'a' else 'FAIL'} | get(1) survives | Expected: a, Got: {result}")

    result = cache.get(3)
    print(f"Test 4: {'PASS' if result == 'c' else 'FAIL'} | get(3) | Expected: c, Got: {result}")

    # Missing key.
    result = cache.get(99)
    print(f"Test 5: {'PASS' if result is None else 'FAIL'} | get(missing) | Expected: None, Got: {result}")

    # Overwriting an existing key updates its value and refreshes recency.
    cache2 = LRUCache(2)
    cache2.set('x', 1)
    cache2.set('y', 2)
    cache2.set('x', 100)   # 'x' now most recent
    cache2.set('z', 3)     # evicts 'y', not 'x'
    print(f"Test 6: {'PASS' if cache2.get('y') is None and cache2.get('x') == 100 and cache2.get('z') == 3 else 'FAIL'} | Overwrite refreshes recency")


if __name__ == "__main__":
    run_tests()
