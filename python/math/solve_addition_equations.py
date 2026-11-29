"""
This problem was asked by Google.

You are given a series of arithmetic equations as a string, such as:

```
y = x + 1
5 = x + 3
10 = z + y + 2
```

The equations use addition only and are separated by newlines. Return a mapping of all variables to their values. If it's not possible, then return null.

In this example, you should return:

```
{
  x: 2,
  y: 3,
  z: 5
}
```
"""

from fractions import Fraction


def _parse_side(side):
    """Return ({variable: coefficient}, constant) for 'a + b + 3'."""
    coefficients, constant = {}, 0
    for term in side.split("+"):
        term = term.strip()
        if not term:
            raise ValueError("empty term")
        try:
            constant += int(term)
        except ValueError:
            if not (term.isidentifier()):
                raise ValueError(f"invalid term {term!r}") from None
            coefficients[term] = coefficients.get(term, 0) + 1
    return coefficients, constant


def solve_equations(text):
    """
    Every line 'left = right' is a linear equation. Moving all variables to
    the left and constants to the right gives a row of coefficients and a
    right-hand side; a variable repeated in a line (x + x) gets coefficient 2
    and one on both sides cancels. The rows are reduced with exact Gaussian
    elimination over Fractions (no rounding):
      - a row 0 = nonzero means the equations contradict each other: None;
      - after elimination every variable needs its own pivot, otherwise its
        value is not determined (x + y = 3 alone): None.
    Otherwise return {variable: value} sorted by name, with an int when the value
    is whole and a Fraction when it is not (2x = 3 gives 3/2). Blank lines are
    ignored; a line that is not 'sum = sum' raises ValueError.
    An input with no equations has no variables and returns {}.

    Time Complexity: O(E * V^2) for E equations and V variables
    Space Complexity: O(E * V)
    """
    rows = []
    names = set()
    for line in text.splitlines():
        if not line.strip():
            continue
        if line.count("=") != 1:
            raise ValueError(f"expected exactly one '=' in {line!r}")
        left, right = line.split("=")
        left_coefficients, left_constant = _parse_side(left)
        right_coefficients, right_constant = _parse_side(right)
        coefficients = dict(left_coefficients)
        for name, value in right_coefficients.items():
            coefficients[name] = coefficients.get(name, 0) - value
        rows.append((coefficients, right_constant - left_constant))
        names.update(left_coefficients)
        names.update(right_coefficients)

    order = sorted(names)
    matrix = [[Fraction(coefficients.get(name, 0)) for name in order] + [Fraction(constant)] for coefficients, constant in rows]
    width = len(order)
    pivot_row = 0
    pivot_columns = []
    for column in range(width):
        pivot = next((r for r in range(pivot_row, len(matrix)) if matrix[r][column] != 0), None)
        if pivot is None:
            continue
        matrix[pivot_row], matrix[pivot] = matrix[pivot], matrix[pivot_row]
        divisor = matrix[pivot_row][column]
        matrix[pivot_row] = [value / divisor for value in matrix[pivot_row]]
        for r in range(len(matrix)):
            if r != pivot_row and matrix[r][column] != 0:
                factor = matrix[r][column]
                matrix[r] = [a - factor * b for a, b in zip(matrix[r], matrix[pivot_row])]
        pivot_columns.append(column)
        pivot_row += 1
    for row in matrix[pivot_row:]:
        if row[width] != 0:
            return None                          # 0 = nonzero: contradiction
    if len(pivot_columns) < width:
        return None                              # some variable is not determined
    result = {}
    for index, column in enumerate(pivot_columns):
        value = matrix[index][width]
        result[order[column]] = int(value) if value.denominator == 1 else value
    return result


