"""
This problem was asked by Zillow.

Let's define a "sevenish" number to be one which is either a power of 7,
or the sum of unique powers of 7. The first few sevenish numbers are 1, 7,
8, 49, and so on. Create an algorithm to find the nth sevenish number
"""


def nth_sevenish(n):
    """
    Sevenish numbers are exactly the numbers whose base-7 digits are all 0
    or 1, and they are ordered like binary numbers: choosing which powers
    of 7 to include is choosing a subset, and subsets of {7^0, 7^1, ...}
    sorted by sum are in the same order as the binary numbers that mark
    them. So the nth sevenish number is the binary representation of n
    reread in base 7: n = 3 is 11 in binary, which gives 7 + 1 = 8; n = 4 is
    100 and gives 49.

    Counting starts at 1 (the first sevenish number is 1 = 7^0). Raises
    ValueError for n < 1.

    Time Complexity: O(log n)
    Space Complexity: O(1)
    """
    if n < 1:
        raise ValueError("n must be at least 1")

    result, power = 0, 1
    while n:
        if n & 1:
            result += power
        power *= 7
        n >>= 1
    return result


def sevenish_numbers_brute_force(count):
    """Independent oracle: scan the integers and keep those whose base-7 digits are all 0 or 1."""
    found, candidate = [], 0
    while len(found) < count:
        candidate += 1
        digits, rest = set(), candidate
        while rest:
            rest, digit = divmod(rest, 7)
            digits.add(digit)
        if digits <= {0, 1}:
            found.append(candidate)
    return found


# --- Test Suite ---

def run_tests():
    test_cases = [(1, 1), (2, 7), (3, 8), (4, 49), (5, 50), (6, 56), (7, 57), (8, 343)]
    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = nth_sevenish(n)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | n={n} | Expected: {expected}, Got: {result}")

    test_number += 1
    expected = sevenish_numbers_brute_force(100)
    result = [nth_sevenish(n) for n in range(1, 101)]
    print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | the first 100 match a scan of the integers | First mismatch: {next(((a, b) for a, b in zip(result, expected) if a != b), None)}")

    test_number += 1
    ok = nth_sevenish(2 ** 60 - 1) == (7 ** 60 - 1) // 6      # sixty ones in base 7
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | n = 2^60 - 1 is the sum of the first 60 powers of 7")

    test_number += 1
    try:
        nth_sevenish(0)
        print(f"Test {test_number}: FAIL | n = 0 | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | n = 0 raises ValueError")


if __name__ == "__main__":
    run_tests()
