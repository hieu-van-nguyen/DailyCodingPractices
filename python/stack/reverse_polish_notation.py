"""
This problem was asked by Jane Street.

Given an arithmetic expression in Reverse Polish Notation, write a
program to evaluate it.

The expression is given as a list of numbers and operands. For example:
[5, 3, '+'] should return 5 + 3 = 8.

For example, [15, 7, 1, 1, '+', '-', '/', 3, '*', 2, 1, 1, '+', '+', '-']
should return 5, since it is equivalent to
((15 / (7 - (1 + 1))) * 3) - (2 + (1 + 1)) = 5.

You can assume the given expression is always valid.
"""

OPERATORS = {
    '+': lambda a, b: a + b,
    '-': lambda a, b: a - b,
    '*': lambda a, b: a * b,
    '/': lambda a, b: a / b,
}


def evaluate_rpn(tokens):
    """
    Scan left to right with a stack: a number is pushed; an operator
    pops the top two values (the right operand first, then the left),
    applies itself, and pushes the result. The single value left at the
    end is the answer. Division is true division, so results may be
    floats (5.0 == 5 in Python).

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    stack = []
    for token in tokens:
        if token in OPERATORS:
            right = stack.pop()
            left = stack.pop()
            stack.append(OPERATORS[token](left, right))
        else:
            stack.append(token)
    return stack[0]


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([5, 3, '+'], 8),
        ([15, 7, 1, 1, '+', '-', '/', 3, '*', 2, 1, 1, '+', '+', '-'], 5),
        ([42], 42),
        ([2, 3, '-'], -1),                  # operand order matters for '-'
        ([8, 2, '/'], 4),                   # ... and for '/'
        ([7, 2, '/'], 3.5),
        ([3, 4, '*', 5, '+'], 17),
        ([5, 1, 2, '+', 4, '*', '+', 3, '-'], 14),
        ([-3, 2, '*'], -6),                 # negative numbers
        ([1.5, 2, '*'], 3.0),               # float operands
    ]

    for i, (tokens, expected) in enumerate(test_cases, 1):
        snapshot = list(tokens)
        result = evaluate_rpn(tokens)
        ok = result == expected and tokens == snapshot
        status = "PASS" if ok else "FAIL"
        print(f"Test {i}: {status} | {tokens} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
