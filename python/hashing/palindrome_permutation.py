"""
This problem was asked by Amazon.

Given a string, determine whether any permutation of it is a palindrome.

For example, carrace should return true, since it can be rearranged to
form racecar, which is a palindrome. daily should return false, since
there's no rearrangement that can form a palindrome
"""

from collections import Counter


def can_form_palindrome(s):
    """
    A string can be rearranged into a palindrome exactly when at most one
    character has an odd count: every character needs a partner on the
    other half, except possibly one in the middle (and only when the
    length is odd). Characters are compared exactly, so 'A' and 'a'
    differ and spaces count as characters.

    Time Complexity: O(n)
    Space Complexity: O(k), where k is the number of distinct characters
    """
    odd_counts = sum(1 for count in Counter(s).values() if count % 2 == 1)
    return odd_counts <= 1


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("carrace", True),
        ("daily", False),
        ("", True),
        ("a", True),
        ("aa", True),
        ("ab", False),
        ("aab", True),                 # odd length, one odd count
        ("aabb", True),                # even length, all even counts
        ("aabbc", True),
        ("aabbcd", False),             # two odd counts
        ("Aa", False),                 # case-sensitive
        ("a a", True),                 # the space is a character: a, ' ', a
        ("abcabc", True),
        ("abcabd", False),             # c and d each appear once
    ]

    for i, (s, expected) in enumerate(test_cases, 1):
        result = can_form_palindrome(s)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | s={s!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
