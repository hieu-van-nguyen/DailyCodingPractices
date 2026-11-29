"""
This problem was asked by Microsoft.

You're given a string consisting solely of (, ), and *. * can represent
either a (, ), or an empty string. Determine whether the parentheses are
balanced.

For example, (()* and (*) are balanced. )*( is not balanced

(See `balanced_brackets.py` for the plain version with no wildcard and
several bracket types.)
"""


def is_balanced(s):
    """
    Track the *range* of possible open-parenthesis counts after each
    character, as [low, high]:
      '('  -> both bounds +1
      ')'  -> both bounds -1
      '*'  -> low -1 (acts as ')'), high +1 (acts as '(')
    `high` is the most opens we could have; if it ever goes negative,
    even treating every '*' as '(' there are too many ')', so fail.
    `low` is clamped at 0 since a negative count means "treat that '*'
    as empty instead". At the end, 0 must be reachable, i.e. low == 0.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    low = high = 0
    for ch in s:
        if ch == '(':
            low += 1
            high += 1
        elif ch == ')':
            low -= 1
            high -= 1
        else:
            low -= 1
            high += 1
        if high < 0:
            return False
        low = max(low, 0)
    return low == 0


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("(()*", True),
        ("(*)", True),
        (")*(", False),
        ("", True),
        ("*", True),
        ("***", True),
        ("(((***", True),      # each of the 3 stars acts as ')'
        ("(((**", False),      # 3 opens but only 2 stars to close them
        ("(", False),
        (")", False),
        ("(*", True),
        ("*)", True),
        ("(*))", True),
        ("(()", False),
        ("())*", False),       # the stars come too late to help the early ')'
        ("*(", False),         # a star before '(' can't close it
    ]

    for i, (s, expected) in enumerate(test_cases, 1):
        result = is_balanced(s)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | s={s!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
