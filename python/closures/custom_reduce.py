"""
This problem was asked by Stripe.

reduce (also known as fold) is a function that takes in an array, a
combining function, and an initial value and builds up a result by calling
the combining function on each element of the array, left to right. For
example, we can write sum() in terms of reduce:

def add(a, b):
    return a + b

def sum(lst):
    return reduce(lst, add, 0)

This should call add on the initial value with the first element of the
array, and then the result of that with the second element of the array,
and so on until we reach the end, when we return the sum of the array.

Implement your own version of reduce
"""

_MISSING = object()


def reduce(items, combine, initial=_MISSING):
    """
    Folds `items` from left to right: result = combine(result, item) for
    each item, starting from `initial`. The argument order is the prompt's:
    (array, combining function, initial value), which differs from
    functools.reduce (function first).

    If `initial` is left out, the first item is the starting value and the
    fold begins with the second (so a single-item input returns that item,
    untouched, and `combine` is never called). An empty input with no
    initial value has nothing to return: TypeError, as in functools.reduce.
    A sentinel object (not None) marks "no initial value", so None is a
    perfectly good starting value.

    `items` may be any iterable, including a one-shot generator; it is read
    exactly once.

    Time Complexity: O(n) calls to combine
    Space Complexity: O(1) besides the result
    """
    iterator = iter(items)
    if initial is _MISSING:
        try:
            result = next(iterator)
        except StopIteration:
            raise TypeError("reduce() of empty iterable with no initial value") from None
    else:
        result = initial
    for item in iterator:
        result = combine(result, item)
    return result


# --- Test Suite ---

def run_tests():
    import functools
    import operator

    def add(a, b):
        return a + b

    def total(lst):
        return reduce(lst, add, 0)

    print(f"Test 1: {'PASS' if total([1, 2, 3, 4]) == 10 and total([]) == 0 else 'FAIL'} | the prompt's sum() in terms of reduce, including the empty list")

    calls = []
    reduce([1, 2, 3], lambda a, b: calls.append((a, b)) or a + b, 100)
    print(f"Test 2: {'PASS' if calls == [(100, 1), (101, 2), (103, 3)] else 'FAIL'} | combine is called on the running result and each element, left to right | Got: {calls}")

    print(f"Test 3: {'PASS' if reduce([1, 2, 3, 4], operator.mul) == 24 and reduce([7], add) == 7 else 'FAIL'} | no initial value: the first element starts the fold, and a single element is returned as is")

    try:
        reduce([], add)
        print("Test 4: FAIL | empty with no initial | Expected: TypeError")
    except TypeError:
        print("Test 4: PASS | an empty input with no initial value raises TypeError")

    print(f"Test 5: {'PASS' if reduce([], add, 'start') == 'start' else 'FAIL'} | an empty input returns the initial value")
    print(f"Test 6: {'PASS' if reduce(['a', 'b', 'c'], add, '') == 'abc' and reduce([[1], [2], [3]], add, []) == [1, 2, 3] else 'FAIL'} | works for strings and lists, in order (concatenation is not commutative)")

    print(f"Test 7: {'PASS' if reduce([1, 2, 3], lambda acc, x: acc + [x * x], []) == [1, 4, 9] and reduce([3, 1, 2], max, 0) == 3 else 'FAIL'} | an accumulator of a different type than the elements (build a list of squares)")

    print(f"Test 8: {'PASS' if reduce([1, 2], lambda acc, x: (acc or 0) + x, None) == 3 else 'FAIL'} | None is a valid initial value (it is not confused with 'no initial value')")

    def one_shot():
        yield from (1, 2, 3, 4)

    print(f"Test 9: {'PASS' if reduce(one_shot(), add, 0) == 10 and reduce(range(5), add) == 10 and reduce({5, 6}, add, 0) == 11 else 'FAIL'} | generators, ranges and sets work (read once)")

    import random
    rng = random.Random(149)
    bad = []
    for _ in range(1000):
        values = [rng.randint(-50, 50) for _ in range(rng.randint(0, 12))]
        initial = rng.randint(-5, 5)
        subtract = lambda a, b: a - b                               # not associative: order matters
        if (reduce(values, subtract, initial) != functools.reduce(subtract, values, initial)
                or (values and reduce(values, subtract) != functools.reduce(subtract, values))):
            bad.append(values)
    print(f"Test 10: {'PASS' if not bad else 'FAIL'} | 1000 seeded random lists agree with functools.reduce using subtraction (which exposes any ordering mistake) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
