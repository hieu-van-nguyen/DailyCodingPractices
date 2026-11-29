"""
This problem was asked by Pinterest.

The sequence [0, 1, ..., N] has been jumbled, and the only clue you have
for its order is an array representing whether each number is larger or
smaller than the last. Given this information, reconstruct an array that
is consistent with it. For example, given [None, +, +, -, +], you could
return [1, 2, 3, 0, 4]
"""


def reconstruct(signs):
    """
    Keep the pool of unused numbers as the range lo..hi. For each position
    look at the sign of the NEXT comparison: if the next number must be
    larger, this position takes the smallest unused number (lo), leaving
    everything bigger available; if the next must be smaller, it takes
    the largest unused number (hi). That keeps the choice for the next
    position always possible, and the final position gets the single
    number left (lo == hi). The input uses None for the first position
    (nothing to compare with) and '+' (larger than the previous) or '-'
    (smaller) afterwards.

    Any consistent array is accepted by the prompt; this returns one, and
    not necessarily the prompt's [1, 2, 3, 0, 4] (for that input it gives
    [0, 1, 4, 2, 3]). A consistent answer always exists.

    Time Complexity: O(n)
    Space Complexity: O(n) for the result
    """
    if not signs or signs[0] is not None or any(s not in ("+", "-") for s in signs[1:]):
        raise ValueError("expected [None, then '+' or '-' for every later position]")

    low, high = 0, len(signs) - 1
    result = []
    for sign in signs[1:]:
        if sign == "+":
            result.append(low)
            low += 1
        else:
            result.append(high)
            high -= 1
    result.append(low)                        # low == high: the last unused number
    return result


def is_consistent(signs, arrangement):
    """Independent check: a permutation of 0..N whose neighbours agree with every sign."""
    if sorted(arrangement) != list(range(len(signs))):
        return False
    return all((b > a) if sign == "+" else (b < a)
               for sign, a, b in zip(signs[1:], arrangement, arrangement[1:]))


# --- Test Suite ---

def run_tests():
    signs = [None, "+", "+", "-", "+"]
    result = reconstruct(signs)
    print(f"Test 1: {'PASS' if is_consistent(signs, result) else 'FAIL'} | prompt example gives a valid array | Got: {result}")
    print(f"Test 2: {'PASS' if is_consistent(signs, [1, 2, 3, 0, 4]) else 'FAIL'} | the prompt's own answer [1, 2, 3, 0, 4] satisfies the checker")
    print(f"Test 3: {'PASS' if result == [0, 1, 4, 2, 3] else 'FAIL'} | the exact array this method builds | Expected: [0, 1, 4, 2, 3], Got: {result}")

    print(f"Test 4: {'PASS' if reconstruct([None]) == [0] else 'FAIL'} | one element")
    print(f"Test 5: {'PASS' if reconstruct([None, '-']) == [1, 0] else 'FAIL'} | a single decrease | Got: {reconstruct([None, '-'])}")
    print(f"Test 6: {'PASS' if reconstruct([None, '+', '+', '+']) == [0, 1, 2, 3] else 'FAIL'} | all increases | Got: {reconstruct([None, '+', '+', '+'])}")
    print(f"Test 7: {'PASS' if reconstruct([None, '-', '-', '-']) == [3, 2, 1, 0] else 'FAIL'} | all decreases | Got: {reconstruct([None, '-', '-', '-'])}")

    errors = []
    for name, bad in (("empty", []), ("first not None", ["+", "+"]), ("bad symbol", [None, "+", "x"])):
        try:
            reconstruct(bad)
            errors.append(name)
        except ValueError:
            pass
    print(f"Test 8: {'PASS' if not errors else 'FAIL'} | malformed input raises ValueError | Not rejected: {errors}")

    import random
    rng = random.Random(79)
    bad = []
    for _ in range(500):
        signs = [None] + [rng.choice("+-") for _ in range(rng.randint(0, 12))]
        if not is_consistent(signs, reconstruct(signs)):
            bad.append(signs)
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | 500 seeded random sign lists: the result is a permutation of 0..N that agrees with every sign | Bad: {bad[:2]}")


if __name__ == "__main__":
    run_tests()
