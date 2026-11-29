"""
This problem was asked by Amazon.

Given a string s and an integer k, break up the string into multiple
lines such that each line has a length of k or less. You must break it
up so that words don't break across lines. Each line has to have the
maximum possible amount of words. If there's no way to break the text
up, then return null.

You can assume that there are no spaces at the ends of the string and
that there is exactly one space between each word.

For example, given the string "the quick brown fox jumps over the lazy
dog" and k = 10, you should return: ["the quick", "brown fox", "jumps
over", "the lazy", "dog"]. No string in the list has a length of more
than 10.
"""


def wrap_lines(s, k):
    """
    Not the same problem as `text_justification.py` -- there is no space
    padding here, lines are just the greedy maximal run of words that
    fits within k characters (plus the single separating spaces).

    Greedy: walk the words left to right, packing as many as possible
    onto the current line (1 space between consecutive words) before it
    would exceed k, then start a new line. If any single word is longer
    than k, it can never fit on a line by itself, so return None.

    Time Complexity: O(n), where n is the length of s
    Space Complexity: O(n) for the output lines
    """
    words = s.split(' ')

    if any(len(word) > k for word in words):
        return None

    lines = []
    current_line = []
    current_length = 0

    for word in words:
        extra = len(word) if not current_line else len(word) + 1
        if current_length + extra > k:
            lines.append(' '.join(current_line))
            current_line = [word]
            current_length = len(word)
        else:
            current_line.append(word)
            current_length += extra

    if current_line:
        lines.append(' '.join(current_line))

    return lines


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("the quick brown fox jumps over the lazy dog", 10,
         ["the quick", "brown fox", "jumps over", "the lazy", "dog"]),
        ("a", 1, ["a"]),
        ("a b c", 1, ["a", "b", "c"]),
        ("hello", 3, None),                 # word longer than k
        ("one two three", 100, ["one two three"]),
    ]

    for i, (s, k, expected) in enumerate(test_cases, 1):
        result = wrap_lines(s, k)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | s={s!r}, k={k} | Expected: {expected}, Got: {result}")

    # Every line must actually respect the length limit.
    lines = wrap_lines("the quick brown fox jumps over the lazy dog", 10)
    all_within_limit = all(len(line) <= 10 for line in lines)
    print(f"Test 6: {'PASS' if all_within_limit else 'FAIL'} | All lines <= k=10 chars | Lines: {lines}")


if __name__ == "__main__":
    run_tests()
