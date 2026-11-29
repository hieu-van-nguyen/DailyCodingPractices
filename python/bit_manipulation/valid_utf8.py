"""
This problem was asked by Google.

UTF-8 is a character encoding that maps each symbol to one, two, three, or
four bytes.

For example, the Euro sign, €, corresponds to the three bytes 11100010
10000010 10101100. The rules for mapping characters are as follows:

For a single-byte character, the first bit must be zero.
For an n-byte character, the first byte starts with n ones and a zero. The
other n - 1 bytes all start with 10.
Visually, this can be represented as follows.

 Bytes   |           Byte format
-----------------------------------------------
   1     | 0xxxxxxx
   2     | 110xxxxx 10xxxxxx
   3     | 1110xxxx 10xxxxxx 10xxxxxx
   4     | 11110xxx 10xxxxxx 10xxxxxx 10xxxxxx
Write a program that takes in an array of integers representing byte values,
and returns whether it is a valid UTF-8 encoding.
"""


def is_valid_utf8(data):
    """
    Scans the bytes once, tracking how many continuation bytes (10xxxxxx)
    the current character still needs. With masks:
      - expecting a lead byte: 0xxxxxxx is a whole character; 110xxxxx,
        1110xxxx and 11110xxx start characters of 2, 3 and 4 bytes
        (1, 2 and 3 continuation bytes to come); anything else (a stray
        10xxxxxx, or 11111xxx) cannot start a character;
      - expecting a continuation byte: it must match 10xxxxxx.
    Valid iff every byte fits and no character is left unfinished at the
    end. An empty array encodes no characters and is valid.

    This checks the STRUCTURE in the prompt's table only. It does not apply
    the Unicode-level rules that real decoders add: it accepts overlong
    encodings (such as C0 80 for NUL), surrogate code points and values
    above U+10FFFF, because the prompt's rules allow them.

    Every element must be an integer in 0..255, otherwise ValueError (that
    is not a byte at all, as opposed to an invalid encoding).

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    needed = 0
    for byte in data:
        if not isinstance(byte, int) or not 0 <= byte <= 255:
            raise ValueError(f"{byte!r} is not a byte value")
        if needed:
            if byte & 0xC0 != 0x80:
                return False
            needed -= 1
        elif byte & 0x80 == 0x00:
            continue
        elif byte & 0xE0 == 0xC0:
            needed = 1
        elif byte & 0xF0 == 0xE0:
            needed = 2
        elif byte & 0xF8 == 0xF0:
            needed = 3
        else:
            return False
    return needed == 0


def is_valid_utf8_by_regex(data):
    """Independent oracle: the prompt's table written as a regular expression over raw bytes."""
    import re
    pattern = re.compile(rb"(?:[\x00-\x7f]|[\xc0-\xdf][\x80-\xbf]|[\xe0-\xef][\x80-\xbf]{2}|[\xf0-\xf7][\x80-\xbf]{3})*")
    return pattern.fullmatch(bytes(data)) is not None


# --- Test Suite ---

def run_tests():
    euro = [0b11100010, 0b10000010, 0b10101100]
    print(f"Test 1: {'PASS' if is_valid_utf8(euro) is True else 'FAIL'} | the prompt's Euro sign | Expected: True")
    print(f"Test 2: {'PASS' if is_valid_utf8(list('€'.encode('utf-8'))) is True else 'FAIL'} | the bytes Python produces for the Euro sign match")

    cases = [
        ("empty array", [], True),
        ("ASCII", [72, 105], True),
        ("two-byte character", [0xC3, 0xA9], True),
        ("four-byte character", [0xF0, 0x9F, 0x98, 0x80], True),
        ("mixed lengths", [0x41, 0xC3, 0xA9, 0xE2, 0x82, 0xAC, 0xF0, 0x9F, 0x98, 0x80, 0x7A], True),
        ("stray continuation byte", [0x80], False),
        ("continuation byte after ASCII", [0x41, 0xA9], False),
        ("truncated 2-byte character", [0xC3], False),
        ("truncated 3-byte character", [0xE2, 0x82], False),
        ("truncated 4-byte at the end", [0x41, 0xF0, 0x9F, 0x98], False),
        ("lead byte where a continuation is needed", [0xE2, 0x82, 0x41], False),
        ("5-byte lead 11111000", [0xF8, 0x80, 0x80, 0x80, 0x80], False),
        ("0xFF", [0xFF], False),
        ("two lead bytes in a row", [0xC3, 0xC3, 0xA9], False),
        ("too many continuation bytes", [0xC3, 0xA9, 0xA9], False),
    ]
    test_number = 2
    for name, data, expected in cases:
        test_number += 1
        result = is_valid_utf8(data)
        print(f"Test {test_number}: {'PASS' if result is expected else 'FAIL'} | {name} | Expected: {expected}, Got: {result}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if is_valid_utf8([0xC0, 0x80]) is True and not is_valid_utf8_python([0xC0, 0x80]) else 'FAIL'} | documented leniency: the overlong C0 80 matches the prompt's table, though Python's decoder rejects it")

    test_number += 1
    errors = []
    for data in ([256], [-1], [1.5], ["a"], [None]):
        try:
            is_valid_utf8(data)
            errors.append(data)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | non-byte values raise ValueError | Accepted: {errors}")

    import random
    rng = random.Random(101)
    pool = [0x00, 0x41, 0x7F, 0x80, 0xA9, 0xBF, 0xC0, 0xC3, 0xDF, 0xE0, 0xE2, 0xEF, 0xF0, 0xF4, 0xF7, 0xF8, 0xFF, 0x82, 0xAC, 0x9F, 0x98]

    test_number += 1
    bad, accepted, rejected = [], 0, 0
    for _ in range(5000):
        data = [rng.choice(pool) for _ in range(rng.randint(0, 6))]
        result = is_valid_utf8(data)
        accepted += result
        rejected += not result
        if result != is_valid_utf8_by_regex(data):
            bad.append(data)
    ok = not bad and accepted > 300 and rejected > 300
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 5000 seeded random byte arrays equal the regex form of the prompt's table ({accepted} valid, {rejected} invalid) | Bad: {bad[:2]}")

    test_number += 1
    bad, python_accepts, lenient_only = [], 0, 0
    for _ in range(3000):
        data = [rng.choice(pool + list(range(256))) for _ in range(rng.randint(0, 5))]
        ours, strict = is_valid_utf8(data), is_valid_utf8_python(data)
        python_accepts += strict
        lenient_only += ours and not strict
        if strict and not ours:
            bad.append(data)
    ok = not bad and python_accepts > 100 and lenient_only > 0
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | anything Python's strict decoder accepts is accepted here ({python_accepts} such arrays; {lenient_only} accepted only by the more lenient structural check) | Bad: {bad[:2]}")

    test_number += 1
    bad = []
    for _ in range(1000):
        text = "".join(chr(rng.choice([rng.randint(0x20, 0x7E), rng.randint(0xA0, 0x7FF), rng.randint(0x800, 0xD7FF), rng.randint(0x10000, 0x10FFFF)]))
                       for _ in range(rng.randint(0, 6)))
        if not is_valid_utf8(list(text.encode("utf-8"))):
            bad.append(text)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1000 random strings encoded by Python's own encoder are accepted | Bad: {bad[:2]}")


def is_valid_utf8_python(data):
    """Python's strict decoder, used only as a cross-check in the tests."""
    try:
        bytes(data).decode("utf-8")
        return True
    except UnicodeDecodeError:
        return False


if __name__ == "__main__":
    run_tests()
