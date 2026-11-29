"""
This problem was asked by Palantir.

The ancient Egyptians used to express fractions as a sum of several terms
where each numerator is one. For example, 4 / 13 can be represented as
1 / 4 + 1 / 18 + 1 / 468.

Create an algorithm to turn an ordinary fraction a / b, where a < b, into
an Egyptian fraction.
"""

from fractions import Fraction


def egyptian_fraction(a, b):
    """
    Fibonacci-Sylvester greedy method. Repeatedly take the largest unit
    fraction that still fits: 1/d with d = ceil(b / a). What remains,
    a/b - 1/d = (a*d - b) / (b*d), has a strictly smaller numerator than a,
    so the numerators shrink and the process must stop, in at most a steps
    (the remainder reaches 0). The denominators come out strictly
    increasing, so all terms are distinct. For 4/13 it yields the prompt's
    1/4 + 1/18 + 1/468.

    Returns the list of denominators [d1, d2, ...] meaning 1/d1 + 1/d2 + ....
    Requires integers with 0 < a < b (ValueError otherwise). The fraction
    need not be in lowest terms: 2/4 gives [2].

    The denominators can grow very fast (doubly exponentially in the worst
    case), which Python's unbounded integers handle exactly.

    Time Complexity: O(a) steps, each on possibly large integers
    Space Complexity: O(a) terms
    """
    if not (isinstance(a, int) and isinstance(b, int)) or not 0 < a < b:
        raise ValueError("need integers with 0 < a < b")

    denominators = []
    while a:
        d = -(-b // a)                      # ceil(b / a) without floating point
        denominators.append(d)
        a, b = a * d - b, b * d
    return denominators


# --- Test Suite ---

def run_tests():
    def total(denominators):
        return sum(Fraction(1, d) for d in denominators)

    result = egyptian_fraction(4, 13)
    print(f"Test 1: {'PASS' if result == [4, 18, 468] else 'FAIL'} | prompt example 4/13 = 1/4 + 1/18 + 1/468 | Expected: [4, 18, 468], Got: {result}")

    test_cases = [
        (1, 2, [2]),
        (1, 7, [7]),                         # already a unit fraction
        (2, 3, [2, 6]),
        (3, 4, [2, 4]),
        (6, 7, [2, 3, 42]),
        (2, 4, [2]),                         # not in lowest terms
        (5, 6, [2, 3]),
        (7, 15, [3, 8, 120]),
    ]
    test_number = 1
    for a, b, expected in test_cases:
        test_number += 1
        result = egyptian_fraction(a, b)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {a}/{b} | Expected: {expected}, Got: {result}")

    test_number += 1
    result = egyptian_fraction(5, 121)
    ok = total(result) == Fraction(5, 121) and result == sorted(set(result)) and len(result) > 3
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 5/121 needs huge denominators; the exact sum still matches | Largest denominator has {len(str(result[-1]))} digits")

    test_number += 1
    bad = []
    for b in range(2, 80):
        for a in range(1, b):
            denominators = egyptian_fraction(a, b)
            if (total(denominators) != Fraction(a, b)
                    or denominators != sorted(set(denominators))
                    or any(d < 1 for d in denominators)):
                bad.append((a, b))
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | every a/b with b < 80: the exact sum equals a/b and the denominators are distinct and increasing | Bad: {bad[:3]}")

    for a, b in ((0, 5), (5, 5), (6, 5), (-1, 3)):
        test_number += 1
        try:
            egyptian_fraction(a, b)
            print(f"Test {test_number}: FAIL | {a}/{b} | Expected: ValueError")
        except ValueError:
            print(f"Test {test_number}: PASS | {a}/{b} raises ValueError")


if __name__ == "__main__":
    run_tests()
