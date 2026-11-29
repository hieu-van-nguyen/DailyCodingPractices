"""
This problem was asked by Snapchat.

Given a string of digits, generate all possible valid IP address
combinations.

IP addresses must follow the format A.B.C.D, where A, B, C, and D are
numbers between 0 and 255. Zero-prefixed numbers, such as 01 and 065, are
not allowed, except for 0 itself.

For example, given "2542540123", you should return ['254.25.40.123',
'254.254.0.123']
"""

from itertools import combinations


def valid_ip_addresses(digits):
    """
    Backtracking over the four segments. Each segment takes 1 to 3
    digits and must be 0..255 without a leading zero (the single digit "0"
    is fine). Prune early: the digits left over must fit the segments
    still to come (at least 1 and at most 3 digits each). Trying shorter
    segments first yields the results in the prompt's order.

    Returns a list of dotted strings; [] when none exist (including a
    string that is too short or too long, or contains a non-digit).

    Time Complexity: O(1) -- at most 3^4 segment choices
    Space Complexity: O(1)
    """
    if not digits.isdigit() or not 4 <= len(digits) <= 12:
        return []

    results = []

    def valid_segment(segment):
        return len(segment) == 1 or (segment[0] != "0" and int(segment) <= 255)

    def place(start, parts):
        remaining_segments = 4 - len(parts)
        remaining_digits = len(digits) - start
        if not remaining_segments <= remaining_digits <= 3 * remaining_segments:
            return
        if remaining_segments == 0:
            results.append(".".join(parts))
            return
        for length in (1, 2, 3):
            segment = digits[start:start + length]
            if len(segment) == length and valid_segment(segment):
                place(start + length, parts + [segment])

    place(0, [])
    return results


def valid_ip_addresses_brute_force(digits):
    """Independent oracle: try every way to place three cuts, then validate each piece."""
    found = []
    for a, b, c in combinations(range(1, len(digits)), 3):
        parts = [digits[:a], digits[a:b], digits[b:c], digits[c:]]
        if all(p and len(p) <= 3 and (p == "0" or p[0] != "0") and int(p) <= 255 for p in parts):
            found.append(".".join(parts))
    return found


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("2542540123", ["254.25.40.123", "254.254.0.123"]),
        ("0000", ["0.0.0.0"]),
        ("1111", ["1.1.1.1"]),
        ("25525511135", ["255.255.11.135", "255.255.111.35"]),
        ("010010", ["0.10.0.10", "0.100.1.0"]),       # no zero-prefixed segments
        ("999", []),                                   # too short
        ("1234567890123", []),                         # too long
        ("256256256256", []),                          # every segment is above 255
        ("", []),
        ("12a4", []),
    ]

    test_number = 0
    for digits, expected in test_cases:
        test_number += 1
        result = valid_ip_addresses(digits)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {digits!r} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(37)
    bad = []
    for _ in range(600):
        digits = "".join(rng.choice("0125") for _ in range(rng.randint(4, 12)))
        if sorted(valid_ip_addresses(digits)) != sorted(valid_ip_addresses_brute_force(digits)):
            bad.append(digits)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 600 seeded random digit strings match the cut-placement oracle | Bad: {bad[:3]}")


if __name__ == "__main__":
    run_tests()
