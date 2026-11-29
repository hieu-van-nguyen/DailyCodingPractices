"""
This problem was asked by Dropbox.

Create a data structure that performs all the following operations in O(1)
time:

plus: Add a key with value 1. If the key already exists, increment its value
by one.
minus: Decrement the value of a key. If the key's value is currently 1, remove
it.
get_max: Return a key with the highest value.
get_min: Return a key with the lowest value.
"""


class _Entry:
    __slots__ = ("key", "bucket", "prev", "next")

    def __init__(self, key):
        self.key = key
        self.bucket = None
        self.prev = self.next = None


class _Bucket:
    __slots__ = ("count", "head", "prev", "next")

    def __init__(self, count):
        self.count = count
        self.head = None                  # one entry of a circular list of the keys with this count
        self.prev = self.next = None


class AllOneCounter:
    """
    A dict from key to its entry, plus a doubly linked list of buckets kept
    in strictly increasing order of count. Each bucket owns a circular
    doubly linked list of the keys that currently have that count. The
    lowest bucket holds the minimum keys and the highest bucket the maximum
    ones, so get_min and get_max just read the end buckets.

    plus: the key moves from its bucket (count c) to the neighbouring bucket
    with count c + 1, which is created right after it if it does not exist.
    minus: symmetric, to c - 1 (a key at 1 is deleted). Empty buckets are
    unlinked immediately, so the list never contains one.
    Every step is a constant number of pointer changes: no sets or dicts are
    iterated, so the O(1) bound is genuine, not just amortised.

    A missing key reads as 0; minus on a missing key raises KeyError; get_max
    and get_min return None when the structure is empty.

    Time Complexity: O(1) per operation
    Space Complexity: O(k) for k distinct keys
    """

    def __init__(self):
        self._entries = {}
        self._low = _Bucket(0)            # sentinels; real counts start at 1
        self._high = _Bucket(0)
        self._low.next = self._high
        self._high.prev = self._low

    # --- linked-list plumbing ---

    @staticmethod
    def _insert_bucket_after(bucket, count):
        new = _Bucket(count)
        new.prev, new.next = bucket, bucket.next
        bucket.next.prev = new
        bucket.next = new
        return new

    @staticmethod
    def _attach(entry, bucket):
        entry.bucket = bucket
        if bucket.head is None:
            entry.prev = entry.next = entry
            bucket.head = entry
        else:
            tail = bucket.head.prev
            entry.next, entry.prev = bucket.head, tail
            tail.next = entry
            bucket.head.prev = entry

    @staticmethod
    def _detach(entry):
        bucket = entry.bucket
        if entry.next is entry:                        # the only key: the bucket disappears
            bucket.head = None
            bucket.prev.next = bucket.next
            bucket.next.prev = bucket.prev
        else:
            entry.prev.next = entry.next
            entry.next.prev = entry.prev
            if bucket.head is entry:
                bucket.head = entry.next
        entry.bucket = entry.prev = entry.next = None

    # --- public operations ---

    def plus(self, key):
        entry = self._entries.get(key)
        if entry is None:
            entry = self._entries[key] = _Entry(key)
            bucket = self._low.next
            if bucket.count != 1:                      # also true when that is the high sentinel (count 0)
                bucket = self._insert_bucket_after(self._low, 1)
            self._attach(entry, bucket)
            return
        old = entry.bucket
        target = old.next
        if target.count != old.count + 1:              # the high sentinel has count 0, so it never matches
            target = self._insert_bucket_after(old, old.count + 1)
        self._detach(entry)
        self._attach(entry, target)

    def minus(self, key):
        entry = self._entries.get(key)
        if entry is None:
            raise KeyError(key)
        old = entry.bucket
        if old.count == 1:
            self._detach(entry)
            del self._entries[key]
            return
        target = old.prev
        if target.count != old.count - 1:              # the low sentinel has count 0, never equal to count - 1 >= 1
            target = self._insert_bucket_after(old.prev, old.count - 1)
        self._detach(entry)
        self._attach(entry, target)

    def get_max(self):
        bucket = self._high.prev
        return None if bucket is self._low else bucket.head.key

    def get_min(self):
        bucket = self._low.next
        return None if bucket is self._high else bucket.head.key

    def count(self, key):
        entry = self._entries.get(key)
        return 0 if entry is None else entry.bucket.count

    def __len__(self):
        return len(self._entries)

    def check_invariants(self):
        """For tests: bucket counts strictly increase, no bucket is empty, every key sits in the right bucket."""
        seen, previous, bucket = 0, 0, self._low.next
        while bucket is not self._high:
            if bucket.count <= previous or bucket.head is None or bucket.next.prev is not bucket:
                return False
            entry = bucket.head
            while True:
                if entry.bucket is not bucket or self._entries.get(entry.key) is not entry:
                    return False
                seen += 1
                entry = entry.next
                if entry is bucket.head:
                    break
            previous, bucket = bucket.count, bucket.next
        return seen == len(self._entries)


