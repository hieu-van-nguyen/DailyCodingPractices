"""
This problem was asked by Slack.

You are given a string formed by concatenating several words corresponding to
the integers zero through nine and then anagramming.

For example, the input could be 'niesevehrtfeev', which is an anagram of
'threefiveseven'. Note that there can be multiple instances of each integer.

Given this string, return the original integers in sorted order. In the
example above, this would be 357
"""

from collections import Counter

WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]

# (digit, a letter that identifies it among the digits not yet removed)
DECODE_ORDER = [
    (0, "z"), (2, "w"), (4, "u"), (6, "x"), (8, "g"),      # letters unique to one word
    (1, "o"), (3, "h"), (5, "f"), (7, "s"), (9, "i"),      # unique once the earlier digits are gone
]


def original_digits(scrambled):
    """
    Each digit is recognised by a letter that no other remaining word has:
      z only in zero, w only in two, u only in four, x only in six, g only in eight;
      after those are removed: o only in one, h only in three (eight is gone),
      f only in five (four is gone), s only in seven (six is gone) and i only in
      nine (five, six, eight are gone).
    Count the identifying letter, subtract that many copies of the whole word
    from the letter counts, and move on. Returns the digits in sorted order
    as a string ('niesevehrtfeev' -> '357'; the empty string -> '').

    Raises ValueError if the string contains anything but lower-case letters
    or is not an anagram of concatenated digit words (a word's letters
    cannot be removed, or letters are left over at the end).

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    if not isinstance(scrambled, str) or not scrambled.isascii() or not scrambled.isalpha() and scrambled != "":
        raise ValueError("expected a string of lower-case letters")
    letters = Counter(scrambled)
    if any(not ("a" <= letter <= "z") for letter in letters):
        raise ValueError("expected a string of lower-case letters")
    copies = [0] * 10
    for digit, marker in DECODE_ORDER:
        times = letters[marker]
        copies[digit] = times
        for letter in WORDS[digit]:
            letters[letter] -= times
            if letters[letter] < 0:
                raise ValueError("not an anagram of digit words")
    if any(letters.values()):
        raise ValueError("not an anagram of digit words")
    return "".join(str(digit) * times for digit, times in enumerate(copies))


def original_digits_by_search(scrambled):
    """
    Independent oracle: exhaustive search over how many copies of each word
    to remove (words tried in increasing digit order), with memoisation on
    the remaining letter counts. Returns the digit string or None when no
    decomposition exists.
    """
    from functools import lru_cache
    letters = Counter(scrambled)
    keys = sorted(set("".join(WORDS)) | set(letters))
    word_counts = [Counter(word) for word in WORDS]

    @lru_cache(maxsize=None)
    def solve(remaining, first_digit):
        if not any(remaining):
            return ""
        for digit in range(first_digit, 10):
            need = word_counts[digit]
            after = tuple(have - need[key] for have, key in zip(remaining, keys))
            if min(after) < 0:
                continue
            rest = solve(after, digit)
            if rest is not None:
                return str(digit) + rest
        return None

    return solve(tuple(letters[key] for key in keys), 0)


# --- Test Suite ---

def run_tests():
    import random

    result = original_digits("niesevehrtfeev")
    print(f"Test 1: {'PASS' if result == '357' else 'FAIL'} | prompt example: 'niesevehrtfeev' | Expected: 357, Got: {result}")

    test_cases = [
        ("", ""),
        ("zero", "0"),
        ("orez", "0"),
        ("owt", "2"),
        ("eno" + "owt", "12"),
        ("enin", "9"),
        ("eightnineeight"[::-1], "889"),
        ("".join(WORDS)[::-1], "0123456789"),
        ("zeroone"[::-1], "01"),
        ("nnnniiee", "99"),
    ]
    test_number = 1
    for text, expected in test_cases:
        test_number += 1
        result = original_digits(text)
        print(f"Test {test_number}: {'PASS' if result == expected == original_digits_by_search(text) else 'FAIL'} | {text!r} | Expected: {expected!r}, Got: {result!r}")

    test_number += 1
    rng = random.Random(163)
    bad, seen = [], set()
    for _ in range(3000):
        digits = [rng.randrange(10) for _ in range(rng.randint(0, 12))]
        letters = list("".join(WORDS[d] for d in digits))
        rng.shuffle(letters)
        text = "".join(letters)
        seen.update(digits)
        if original_digits(text) != "".join(map(str, sorted(digits))):
            bad.append(text)
    print(f"Test {test_number}: {'PASS' if not bad and len(seen) == 10 else 'FAIL'} | 3000 seeded random multisets of digit words, shuffled: the sorted digits are recovered | Bad: {bad[:2]}")

    test_number += 1
    bad = []
    for _ in range(600):
        digits = [rng.randrange(10) for _ in range(rng.randint(1, 4))]
        letters = list("".join(WORDS[d] for d in digits))
        rng.shuffle(letters)
        text = "".join(letters)
        if original_digits(text) != original_digits_by_search(text):
            bad.append(text)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 600 short cases agree with the exhaustive-search decoder | Bad: {bad[:2]}")

    test_number += 1
    invalid = ["abc", "zer", "zeroo", "onee", "tw", "x", "ninee", "threeone"[:-1], "ZERO", "ze ro", "0", "zero1"]
    accepted = []
    for text in invalid:
        try:
            original_digits(text)
            accepted.append(text)
        except ValueError:
            pass
    agree = all(original_digits_by_search(t) is None for t in invalid if t.isalpha() and t.islower())
    print(f"Test {test_number}: {'PASS' if not accepted and agree else 'FAIL'} | strings that are not anagrams of digit words (or not lower-case letters) raise ValueError; the search oracle finds no decomposition for the letter-only ones | Accepted: {accepted}")

    test_number += 1
    errors = []
    for bad_input in (None, 357, ["zero"]):
        try:
            original_digits(bad_input)
            errors.append(bad_input)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | non-string input raises ValueError | Accepted: {errors}")

    test_number += 1
    text = "".join(WORDS[d] * 20_000 for d in range(10))
    result = original_digits(text)
    print(f"Test {test_number}: {'PASS' if result == ''.join(str(d) * 20_000 for d in range(10)) else 'FAIL'} | 200000 digit words (about 750000 letters) in linear time")


if __name__ == "__main__":
    run_tests()
