"""
This problem was asked by Twitter.

The 24 game is played as follows. You are given a list of four integers,
each between 1 and 9, in a fixed order. By placing the operators +, -, *,
and / between the numbers, and grouping them with parentheses, determine
whether it is possible to reach the value 24.

For example, given the input [5, 2, 7, 8], you should return True, since (5
* 2 - 7) * 8 = 24.

Write a function that plays the 24 game
"""

from fractions import Fraction


def solve_24(numbers, target=24):
    """
    The numbers keep their order, so every expression is a way of cutting
    the sequence into a left part and a right part, combining each into a
    value, and applying one operator to the pair: an interval DP. For each
    run numbers[i..j] collect the SET of values it can produce; the values
    of a run are {l op r} for every split k, every l in values(i..k), every
    r in values(k+1..j), and every operator. All arithmetic uses exact
    Fractions (so 8 / (3 - 8 / 3) = 24 works with no rounding), and a
    division by zero is skipped.

    Works for any length (not just four) and any target. Returns a fully
    parenthesised string such as '(((5 * 2) - 7) * 8)' for one solution, or None if impossible. The
    solution found is the one reached first, not necessarily the simplest.

    Time Complexity: grows quickly with n (Catalan-many groupings); fine for n = 4
    Space Complexity: O(number of distinct values)
    """
    n = len(numbers)
    if n == 0:
        return None
    # values[i][j] maps a reachable value to an expression string producing it
    values = [[None] * n for _ in range(n)]
    for i, number in enumerate(numbers):
        values[i][i] = {Fraction(number): str(number)}
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            found = {}
            for k in range(i, j):
                for left, left_text in values[i][k].items():
                    for right, right_text in values[k + 1][j].items():
                        options = [(left + right, "+"), (left - right, "-"), (left * right, "*")]
                        if right != 0:
                            options.append((left / right, "/"))
                        for value, operator in options:
                            if value not in found:
                                found[value] = f"({left_text} {operator} {right_text})"
            values[i][j] = found
    return values[0][n - 1].get(Fraction(target))


def can_make_24(numbers):
    """The yes/no answer the prompt asks for."""
    return solve_24(numbers) is not None


def can_reach_by_merging(values, target=Fraction(24)):
    """
    Independent oracle: repeatedly replace two ADJACENT values by the result
    of an operation on them (a different search from the interval DP),
    until one value is left.
    """
    if len(values) == 1:
        return values[0] == target
    for i in range(len(values) - 1):
        a, b = values[i], values[i + 1]
        results = {a + b, a - b, a * b}
        if b != 0:
            results.add(a / b)
        for result in results:
            if can_reach_by_merging(values[:i] + [result] + values[i + 2:], target):
                return True
    return False


def evaluate(expression):
    """Evaluates a fully parenthesised expression string as produced above (digits, + - * / and brackets), exactly."""
    tokens = expression.replace("(", " ( ").replace(")", " ) ").split()
    position = 0

    def parse():
        nonlocal position
        token = tokens[position]
        position += 1
        if token != "(":
            return Fraction(int(token))
        left = parse()
        operator = tokens[position]
        position += 1
        right = parse()
        position += 1                                        # the closing bracket
        if operator == "+":
            return left + right
        if operator == "-":
            return left - right
        if operator == "*":
            return left * right
        return left / right

    return parse()


# --- Test Suite ---

def run_tests():
    expression = solve_24([5, 2, 7, 8])
    print(f"Test 1: {'PASS' if expression is not None and evaluate(expression) == 24 else 'FAIL'} | prompt example [5, 2, 7, 8] | Got: {expression}")

    test_cases = [
        ([8, 8, 3, 3], False),
        ([4, 7, 8, 8], True),
        ([1, 1, 1, 1], False),
        ([6, 6, 6, 6], True),
        ([1, 2, 3, 4], True),
        ([9, 9, 9, 9], False),
        ([3, 3, 8, 8], False),              # 8 / (3 - 8 / 3) needs the order 8, 3, 8, 3: the fixed order matters
        ([8, 3, 8, 3], True),               # 8 / (3 - 8 / 3) = 24
        ([1, 5, 5, 5], False),              # (5 - 1/5) * 5 would need 1 in the middle
        ([5, 1, 5, 5], True),
    ]
    test_number = 1
    for numbers, expected in test_cases:
        test_number += 1
        result = can_make_24(numbers)
        oracle = can_reach_by_merging([Fraction(x) for x in numbers])
        print(f"Test {test_number}: {'PASS' if result == expected == oracle else 'FAIL'} | {numbers} | Expected: {expected}, Got: {result}, adjacent-merge search: {oracle}")

    test_number += 1
    from itertools import product
    bad, solvable = [], 0
    for numbers in product(range(1, 10), repeat=4):
        numbers = list(numbers)
        expression = solve_24(numbers)
        solvable += expression is not None
        if (expression is not None) != can_reach_by_merging([Fraction(x) for x in numbers]):
            bad.append(numbers)
        elif expression is not None and evaluate(expression) != 24:
            bad.append((numbers, expression))
    print(f"Test {test_number}: {'PASS' if not bad and 1000 < solvable < 6561 else 'FAIL'} | all 6561 inputs of four digits 1-9: same verdict as the independent search, and every expression returned evaluates to 24 ({solvable} solvable) | Bad: {bad[:2]}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if solve_24([12]) is None and solve_24([24]) == '24' and solve_24([]) is None else 'FAIL'} | one number or none")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if can_make_24([2, 3, 5]) is False and solve_24([2, 3, 5], target=25) is not None else 'FAIL'} | other lengths and targets work (2, 3, 5 cannot give 24 but can give 25)")


if __name__ == "__main__":
    run_tests()
