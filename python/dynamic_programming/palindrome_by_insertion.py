"""
This problem was asked by Quora.

Given a string, find the palindrome that can be made by inserting the
fewest number of characters as possible anywhere in the word. If there is
more than one palindrome of minimum length that can be made, return the
lexicographically earliest one (the first one alphabetically).

For example, given the string "race", you should return "ecarace", since
we can add three letters to it (which is the smallest amount to make a
palindrome). There are seven other palindromes that can be made from
"race" by adding three letters, but "ecarace" comes first alphabetically.

As another example, given the string "google", you should return
"elgoogle".
"""


def shortest_palindrome(s):
    """
    Recursive, memoized construction over the range [i, j] of the
    original string. When s[i] == s[j], they can anchor the outer pair of
    the palindrome directly, so recurse on the inner range. Otherwise one
    character must be inserted: either mirror s[i] onto the far end
    (solve the rest as s[i+1..j], then wrap in s[i] on both sides) or
    mirror s[j] onto the near end (solve s[i..j-1], wrap in s[j]). Both
    candidates keep every original character in its original order --
    only a single new character is added at this level. Whichever
    candidate is shorter wins; ties are broken lexicographically.

    Time Complexity: O(n^2) states, each doing O(n) string concatenation
        -> O(n^3) worst case.
    Space Complexity: O(n^2) for the memo (plus O(n) strings per entry).
    """
    memo = {}

    def build(i, j):
        if i > j:
            return ""
        if i == j:
            return s[i]
        if (i, j) in memo:
            return memo[(i, j)]

        if s[i] == s[j]:
            result = s[i] + build(i + 1, j - 1) + s[j]
        else:
            insert_after = s[i] + build(i + 1, j) + s[i]
            insert_before = s[j] + build(i, j - 1) + s[j]
            if len(insert_after) < len(insert_before):
                result = insert_after
            elif len(insert_before) < len(insert_after):
                result = insert_before
            else:
                result = min(insert_after, insert_before)

        memo[(i, j)] = result
        return result

    if not s:
        return ""
    return build(0, len(s) - 1)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("race", "ecarace"),
        ("google", "elgoogle"),
        ("", ""),
        ("a", "a"),
        ("aa", "aa"),
        ("ab", "aba"),
    ]

    for i, (s, expected) in enumerate(test_cases, 1):
        result = shortest_palindrome(s)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {s!r} | Expected: {expected!r}, Got: {result!r}")


if __name__ == "__main__":
    run_tests()
