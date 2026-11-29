"""
This problem was asked by Cisco.

Given an unsigned 8-bit integer, swap its even and odd bits. The 1st and
2nd bit should be swapped, the 3rd and 4th bit should be swapped, and so
on.

For example, 10101010 should be 01010101. 11100010 should be 11010001.

Bonus: Can you do this in one line?
"""


def swap_even_odd_bits(n):
    """
    0xAA (10101010) selects the odd-position bits and 0x55 (01010101) the
    even-position ones. Shifting the first group right by one and the
    second left by one swaps each adjacent pair; OR-ing recombines them.
    Masking before shifting keeps the result inside 8 bits.

    Raises ValueError if n is not an unsigned 8-bit integer.

    Time Complexity: O(1)
    Space Complexity: O(1)
    """
    if not 0 <= n <= 0xFF:
        raise ValueError("n must be an unsigned 8-bit integer (0..255)")
    return ((n & 0xAA) >> 1) | ((n & 0x55) << 1)


# --- Test Suite ---

def run_tests():
    test_cases = [
        (0b10101010, 0b01010101),
        (0b11100010, 0b11010001),
        (0b00000000, 0b00000000),
        (0b11111111, 0b11111111),
        (0b00000001, 0b00000010),
        (0b00000010, 0b00000001),
        (0b01000000, 0b10000000),
        (0b00001111, 0b00001111),
    ]

    test_number = 0
    for n, expected in test_cases:
        test_number += 1
        result = swap_even_odd_bits(n)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | n={n:08b} | Expected: {expected:08b}, Got: {result:08b}")

    for bad in (256, -1):
        test_number += 1
        try:
            swap_even_odd_bits(bad)
            print(f"Test {test_number}: FAIL | n={bad} | Expected: ValueError, Got: no exception")
        except ValueError:
            print(f"Test {test_number}: PASS | n={bad} raises ValueError")


if __name__ == "__main__":
    run_tests()
