"""
This problem was asked by Facebook.

Given a 32-bit integer, return the number with its bits reversed.

For example, given the binary number 1111 0000 1111 0000 1111 0000 1111
0000, return 0000 1111 0000 1111 0000 1111 0000 1111
"""


def reverse_bits(n):
    """
    Treats n as an unsigned 32-bit value. Repeats 32 times: shift the
    result left to make room, copy n's lowest bit into it, then shift n
    right to expose the next bit. The first bit read (n's least
    significant) ends up as the result's most significant bit.

    Raises ValueError if n is not in [0, 2^32).

    Time Complexity: O(32) = O(1)
    Space Complexity: O(1)
    """
    if not 0 <= n < (1 << 32):
        raise ValueError("n must be an unsigned 32-bit integer")

    result = 0
    for _ in range(32):
        result = (result << 1) | (n & 1)
        n >>= 1
    return result


# --- Test Suite ---

def run_tests():
    test_cases = [
        (0xF0F0F0F0, 0x0F0F0F0F),                    # the prompt's example
        (0x00000000, 0x00000000),
        (0xFFFFFFFF, 0xFFFFFFFF),
        (0x00000001, 0x80000000),
        (0x80000000, 0x00000001),
        (0x00000002, 0x40000000),
        (0b1011, 0b11010000000000000000000000000000),  # 1011 -> 1101 followed by 28 zeros
    ]

    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = reverse_bits(n)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | n={n:032b} | Expected: {expected:032b}, Got: {result:032b}")

    # Reversing twice must return the original, for a spread of values.
    test_number += 1
    samples = [0, 1, 12345, 0xDEADBEEF, 0x12345678, 0xFFFFFFFE, 2 ** 31 + 1]
    ok = all(reverse_bits(reverse_bits(n)) == n for n in samples)
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | reversing twice restores the original")

    # Cross-check against the string-reversal formulation.
    test_number += 1
    ok = all(reverse_bits(n) == int(format(n, '032b')[::-1], 2) for n in samples)
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | matches reversing the 32-character binary string")

    for bad in (-1, 1 << 32):
        test_number += 1
        try:
            reverse_bits(bad)
            print(f"Test {test_number}: FAIL | n={bad} | Expected: ValueError, Got: no exception")
        except ValueError:
            print(f"Test {test_number}: PASS | n={bad} raises ValueError")


if __name__ == "__main__":
    run_tests()
