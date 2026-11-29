"""
This problem was asked by Facebook.

Given a string of round, curly, and square open and closing brackets,
return whether the brackets are balanced (well-formed).

For example, given the string "([])[]({})", you should return true.

Given the string "([)]" or "((()", you should return false.
"""


def is_balanced(s):
    """
    Push every opening bracket. On a closing bracket, it must match the
    bracket on top of the stack (LIFO order); any mismatch, or a closing
    bracket with nothing left to match, means the string is invalid.
    Leftover openers at the end also mean the string is invalid.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    pairs = {')': '(', ']': '[', '}': '{'}
    openers = set(pairs.values())
    stack = []

    for char in s:
        if char in openers:
            stack.append(char)
        elif char in pairs:
            if not stack or stack.pop() != pairs[char]:
                return False
        # any other character is ignored

    return not stack


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("([])[]({})", True),
        ("([)]", False),
        ("((()", False),
        ("", True),
        ("()", True),
        ("(]", False),
        ("([{}])", True),
        (")(", False),
        ("(((())))", True),
    ]

    for i, (s, expected) in enumerate(test_cases, 1):
        result = is_balanced(s)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {s!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
