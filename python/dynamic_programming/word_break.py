"""
This problem was asked by Microsoft.

Given a dictionary of words and a string made up of those words (no
spaces), return the original sentence in a list. If there is more than
one possible reconstruction, return any of them. If there is no possible
reconstruction, then return null.

For example, given the set of words 'quick', 'brown', 'the', 'fox', and
the string "thequickbrownfox", you should return
['the', 'quick', 'brown', 'fox'].

Given the set of words 'bed', 'bath', 'bedbath', 'and', 'beyond', and the
string "bedbathandbeyond", return either
['bed', 'bath', 'and', 'beyond'] or ['bedbath', 'and', 'beyond'].
"""


def word_break(s, words):
    """
    Top-down search with memoization keyed on the starting index. At each
    index, try every prefix of the remaining suffix that is a dictionary
    word; if the rest of the string can also be broken up, we have a
    reconstruction. Failed indices are memoized as None so we never
    re-explore a dead suffix.

    Time Complexity: O(n^2) states (start index) times O(n) work per
        state to slice/check prefixes -> O(n^3) worst case.
    Space Complexity: O(n) for the memo and recursion stack.
    """
    memo = {}

    def helper(start):
        if start == len(s):
            return []
        if start in memo:
            return memo[start]

        result = None
        for end in range(start + 1, len(s) + 1):
            word = s[start:end]
            if word in words:
                rest = helper(end)
                if rest is not None:
                    result = [word] + rest
                    break

        memo[start] = result
        return result

    return helper(0)


# --- Test Suite ---

def run_tests():
    words1 = {'quick', 'brown', 'the', 'fox'}
    words2 = {'bed', 'bath', 'bedbath', 'and', 'beyond'}
    words3 = {'a', 'aa'}

    test_cases = [
        ("thequickbrownfox", words1, ['the', 'quick', 'brown', 'fox']),
        ("bedbathandbeyond", words2, None),  # checked specially below (2 valid answers)
        ("aaab", words3, None),              # no valid reconstruction
        ("", words1, []),                    # empty string reconstructs to no words
    ]

    for i, (s, words, expected) in enumerate(test_cases, 1):
        result = word_break(s, words)
        if s == "bedbathandbeyond":
            ok = result in (['bed', 'bath', 'and', 'beyond'], ['bedbath', 'and', 'beyond'])
            status = "PASS" if ok else "FAIL"
            print(f"Test {i}: {status} | Input: {s!r} | Got: {result}")
            continue
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {s!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
