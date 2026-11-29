"""
This problem was asked by Google.

Given a string of words delimited by spaces, reverse the words in
string. For example, given "hello world here", return "here world hello"

Follow-up: given a mutable string representation, can you perform this
operation in-place?
"""


def reverse_words(s):
    """
    Split on single spaces and join the pieces back in reverse order.
    Splitting on ' ' (rather than any whitespace) keeps empty pieces, so
    runs of repeated spaces survive in mirrored positions.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    return ' '.join(reversed(s.split(' ')))


def _reverse_range(chars, lo, hi):
    while lo < hi:
        chars[lo], chars[hi] = chars[hi], chars[lo]
        lo += 1
        hi -= 1


def reverse_words_in_place(chars):
    """
    Follow-up, for a mutable list of characters: reverse the entire
    buffer (which reverses word order but also spells every word
    backwards), then reverse each word on its own to fix its spelling.
    Only swaps -- no extra buffer.

    Mutates `chars` and returns it.

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    n = len(chars)
    _reverse_range(chars, 0, n - 1)

    i = 0
    while i < n:
        if chars[i] == ' ':
            i += 1
            continue
        j = i
        while j < n and chars[j] != ' ':
            j += 1
        _reverse_range(chars, i, j - 1)
        i = j
    return chars


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("hello world here", "here world hello"),
        ("single", "single"),
        ("", ""),
        ("a b", "b a"),
        ("a  b", "b  a"),           # repeated space preserved in mirrored place
    ]

    test_number = 0
    for s, expected in test_cases:
        test_number += 1
        result = reverse_words(s)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {test_number}: {status} | reverse_words({s!r}) | Expected: {expected!r}, Got: {result!r}")

    for s, expected in test_cases:
        test_number += 1
        chars = list(s)
        result = reverse_words_in_place(chars)
        ok = result is chars and ''.join(chars) == expected
        status = "PASS" if ok else "FAIL"
        print(f"Test {test_number}: {status} | in place {s!r} | Expected: {expected!r}, Got: {''.join(chars)!r}, same object: {result is chars}")


if __name__ == "__main__":
    run_tests()
