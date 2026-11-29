"""
This problem was asked by Two Sigma.

You are given an unsorted list of 999,000 unique integers, each from 1 and 1,000,000. 
Find the missing 1000 numbers. What is the computational and space complexity of your solution?
"""


def find_missing_bitmap(numbers, upper=1_000_000):
    """
    Mark which values are present in a bitmap, then report the unmarked ones.
      1. Allocate one bit per possible value 1..upper (a bytearray of
         ceil((upper + 1) / 8) bytes: 125 KB for a million).
      2. Set the bit of every number in the list.
      3. Scan the values 1..upper in order and collect those whose bit is clear.
    The result comes out already sorted. Input checks: every number must be
    an int in 1..upper and appear only once (the prompt promises unique
    values), otherwise ValueError.

    Complexity: one pass over the n inputs plus one pass over the range:
    Time Complexity: O(n + upper), here about 2 million steps
    Space Complexity: O(upper) bits, here 125 KB, plus the output of k missing numbers
    (O(1) extra beyond that bitmap; it does not grow with n)
    """
    bitmap = bytearray((upper >> 3) + 1)
    for value in numbers:
        if isinstance(value, bool) or not isinstance(value, int) or not 1 <= value <= upper:
            raise ValueError(f"{value!r} is not an integer from 1 to {upper}")
        byte, bit = value >> 3, 1 << (value & 7)
        if bitmap[byte] & bit:
            raise ValueError(f"{value} appears more than once")
        bitmap[byte] |= bit
    return [value for value in range(1, upper + 1) if not bitmap[value >> 3] & (1 << (value & 7))]


def find_missing_by_sorting(numbers, upper=1_000_000):
    """
    Alternative that needs no extra bitmap when the list may be sorted in
    place: sort, then walk the sorted list and the expected values 1..upper
    together and report the gaps.

    Time Complexity: O(n log n)
    Space Complexity: O(1) extra if sorted in place (this version sorts a copy: O(n))
    """
    if any(isinstance(v, bool) or not isinstance(v, int) for v in numbers):
        raise ValueError("every number must be an integer")
    ordered = sorted(numbers)
    missing, expected = [], 1
    for value in ordered:
        if value < 1 or value > upper:
            raise ValueError(f"{value!r} is not an integer from 1 to {upper}")
        if value < expected:
            raise ValueError(f"{value} appears more than once")
        missing.extend(range(expected, value))
        expected = value + 1
    missing.extend(range(expected, upper + 1))
    return missing


def find_missing_by_set_difference(numbers, upper=1_000_000):
    """Independent oracle: the set of all values minus the set of values present."""
    return sorted(set(range(1, upper + 1)) - set(numbers))


# --- Test Suite ---

def run_tests():
    import random

    rng = random.Random(190)
    everything = list(range(1, 1_000_001))
    missing = sorted(rng.sample(everything, 1000))
    present = list(set(everything) - set(missing))
    rng.shuffle(present)
    assert len(present) == 999_000

    result = find_missing_bitmap(present)
    print(f"Test 1: {'PASS' if result == missing and len(result) == 1000 else 'FAIL'} | the prompt's scale: 999000 unique numbers from 1..1000000, the 1000 missing ones found (bitmap, O(n + N) time, 125 KB) | Found {len(result)}")

    result = find_missing_by_sorting(present)
    print(f"Test 2: {'PASS' if result == missing else 'FAIL'} | the sorting method finds the same 1000 numbers (O(n log n))")

    print(f"Test 3: {'PASS' if find_missing_by_set_difference(present) == missing else 'FAIL'} | the set-difference oracle agrees")

    test_cases = [([], 5, [1, 2, 3, 4, 5]), ([1, 2, 3], 3, []), ([3, 1], 4, [2, 4]), ([5], 5, [1, 2, 3, 4]), ([1], 1, []), ([], 0, [])]
    test_number = 3
    for numbers, upper, expected in test_cases:
        test_number += 1
        results = (find_missing_bitmap(numbers, upper), find_missing_by_sorting(numbers, upper), find_missing_by_set_difference(numbers, upper))
        print(f"Test {test_number}: {'PASS' if all(r == expected for r in results) else 'FAIL'} | {numbers} within 1..{upper} | Expected: {expected}, Got: {results[0]}")

    test_number += 1
    outcomes = []
    for numbers in ([0, 1], [1, 6], [1, 1], [1.5], ["2"], [True]):
        for function in (find_missing_bitmap, find_missing_by_sorting):
            try:
                function(numbers, 5)
                outcomes.append((function.__name__, numbers))
            except (ValueError, TypeError):
                pass
    print(f"Test {test_number}: {'PASS' if not outcomes else 'FAIL'} | out-of-range, repeated and non-integer values are rejected | Accepted: {outcomes}")

    test_number += 1
    bad = []
    for _ in range(500):
        upper = rng.randint(1, 60)
        numbers = rng.sample(range(1, upper + 1), rng.randint(0, upper))
        expected = find_missing_by_set_difference(numbers, upper)
        if find_missing_bitmap(numbers, upper) != expected or find_missing_by_sorting(numbers, upper) != expected:
            bad.append((upper, numbers))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 500 seeded random small cases match the oracle | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
