"""
This problem was asked by Netflix.

Given an array of integers, determine whether it contains a Pythagorean
triplet.

Recall that a Pythogorean triplet (a, b, c) is defined by the equation a2+
b2= c2
"""


def find_pythagorean_triplet(numbers):
    """
    Pythagorean triplets are made of POSITIVE integers, so zeros and
    negative numbers are ignored (otherwise 0, 5, 5 or -3, 4, 5 would
    "qualify" through a degenerate or sign-flipped reading). Three elements
    at three different positions are needed; equal values at different
    positions are fine.

    Square the positive values and sort them. For each candidate c^2 from
    the largest down, look for two smaller squares adding up to it with the
    classic two-pointer sweep (move the low pointer up when the sum is too
    small, the high pointer down when it is too large). Squares are exact
    integers, so there is no rounding.

    Returns a triplet (a, b, c) of the original values with a <= b < c, or
    None if there is none.

    Time Complexity: O(n^2)
    Space Complexity: O(n)
    """
    squares = sorted((value * value, value) for value in numbers if value > 0)
    for c in range(len(squares) - 1, 1, -1):
        target = squares[c][0]
        low, high = 0, c - 1
        while low < high:
            total = squares[low][0] + squares[high][0]
            if total == target:
                a, b = sorted((squares[low][1], squares[high][1]))
                return (a, b, squares[c][1])
            if total < target:
                low += 1
            else:
                high -= 1
    return None


def has_pythagorean_triplet(numbers):
    """The yes/no answer the prompt asks for."""
    return find_pythagorean_triplet(numbers) is not None


def has_pythagorean_triplet_brute_force(numbers):
    """Independent oracle: test every choice of three positions."""
    from itertools import combinations
    for trio in combinations(numbers, 3):
        if all(v > 0 for v in trio):
            a, b, c = sorted(trio)
            if a * a + b * b == c * c:
                return True
    return False


# --- Test Suite ---

def run_tests():
    result = find_pythagorean_triplet([3, 1, 4, 6, 5])
    print(f"Test 1: {'PASS' if result == (3, 4, 5) else 'FAIL'} | 3, 4, 5 hidden in the array | Expected: (3, 4, 5), Got: {result}")

    result = find_pythagorean_triplet([10, 4, 6, 12, 5])
    print(f"Test 2: {'PASS' if result is None else 'FAIL'} | no triplet | Expected: None, Got: {result}")

    result = find_pythagorean_triplet([13, 5, 12, 100])
    print(f"Test 3: {'PASS' if result == (5, 12, 13) else 'FAIL'} | 5, 12, 13 | Got: {result}")

    print(f"Test 4: {'PASS' if find_pythagorean_triplet([]) is None and find_pythagorean_triplet([3, 4]) is None else 'FAIL'} | fewer than three numbers")
    print(f"Test 5: {'PASS' if not has_pythagorean_triplet([-3, -4, -5]) and not has_pythagorean_triplet([-3, 4, 5]) else 'FAIL'} | negative numbers are ignored (triplets are positive)")
    print(f"Test 6: {'PASS' if not has_pythagorean_triplet([0, 5, 5]) and not has_pythagorean_triplet([0, 0, 0]) else 'FAIL'} | zeros do not make degenerate triplets")
    print(f"Test 7: {'PASS' if not has_pythagorean_triplet([5, 5, 7]) and not has_pythagorean_triplet([1, 1, 1]) else 'FAIL'} | no triple from repeated values alone")

    result = find_pythagorean_triplet([6, 8, 10, 6, 8, 10])
    print(f"Test 8: {'PASS' if result == (6, 8, 10) else 'FAIL'} | duplicated values are fine | Got: {result}")

    result = find_pythagorean_triplet([20, 99, 101, 1000])
    print(f"Test 9: {'PASS' if result == (20, 99, 101) else 'FAIL'} | larger values (20, 99, 101) | Got: {result}")

    import random
    rng = random.Random(105)
    bad, with_triplet, without = [], 0, 0
    for _ in range(5000):
        numbers = [rng.randint(-2, 16) for _ in range(rng.randint(0, 10))]
        found = find_pythagorean_triplet(numbers)
        expected = has_pythagorean_triplet_brute_force(numbers)
        with_triplet += expected
        without += not expected
        valid = found is None or (found[0] ** 2 + found[1] ** 2 == found[2] ** 2 and min(found) > 0
                                  and all(numbers.count(v) >= found.count(v) for v in set(found)))
        if (found is not None) != expected or not valid:
            bad.append((numbers, found))
    ok = not bad and with_triplet > 100 and without > 100
    print(f"Test 10: {'PASS' if ok else 'FAIL'} | 5000 seeded random arrays match the three-loop oracle, and any triple returned really is one taken from the input ({with_triplet} with, {without} without) | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
