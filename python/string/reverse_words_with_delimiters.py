"""
This problem was asked by Facebook.

Given a string and a set of delimiters, reverse the words in the string
while maintaining the relative order of the delimiters. For example,
given "hello/world:here", return "here/world:hello"

Follow-up: Does your solution work for the following cases:
"hello/world:here/", "hello//world:here"
"""


def reverse_words_keep_delimiters(s, delimiters):
    """
    Split the string into alternating tokens: runs of word characters and
    runs of delimiter characters (a run of several consecutive
    delimiters is one token, so "//" is kept intact). Then reverse only
    the *word* tokens and write them back into the word slots, leaving
    every delimiter token exactly where it was. Leading and trailing
    delimiters are just delimiter tokens at the ends, so they survive
    too.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    delimiter_set = set(delimiters)

    tokens = []   # (is_delimiter, text)
    run = []
    run_is_delimiter = None
    for ch in s:
        is_delimiter = ch in delimiter_set
        if run and is_delimiter != run_is_delimiter:
            tokens.append((run_is_delimiter, ''.join(run)))
            run = []
        run_is_delimiter = is_delimiter
        run.append(ch)
    if run:
        tokens.append((run_is_delimiter, ''.join(run)))

    words = iter([text for is_delimiter, text in tokens if not is_delimiter][::-1])
    return ''.join(text if is_delimiter else next(words) for is_delimiter, text in tokens)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("hello/world:here", "/:", "here/world:hello"),
        ("hello/world:here/", "/:", "here/world:hello/"),     # trailing delimiter
        ("hello//world:here", "/:", "here//world:hello"),     # consecutive delimiters
        ("/hello:world", "/:", "/world:hello"),               # leading delimiter
        ("", "/:", ""),
        ("abc", "/:", "abc"),                                 # no delimiters at all
        ("//", "/:", "//"),                                   # only delimiters
        ("a b,c", " ,", "c b,a"),
    ]

    for i, (s, delimiters, expected) in enumerate(test_cases, 1):
        result = reverse_words_keep_delimiters(s, delimiters)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | s={s!r}, delimiters={delimiters!r} | Expected: {expected!r}, Got: {result!r}")


if __name__ == "__main__":
    run_tests()
