"""
This problem was asked by Google.

Given a string of parentheses, write a function to compute the minimum
number of parentheses to be removed to make the string valid (i.e. each
open parenthesis is eventually closed).

For example, given the string "()())()", you should return 1. Given the
string ")(", you should return 2, since we must remove all of them.
"""


def min_removals_to_valid(s):
    """
    A stack of indices tracks unmatched '(' characters. Every ')' either
    matches the most recent unmatched '(' (pop it) or is itself unmatched
    (no '(' to pair with, so it must be removed). Whatever '(' indices
    remain on the stack at the end never found a match either and must
    also be removed. The total removal count is unmatched ')' seen plus
    whatever's left on the stack.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    stack = []
    unmatched_close = 0

    for char in s:
        if char == '(':
            stack.append(char)
        elif char == ')':
            if stack:
                stack.pop()
            else:
                unmatched_close += 1

    return unmatched_close + len(stack)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("()())()", 1),
        (")(", 2),
        ("", 0),
        ("()", 0),
        ("(((", 3),
        (")))", 3),
        ("()()()", 0),
    ]

    for i, (s, expected) in enumerate(test_cases, 1):
        result = min_removals_to_valid(s)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | s={s!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
