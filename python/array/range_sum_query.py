"""
This problem was asked by Goldman Sachs.

Given a list of numbers L, implement a method sum(i, j) which returns
the sum from the sublist L[i:j] (including i, excluding j).

For example, given L = [1, 2, 3, 4, 5], sum(1, 3) should return
sum([2, 3]), which is 5.

You can assume that you can do some pre-processing. sum() should be
optimized over the pre-processing step.
"""


class RangeSum:
    """
    Pre-processing builds prefix sums: prefix[k] is the sum of the first
    k elements (prefix[0] = 0). Then sum(i, j) = prefix[j] - prefix[i],
    a constant-time lookup no matter how long the range is.

    Bounds follow Python slice semantics: indices are clamped to
    [0, len(L)] and an empty or reversed range sums to 0. The original
    list is not kept, so later changes to it don't affect results.

    Time Complexity: O(n) pre-processing, O(1) per sum()
    Space Complexity: O(n)
    """

    def __init__(self, L):
        self._prefix = [0]
        for value in L:
            self._prefix.append(self._prefix[-1] + value)

    def sum(self, i, j):
        n = len(self._prefix) - 1
        i = max(0, min(i, n))
        j = max(0, min(j, n))
        if i >= j:
            return 0
        return self._prefix[j] - self._prefix[i]


# --- Test Suite ---

def run_tests():
    L = [1, 2, 3, 4, 5]
    rs = RangeSum(L)

    cases = [
        (1, 3, 5, "prompt example sum([2, 3])"),
        (0, 5, 15, "full range"),
        (0, 0, 0, "empty range"),
        (2, 2, 0, "empty range in the middle"),
        (4, 5, 5, "last element"),
        (0, 1, 1, "first element"),
        (3, 1, 0, "reversed range"),
        (-2, 2, 3, "negative start clamps to 0, like a slice"),
        (3, 99, 9, "end beyond the list clamps to len(L)"),
    ]
    test_number = 0
    for i, j, expected, name in cases:
        test_number += 1
        result = rs.sum(i, j)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | sum({i}, {j}) {name} | Expected: {expected}, Got: {result}")

    test_number += 1
    empty = RangeSum([])
    print(f"Test {test_number}: {'PASS' if empty.sum(0, 0) == 0 and empty.sum(0, 5) == 0 else 'FAIL'} | empty list")

    test_number += 1
    neg = RangeSum([5, -3, 2, -8, 4])
    ok = neg.sum(0, 5) == 0 and neg.sum(1, 4) == -9 and neg.sum(3, 4) == -8
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | negative values")

    test_number += 1
    source = [1, 2, 3]
    snapshot_rs = RangeSum(source)
    source[0] = 100
    print(f"Test {test_number}: {'PASS' if snapshot_rs.sum(0, 3) == 6 else 'FAIL'} | later edits to the source list don't change results")


if __name__ == "__main__":
    run_tests()
