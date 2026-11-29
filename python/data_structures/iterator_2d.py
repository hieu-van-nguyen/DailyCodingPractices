"""
This problem was asked by Uber.

Implement a 2D iterator class. It will be initialized with an array of
arrays, and should implement the following methods:

next(): returns the next element in the array of arrays. If there are no
more elements, raise an exception.
has_next(): returns whether or not the iterator still has elements left.
For example, given the input [[1, 2], [3], [], [4, 5, 6]], calling
next() repeatedly should output 1, 2, 3, 4, 5, 6.

Do not use flatten or otherwise clone the arrays. Some of the arrays can
be empty
"""


class Iterator2D:
    """
    Holds a reference to the original array of arrays plus two cursors:
    which row we're in and which column inside it. Nothing is copied or
    flattened -- elements are read straight from the caller's lists when
    asked for -- so changes the caller makes before the cursor reaches a
    row are visible.

    `_advance` moves the cursors forward past any exhausted or empty rows,
    leaving them on a real element (or past the last row). has_next() and
    next() both call it, so empty rows anywhere (leading, trailing,
    consecutive) are skipped.

    next() raises StopIteration when nothing is left.

    Time Complexity: O(1) amortized per call (each empty row is skipped
    once over the iterator's lifetime)
    Space Complexity: O(1)
    """

    def __init__(self, arrays):
        self._arrays = arrays
        self._row = 0
        self._col = 0

    def _advance(self):
        while self._row < len(self._arrays) and self._col >= len(self._arrays[self._row]):
            self._row += 1
            self._col = 0

    def has_next(self):
        self._advance()
        return self._row < len(self._arrays)

    def next(self):
        if not self.has_next():
            raise StopIteration("no more elements")
        value = self._arrays[self._row][self._col]
        self._col += 1
        return value


def drain(iterator):
    values = []
    while iterator.has_next():
        values.append(iterator.next())
    return values


# --- Test Suite ---

def run_tests():
    result = drain(Iterator2D([[1, 2], [3], [], [4, 5, 6]]))
    print(f"Test 1: {'PASS' if result == [1, 2, 3, 4, 5, 6] else 'FAIL'} | prompt example | Expected: [1, 2, 3, 4, 5, 6], Got: {result}")

    # Leading, trailing and consecutive empty rows.
    result = drain(Iterator2D([[], [1], [], [], [2], []]))
    print(f"Test 2: {'PASS' if result == [1, 2] else 'FAIL'} | leading/trailing/consecutive empty rows | Expected: [1, 2], Got: {result}")

    print(f"Test 3: {'PASS' if drain(Iterator2D([])) == [] else 'FAIL'} | no rows at all")
    print(f"Test 4: {'PASS' if drain(Iterator2D([[], [], []])) == [] else 'FAIL'} | only empty rows")

    # Interleaving has_next/next, and calling has_next repeatedly, must not skip elements.
    it = Iterator2D([[1], [], [2, 3]])
    seen = [it.has_next(), it.has_next(), it.next(), it.has_next(), it.next(), it.next(), it.has_next()]
    print(f"Test 5: {'PASS' if seen == [True, True, 1, True, 2, 3, False] else 'FAIL'} | repeated has_next is idempotent | Got: {seen}")

    it = Iterator2D([[7]])
    it.next()
    try:
        it.next()
        print("Test 6: FAIL | next() when exhausted | Expected: StopIteration, Got: no exception")
    except StopIteration:
        print("Test 6: PASS | next() when exhausted raises StopIteration")

    # Not flattened / cloned: rows appended to *after* construction, but
    # before the cursor gets there, still show up. A flattening
    # implementation would have snapshotted the data in __init__.
    arrays = [[1], [2]]
    it = Iterator2D(arrays)
    arrays[1].append(3)
    arrays.append([4])
    result = drain(it)
    print(f"Test 7: {'PASS' if result == [1, 2, 3, 4] else 'FAIL'} | reads the caller's lists lazily (no flatten/clone) | Expected: [1, 2, 3, 4], Got: {result}")

    # Falsy elements are real elements.
    result = drain(Iterator2D([[0, None], [False, '']]))
    print(f"Test 8: {'PASS' if result == [0, None, False, ''] else 'FAIL'} | falsy values are returned | Got: {result}")


if __name__ == "__main__":
    run_tests()
