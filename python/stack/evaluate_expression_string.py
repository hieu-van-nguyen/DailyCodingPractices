"""
This problem was asked by Facebook.

Given a string consisting of parentheses, single digits, and positive and
negative signs, convert the string into a mathematical expression to
obtain the answer.

Don't use eval or a similar built-in parser.

For example, given '-1 + (2 + 3)', you should return 4
"""


def evaluate(expression):
    """
    One left-to-right pass with a stack for the parentheses; no
    recursion, so nesting depth is limited only by memory.

    `total` is the value of the current (innermost) group so far and
    `sign` is the sign that will apply to the next operand. A '+' or '-'
    after an operand is binary: it sets `sign` outright. A '+' or '-' where
    an operand is expected is unary: it multiplies `sign` (so '--1' is +1
    and '2 - -3' is 5). A digit is added as sign * digit. '(' pushes
    (total, sign) and starts a fresh group; ')' closes it and folds the
    group's value back in as one operand, with the sign saved on entry,
    which also handles '-(2 + 3)'.

    The grammar is exactly: single digits, + and - (binary or repeated
    unary), parentheses, and spaces. Anything else raises ValueError,
    including two digits in a row such as '12' or '1 2' (the prompt says
    single digits), an empty group '()', an unbalanced parenthesis, a
    missing operand ('1 +'), and an empty string.

    Time Complexity: O(n)
    Space Complexity: O(n) for the parenthesis stack
    """
    total = 0
    sign = 1
    expecting_operand = True
    stack = []

    for position, char in enumerate(expression):
        if char == " ":
            continue
        if char in "0123456789":
            if not expecting_operand:
                raise ValueError(f"unexpected digit at position {position}")
            total += sign * (ord(char) - ord("0"))
            sign = 1
            expecting_operand = False
        elif char in "+-":
            factor = 1 if char == "+" else -1
            if expecting_operand:
                sign *= factor                              # unary
            else:
                sign = factor                               # binary
                expecting_operand = True
        elif char == "(":
            if not expecting_operand:
                raise ValueError(f"unexpected '(' at position {position}")
            stack.append((total, sign))
            total, sign = 0, 1
        elif char == ")":
            if expecting_operand or not stack:
                raise ValueError(f"unexpected ')' at position {position}")
            outer_total, outer_sign = stack.pop()
            total = outer_total + outer_sign * total
            sign = 1
        else:
            raise ValueError(f"unexpected character {char!r} at position {position}")

    if expecting_operand or stack:
        raise ValueError("incomplete expression")
    return total


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("-1 + (2 + 3)", 4),
        ("1", 1),
        ("-1", -1),
        ("1 + 2 - 3", 0),
        ("2 - -3", 5),
        ("--1", 1),
        ("+-+-1", 1),
        ("-(2 + 3)", -5),
        ("-(-(2 - 5))", -3),
        ("(((7)))", 7),
        ("9 - (1 + (2 - (3 + 4)))", 13),
        ("1-(2-(3-(4-5)))", 3),
        ("  1   +   1 ", 2),
        ("0", 0),
        ("(1+2)-(3-4)", 4),
    ]

    test_number = 0
    for expression, expected in test_cases:
        test_number += 1
        result = evaluate(expression)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {expression!r} | Expected: {expected}, Got: {result}")

    test_number += 1
    rejected = []
    for expression in ["", "   ", "1 +", "+", "(1", "1)", "()", "(+)", "12", "1 2", "1 (2)", "(1)(2)", "1 + * 2", "a", "1 + 2)", ")(", "(1 +)"]:
        try:
            evaluate(expression)
        except ValueError:
            continue
        rejected.append(expression)
    print(f"Test {test_number}: {'PASS' if not rejected else 'FAIL'} | malformed input raises ValueError | Accepted wrongly: {rejected}")

    import random
    test_number += 1
    rng = random.Random(100)

    def spaces():
        return " " * rng.randint(0, 2)

    def atom(depth):
        choice = rng.random()
        if depth > 0 and choice < 0.3:
            return "(" + spaces() + expr(depth - 1) + spaces() + ")"
        if choice < 0.45:
            return rng.choice("+-") + spaces() + atom(depth)
        return str(rng.randint(0, 9))

    def expr(depth):
        text = atom(depth)
        for _ in range(rng.randint(0, 3)):
            text += spaces() + rng.choice("+-") + spaces() + atom(depth)
        return text

    bad = []
    for _ in range(2000):
        text = expr(3)
        if evaluate(text) != eval(text):                  # the oracle may use eval; the solution may not
            bad.append(text)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 2000 seeded random expressions (nested, unary signs, spaces) match Python's own evaluation | Bad: {bad[:2]}")

    test_number += 1
    depth = 100_000
    result = evaluate("-" * 3 + "(" * depth + "5" + ")" * depth)
    print(f"Test {test_number}: {'PASS' if result == -5 else 'FAIL'} | {depth} nested parentheses without recursion | Got: {result}")

    import ast
    import inspect
    import textwrap
    test_number += 1
    tree = ast.parse(textwrap.dedent(inspect.getsource(evaluate)))
    banned = [node.func.id for node in ast.walk(tree) if isinstance(node, ast.Call)
              and isinstance(node.func, ast.Name) and node.func.id in ("eval", "exec", "compile", "int", "float")]
    banned += [node.func.attr for node in ast.walk(tree) if isinstance(node, ast.Call)
               and isinstance(node.func, ast.Attribute) and node.func.attr in ("literal_eval", "parse")]
    print(f"Test {test_number}: {'PASS' if not banned else 'FAIL'} | the solution calls no eval/exec/compile/int/float/literal_eval | Found: {banned}")


if __name__ == "__main__":
    run_tests()
