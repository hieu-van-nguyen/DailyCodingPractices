"""
This problem was asked by Paypal.

Read this Wikipedia article on Base64 encoding.

Implement a function that converts a hex string to base64.

For example, the string:

deadbeef
should produce:

3q2+7w==

This problem was asked by Google.

Yesterday you implemented a function that encodes a hexadecimal string into Base64.

Write a function to decode a Base64 string back to a hexadecimal string.

For example, the following string:

3q2+7w==
should produce:

deadbeef
"""

ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"
_INDEX = {char: index for index, char in enumerate(ALPHABET)}
_HEX = "0123456789abcdef"


def hex_to_base64(hex_string):
    """
    Base64 packs every 3 bytes (24 bits) into 4 characters of 6 bits each.
      1. Turn each pair of hex digits into one byte.
      2. For each group of 3 bytes, glue them into a 24-bit number and cut it
         into four 6-bit values, each an index into the 64-character alphabet.
      3. A final group of 1 byte gives 2 characters and is padded with '==';
         a final group of 2 bytes gives 3 characters and one '='.
    deadbeef -> bytes DE AD BE EF -> '3q2+' for DE AD BE, then EF alone
    -> '7w' + '==' = 3q2+7w==.

    Hex digits may be upper or lower case. An odd number of digits or a
    non-hex character raises ValueError. No base64 or binascii module is used.

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    if len(hex_string) % 2:
        raise ValueError("a hex string needs an even number of digits")
    try:
        data = [int(hex_string[i:i + 2], 16) for i in range(0, len(hex_string), 2)]
    except ValueError:
        raise ValueError("not a hexadecimal string") from None
    if any(c in "+- _" for c in hex_string):
        raise ValueError("not a hexadecimal string")      # int() accepts signs, spaces and underscores
    output = []
    for start in range(0, len(data), 3):
        chunk = data[start:start + 3]
        padding = 3 - len(chunk)
        bits = int.from_bytes(bytes(chunk) + b"\x00" * padding, "big")
        for shift in (18, 12, 6, 0)[:4 - padding]:
            output.append(ALPHABET[(bits >> shift) & 63])
        output.append("=" * padding)
    return "".join(output)


def base64_to_hex(encoded):
    """
    The inverse: every 4 characters hold 24 bits, i.e. 3 bytes.
      1. Validate: the length is a multiple of 4, '=' appears only as 1 or
         2 padding characters at the very end, and everything else is in the
         alphabet.
      2. Look each character up to get its 6 bits, join the four values into
         a 24-bit number and split it into 3 bytes; with '==' keep only the
         first byte, with '=' the first two.
      3. Write every byte as two lowercase hex digits.
    3q2+7w== -> DE AD BE EF -> deadbeef.

    Raises ValueError for any malformed input (bad length, characters
    outside the alphabet, misplaced padding).

    Time Complexity: O(n)
    Space Complexity: O(n)
    """
    if len(encoded) % 4:
        raise ValueError("a base64 string has a length that is a multiple of 4")
    padding = len(encoded) - len(encoded.rstrip("="))
    if padding > 2:
        raise ValueError("too much padding")
    body = encoded[:len(encoded) - padding]
    if any(char not in _INDEX for char in body):
        raise ValueError("invalid base64 character")
    result = []
    for start in range(0, len(encoded), 4):
        quad = encoded[start:start + 4]
        values = [_INDEX[c] for c in quad if c != "="]
        bits = 0
        for value in values:
            bits = bits << 6 | value
        bits <<= 6 * (4 - len(values))
        for byte in bits.to_bytes(3, "big")[:len(values) * 6 // 8]:
            result.append(_HEX[byte >> 4] + _HEX[byte & 15])
    return "".join(result)


# --- Test Suite ---

def run_tests():
    import base64
    import random

    result = hex_to_base64("deadbeef")
    print(f"Test 1: {'PASS' if result == '3q2+7w==' else 'FAIL'} | prompt example: deadbeef -> 3q2+7w== | Got: {result}")

    result = base64_to_hex("3q2+7w==")
    print(f"Test 2: {'PASS' if result == 'deadbeef' else 'FAIL'} | prompt example: 3q2+7w== -> deadbeef | Got: {result}")

    test_cases = [("", ""), ("00", "AA=="), ("ff", "/w=="), ("0000", "AAA="), ("ffff", "//8="), ("000000", "AAAA"), ("ffffff", "////"),
                  ("4d616e", "TWFu"), ("4d61", "TWE="), ("4d", "TQ=="), ("DEADBEEF", "3q2+7w==")]
    test_number = 2
    for hex_text, expected in test_cases:
        test_number += 1
        result = hex_to_base64(hex_text)
        print(f"Test {test_number}: {'PASS' if result == expected == base64.b64encode(bytes.fromhex(hex_text)).decode() else 'FAIL'} | {hex_text!r} | Expected: {expected!r}, Got: {result!r}")

    test_number += 1
    outcomes = []
    for bad in ("abc", "zz", "0g", "+1", " 1", "1_", "-1"):
        try:
            hex_to_base64(bad)
            outcomes.append(bad)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not outcomes else 'FAIL'} | odd length and non-hex input (including signs, spaces, underscores) raise ValueError | Accepted: {outcomes}")

    test_number += 1
    outcomes = []
    for bad in ("abc", "ab", "a===", "====", "ab=c", "=abc", "ab!d", "ab d", "ab-_", "A===", "ébcd"):
        try:
            base64_to_hex(bad)
            outcomes.append(bad)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not outcomes else 'FAIL'} | bad length, bad characters and misplaced padding raise ValueError when decoding | Accepted: {outcomes}")

    test_number += 1
    rng = random.Random(186)
    bad = []
    for _ in range(2000):
        data = bytes(rng.randrange(256) for _ in range(rng.randint(0, 40)))
        hex_text = data.hex()
        encoded = hex_to_base64(hex_text)
        if encoded != base64.b64encode(data).decode() or base64_to_hex(encoded) != hex_text:
            bad.append(hex_text)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 2000 seeded random byte strings (every length mod 3): encoding equals the base64 module and decoding returns the original hex | Bad: {bad[:1]}")

    test_number += 1
    data = bytes(range(256)) * 400
    ok = hex_to_base64(data.hex()) == base64.b64encode(data).decode() and base64_to_hex(base64.b64encode(data).decode()) == data.hex()
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 102400 bytes round trip")


if __name__ == "__main__":
    run_tests()
