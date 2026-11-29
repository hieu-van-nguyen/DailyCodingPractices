"""
This problem was asked by Facebook.

Implement regular expression matching with the following special
characters:

- `.` (period) which matches any single character
- `*` (asterisk) which matches zero or more of the preceding element

That is, implement a function that takes in a string and a valid regular
expression and returns whether or not the string matches the regular
expression.

For example, given the regular expression "ra." and the string "ray",
your function should return true. The same regular expression on the
string "raymond" should return false.

Given the regular expression ".*at" and the string "chat", your function
should return true. The same regular expression on the string "chats"
should return false.
"""


def is_match(text, pattern):
    """
    Recursive matcher with memoization on (text_index, pattern_index),
    matching Python's own `re.fullmatch` semantics (the whole string must
    be consumed) without using the `re` module. At each pair of indices:
    if the next pattern token is followed by '*', we either skip it
    entirely (zero occurrences) or, if the current text character matches,
    consume one character of text and stay on the same pattern token
    (one-or-more occurrences). Otherwise we require a direct match and
    advance both indices by one.

    Time Complexity: O(len(text) * len(pattern)) thanks to memoization.
    Space Complexity: O(len(text) * len(pattern)) for the memo.
    """
    memo = {}

    def matches_char(i, j):
        return i < len(text) and (pattern[j] == text[i] or pattern[j] == '.')

    def dp(i, j):
        if (i, j) in memo:
            return memo[(i, j)]

        if j == len(pattern):
            result = i == len(text)
        elif j + 1 < len(pattern) and pattern[j + 1] == '*':
            result = dp(i, j + 2) or (matches_char(i, j) and dp(i + 1, j))
        else:
            result = matches_char(i, j) and dp(i + 1, j + 1)

        memo[(i, j)] = result
        return result

    return dp(0, 0)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("ray", "ra.", True),
        ("raymond", "ra.", False),
        ("chat", ".*at", True),
        ("chats", ".*at", False),
        ("", "", True),
        ("", "a*", True),           # '*' can match zero occurrences
        ("aaa", "a*", True),
        ("aab", "c*a*b", True),
        ("mississippi", "mis*is*p*.", False),
        ("ab", ".*", True),
    ]

    for i, (text, pattern, expected) in enumerate(test_cases, 1):
        result = is_match(text, pattern)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | text={text!r}, pattern={pattern!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
