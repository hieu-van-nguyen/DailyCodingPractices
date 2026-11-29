"""
This problem was asked by Google.

A regular number in mathematics is defined as one which evenly divides some
power of 60. Equivalently, we can say that a regular number is one whose
only prime divisors are 2, 3, and 5.

These numbers have had many applications, from helping ancient Babylonians
keep time to tuning instruments according to the diatonic scale.

Given an integer N, write a program that returns, in order, the first N
regular numbers
"""


def first_regular_numbers(n):
    """
    Builds the numbers in order with three pointers instead of testing
    every integer. Every regular number after 1 is a smaller regular
    number times 2, 3 or 5, so keep, for each factor, a pointer to the
    smallest regular number whose multiple by that factor has not been
    used yet. The next regular number is the smallest of the three
    candidates; every pointer that produced it advances (so a value like 6
    = 2 * 3 = 3 * 2 is appended only once).

    1 counts (it divides 60^0 and has no prime divisors). N <= 0 gives [].

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    if n <= 0:
        return []
    regular = [1]
    i2 = i3 = i5 = 0
    while len(regular) < n:
        next2, next3, next5 = regular[i2] * 2, regular[i3] * 3, regular[i5] * 5
        smallest = min(next2, next3, next5)
        regular.append(smallest)
        if smallest == next2:
            i2 += 1
        if smallest == next3:
            i3 += 1
        if smallest == next5:
            i5 += 1
    return regular


def first_regular_numbers_by_trial(n):
    """Independent oracle: test each integer in turn by stripping factors of 2, 3 and 5."""
    found, candidate = [], 1
    while len(found) < n:
        rest = candidate
        for prime in (2, 3, 5):
            while rest % prime == 0:
                rest //= prime
        if rest == 1:
            found.append(candidate)
        candidate += 1
    return found


def divides_a_power_of_60(number, max_power=64):
    """Second independent check, straight from the prompt's first definition."""
    power = 1
    for _ in range(max_power):
        if power % number == 0:
            return True
        power *= 60
    return False


# --- Test Suite ---

def run_tests():
    expected = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 27, 30, 32, 36, 40, 45, 48, 50, 54, 60]
    result = first_regular_numbers(26)
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | the first 26 regular numbers, up to 60 | Got: {result}")

    print(f"Test 2: {'PASS' if first_regular_numbers(0) == [] and first_regular_numbers(-5) == [] else 'FAIL'} | N <= 0 gives an empty list")
    print(f"Test 3: {'PASS' if first_regular_numbers(1) == [1] else 'FAIL'} | N = 1")

    result = first_regular_numbers(10)
    print(f"Test 4: {'PASS' if result == [1, 2, 3, 4, 5, 6, 8, 9, 10, 12] else 'FAIL'} | the first 10 (7 and 11 are skipped) | Got: {result}")

    result = first_regular_numbers(1000)
    print(f"Test 5: {'PASS' if result == first_regular_numbers_by_trial(1000) else 'FAIL'} | the first 1000 match trial division")

    ok = all(a < b for a, b in zip(result, result[1:])) and len(set(result)) == len(result)
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | strictly increasing, no duplicates")

    ok = all(divides_a_power_of_60(number) for number in first_regular_numbers(200))
    print(f"Test 7: {'PASS' if ok else 'FAIL'} | each of the first 200 divides some power of 60 (the prompt's own definition)")

    below_100 = set(first_regular_numbers(40)) & set(range(1, 101))
    expected_below_100 = {number for number in range(1, 101) if divides_a_power_of_60(number)}
    print(f"Test 8: {'PASS' if below_100 == expected_below_100 else 'FAIL'} | the numbers up to 100 that divide a power of 60 are exactly the regular ones, none missed | Got: {sorted(below_100)}")

    result = first_regular_numbers(5000)
    print(f"Test 9: {'PASS' if len(result) == 5000 and result[:50] == first_regular_numbers_by_trial(50) and result == sorted(set(result)) else 'FAIL'} | 5000 numbers are generated in order")

    bad = [n for n in range(0, 80) if first_regular_numbers(n) != first_regular_numbers_by_trial(n)]
    print(f"Test 10: {'PASS' if not bad else 'FAIL'} | every N from 0 to 79 matches trial division | Bad: {bad[:3]}")


if __name__ == "__main__":
    run_tests()
