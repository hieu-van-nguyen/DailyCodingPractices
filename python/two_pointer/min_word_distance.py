"""
Find an efficient algorithm to find the smallest distance (measured in
number of words) between any two given words in a string.

For example, given words "hello", and "world" and a text content of
"dog cat hello cat dog dog hello cat world", return 1 because there's
only one word "cat" in between the two words.
"""


def min_word_distance(text, word1, word2):
    """
    Single pass, remembering only the most recent position of each
    target word. Whenever one of them appears, compare it with the last
    position of the *other* word: that's the closest earlier occurrence
    of the other word, so checking at every occurrence covers every
    candidate pair. Distance is the number of words strictly between the
    two, i.e. |position difference| - 1.

    If word1 and word2 are the same word, the answer is the smallest gap
    between two different occurrences of it. Returns None if either word
    is absent (or a repeated word occurs only once). Matching is exact
    and case-sensitive on whitespace-separated words.

    Time Complexity: O(n)
    Space Complexity: O(1) beyond the split words
    """
    words = text.split()
    last1 = last2 = None
    best = None

    for position, word in enumerate(words):
        if word1 == word2:
            if word == word1:
                if last1 is not None:
                    gap = position - last1 - 1
                    best = gap if best is None else min(best, gap)
                last1 = position
            continue

        if word == word1:
            last1 = position
            if last2 is not None:
                gap = position - last2 - 1
                best = gap if best is None else min(best, gap)
        elif word == word2:
            last2 = position
            if last1 is not None:
                gap = position - last1 - 1
                best = gap if best is None else min(best, gap)

    return best


# --- Test Suite ---

def run_tests():
    text = "dog cat hello cat dog dog hello cat world"
    test_cases = [
        (text, "hello", "world", 1),
        (text, "world", "hello", 1),          # argument order doesn't matter
        ("a b", "a", "b", 0),                 # adjacent words
        ("a x y z b", "a", "b", 3),
        ("a x b y a", "a", "b", 1),           # both 'a's are one word away from 'b'
        ("a b x x x a", "a", "b", 0),
        (text, "hello", "missing", None),
        (text, "missing", "hello", None),
        ("", "a", "b", None),
        ("a x a", "a", "a", 1),               # same word: gap between its two occurrences
        ("a a", "a", "a", 0),
        ("a x y", "a", "a", None),            # one occurrence can't pair with itself
        ("hello world", "hell", "world", None),   # substring is not a word match
    ]

    for i, (txt, w1, w2, expected) in enumerate(test_cases, 1):
        result = min_word_distance(txt, w1, w2)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | text={txt!r}, {w1!r} vs {w2!r} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
