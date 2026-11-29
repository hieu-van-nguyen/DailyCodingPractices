"""
This problem was asked by Triplebyte.

Implement a data structure which carries out the following operations
without resizing the underlying array:

add(value): Add a value to the set of values.
check(value): Check whether a value is in the set.
The check method may return occasional false positives (in other words,
incorrectly identifying an element as part of the set), but should always
correctly identify a true element.
"""

import hashlib
import math


class BloomFilter:
    """
    A Bloom filter: a fixed array of `num_bits` bits and `num_hashes` hash
    functions. add(value) sets the bit at each of the value's hash
    positions; check(value) answers True only if ALL of those bits are
    set. A value that was added always finds its own bits set, so there are
    never false negatives; a value that was not added may happen to find
    every one of its bits set by other values, which is the allowed
    occasional false positive. The array never grows, and the memory is
    the same however many values are added (the false-positive rate simply
    rises as it fills).

    The k positions come from ONE strong hash split into two numbers
    (double hashing: position_i = h1 + i * h2 mod m). blake2b is used
    instead of Python's hash() because hash() of strings is randomised per
    run, which would make behaviour differ between runs.

    Values are keyed by their type and repr, so 1, 1.0 and "1" are three
    different values. Anything with a stable repr (numbers, strings, tuples
    of them, ...) works.

    add / check: O(num_hashes) time, O(1) extra space.
    """

    def __init__(self, num_bits, num_hashes):
        if num_bits < 1 or num_hashes < 1:
            raise ValueError("num_bits and num_hashes must be at least 1")
        self.num_bits = num_bits
        self.num_hashes = num_hashes
        self._bits = bytearray((num_bits + 7) // 8)
        self.count = 0                              # number of add() calls

    @classmethod
    def for_capacity(cls, expected_items, false_positive_rate):
        """Sizes the filter with the standard formulas: m = -n ln p / (ln 2)^2 bits, k = (m / n) ln 2 hashes."""
        if expected_items < 1 or not 0 < false_positive_rate < 1:
            raise ValueError("need expected_items >= 1 and 0 < false_positive_rate < 1")
        bits = math.ceil(-expected_items * math.log(false_positive_rate) / (math.log(2) ** 2))
        hashes = max(1, round(bits / expected_items * math.log(2)))
        return cls(bits, hashes)

    def _positions(self, value):
        key = f"{type(value).__name__}:{value!r}".encode()
        digest = hashlib.blake2b(key, digest_size=16).digest()
        first = int.from_bytes(digest[:8], "big")
        step = int.from_bytes(digest[8:], "big") | 1                 # odd, so it never gets stuck on a short cycle
        return [(first + i * step) % self.num_bits for i in range(self.num_hashes)]

    def add(self, value):
        for position in self._positions(value):
            self._bits[position >> 3] |= 1 << (position & 7)
        self.count += 1

    def check(self, value):
        return all(self._bits[position >> 3] >> (position & 7) & 1 for position in self._positions(value))

    __contains__ = check

    def expected_false_positive_rate(self):
        """The theoretical chance that a value NOT in the set is reported present, given what was added so far."""
        return (1 - math.exp(-self.num_hashes * self.count / self.num_bits)) ** self.num_hashes

    def bits_set(self):
        return sum(bin(byte).count("1") for byte in self._bits)


# --- Test Suite ---

def run_tests():
    empty = BloomFilter(1024, 4)
    print(f"Test 1: {'PASS' if not any(empty.check(v) for v in range(1000)) and empty.bits_set() == 0 else 'FAIL'} | a new filter reports nothing as present")

    bloom = BloomFilter(256, 3)
    for word in ("apple", "banana", "cherry"):
        bloom.add(word)
    print(f"Test 2: {'PASS' if all(w in bloom for w in ('apple', 'banana', 'cherry')) else 'FAIL'} | values that were added are found")

    print(f"Test 3: {'PASS' if bloom.check('durian') is False else 'FAIL'} | a value that was not added is (here) correctly absent")

    bloom = BloomFilter(2048, 3)
    bloom.add(1)
    print(f"Test 4: {'PASS' if bloom.check(1) and bloom.check('1') is False and bloom.check(1.0) is False and bloom.check((1,)) is False else 'FAIL'} | 1, '1', 1.0 and (1,) are different values")

    import random
    rng = random.Random(118)
    bloom = BloomFilter(4096, 4)
    items = [f"user-{rng.getrandbits(40)}" for _ in range(5000)]
    for item in items:
        bloom.add(item)
    missed = [item for item in items if not bloom.check(item)]
    print(f"Test 5: {'PASS' if not missed else 'FAIL'} | no false negatives, even when the filter is badly overfilled (5000 values in 4096 bits) | Missed: {missed[:2]}")

    bloom = BloomFilter(64, 3)
    storage, size = bloom._bits, len(bloom._bits)
    for i in range(10_000):
        bloom.add(i)
    print(f"Test 6: {'PASS' if bloom._bits is storage and len(bloom._bits) == size == 8 else 'FAIL'} | the underlying array is never resized or replaced ({size} bytes before and after 10000 adds)")

    print(f"Test 7: {'PASS' if all(bloom.check(i) for i in range(2000, 3000)) and bloom.check('never added') else 'FAIL'} | a saturated filter says yes to everything: false positives are the price of the fixed size")

    bloom = BloomFilter.for_capacity(1000, 0.01)
    members = [f"member-{i}" for i in range(1000)]
    for member in members:
        bloom.add(member)
    strangers = 20_000
    false_positives = sum(bloom.check(f"stranger-{i}") for i in range(strangers))
    measured, predicted = false_positives / strangers, bloom.expected_false_positive_rate()
    ok = all(bloom.check(m) for m in members) and measured < 0.02 and abs(measured - predicted) < 0.01
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | sized for 1000 values at 1%: {bloom.num_bits} bits, {bloom.num_hashes} hashes; measured false-positive rate {measured:.4f} vs predicted {predicted:.4f}")

    first, second = BloomFilter(500, 3), BloomFilter(500, 3)
    for v in range(50):
        first.add(v)
        second.add(v)
    print(f"Test 9: {'PASS' if first._bits == second._bits else 'FAIL'} | the same adds give the same bits in every run (hashing is not randomised)")

    errors = []
    for args in ((0, 3), (10, 0)):
        try:
            BloomFilter(*args)
            errors.append(args)
        except ValueError:
            pass
    for args in ((0, 0.01), (10, 0), (10, 1)):
        try:
            BloomFilter.for_capacity(*args)
            errors.append(args)
        except ValueError:
            pass
    print(f"Test 10: {'PASS' if not errors else 'FAIL'} | invalid sizes raise ValueError | Accepted: {errors}")


if __name__ == "__main__":
    run_tests()