# --- Test Suite ---

def run_tests():
    from collections import Counter
    import random

    counter = AllOneCounter()
    ok = counter.get_max() is None and counter.get_min() is None and len(counter) == 0
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | an empty structure has no max or min")

    counter.plus("a")
    ok = counter.get_max() == "a" and counter.get_min() == "a" and counter.count("a") == 1
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | one key: it is both the max and the min with value 1")

    for key in ("a", "a", "b"):
        counter.plus(key)                              # a=3, b=1
    ok = counter.get_max() == "a" and counter.get_min() == "b" and counter.count("a") == 3
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | a=3, b=1: max a, min b")

    counter.minus("a")
    counter.minus("a")                                 # a=1, b=1
    ok = counter.get_max() in ("a", "b") and counter.get_min() in ("a", "b") and counter.count("a") == 1
    print(f"Test 4: {'PASS' if ok else 'FAIL'} | both at 1: any key may be returned, and both are")

    counter.minus("a")                                 # a removed
    ok = counter.get_max() == "b" and counter.get_min() == "b" and counter.count("a") == 0 and len(counter) == 1
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | minus at value 1 removes the key (reads as 0 afterwards)")

    try:
        counter.minus("zzz")
        ok = False
    except KeyError:
        ok = True
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | minus on a missing key raises KeyError")

    counter.minus("b")
    ok = counter.get_max() is None and len(counter) == 0 and counter.check_invariants() and counter._low.next is counter._high
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | removing the last key leaves no buckets behind")

    test_number = 7
    for alphabet_size, steps in ((3, 4000), (12, 6000), (200, 6000)):
        test_number += 1
        rng = random.Random(162 + alphabet_size)
        counter, oracle, bad = AllOneCounter(), Counter(), None
        for step in range(steps):
            key = rng.randrange(alphabet_size)
            if oracle[key] > 0 and rng.random() < 0.45:
                counter.minus(key)
                oracle[key] -= 1
                if oracle[key] == 0:
                    del oracle[key]
            else:
                counter.plus(key)
                oracle[key] += 1
            high = max(oracle.values()) if oracle else None
            low = min(oracle.values()) if oracle else None
            got_high, got_low = counter.get_max(), counter.get_min()
            if (got_high is None) != (high is None) or (high is not None and (oracle[got_high] != high or oracle[got_low] != low)) \
                    or len(counter) != len(oracle) or (step % 25 == 0 and not counter.check_invariants()):
                bad = f"mismatch at step {step}"
                break
        same = bad is None and all(counter.count(k) == v for k, v in oracle.items())
        print(f"Test {test_number}: {'PASS' if same else 'FAIL'} | {steps} seeded random plus/minus on {alphabet_size} keys: max and min values match a Counter after every step, invariants hold | {bad or ''}")

    test_number += 1
    counter = AllOneCounter()
    n = 100_000
    for i in range(n):
        counter.plus(i)
    for _ in range(50):
        counter.plus("hot")
    for i in range(n):
        counter.minus(i)
    ok = counter.get_max() == "hot" and counter.get_min() == "hot" and len(counter) == 1 and counter.count("hot") == 50 and counter.check_invariants()
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 100000 keys added then removed (constant-time operations, no leftover buckets)")


if __name__ == "__main__":
    run_tests()
