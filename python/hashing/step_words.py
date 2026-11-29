"""
This problem was asked by Pivotal.

A step word is formed by taking a given word, adding a letter, and
anagramming the result. For example, starting with the word "APPLE", you
can add an "A" and anagram to get "APPEAL".

Given a dictionary of words and an input word, create a function that
returns all valid step words.
"""

from collections import Counter


def step_words(dictionary, word):
    """
    A dictionary word is a step word of `word` exactly when it is one
    letter longer and its multiset of letters contains all of the input's
    letters plus one extra. Compare letter counts rather than trying every
    added letter and every anagram: subtracting the input's counts from the
    candidate's must leave exactly one letter, and the input must have
    nothing left over. An anagram may be the identity arrangement, so
    "APPLES" (APPLE plus S, in order) counts.

    Matching is case-insensitive; words are returned as spelled in the
    dictionary, in dictionary order, without duplicates.

    Time Complexity: O(D * L) for D dictionary words of length about L
    Space Complexity: O(alphabet) per comparison
    """
    target = Counter(word.lower())
    size = len(word) + 1
    found, seen = [], set()
    for candidate in dictionary:
        if len(candidate) != size or candidate in seen:
            continue
        counts = Counter(candidate.lower())
        if not (target - counts) and sum((counts - target).values()) == 1:
            found.append(candidate)
            seen.add(candidate)
    return found


def step_words_by_trying_letters(dictionary, word):
    """Independent oracle: add each letter a-z to the word, sort the letters, and compare with sorted dictionary words."""
    import string
    reachable = {"".join(sorted(word.lower() + letter)) for letter in string.ascii_lowercase}
    found, seen = [], set()
    for candidate in dictionary:
        if "".join(sorted(candidate.lower())) in reachable and len(candidate) == len(word) + 1 and candidate not in seen:
            found.append(candidate)
            seen.add(candidate)
    return found


# --- Test Suite ---

def run_tests():
    dictionary = ["APPEAL", "APPLES", "APPLE", "LAPPED", "PAPALE", "ORANGE", "PEAL", "PAPERS", "APPLY"]
    result = step_words(dictionary, "APPLE")
    expected = ["APPEAL", "APPLES", "LAPPED", "PAPALE"]
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | prompt word APPLE (APPEAL = APPLE + A) | Expected: {expected}, Got: {result}")

    result = step_words(["ABC", "ABCD", "ABDC", "XBCD", "ABCDE"], "ABC")
    print(f"Test 2: {'PASS' if result == ['ABCD', 'ABDC'] else 'FAIL'} | same letters plus D, in any order | Got: {result}")

    print(f"Test 3: {'PASS' if step_words(dictionary, 'ZZZZ') == [] else 'FAIL'} | no step words")
    print(f"Test 4: {'PASS' if step_words([], 'APPLE') == [] else 'FAIL'} | empty dictionary")

    result = step_words(["aa", "ab", "ba"], "a")
    print(f"Test 5: {'PASS' if result == ['aa', 'ab', 'ba'] else 'FAIL'} | a one-letter word | Got: {result}")

    result = step_words(["Apples", "APPLES", "apples"], "apple")
    print(f"Test 6: {'PASS' if result == ['Apples', 'APPLES', 'apples'] else 'FAIL'} | case-insensitive, original spelling kept | Got: {result}")

    result = step_words(["APPLES", "APPLES"], "APPLE")
    print(f"Test 7: {'PASS' if result == ['APPLES'] else 'FAIL'} | duplicates in the dictionary appear once | Got: {result}")

    ok = step_words(["ABB"], "AB") == ["ABB"] and step_words(["AAB"], "AB") == ["AAB"] and step_words(["ABC"], "AA") == []
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | repeated letters need the right counts (ABB from AB, but not ABC from AA)")

    import random
    rng = random.Random(94)
    bad = []
    for _ in range(500):
        word = "".join(rng.choice("abc") for _ in range(rng.randint(1, 4)))
        dictionary = ["".join(rng.choice("abcd") for _ in range(rng.randint(1, 6))) for _ in range(12)]
        if step_words(dictionary, word) != step_words_by_trying_letters(dictionary, word):
            bad.append((word, dictionary))
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | 500 seeded random cases match the add-a-letter-and-sort oracle | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
