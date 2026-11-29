"""
This problem was asked by Apple.

Gray code is a binary code where each successive value differ in only
one bit, as well as when wrapping around. Gray code is common in
hardware so that we don't see temporary spurious values during
transitions.

Given a number of bits n, generate a possible gray code for it.

For example, for n = 2, one gray code would be [00, 01, 11, 10].
"""


def gray_code(n):
    """
    The i-th Gray code is i ^ (i >> 1): flipping the bit that changes
    between i and i + 1 in the binary counter turns every step into a
    single-bit change, and the last value (100..0 -> 10..0 pattern)
    differs from the first (0) in exactly one bit, so it wraps too.

    Returns the 2^n codes as integers (format with `format(x, '0nb')` for
    n-bit strings). n = 0 gives [0].

    Time Complexity: O(2^n)
    Space Complexity: O(2^n)
    """
    if n < 0:
        raise ValueError("n must be non-negative")
    return [i ^ (i >> 1) for i in range(1 << n)]


def to_bit_strings(codes, n):
    return [format(code, f"0{n}b") if n > 0 else "" for code in codes]


def _is_valid_gray_code(codes, n):
    """Independent check of the defining properties, including wrap-around."""
    if len(codes) != 1 << n or len(set(codes)) != len(codes):
        return False
    if any(not 0 <= c < (1 << n) for c in codes):
        return False
    for a, b in zip(codes, codes[1:] + codes[:1]):
        differing_bits = bin(a ^ b).count("1")
        if len(codes) > 1 and differing_bits != 1:
            return False
    return True


# --- Test Suite ---

def run_tests():
    result = to_bit_strings(gray_code(2), 2)
    print(f"Test 1: {'PASS' if result == ['00', '01', '11', '10'] else 'FAIL'} | n=2 matches the prompt | Expected: ['00', '01', '11', '10'], Got: {result}")

    result = to_bit_strings(gray_code(3), 3)
    expected = ['000', '001', '011', '010', '110', '111', '101', '100']
    print(f"Test 2: {'PASS' if result == expected else 'FAIL'} | n=3 | Expected: {expected}, Got: {result}")

    print(f"Test 3: {'PASS' if gray_code(1) == [0, 1] else 'FAIL'} | n=1 | Got: {gray_code(1)}")
    print(f"Test 4: {'PASS' if gray_code(0) == [0] else 'FAIL'} | n=0 | Got: {gray_code(0)}")

    ok = all(_is_valid_gray_code(gray_code(n), n) for n in range(0, 11))
    print(f"Test 5: {'PASS' if ok else 'FAIL'} | n=0..10 are valid Gray codes: all distinct, one-bit steps, wraps around")

    # The validator itself must reject a bad sequence (plain binary counting).
    bad = list(range(4))
    print(f"Test 6: {'PASS' if not _is_valid_gray_code(bad, 2) else 'FAIL'} | validator rejects plain binary 0,1,2,3")

    try:
        gray_code(-1)
        print("Test 7: FAIL | n=-1 | Expected: ValueError, Got: no exception")
    except ValueError:
        print("Test 7: PASS | n=-1 raises ValueError")


if __name__ == "__main__":
    run_tests()