def solve_by_brute_force(text, low=-8, high=8):
    """
    Independent oracle for small systems: try every assignment of integers
    in [low, high] and return the mapping if exactly one satisfies every
    equation, None if none or several do.
    """
    from itertools import product
    equations = []
    names = set()
    for line in text.splitlines():
        if line.strip():
            left, right = line.split("=")
            equations.append((_parse_side(left), _parse_side(right)))
            names.update(equations[-1][0][0])
            names.update(equations[-1][1][0])
    order = sorted(names)
    found = []
    for values in product(range(low, high + 1), repeat=len(order)):
        assignment = dict(zip(order, values))
        if all(sum(c * assignment[n] for n, c in l[0].items()) + l[1] == sum(c * assignment[n] for n, c in r[0].items()) + r[1] for l, r in equations):
            found.append(assignment)
            if len(found) > 1:
                return None
    return found[0] if found else None


# --- Test Suite ---

def run_tests():
    import random

    prompt = "y = x + 1\n5 = x + 3\n10 = z + y + 2"
    result = solve_equations(prompt)
    print(f"Test 1: {'PASS' if result == {'x': 2, 'y': 3, 'z': 5} else 'FAIL'} | prompt example | Expected: {{'x': 2, 'y': 3, 'z': 5}}, Got: {result}")

    test_cases = [
        ("x = 4", {"x": 4}),
        ("4 = x", {"x": 4}),
        ("x + x = 6", {"x": 3}),
        ("2 = x + x + x", {"x": Fraction(2, 3)}),
        ("x + 3 = x + 5", None),                 # contradiction
        ("x = 1\nx = 2", None),
        ("x + y = 3", None),                     # undetermined
        ("x = y + 1\ny = x + 1", None),
        ("x + y = 10\nx = y + 2", {"x": 6, "y": 4}),
        ("a = b + c\nb = 1\nc = 2\n\n", {"a": 3, "b": 1, "c": 2}),
        ("x = x", None),                         # x never constrained
        ("5 = 5", {}),
        ("5 = 6", None),
        ("", {}),
        ("x + 1 = 1", {"x": 0}),
    ]
    test_number = 1
    for text, expected in test_cases:
        test_number += 1
        result = solve_equations(text)
        print(f"Test {test_number}: {'PASS' if result == expected and (result is None) == (expected is None) else 'FAIL'} | {text!r} | Expected: {expected}, Got: {result}")

    test_number += 1
    malformed = ["x", "x = ", " = 3", "x == 3", "x = 3 = 4", "x + = 3", "x * 2 = 4", "3x = 6", "x = -", "x y = 3"]
    accepted = []
    for text in malformed:
        try:
            solve_equations(text)
            accepted.append(text)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not accepted else 'FAIL'} | malformed lines raise ValueError | Accepted: {accepted}")

    test_number += 1
    rng = random.Random(180)
    bad, solved, unsolved = [], 0, 0
    for _ in range(300):
        names = rng.sample("abcd", rng.randint(1, 3))
        hidden = {n: rng.randint(0, 6) for n in names}
        lines = []
        for _ in range(rng.randint(1, 4)):
            terms = [rng.choice(names) for _ in range(rng.randint(1, 3))]
            total = sum(hidden[t] for t in terms)
            extra = rng.randint(0, 3)
            lines.append(f"{total + extra} = {' + '.join(terms)} + {extra}" if rng.random() < 0.5 else f"{' + '.join(terms)} + {extra} = {total + extra}")
        text = "\n".join(lines)
        ours, theirs = solve_equations(text), solve_by_brute_force(text)
        mentioned = {n for n in names if n in text}
        if ours is None:
            unsolved += 1
        else:
            solved += 1
            if ours != {n: hidden[n] for n in mentioned}:
                bad.append(text)
        if ours != theirs:                       # unique-in-range search must agree with the exact solver
            bad.append(text)
    print(f"Test {test_number}: {'PASS' if not bad and solved > 30 and unsolved > 30 else 'FAIL'} | 300 seeded random systems built from a hidden solution ({solved} determined, {unsolved} not): the exact solver returns the hidden solution (or None) and agrees with the unique-solution search over -8..8 | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
