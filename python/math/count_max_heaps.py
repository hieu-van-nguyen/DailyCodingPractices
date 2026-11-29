r"""
This problem was asked by Microsoft.

Write a program to determine how many distinct ways there are to create a
max heap from a list of N given integers.

For example, if N = 3, and our integers are [1, 2, 3], there are two ways,
shown below.

  3      3
 / \    / \
1   2  2   1
"""

from math import comb


def count_max_heaps(n):
    """
    A heap is a COMPLETE binary tree (all levels full except possibly the
    last, which fills from the left) in which every parent exceeds its
    children. Its shape is therefore fixed by n, and the number of ways to
    fill it with n distinct values depends only on n:
      - the largest value must be the root;
      - the other n - 1 values are split between the left subtree (which
        has L nodes, determined by the shape) and the right subtree (R =
        n - 1 - L nodes): choose WHICH L values go left in C(n - 1, L) ways;
      - each side is then a heap of its own: H(L) and H(R) ways.
    So H(n) = C(n - 1, L) * H(L) * H(R), with H(0) = H(1) = 1.
    L comes from the heap height h = floor(log2 n): the last level holds
    n - (2^h - 1) nodes, of which at most 2^(h-1) are in the left subtree.

    The N integers must be distinct for "distinct ways" to mean distinct
    trees; with repeated values the count would differ, so use
    count_max_heaps_for(values), which rejects duplicates. N = 0 has one
    (empty) heap. Results are exact big integers.

    Time Complexity: O(n) (two sub-heaps per level are computed once each,
    with memoisation over the O(log n) distinct sizes)
    Space Complexity: O(log n)
    """
    if n < 0:
        raise ValueError("n must not be negative")
    memo = {0: 1, 1: 1}

    def left_size(size):
        height = size.bit_length() - 1
        last_level = size - (2 ** height - 1)
        return 2 ** (height - 1) - 1 + min(last_level, 2 ** (height - 1))

    def heaps(size):
        if size not in memo:
            left = left_size(size)
            right = size - 1 - left
            memo[size] = comb(size - 1, left) * heaps(left) * heaps(right)
        return memo[size]

    return heaps(n)


def count_max_heaps_for(values):
    """The prompt's form: the number of distinct max heaps built from the given integers (which must be distinct)."""
    if len(set(values)) != len(values):
        raise ValueError("the integers must be distinct")
    return count_max_heaps(len(values))


def count_max_heaps_by_permutations(values):
    """
    Independent oracle: try every arrangement of the values in the array
    layout of a complete binary tree (children of index i at 2i+1 and 2i+2)
    and count those satisfying the max-heap property. Distinct arrangements
    are distinct trees.
    """
    from itertools import permutations
    n = len(values)
    return sum(
        all(arrangement[(i - 1) // 2] > arrangement[i] for i in range(1, n))
        for arrangement in permutations(values)
    )


# --- Test Suite ---

def run_tests():
    print(f"Test 1: {'PASS' if count_max_heaps_for([1, 2, 3]) == 2 else 'FAIL'} | prompt example [1, 2, 3]: two heaps")

    sequence = [count_max_heaps(n) for n in range(0, 13)]
    expected = [1, 1, 1, 2, 3, 8, 20, 80, 210, 896, 3360, 19200, 79200]      # N = 0..8 confirmed by the enumeration below
    print(f"Test 2: {'PASS' if sequence == expected else 'FAIL'} | the sequence 1, 1, 1, 2, 3, 8, 20, 80, 210, 896, ... | Got: {sequence}")

    bad = [n for n in range(0, 9) if count_max_heaps(n) != count_max_heaps_by_permutations(list(range(n)))]
    print(f"Test 3: {'PASS' if not bad else 'FAIL'} | N = 0..8 equals counting every valid arrangement of the array | Bad: {bad}")

    print(f"Test 4: {'PASS' if count_max_heaps_for([7, -3, 100, 5]) == 3 else 'FAIL'} | the count depends only on how many (distinct) values there are")

    errors = []
    for action in (lambda: count_max_heaps_for([1, 2, 2]), lambda: count_max_heaps(-1)):
        try:
            action()
            errors.append("accepted")
        except ValueError:
            pass
    print(f"Test 5: {'PASS' if not errors else 'FAIL'} | duplicate values and negative N raise ValueError")

    value = count_max_heaps(1000)
    print(f"Test 6: {'PASS' if value > 10 ** 1000 else 'FAIL'} | N = 1000 is an exact {len(str(value))}-digit integer")


if __name__ == "__main__":
    run_tests()
