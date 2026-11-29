"""
This problem was asked by Microsoft.

Given an array of numbers and a number k, determine if there are three
entries in the array which add up to the specified number k.

For example, given [20, 303, 3, 4, 25] and k = 49, return true as 20 + 4 +
25 = 49
"""


def find_three_sum(numbers, k):
    """
    Sort a copy, fix the first entry, and look for the other two with the
    classic two-pointer sweep over the rest: if the pair is too small move
    the left pointer up, if too large move the right pointer down. That is
    O(n) per first entry, O(n^2) overall, rather than the O(n^3) of trying
    every triple. The three entries must be at three different POSITIONS
    (a value that occurs once cannot be used twice).

    Returns a triple (a, b, c) of values with a <= b <= c adding to k, or
    None. Works with negative numbers and floats too (floats compare
    exactly, so use integers or Fractions where exactness matters).

    Time Complexity: O(n^2)
    Space Complexity: O(n) for the sorted copy
    """
    ordered = sorted(numbers)
    n = len(ordered)
    for first in range(n - 2):
        if first and ordered[first] == ordered[first - 1]:
            continue
        low, high = first + 1, n - 1
        while low < high:
            total = ordered[first] + ordered[low] + ordered[high]
            if total == k:
                return ordered[first], ordered[low], ordered[high]
            if total < k:
                low += 1
            else:
                high -= 1
    return None


def has_three_sum(numbers, k):
    """The yes/no answer the prompt asks for."""
    return find_three_sum(numbers, k) is not None


def has_three_sum_brute_force(numbers, k):
    """Independent oracle: every choice of three positions."""
    from itertools import combinations
    return any(sum(trio) == k for trio in combinations(numbers, 3))


# --- Test Suite ---

def run_tests():
    result = find_three_sum([20, 303, 3, 4, 25], 49)
    print(f"Test 1: {'PASS' if result == (4, 20, 25) else 'FAIL'} | prompt example: 20 + 4 + 25 | Got: {result}")

    test_cases = [
        (([20, 303, 3, 4, 25], 50), False),
        (([], 0), False),
        (([1, 2], 3), False),
        (([1, 2, 3], 6), True),
        (([5], 15), False),                    # one entry cannot be used three times
        (([5, 5], 15), False),                 # nor can two entries be used three times
        (([5, 5, 5], 15), True),
        (([-5, 1, 4, 10], 0), True),
        (([-1, -2, -3], -6), True),
        (([0, 0, 0], 0), True),
        (([1, 1, 2], 5), False),
        (([1.5, 2.5, 3.0], 7.0), True),
    ]
    test_number = 1
    for (numbers, k), expected in test_cases:
        test_number += 1
        result = has_three_sum(numbers, k)
        print(f"Test {test_number}: {'PASS' if result is expected and result == has_three_sum_brute_force(numbers, k) else 'FAIL'} | numbers={numbers}, k={k} | Expected: {expected}, Got: {result}")

    test_number += 1
    original = [20, 303, 3, 4, 25]
    has_three_sum(original, 49)
    print(f"Test {test_number}: {'PASS' if original == [20, 303, 3, 4, 25] else 'FAIL'} | the input list is not reordered")

    import random
    test_number += 1
    rng = random.Random(146)
    bad, yes, no = [], 0, 0
    for _ in range(3000):
        numbers = [rng.randint(-10, 10) for _ in range(rng.randint(0, 9))]
        k = rng.randint(-20, 20)
        result = find_three_sum(numbers, k)
        expected = has_three_sum_brute_force(numbers, k)
        yes += expected
        no += not expected
        valid = result is None or (sum(result) == k and all(numbers.count(v) >= result.count(v) for v in set(result)))
        if (result is not None) != expected or not valid:
            bad.append((numbers, k))
    ok = not bad and yes > 300 and no > 300
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 3000 seeded random cases match the three-loop oracle, and a returned triple really is made of distinct positions ({yes} yes, {no} no) | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
