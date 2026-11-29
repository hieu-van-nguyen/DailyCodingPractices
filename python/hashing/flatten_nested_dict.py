"""
This problem was asked by Stripe.

Write a function to flatten a nested dictionary. Namespace the keys with
a period.

For example, given the following dictionary:

{
    "key": 3,
    "foo": {
        "a": 5,
        "bar": {
            "baz": 8
        }
    }
}

it should become:

{
    "key": 3,
    "foo.a": 5,
    "foo.bar.baz": 8
}

You can assume keys do not contain dots in them, i.e. no clobbering will
occur.
"""


def flatten(nested, separator="."):
    """
    Depth-first walk using an explicit stack of iterators (so very deep
    nesting can't hit the recursion limit), building each key from the
    path of keys leading to a non-dict value. Insertion order of the
    original dicts is preserved in the result.

    An empty nested dict is kept as a leaf value ({}) under its dotted
    key rather than silently disappearing. Non-dict values, including
    lists, are leaves. The input is not modified.

    Time Complexity: O(total number of keys)
    Space Complexity: O(depth) for the stack, plus the output
    """
    flat = {}
    stack = [(iter(nested.items()), "")]
    while stack:
        items, prefix = stack[-1]
        try:
            key, value = next(items)
        except StopIteration:
            stack.pop()
            continue
        full_key = f"{prefix}{separator}{key}" if prefix else str(key)
        if isinstance(value, dict) and value:
            stack.append((iter(value.items()), full_key))
        else:
            flat[full_key] = value
    return flat


# --- Test Suite ---

def run_tests():
    prompt_input = {"key": 3, "foo": {"a": 5, "bar": {"baz": 8}}}
    result = flatten(prompt_input)
    expected = {"key": 3, "foo.a": 5, "foo.bar.baz": 8}
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | prompt example | Expected: {expected}, Got: {result}")
    print(f"Test 2: {'PASS' if list(result) == ['key', 'foo.a', 'foo.bar.baz'] else 'FAIL'} | key order follows the original | Got: {list(result)}")

    print(f"Test 3: {'PASS' if flatten({}) == {} else 'FAIL'} | empty dict")
    print(f"Test 4: {'PASS' if flatten({'a': 1}) == {'a': 1} else 'FAIL'} | already flat")

    result = flatten({"a": {}, "b": {"c": {}}})
    print(f"Test 5: {'PASS' if result == {'a': {}, 'b.c': {}} else 'FAIL'} | empty nested dicts are kept as leaves | Got: {result}")

    result = flatten({"a": [1, 2], "b": {"c": None, "d": 0}})
    print(f"Test 6: {'PASS' if result == {'a': [1, 2], 'b.c': None, 'b.d': 0} else 'FAIL'} | lists and falsy values are leaves | Got: {result}")

    result = flatten({"a": {"b": 1}}, separator="/")
    print(f"Test 7: {'PASS' if result == {'a/b': 1} else 'FAIL'} | custom separator | Got: {result}")

    snapshot = {"key": 3, "foo": {"a": 5, "bar": {"baz": 8}}}
    flatten(prompt_input)
    print(f"Test 8: {'PASS' if prompt_input == snapshot else 'FAIL'} | input is not modified")

    deep = leaf = {}
    for _ in range(5000):
        leaf["k"] = {}
        leaf = leaf["k"]
    leaf["end"] = 1
    result = flatten(deep)
    ok = list(result.values()) == [1] and list(result)[0].count(".") == 5000
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | 5000 levels deep without recursion")


if __name__ == "__main__":
    run_tests()
