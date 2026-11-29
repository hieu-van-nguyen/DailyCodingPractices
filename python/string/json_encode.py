"""
This problem was asked by Coinbase.

Write a function that takes in a number, string, list, or dictionary and returns its JSON encoding. It should also handle nulls.

For example, given the following input:

[None, 123, ["a", "b"], {"c":"d"}]
You should return the following, as a string:

'[null, 123, ["a", "b"], {"c": "d"}]'
"""

_ESCAPES = {'"': '\\"', "\\": "\\\\", "\n": "\\n", "\r": "\\r", "\t": "\\t", "\b": "\\b", "\f": "\\f"}


def _encode_string(text):
    """Quote a string: escape quotes, backslashes and control characters; non-ASCII becomes \\uXXXX (a surrogate pair above U+FFFF)."""
    pieces = ['"']
    for char in text:
        code = ord(char)
        if char in _ESCAPES:
            pieces.append(_ESCAPES[char])
        elif 32 <= code < 127:
            pieces.append(char)
        elif code < 0x10000:
            pieces.append(f"\\u{code:04x}")
        else:
            code -= 0x10000
            pieces.append(f"\\u{0xD800 + (code >> 10):04x}\\u{0xDC00 + (code & 0x3FF):04x}")
    pieces.append('"')
    return "".join(pieces)


def to_json(value):
    """
    Recursive encoder producing the same text as json.dumps with default
    settings (", " between items, ": " between key and value):
      None -> null; True/False -> true/false (tested before int, because
      bool is an int in Python); int and float -> their repr; str -> a quoted,
      escaped string; list and tuple -> [..]; dict -> {..} with string keys,
      in insertion order.
    NaN and the infinities have no JSON form and raise ValueError, as do
    containers that contain themselves (checked with the ids of the
    containers on the current path). Anything unsupported, or a dict
    key that is not a string, raises TypeError.

    Time Complexity: O(n) in the size of the encoded text
    Space Complexity: O(depth) for the recursion plus the output
    """
    def encode(item, path):
        if item is None:
            return "null"
        if item is True:
            return "true"
        if item is False:
            return "false"
        if isinstance(item, int):
            return repr(int(item))
        if isinstance(item, float):
            if item != item or item in (float("inf"), float("-inf")):
                raise ValueError(f"{item!r} cannot be encoded in JSON")
            return repr(item)
        if isinstance(item, str):
            return _encode_string(item)
        if isinstance(item, (list, tuple, dict)):
            if id(item) in path:
                raise ValueError("circular reference")
            path = path | {id(item)}
            if isinstance(item, dict):
                parts = []
                for key, member in item.items():
                    if not isinstance(key, str):
                        raise TypeError(f"dictionary keys must be strings, got {key!r}")
                    parts.append(f"{_encode_string(key)}: {encode(member, path)}")
                return "{" + ", ".join(parts) + "}"
            return "[" + ", ".join(encode(member, path) for member in item) + "]"
        raise TypeError(f"{type(item).__name__} is not JSON serialisable")

    return encode(value, frozenset())


# --- Test Suite ---

def run_tests():
    import json
    import random

    result = to_json([None, 123, ["a", "b"], {"c": "d"}])
    expected = '[null, 123, ["a", "b"], {"c": "d"}]'
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | prompt example | Got: {result}")

    test_cases = [
        (None, "null"), (True, "true"), (False, "false"), (0, "0"), (-17, "-17"), (3.5, "3.5"), (1e22, "1e+22"), (-0.0, "-0.0"),
        ("", '""'), ("hi", '"hi"'), ([], "[]"), ({}, "{}"), ((1, 2), "[1, 2]"), ([[], {}], "[[], {}]"),
        ("say \"hi\"\n\ttab\\", '"say \\"hi\\"\\n\\ttab\\\\"'), ("café", '"caf\\u00e9"'), ("\U0001F600", '"\\ud83d\\ude00"'), ("\x01", '"\\u0001"'),
        ({"a": [1, {"b": None}], "c": True}, '{"a": [1, {"b": null}], "c": true}'),
        (10 ** 30, "1000000000000000000000000000000"),
    ]
    test_number = 1
    for value, expected in test_cases:
        test_number += 1
        result = to_json(value)
        print(f"Test {test_number}: {'PASS' if result == expected == json.dumps(value) else 'FAIL'} | {value!r} | Expected: {expected}, Got: {result}")

    test_number += 1
    outcomes = []
    for value, error in ((float("nan"), ValueError), (float("inf"), ValueError), ({1: "a"}, TypeError), ({1, 2}, TypeError), (object(), TypeError), (b"x", TypeError)):
        try:
            to_json(value)
            outcomes.append(value)
        except error:
            pass
    loop = []
    loop.append(loop)
    try:
        to_json(loop)
        outcomes.append("circular list")
    except ValueError:
        pass
    shared = [1]
    ok_shared = to_json([shared, shared]) == "[[1], [1]]"
    print(f"Test {test_number}: {'PASS' if not outcomes and ok_shared else 'FAIL'} | NaN/inf, non-string keys, sets, bytes, objects and circular references are rejected; the same list used twice (not circular) is fine | Accepted: {outcomes}")

    test_number += 1
    rng = random.Random(184)
    alphabet = ['a', 'Z', ' ', '"', '\\', '\n', 'é', '中', '\U0001F600', '\x00', '/']

    def random_value(depth):
        kind = rng.randrange(8 if depth < 4 else 5)
        if kind == 0:
            return None
        if kind == 1:
            return rng.choice((True, False))
        if kind == 2:
            return rng.randint(-10 ** 12, 10 ** 12)
        if kind == 3:
            return rng.choice((rng.uniform(-1e6, 1e6), 1e-7, 123456789.125, 1e300))
        if kind == 4:
            return "".join(rng.choice(alphabet) for _ in range(rng.randint(0, 6)))
        if kind in (5, 6):
            return [random_value(depth + 1) for _ in range(rng.randint(0, 4))]
        return {"".join(rng.choice(alphabet) for _ in range(rng.randint(0, 3))): random_value(depth + 1) for _ in range(rng.randint(0, 4))}

    bad = []
    for _ in range(1500):
        value = random_value(0)
        encoded = to_json(value)
        if encoded != json.dumps(value) or json.loads(encoded) != value:
            bad.append(value)
    print(f"Test {test_number}: {'PASS' if not bad else 'FAIL'} | 1500 seeded random nested values: identical text to json.dumps and json.loads reads it back to the same value | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
