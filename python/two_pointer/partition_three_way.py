"""
This problem was asked by Amazon.

Given a pivot x, and a list lst, partition the list into three parts.

The first part contains all elements in lst that are less than x
The second part contains all elements in lst that are equal to x
The third part contains all elements in lst that are larger than x
Ordering within a part can be arbitrary.

For example, given x = 10 and lst = [9, 12, 3, 5, 14, 10, 10], one
partition may be [9, 3, 5, 10, 10, 12, 14]

(This is the same three-way partition as `sort_colors.py`, generalized
from the fixed values 0/1/2 to an arbitrary pivot.)
"""


def partition_around(lst, x):
    """
    Dutch national flag with three pointers: `lo` is the end of the
    "less than x" region, `hi` is the start of the "greater than x"
    region, and `i` scans the unclassified middle. A smaller element is
    swapped into the low region, a larger one into the high region (and
    NOT advanced past, since the swapped-in element is still
    unclassified), and an equal one is left in place.

    Mutates `lst` in place and returns it.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    lo, i, hi = 0, 0, len(lst) - 1
    while i <= hi:
        if lst[i] < x:
            lst[lo], lst[i] = lst[i], lst[lo]
            lo += 1
            i += 1
        elif lst[i] > x:
            lst[i], lst[hi] = lst[hi], lst[i]
            hi -= 1
        else:
            i += 1
    return lst


def _is_valid_partition(result, original, x):
    """Independent check: same multiset, and the three regions are in order."""
    if sorted(result) != sorted(original):
        return False
    stage = 0   # 0: expecting < x, 1: expecting == x, 2: expecting > x
    for value in result:
        kind = 0 if value < x else (1 if value == x else 2)
        if kind < stage:
            return False
        stage = kind
    return True


# --- Test Suite ---

def run_tests():
    test_cases = [
        (10, [9, 12, 3, 5, 14, 10, 10]),
        (5, []),
        (5, [5, 5, 5]),
        (5, [1, 2, 3]),                    # nothing equal or larger
        (5, [9, 8, 7]),                    # nothing smaller or equal
        (0, [3, -1, 0, 2, -5, 0, 1]),      # negatives and zero pivot
        (4, [4, 9, 1, 4, 9, 1, 4]),
        (7, [7]),
    ]

    for i, (x, lst) in enumerate(test_cases, 1):
        original = list(lst)
        target = lst
        result = partition_around(lst, x)
        ok = result is target and _is_valid_partition(result, original, x)
        status = "PASS" if ok else "FAIL"
        print(f"Test {i}: {status} | x={x}, lst={original} | Got: {result}")


if __name__ == "__main__":
    run_tests()
