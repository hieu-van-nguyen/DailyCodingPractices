"""
This problem was asked by Google.

Implement an LFU (Least Frequently Used) cache. It should be able to be
initialized with a cache size n, and contain the following methods:

set(key, value): sets key to value. If there are already n items in the
cache and we are adding a new item, then it should also remove the least
frequently used item. If there is a tie, then the least recently used
key should be removed.
get(key): gets the value at key. If no such key exists, return null.
Each operation should run in O(1) time.
"""

from collections import defaultdict, OrderedDict


class LFUCache:
    """
    Three structures work together to keep every operation O(1):

    - `values`: key -> value
    - `freq`: key -> its current use count
    - `buckets`: freq -> OrderedDict of keys currently at that frequency,
      in least-to-most-recently-used order (insertion order doubles as
      recency order within a bucket, giving the LRU tie-break for free)
    - `min_freq`: the smallest frequency that currently has any keys,
      so eviction never has to scan for the minimum

    Bumping a key's frequency means: pop it from buckets[old_freq] (and
    if that empties the bucket that happened to be min_freq, advance
    min_freq by 1), then insert it at the end of buckets[old_freq + 1].
    Eviction just pops the front (oldest) entry of buckets[min_freq].

    Time Complexity: O(1) for both get and set
    Space Complexity: O(n)
    """

    def __init__(self, n):
        self.capacity = n
        self.values = {}
        self.freq = {}
        self.buckets = defaultdict(OrderedDict)
        self.min_freq = 0

    def _bump(self, key):
        old_freq = self.freq[key]
        del self.buckets[old_freq][key]
        if not self.buckets[old_freq] and self.min_freq == old_freq:
            self.min_freq += 1

        new_freq = old_freq + 1
        self.freq[key] = new_freq
        self.buckets[new_freq][key] = True

    def get(self, key):
        if key not in self.values:
            return None
        self._bump(key)
        return self.values[key]

    def set(self, key, value):
        if self.capacity <= 0:
            return

        if key in self.values:
            self.values[key] = value
            self._bump(key)
            return

        if len(self.values) >= self.capacity:
            evict_key, _ = self.buckets[self.min_freq].popitem(last=False)
            del self.values[evict_key]
            del self.freq[evict_key]

        self.values[key] = value
        self.freq[key] = 1
        self.buckets[1][key] = True
        self.min_freq = 1


# --- Test Suite ---

def run_tests():
    cache = LFUCache(2)
    cache.set(1, 'a')
    cache.set(2, 'b')
    result1 = cache.get(1)   # freq(1) -> 2
    print(f"Test 1: {'PASS' if result1 == 'a' else 'FAIL'} | get(1) | Expected: a, Got: {result1}")

    # 1 has freq 2, 2 has freq 1 -> 2 is LFU and should be evicted.
    cache.set(3, 'c')
    result2 = cache.get(2)
    print(f"Test 2: {'PASS' if result2 is None else 'FAIL'} | get(2) after LFU eviction | Expected: None, Got: {result2}")

    result3 = cache.get(1)
    result4 = cache.get(3)
    print(f"Test 3: {'PASS' if result3 == 'a' else 'FAIL'} | get(1) survives | Expected: a, Got: {result3}")
    print(f"Test 4: {'PASS' if result4 == 'c' else 'FAIL'} | get(3) survives | Expected: c, Got: {result4}")

    # Explicit frequency-tie test: a, b both at freq 1; get(a) bumps a to
    # freq 2, leaving b as sole freq-1 (and thus LRU-among-ties) entry.
    tie_cache = LFUCache(2)
    tie_cache.set('a', 1)
    tie_cache.set('b', 2)
    tie_cache.get('a')          # freq(a)=2, freq(b)=1
    tie_cache.set('d', 4)       # evicts 'b' (freq tie would favor neither,
                                # but b is the only freq-1 entry here)
    evicted_b = tie_cache.get('b') is None
    kept_a = tie_cache.get('a') == 1
    kept_d = tie_cache.get('d') == 4
    print(f"Test 5: {'PASS' if evicted_b and kept_a and kept_d else 'FAIL'} | Frequency-based eviction | b evicted, a and d retained")

    # Frequency-based eviction with a single min-freq bucket: a and b
    # both land at freq 2 while bucket[1] is empty, so eviction falls to
    # whichever key is in that min-freq bucket -- this does NOT yet
    # distinguish LRU-within-a-tie from plain insertion order, since
    # there's nothing else in bucket[2] to disambiguate against.
    tie2 = LFUCache(2)
    tie2.set('a', 1)
    tie2.set('b', 2)
    tie2.get('a')       # a: freq 2
    tie2.get('b')       # b: freq 2 -- bucket[2] order is [a, b]
    tie2.set('c', 3)    # cap full -> evict from min_freq=2 -> a (front of bucket[2])
    evicted_a = tie2.get('a') is None
    kept_b2 = tie2.get('b') == 2
    kept_c = tie2.get('c') == 3
    print(f"Test 6: {'PASS' if evicted_a and kept_b2 and kept_c else 'FAIL'} | Frequency-based eviction with a single min-freq bucket | a evicted, b and c retained")

    # Real LRU-within-a-tie discriminator: three keys all reach the SAME
    # frequency (so bucket[2] holds all three, in touch order a,b,x),
    # then the first one is re-touched -- re-ordering recency away from
    # insertion order. The next eviction must follow the new recency
    # order (b, the now-oldest-touched of the tie), not original
    # insertion order (which would have evicted a).
    tie3 = LFUCache(3)
    tie3.set('a', 1)
    tie3.set('b', 2)
    tie3.set('x', 3)
    tie3.get('a')
    tie3.get('b')
    tie3.get('x')       # all three now at freq 2, bucket[2] order: a, b, x
    tie3.get('a')       # a -> freq 3; bucket[2] order is now: b, x
    tie3.set('d', 4)    # cap full -> evict from min_freq=2 -> b (LRU of the tie)
    evicted_b = tie3.get('b') is None
    kept_x = tie3.get('x') == 3
    kept_a3 = tie3.get('a') == 1
    kept_d = tie3.get('d') == 4
    print(f"Test 7: {'PASS' if evicted_b and kept_x and kept_a3 and kept_d else 'FAIL'} | LRU tie-break within equal frequency | b evicted (re-touched a survives), x and d retained")

    # Missing key.
    missing = cache.get(99)
    print(f"Test 8: {'PASS' if missing is None else 'FAIL'} | get(missing) | Expected: None, Got: {missing}")


if __name__ == "__main__":
    run_tests()
