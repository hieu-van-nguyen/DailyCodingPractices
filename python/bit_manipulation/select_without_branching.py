"""
This problem was asked by Facebook.

Given three 32-bit integers x, y, and b, return x if b is 1 and y if b is
0, using only mathematical or bit operations. You can assume b can only
be 1 or 0.
"""


def select(x, y, b):
    """
    Build a mask that is all 1-bits when b == 1 and all 0-bits when
    b == 0, by negating b (0 -> 0, 1 -> -1, which is all 1-bits in two's
    complement) and masking to 32 bits. ANDing x with the mask and y
    with its complement, then ORing the two together, selects x or y
    without any conditional branch.

    Time Complexity: O(1)
    Space Complexity: O(1)
    """
    mask = (-b) & 0xFFFFFFFF
    return (x & mask) | (y & ~mask & 0xFFFFFFFF)


# --- Test Suite ---

def run_tests():
    test_cases = [
        (5, 10, 1, 5),
        (5, 10, 0, 10),
        (0, 0, 1, 0),
        (123456789, 987654321, 1, 123456789),
        (123456789, 987654321, 0, 987654321),
    ]

    for i, (x, y, b, expected) in enumerate(test_cases, 1):
        result = select(x, y, b)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | select(x={x}, y={y}, b={b}) | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
