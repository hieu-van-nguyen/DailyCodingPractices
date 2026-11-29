"""
This problem was asked by Salesforce.

The number 6174 is known as Kaprekar's contant, after the mathematician who
discovered an associated property: for all four-digit numbers with at least
two distinct digits, repeatedly applying a simple procedure eventually
results in this value. The procedure is as follows:

- For a given input x, create two new numbers that consist of the digits in
  x in ascending and descending order.
- Subtract the smaller number from the larger number.

For example, this algorithm terminates in three steps when starting from
1234:

4321 - 1234 = 3087
8730 - 0378 = 8352
8532 - 2358 = 6174

Write a function that returns how many steps this will take for a given
input N.
"""

KAPREKAR_CONSTANT = 6174


def kaprekar_step(number):
    """One round of the procedure on a four-digit number (leading zeros kept, e.g. 378 is 0378)."""
    digits = sorted(f"{number:04d}")
    ascending = int("".join(digits))
    descending = int("".join(reversed(digits)))
    return descending - ascending


def kaprekar_sequence(number):
    """
    The values visited from `number` until 6174 is reached, starting with
    `number` itself and ending with 6174. For 1234 this is
    [1234, 3087, 8352, 6174]. The input is treated as a four-digit number
    with leading zeros (so 1 means 0001).

    Raises ValueError unless 0 <= number <= 9999, or if all four digits are
    the same (including 0000): that collapses to 0000 and never reaches 6174.
    """
    if not 0 <= number <= 9999:
        raise ValueError("number must have at most four digits")
    if len(set(f"{number:04d}")) == 1:
        raise ValueError("number needs at least two distinct digits")
    sequence = [number]
    while sequence[-1] != KAPREKAR_CONSTANT:
        sequence.append(kaprekar_step(sequence[-1]))
    return sequence


def kaprekar_steps(number):
    """
    How many applications of the procedure it takes to reach 6174 from
    `number` (so 1234 takes 3, and 6174 itself takes 0). The prompt's
    guarantee, that every such number gets there, is what makes the loop
    finite; in fact it never needs more than 7 steps.

    Time Complexity: O(1): at most 7 steps on four digits
    Space Complexity: O(1)
    """
    return len(kaprekar_sequence(number)) - 1


def kaprekar_step_by_arithmetic(number):
    """Independent oracle for one step: pull the digits out with divmod and rebuild both numbers by arithmetic."""
    digits = []
    for _ in range(4):
        number, digit = divmod(number, 10)
        digits.append(digit)
    low_first = sorted(digits)
    ascending = sum(d * 10 ** (3 - i) for i, d in enumerate(low_first))
    descending = sum(d * 10 ** i for i, d in enumerate(low_first))
    return descending - ascending


# --- Test Suite ---

def run_tests():
    result = kaprekar_sequence(1234)
    print(f"Test 1: {'PASS' if result == [1234, 3087, 8352, 6174] else 'FAIL'} | prompt trace for 1234 | Got: {result}")
    print(f"Test 2: {'PASS' if kaprekar_steps(1234) == 3 else 'FAIL'} | the prompt: 1234 takes three steps | Got: {kaprekar_steps(1234)}")

    print(f"Test 3: {'PASS' if kaprekar_steps(6174) == 0 else 'FAIL'} | the constant itself needs no steps")
    print(f"Test 4: {'PASS' if kaprekar_step(3087) == 8352 and kaprekar_step(8352) == 6174 and kaprekar_step(6174) == 6174 else 'FAIL'} | single steps from the prompt, and 6174 is a fixed point")

    steps = kaprekar_steps(1)
    print(f"Test 5: {'PASS' if kaprekar_sequence(1)[:2] == [1, 999] and steps == len(kaprekar_sequence(1)) - 1 else 'FAIL'} | 1 is read as 0001: 1000 - 0001 = 999 | Got: {kaprekar_sequence(1)[:3]}")

    errors = []
    for number in (0, 1111, 2222, 9999, -5, 10000):
        try:
            kaprekar_steps(number)
            errors.append(number)
        except ValueError:
            pass
    print(f"Test 6: {'PASS' if not errors else 'FAIL'} | repdigits (never reach 6174) and out-of-range numbers raise ValueError | Accepted: {errors}")

    valid = [n for n in range(10000) if len(set(f"{n:04d}")) > 1]
    counts = {n: kaprekar_steps(n) for n in valid}
    print(f"Test 7: {'PASS' if len(valid) == 9990 and max(counts.values()) == 7 else 'FAIL'} | all 9990 numbers with two or more distinct digits reach 6174, in at most 7 steps | Longest: {max(counts.values())}")

    bad = [n for n in range(10000) if kaprekar_step(n) != kaprekar_step_by_arithmetic(n)]
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | one step equals the divmod-based oracle for every number 0..9999 | Bad: {bad[:3]}")

    bad = [n for n in valid if kaprekar_sequence(n)[-1] != 6174 or kaprekar_sequence(n).count(6174) != 1]
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | every trace ends at 6174, reached for the first time at its end | Bad: {bad[:3]}")

    histogram = {}
    for steps in counts.values():
        histogram[steps] = histogram.get(steps, 0) + 1
    print(f"Test 10: {'PASS' if sum(histogram.values()) == 9990 and histogram[0] == 1 and histogram[7] > 0 else 'FAIL'} | step-count histogram over all valid inputs: {dict(sorted(histogram.items()))}")


if __name__ == "__main__":
    run_tests()
