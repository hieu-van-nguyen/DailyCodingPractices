"""
This problem was asked by Uber.

One way to unlock an Android phone is through a pattern of swipes across
a 1-9 keypad.

For a pattern to be valid, it must satisfy the following:

All of its keys must be distinct.
It must not connect two keys by jumping over a third key, unless that key
has already been used.
For example, 4 - 2 - 1 - 7 is a valid pattern, whereas 2 - 1 - 7 is not.

Find the total number of valid unlock patterns of length N, where
1 <= N <= 9
"""

# The keypad is
#     1 2 3
#     4 5 6
#     7 8 9
# SKIP[a][b] is the key lying exactly between a and b, if any.
SKIP = {}
for a, b, middle in [(1, 3, 2), (4, 6, 5), (7, 9, 8), (1, 7, 4), (2, 8, 5), (3, 9, 6),
                     (1, 9, 5), (3, 7, 5)]:
    SKIP[(a, b)] = SKIP[(b, a)] = middle


def count_patterns(n):
    """
    Depth-first search over the keys. From the current key, move to any
    unused key; if the straight line to it passes over another key (the
    SKIP table), that key must already have been used. The keypad's
    symmetry is exploited: every corner (1, 3, 7, 9) has the same count,
    every edge key (2, 4, 6, 8) has the same count, so only keys 1, 2 and
    5 are searched and the results weighted by 4, 4 and 1.

    Raises ValueError unless 1 <= n <= 9.

    Time Complexity: O(9!) at worst, a few hundred thousand nodes
    Space Complexity: O(n) recursion
    """
    if not 1 <= n <= 9:
        raise ValueError("n must be between 1 and 9")

    def extend(key, length, used):
        if length == n:
            return 1
        total = 0
        for nxt in range(1, 10):
            if used >> nxt & 1:
                continue
            middle = SKIP.get((key, nxt))
            if middle is not None and not used >> middle & 1:
                continue
            total += extend(nxt, length + 1, used | 1 << nxt)
        return total

    return (4 * extend(1, 1, 1 << 1)
            + 4 * extend(2, 1, 1 << 2)
            + extend(5, 1, 1 << 5))


def count_patterns_by_geometry(n):
    """
    Independent oracle: the same count with no lookup table. A move from
    key a to key b passes over a third key exactly when the keys' grid
    coordinates have even differences in both directions (and a != b),
    and the key jumped over is the midpoint of the two.
    """
    def position(key):
        return divmod(key - 1, 3)

    def jumped_key(a, b):
        (r1, c1), (r2, c2) = position(a), position(b)
        if (r1 + r2) % 2 == 0 and (c1 + c2) % 2 == 0:
            return (r1 + r2) // 2 * 3 + (c1 + c2) // 2 + 1
        return None

    def extend(path):
        if len(path) == n:
            return 1
        total = 0
        for nxt in range(1, 10):
            if nxt in path:
                continue
            middle = jumped_key(path[-1], nxt)
            if middle is not None and middle not in path:
                continue
            total += extend(path + [nxt])
        return total

    return sum(extend([start]) for start in range(1, 10))


# --- Test Suite ---

def run_tests():
    expected = {1: 9, 2: 56, 3: 320, 4: 1624, 5: 7152, 6: 26016, 7: 72912, 8: 140704, 9: 140704}

    test_number = 0
    oracle_ok = True
    for n, count in expected.items():
        test_number += 1
        oracle = count_patterns_by_geometry(n)
        oracle_ok &= oracle == count
        result = count_patterns(n)
        print(f"Test {test_number}: {'PASS' if result == count == oracle else 'FAIL'} | length {n} | Expected: {count}, Got: {result}, geometry oracle: {oracle}")

    test_number += 1
    total = sum(count_patterns(n) for n in range(1, 10))
    print(f"Test {test_number}: {'PASS' if total == 389497 else 'FAIL'} | all lengths together | Expected: 389497, Got: {total}")

    test_number += 1
    # The prompt's two examples, checked move by move with the table.
    def valid(path):
        used = set()
        for prev, key in zip([None] + path, path):
            middle = SKIP.get((prev, key))
            if key in used or (middle is not None and middle not in used):
                return False
            used.add(key)
        return True
    ok = valid([4, 2, 1, 7]) and not valid([2, 1, 7])
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | the prompt's 4-2-1-7 is valid and 2-1-7 is not")

    for bad in (0, 10):
        test_number += 1
        try:
            count_patterns(bad)
            print(f"Test {test_number}: FAIL | n={bad} | Expected: ValueError")
        except ValueError:
            print(f"Test {test_number}: PASS | n={bad} raises ValueError")


if __name__ == "__main__":
    run_tests()
