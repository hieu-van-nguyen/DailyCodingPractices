"""
This problem was asked by LinkedIn.

You are given a string consisting of the letters x and y, such as
xyxxxyxyy. In addition, you have an operation called flip, which changes a
single x to y or vice versa.

Determine how many times you would need to apply this operation to ensure
that all x's come before all y's. In the preceding example, it suffices to
flip the second and sixth characters, so you should return 2.
"""


def min_flips(text):
    """
    The finished string must look like x...xy...y: some split point, all x
    before it and all y after it. Splitting after position i costs
    (number of y's in the prefix, each flipped to x) + (number of x's in
    the suffix, each flipped to y). Scan once, tracking the y's seen so far
    and the x's still ahead, and take the cheapest split (including the two
    extremes: all x's, and all y's).

    Characters other than 'x' and 'y' raise ValueError. The empty string
    needs no flips.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if any(char not in "xy" for char in text):
        raise ValueError("the string may contain only 'x' and 'y'")
    x_ahead = text.count("x")
    y_behind = 0
    best = x_ahead                          # split before everything: flip every x to y
    for char in text:
        if char == "x":
            x_ahead -= 1
        else:
            y_behind += 1
        best = min(best, y_behind + x_ahead)
    return best


def min_flips_by_brute_force(text):
    """Independent oracle: compare against every target string of the form x^i y^(n-i)."""
    n = len(text)
    return min(sum(a != b for a, b in zip(text, "x" * i + "y" * (n - i))) for i in range(n + 1))


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("xyxxxyxyy", 2),
        ("", 0),
        ("x", 0),
        ("y", 0),
        ("xxyy", 0),
        ("yyxx", 2),
        ("yx", 1),
        ("xxxx", 0),
        ("yyyy", 0),
        ("yxyxyx", 3),
    ]
    test_number = 0
    for text, expected in test_cases:
        test_number += 1
        result = min_flips(text)
        print(f"Test {test_number}: {'PASS' if result == expected == min_flips_by_brute_force(text) else 'FAIL'} | {text!r} | Expected: {expected}, Got: {result}")

    test_number += 1
    from itertools import product
    bad = ["".join(p) for n in range(0, 11) for p in product("xy", repeat=n) if min_flips("".join(p)) != min_flips_by_brute_force("".join(p))]
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | all 2047 strings of length 0-10 match the brute force | Bad: {bad[:3]}")

    test_number += 1
    try:
        min_flips("xyz")
        print(f"Test {test_number}: FAIL | letter z | Expected: ValueError")
    except ValueError:
        print(f"Test {test_number}: PASS | other characters raise ValueError")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if min_flips('yx' * 100_000) == 100_000 else 'FAIL'} | 200000 characters in linear time")


if __name__ == "__main__":
    run_tests()
