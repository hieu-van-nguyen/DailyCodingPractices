"""
This problem was asked by Nest.

Create a basic sentence checker that takes in a stream of characters and
determines whether they form valid sentences. If a sentence is valid, the
program should print it out.

We can consider a sentence valid if it conforms to the following rules:

The sentence must start with a capital letter, followed by a lowercase
letter or a space.
All other characters must be lowercase letters, separators (,,;,:) or
terminal marks (.,?,!,‽).
There must be a single space between each word.
The sentence must end with a terminal mark immediately following a word.
"""

import re

TERMINAL_MARKS = ".?!‽"
SEPARATORS = ",;:"

# A capital letter that is followed by lowercase letters, or by a space when it is a one-letter word;
# then any number of (optional separator, single space, lowercase word); then the terminal mark.
SENTENCE = re.compile(rf"[A-Z](?:[a-z]+|(?= ))(?:[{SEPARATORS}]? [a-z]+)*[{re.escape(TERMINAL_MARKS)}]")


def is_valid_sentence(text):
    """True if `text` (ending with its terminal mark) satisfies every rule."""
    return SENTENCE.fullmatch(text) is not None


def valid_sentences(characters):
    """
    Reads a stream of characters (any iterable, consumed one at a time)
    and yields each valid sentence as soon as its terminal mark arrives.

    The stream is cut into candidate sentences at every terminal mark;
    whitespace between candidates is skipped. A candidate that breaks a rule
    is simply discarded (and the checker carries on with what follows it).
    Text that never reaches a terminal mark is not a sentence and is not
    yielded. Only one candidate is held in memory at a time.

    Time Complexity: O(total characters)
    Space Complexity: O(length of the longest candidate)
    """
    buffer = []
    for char in characters:
        if not buffer and char.isspace():
            continue
        buffer.append(char)
        if char in TERMINAL_MARKS:
            candidate = "".join(buffer)
            buffer = []
            if is_valid_sentence(candidate):
                yield candidate


def check_stream(characters):
    """Prints each valid sentence from the stream, as the prompt asks."""
    for sentence in valid_sentences(characters):
        print(sentence)


# --- Test Suite ---

def run_tests():
    cases = [
        ("Hello world.", ["Hello world."]),
        ("hello world.", []),                                  # must start with a capital
        ("Hello  world.", []),                                 # two spaces
        ("Hello world", []),                                   # never terminated
        ("Hello, world!", ["Hello, world!"]),
        ("Hello world .", []),                                 # the mark must follow a word directly
        ("Is it? Yes it is!", ["Is it?", "Yes it is!"]),
        ("bad one. Good one.", ["Good one."]),
        ("Ok‽", ["Ok‽"]),
        ("I am here.", ["I am here."]),                        # a one-letter first word, then a space
        ("A.", []),                                            # a capital must be followed by a lowercase letter or a space
        ("Hello World.", []),                                  # a capital inside a sentence
        ("One; two: three, four.", ["One; two: three, four."]),
        ("Hi.Bye.", ["Hi.", "Bye."]),
        ("Hello world.\nSecond line here!", ["Hello world.", "Second line here!"]),
        ("Hello1 world.", []),                                 # digits are not allowed
        ("Hello ,world.", []),                                 # a separator belongs right after a word
        ("Wait... what.", ["Wait."]),                           # "Wait." is a sentence; ".." and " what." are not
    ]

    test_number = 0
    for text, expected in cases:
        test_number += 1
        result = list(valid_sentences(text))
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {text!r} | Expected: {expected}, Got: {result}")

    test_number += 1
    def character_stream():
        yield from "Streams work. "
        yield from "So do generators!"

    ok = list(valid_sentences(character_stream())) == ["Streams work.", "So do generators!"]
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | the input may be a one-shot generator of characters")

    import io
    from contextlib import redirect_stdout
    test_number += 1
    buffer = io.StringIO()
    with redirect_stdout(buffer):
        check_stream("First one. second one. Third one?")
    print(f"Test {test_number}: {'PASS' if buffer.getvalue() == 'First one.' + chr(10) + 'Third one?' + chr(10) else 'FAIL'} | check_stream prints only the valid sentences")

    test_number += 1
    seen_before_end = []
    def slow():
        for char in "Early one. Late":
            seen_before_end.append(char)
            yield char
    iterator = valid_sentences(slow())
    first = next(iterator)
    print(f"Test {test_number}: {'PASS' if first == 'Early one.' and len(seen_before_end) == len('Early one.') else 'FAIL'} | a sentence is yielded as soon as its mark arrives, without reading further | Read {len(seen_before_end)} characters")


if __name__ == "__main__":
    run_tests()
