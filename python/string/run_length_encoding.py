"""
This problem was asked by Amazon.

Run-length encoding is a fast and simple method of encoding strings. The
basic idea is to represent repeated successive characters as a single
count and character. For example, the string "AAAABBBCCDAA" would be
encoded as "4A3B2C1D2A".

Implement run-length encoding and decoding. You can assume the string to
be encoded have no digits and consists solely of alphabetic characters.
You can assume the string to be decoded is valid.
"""


def encode(s):
    """
    Single pass, tracking the current run's character and length; flush
    "<count><char>" to the output whenever the run breaks (or at the end
    of the string).

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    if not s:
        return ""

    parts = []
    current = s[0]
    count = 1

    for char in s[1:]:
        if char == current:
            count += 1
        else:
            parts.append(f"{count}{current}")
            current = char
            count = 1

    parts.append(f"{count}{current}")
    return "".join(parts)


def decode(s):
    """
    Single pass, accumulating consecutive digit characters into a
    (possibly multi-digit) count before reading the single letter that
    terminates the run and repeating it that many times.

    Time Complexity: O(n) where n is the length of the decoded output
    Space Complexity: O(n)
    """
    parts = []
    count = 0

    for char in s:
        if char.isdigit():
            count = count * 10 + int(char)
        else:
            parts.append(char * count)
            count = 0

    return "".join(parts)


# --- Test Suite ---

def run_tests():
    encode_cases = [
        ("AAAABBBCCDAA", "4A3B2C1D2A"),
        ("", ""),
        ("A", "1A"),
        ("ABCD", "1A1B1C1D"),
        ("AAAAAAAAAAAA", "12A"),  # 12 As -- exercises multi-digit counts
    ]

    for i, (s, expected) in enumerate(encode_cases, 1):
        result = encode(s)
        status = "PASS" if result == expected else "FAIL"
        print(f"Encode Test {i}: {status} | Input: {s!r} | Expected: {expected!r}, Got: {result!r}")

    decode_cases = [
        ("4A3B2C1D2A", "AAAABBBCCDAA"),
        ("", ""),
        ("1A", "A"),
        ("1A1B1C1D", "ABCD"),
        ("12A", "AAAAAAAAAAAA"),  # multi-digit count must be accumulated, not just the last digit
    ]

    for i, (s, expected) in enumerate(decode_cases, 1):
        result = decode(s)
        status = "PASS" if result == expected else "FAIL"
        print(f"Decode Test {i}: {status} | Input: {s!r} | Expected: {expected!r}, Got: {result!r}")


if __name__ == "__main__":
    run_tests()
