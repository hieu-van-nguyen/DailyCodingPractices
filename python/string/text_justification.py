"""
This problem was asked by Palantir.

Write an algorithm to justify text. Given a sequence of words and an
integer line length k, return a list of strings which represents each
line, fully justified.

More specifically, you should have as many words as possible in each
line. There should be at least one space between each word. Pad extra
spaces when necessary so that each line has exactly length k. Spaces
should be distributed as equally as possible, with the extra spaces, if
any, distributed starting from the left.

If you can only fit one word on a line, then you should pad the
right-hand side with spaces.

Each word is guaranteed not to be longer than k.

For example, given the list of words
["the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"]
and k = 16, you should return the following:

["the  quick brown",  # 1 extra space on the left
 "fox  jumps  over",  # 2 extra spaces distributed evenly
 "the   lazy   dog"]  # 4 extra spaces distributed evenly
"""


def justify(words, k):
    """
    Greedily packs as many words as fit on each line (word lengths plus
    one mandatory space per gap), then distributes k minus the words'
    total length across the gaps as evenly as possible, giving the
    left-most gaps the extra space when it doesn't divide evenly. Every
    line -- including the last -- is justified this way; a single-word
    line has no gaps to distribute into, so it is simply padded on the
    right.

    Time Complexity: O(n * k) where n is the number of words
    Space Complexity: O(n) for the output lines
    """
    lines = []
    i = 0
    n = len(words)

    while i < n:
        line_words = [words[i]]
        length = len(words[i])
        i += 1

        while i < n and length + 1 + len(words[i]) <= k:
            length += 1 + len(words[i])
            line_words.append(words[i])
            i += 1

        gaps = len(line_words) - 1
        if gaps == 0:
            lines.append(line_words[0] + " " * (k - len(line_words[0])))
            continue

        total_spaces = k - sum(len(w) for w in line_words)
        base, extra = divmod(total_spaces, gaps)

        parts = [line_words[0]]
        for gap_index in range(gaps):
            spaces = base + (1 if gap_index < extra else 0)
            parts.append(" " * spaces)
            parts.append(line_words[gap_index + 1])

        lines.append("".join(parts))

    return lines


# --- Test Suite ---

def run_tests():
    test_cases = [
        (
            ["the", "quick", "brown", "fox", "jumps", "over", "the", "lazy", "dog"],
            16,
            ["the  quick brown", "fox  jumps  over", "the   lazy   dog"],
        ),
        (["a"], 5, ["a    "]),                      # single word, right-padded
        (["hi", "there"], 10, ["hi   there"]),       # single line, extra space at the (only) gap
        ([], 10, []),                                 # no words at all
    ]

    for i, (words, k, expected) in enumerate(test_cases, 1):
        result = justify(words, k)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {words}, k={k} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
