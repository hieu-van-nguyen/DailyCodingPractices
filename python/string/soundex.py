"""
This problem was asked by Grammarly.

Soundex is an algorithm used to categorize phonetically, such that two names
that sound alike but are spelled differently have the same representation.

Soundex maps every name to a string consisting of one letter and three
numbers, like M460.

One version of the algorithm is as follows:

1. Remove consecutive consonants with the same sound (for example, change ck
   -> c).
2. Keep the first letter. The remaining steps only apply to the rest of the
   string.
3. Remove all vowels, including y, w, and h.
4. Replace all consonants with the following digits:
   - b, f, p, v → 1
   - c, g, j, k, q, s, x, z → 2
   - d, t → 3
   - l → 4
   - m, n → 5
   - r → 6
5. If you don't have three numbers yet, append zeros until you do. Keep the
   first three numbers.

Using this scheme, Jackson and Jaxen both map to J250.

Implement Soundex
"""

CODES = {}
for digit, letters in (("1", "bfpv"), ("2", "cgjkqsxz"), ("3", "dt"), ("4", "l"), ("5", "mn"), ("6", "r")):
    for letter in letters:
        CODES[letter] = digit


def soundex(name):
    """
    Follows the prompt's steps literally.
      1. Collapse each run of ADJACENT consonants that share a digit (c, k
         and s in "Jackson" all sound alike) into its first letter. This
         happens on the original spelling, so a vowel, y, w or h between two
         same-sounding consonants keeps them apart (they are not consecutive).
      2. Keep the first letter, upper-cased.
      3. Drop the vowels and y, w, h from the rest.
      4. Turn the remaining consonants into digits.
      5. Pad with zeros (or cut) to exactly three digits.
    Case and any non-letters (spaces, apostrophes, hyphens, accents are NOT
    transliterated: they are simply skipped) are ignored. A name with no
    letters raises ValueError.

    This is the prompt's variant. The classic NARA/Knuth rules differ in small
    ways (for example h and w do not separate same-sounding consonants there),
    so "Ashcraft" is A226 here, and A261 in the classic version.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    letters = [c for c in name.lower() if "a" <= c <= "z"]
    if not letters:
        raise ValueError("the name must contain at least one letter")
    collapsed = [letters[0]]
    for letter in letters[1:]:
        previous = collapsed[-1]
        if letter in CODES and previous in CODES and CODES[letter] == CODES[previous]:
            continue
        collapsed.append(letter)
    digits = "".join(CODES[c] for c in collapsed[1:] if c in CODES)
    return collapsed[0].upper() + (digits + "000")[:3]


def soundex_by_scanning(name):
    """
    Independent oracle: one left-to-right pass over the letters that keeps
    the "digit of the previous letter" in a variable instead of building
    intermediate lists, written differently from soundex().
    """
    first, output, previous_digit = None, "", None
    for char in name.lower():
        if not ("a" <= char <= "z"):
            continue
        digit = CODES.get(char)                       # None for vowels, y, w, h
        if first is None:
            first, previous_digit = char.upper(), digit
            continue
        if digit is not None and digit != previous_digit:
            output += digit
        previous_digit = digit
    if first is None:
        raise ValueError("no letters")
    return first + (output + "000")[:3]


# --- Test Suite ---

def run_tests():
    print(f"Test 1: {'PASS' if soundex('Jackson') == 'J250' and soundex('Jaxen') == 'J250' else 'FAIL'} | prompt example: Jackson and Jaxen both map to J250 | Got: {soundex('Jackson')}, {soundex('Jaxen')}")

    test_cases = [
        ("Robert", "R163"), ("Rupert", "R163"), ("Rubin", "R150"), ("Tymczak", "T522"), ("Pfister", "P236"),
        ("Lee", "L000"), ("A", "A000"), ("Smith", "S530"), ("Smythe", "S530"), ("Ashcraft", "A226"),
        ("Honeyman", "H555"), ("Washington", "W252"), ("Lloyd", "L300"), ("Gutierrez", "G362"),
    ]
    test_number = 1
    for name, expected in test_cases:
        test_number += 1
        result = soundex(name)
        print(f"Test {test_number}: {'PASS' if result == expected == soundex_by_scanning(name) else 'FAIL'} | {name} | Expected: {expected}, Got: {result}, scanning: {soundex_by_scanning(name)}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if soundex('JACKSON') == soundex('jackson') == soundex('  Jack-son ') == 'J250' else 'FAIL'} | case, spaces and hyphens do not matter")

    test_number += 1
    errors = []
    for bad in ("", "123", " - "):
        try:
            soundex(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | a name with no letters raises ValueError | Accepted: {errors}")

    import random
    test_number += 1
    rng = random.Random(156)
    bad, formats = [], set()
    for _ in range(3000):
        name = "".join(rng.choice("abcdefghijklmnopqrstuvwxyz") for _ in range(rng.randint(1, 10)))
        result = soundex(name)
        formats.add(len(result))
        if (result != soundex_by_scanning(name) or len(result) != 4 or not result[0].isupper() or not result[1:].isdigit()
                or result[0] != name[0].upper()):
            bad.append(name)
    print(f"Test {test_number}: {'PASS' if not bad and formats == {4} else 'FAIL'} | 3000 seeded random names: always one letter + three digits, first letter kept, and the two implementations agree | Bad: {bad[:3]}")


if __name__ == "__main__":
    run_tests()
