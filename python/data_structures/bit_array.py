"""
This problem was asked by Amazon.

Implement a bit array.

A bit array is a space efficient array that holds a value of 1 or 0 at
each index.

init(size): initialize the array with size
set(i, val): updates index at i with val where val is either 1 or 0.
get(i): gets the value at index i
"""


class BitArray:
    """
    Packs 8 bits per byte into a bytearray, so `size` bits take
    ceil(size / 8) bytes instead of one Python object per bit. Bit i
    lives in byte i // 8 at position i % 8.

    All bits start at 0. Out-of-range indices raise IndexError and values
    other than 0 or 1 raise ValueError.

    Time Complexity: O(1) per get/set
    Space Complexity: O(size / 8)
    """

    def __init__(self, size):
        if size < 0:
            raise ValueError("size must be non-negative")
        self.size = size
        self._bytes = bytearray((size + 7) // 8)

    def _check(self, i):
        if not 0 <= i < self.size:
            raise IndexError(f"index {i} out of range for size {self.size}")

    def set(self, i, val):
        self._check(i)
        if val not in (0, 1):
            raise ValueError("val must be 0 or 1")
        if val:
            self._bytes[i // 8] |= 1 << (i % 8)
        else:
            self._bytes[i // 8] &= ~(1 << (i % 8)) & 0xFF

    def get(self, i):
        self._check(i)
        return (self._bytes[i // 8] >> (i % 8)) & 1


# --- Test Suite ---

def run_tests():
    bits = BitArray(20)
    print(f"Test 1: {'PASS' if all(bits.get(i) == 0 for i in range(20)) else 'FAIL'} | all bits start at 0")

    for i in (0, 7, 8, 19):
        bits.set(i, 1)
    expected = [1 if i in (0, 7, 8, 19) else 0 for i in range(20)]
    result = [bits.get(i) for i in range(20)]
    print(f"Test 2: {'PASS' if result == expected else 'FAIL'} | bits at byte boundaries (0, 7, 8, 19) | Got: {result}")

    bits.set(7, 0)
    ok = bits.get(7) == 0 and bits.get(0) == 1 and bits.get(8) == 1
    print(f"Test 3: {'PASS' if ok else 'FAIL'} | clearing one bit leaves its neighbours alone")

    bits.set(8, 1)
    bits.set(8, 1)
    print(f"Test 4: {'PASS' if bits.get(8) == 1 else 'FAIL'} | setting an already-set bit is idempotent")

    bits.set(3, 0)
    print(f"Test 5: {'PASS' if bits.get(3) == 0 else 'FAIL'} | clearing an already-clear bit is idempotent")

    print(f"Test 6: {'PASS' if len(bits._bytes) == 3 else 'FAIL'} | 20 bits use 3 bytes | Got: {len(bits._bytes)}")

    errors = (
        ("get(20)", IndexError, lambda: bits.get(20)),
        ("set(-1, 1)", IndexError, lambda: bits.set(-1, 1)),
        ("set(0, 2)", ValueError, lambda: bits.set(0, 2)),
    )
    for name, exception, call in errors:
        try:
            call()
            print(f"Test 7: FAIL | {name} | Expected: {exception.__name__}, Got: no exception")
        except exception:
            print(f"Test 7: PASS | {name} raises {exception.__name__}")

    empty = BitArray(0)
    print(f"Test 8: {'PASS' if empty.size == 0 and len(empty._bytes) == 0 else 'FAIL'} | size 0")


if __name__ == "__main__":
    run_tests()
