"""
This problem was asked by Twitter.

A strobogrammatic number is a positive number that appears the same after being rotated 180 degrees. For example, 16891 is strobogrammatic.

Create a program that finds all strobogrammatic numbers with N digits.
"""

PAIRS = [("0", "0"), ("1", "1"), ("8", "8"), ("6", "9"), ("9", "6")]
CENTERS = ["0", "1", "8"]            # digits that look the same upside down


def strobogrammatic_numbers(n):
    """
    Rotating by 180 degrees reverses the digit order and turns each digit
    upside down: 0, 1, 8 stay, 6 and 9 swap, and no other digit is valid.
    So an N-digit number is strobogrammatic exactly when digit i and digit
    N-1-i form one of the pairs (0,0), (1,1), (8,8), (6,9), (9,6), and an
    odd-length number has a self-symmetric middle digit (0, 1 or 8).
    Build outward from the middle: start with [""] (even) or ["0","1","8"]
    (odd) and wrap each result in every pair. The outermost pair cannot be
    (0,0), since the number must not start with 0 ("positive"; a lone "0"
    is not positive either, so N = 1 gives 1 and 8).

    Returns the numbers as strings, sorted, so that no leading digit is
    lost. N must be a positive integer, otherwise ValueError.
    The count is 4 * 5^(N/2 - 1) for even N, and 3 * 4 * 5^((N-3)/2) for
    odd N >= 3.

    Time Complexity: O(N * count)
    Space Complexity: O(N * count)
    """
    if not isinstance(n, int) or isinstance(n, bool) or n < 1:
        raise ValueError("n must be a positive integer")
    layer = [""] if n % 2 == 0 else CENTERS[:]
    width = len(layer[0])
    while width < n:
        outermost = width + 2 == n
        layer = [left + middle + right
                 for middle in layer
                 for left, right in PAIRS
                 if not (outermost and left == "0")]
        width += 2
    if n == 1:
        layer = [d for d in layer if d != "0"]
    return sorted(layer)


def is_strobogrammatic(text):
    """Rotate the digits explicitly and compare."""
    flip = {"0": "0", "1": "1", "8": "8", "6": "9", "9": "6"}
    return all(c in flip for c in text) and "".join(flip[c] for c in reversed(text)) == text


def strobogrammatic_by_brute_force(n):
    """Independent oracle: check every N-digit number."""
    return [str(v) for v in range(10 ** (n - 1), 10 ** n) if is_strobogrammatic(str(v))]


# --- Test Suite ---

def run_tests():
    print(f"Test 1: {'PASS' if is_strobogrammatic('16891') and not is_strobogrammatic('1689') and not is_strobogrammatic('12') else 'FAIL'} | prompt example: 16891 is strobogrammatic (sanity check of the rotation test)")

    test_cases = [
        (1, ["1", "8"]),
        (2, ["11", "69", "88", "96"]),
        (3, ["101", "111", "181", "609", "619", "689", "808", "818", "888", "906", "916", "986"]),
    ]
    test_number = 1
    for n, expected in test_cases:
        test_number += 1
        result = strobogrammatic_numbers(n)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | N={n} | Expected: {expected}, Got: {result}")

    test_number += 1
    bad = [n for n in range(1, 8) if strobogrammatic_numbers(n) != strobogrammatic_by_brute_force(n)]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | N = 1..7 equals the brute-force check of every N-digit number | Bad N: {bad}")

    test_number += 1
    result = strobogrammatic_numbers(5)
    print(f"Test {test_number}: {'PASS' if '16891' in result and len(result) == 60 else 'FAIL'} | N=5 contains 16891 and has 3 * 4 * 5 = 60 numbers | Got {len(result)}")

    test_number += 1
    counts = [len(strobogrammatic_numbers(n)) for n in range(2, 13)]
    formula = [4 * 5 ** (n // 2 - 1) if n % 2 == 0 else 12 * 5 ** ((n - 3) // 2) for n in range(2, 13)]
    print(f"Test {test_number}: {'PASS' if counts == formula else 'FAIL'} | counts for N = 2..12 follow the closed form | Got: {counts}")

    test_number += 1
    result = strobogrammatic_numbers(10)
    ok = len(set(result)) == len(result) and all(is_strobogrammatic(x) and x[0] != "0" and len(x) == 10 for x in result)
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | N=10: {len(result)} distinct valid numbers, none starting with 0")

    test_number += 1
    errors = []
    for bad_input in (0, -3, 2.5, "3", None, True):
        try:
            strobogrammatic_numbers(bad_input)
            errors.append(bad_input)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | N below 1 or not an integer raises ValueError | Accepted: {errors}")


if __name__ == "__main__":
    run_tests()
