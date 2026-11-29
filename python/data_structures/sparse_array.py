"""
This problem was asked by Facebook.

You have a large array with most of the elements as zero.

Use a more space-efficient data structure, SparseArray, that implements
the same interface:

- init(arr, size): initialize with the original large array and size.
- set(i, val): updates index at i with val.
- get(i): gets the value at index i
"""


class SparseArray:
    """
    Stores only the non-zero entries in a dict {index: value}; every
    other index is implicitly 0. Setting a position to 0 removes its
    entry, so memory stays proportional to the number of non-zeros.

    Indices outside [0, size) raise IndexError, like a real array.

    Time Complexity: O(1) average for get/set; O(size) for init (one scan)
    Space Complexity: O(k), where k is the number of non-zero elements
    """

    def __init__(self, arr, size):
        if size < 0:
            raise ValueError("size must be non-negative")
        self.size = size
        self._values = {}
        for i, value in enumerate(arr[:size]):
            if value != 0:
                self._values[i] = value

    def _check(self, i):
        if not 0 <= i < self.size:
            raise IndexError(f"index {i} out of range for size {self.size}")

    def set(self, i, val):
        self._check(i)
        if val == 0:
            self._values.pop(i, None)
        else:
            self._values[i] = val

    def get(self, i):
        self._check(i)
        return self._values.get(i, 0)


# --- Test Suite ---

def run_tests():
    arr = [0] * 1000
    arr[3], arr[500], arr[999] = 7, -2, 9
    sparse = SparseArray(arr, 1000)

    print(f"Test 1: {'PASS' if sparse.get(3) == 7 and sparse.get(500) == -2 and sparse.get(999) == 9 else 'FAIL'} | non-zero values read back")
    print(f"Test 2: {'PASS' if sparse.get(0) == 0 and sparse.get(998) == 0 else 'FAIL'} | untouched indices are 0")
    print(f"Test 3: {'PASS' if len(sparse._values) == 3 else 'FAIL'} | only 3 entries stored for 1000 slots | Got: {len(sparse._values)}")

    sparse.set(10, 5)
    print(f"Test 4: {'PASS' if sparse.get(10) == 5 and len(sparse._values) == 4 else 'FAIL'} | set a new non-zero value")

    sparse.set(3, 0)
    ok = sparse.get(3) == 0 and len(sparse._values) == 3
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | setting 0 frees the entry")

    sparse.set(500, 11)
    print(f"Test 6: {'PASS' if sparse.get(500) == 11 else 'FAIL'} | overwrite existing value")

    for name, call in (("get(1000)", lambda: sparse.get(1000)), ("set(-1, 1)", lambda: sparse.set(-1, 1))):
        try:
            call()
            print(f"Test 7: FAIL | {name} | Expected: IndexError, Got: no exception")
        except IndexError:
            print(f"Test 7: PASS | {name} raises IndexError")

    shorter = SparseArray([1, 0, 2, 3], 2)
    print(f"Test 8: {'PASS' if shorter.size == 2 and shorter.get(0) == 1 and shorter.get(1) == 0 else 'FAIL'} | size smaller than arr truncates")


if __name__ == "__main__":
    run_tests()
