"""
This problem was asked by Squarespace.

Write a function, add_subtract, which alternately adds and subtracts curried arguments. Here are some sample operations:

add_subtract(7) -> 7

add_subtract(1)(2)(3) -> 1 + 2 - 3 -> 0

add_subtract(-5)(10)(3)(9) -> -5 + 10 - 3 + 9 -> 11
"""


def _require_int(value):
    """int subclasses would silently truncate floats or strings, so only real integers are accepted."""
    if isinstance(value, bool) or not isinstance(value, int):
        raise TypeError(f"add_subtract works on integers, got {value!r}")


class _Running(int):
    """
    An int holding the running total that is also callable. Calling it with
    another number returns a NEW _Running with that number added or
    subtracted, so the value after any number of calls is itself usable as a
    plain number (== 0, int(...), printing, arithmetic). Because each call
    returns a fresh object and nothing is mutated, a partial result can be
    reused: f = add_subtract(1); f(2) and f(5) do not affect each other.
    """

    def __new__(cls, total, next_sign):
        _require_int(total)
        instance = super().__new__(cls, total)
        instance._next_sign = next_sign
        return instance

    def __call__(self, number):
        _require_int(number)
        return _Running(int(self) + self._next_sign * number, -self._next_sign)


def add_subtract(first):
    """
    The first argument starts the total, then the following arguments are
    alternately added and subtracted, beginning with an addition: the second
    is added, the third subtracted, the fourth added, and so on (this is how
    the prompt's examples work out: 1 + 2 - 3 = 0, -5 + 10 - 3 + 9 = 11).
    A single argument just gives itself. The returned object compares and
    prints as an ordinary int.

    Time Complexity: O(1) per call (O(k) for k arguments)
    Space Complexity: O(1) per call
    """
    return _Running(first, 1)


# --- Test Suite ---

def run_tests():
    result = add_subtract(7)
    print(f"Test 1: {'PASS' if result == 7 and int(result) == 7 and isinstance(result, int) else 'FAIL'} | add_subtract(7) -> 7 | Got: {result}")

    result = add_subtract(1)(2)(3)
    print(f"Test 2: {'PASS' if result == 0 and isinstance(result, int) else 'FAIL'} | add_subtract(1)(2)(3) -> 1 + 2 - 3 -> 0 | Got: {result}")

    result = add_subtract(-5)(10)(3)(9)
    print(f"Test 3: {'PASS' if result == 11 else 'FAIL'} | add_subtract(-5)(10)(3)(9) -> 11 | Got: {result}")

    base = add_subtract(1)
    two, five = base(2), base(5)
    print(f"Test 4: {'PASS' if base == 1 and two == 3 and five == 6 and two(10) == -7 else 'FAIL'} | partial results are not mutated by later calls (1 + 2 = 3, 1 + 5 = 6, 1 + 2 - 10 = -7) | Got: {int(base)}, {int(two)}, {int(five)}, {int(two(10))}")

    import random
    rng = random.Random(166)
    bad = []
    for _ in range(500):
        numbers = [rng.randint(-50, 50) for _ in range(rng.randint(1, 12))]
        expected = numbers[0] + sum(n if i % 2 == 1 else -n for i, n in enumerate(numbers) if i > 0)
        chain = add_subtract(numbers[0])
        for n in numbers[1:]:
            chain = chain(n)
        if chain != expected:
            bad.append(numbers)
    print(f"Test 5: {'PASS' if not bad else 'FAIL'} | 500 seeded random chains (first, then + - + - ...) match a direct sum | Bad: {bad[:1]}")

    chain = add_subtract(0)
    for i in range(1, 2001):
        chain = chain(i)
    expected = sum(i if i % 2 == 1 else -i for i in range(1, 2001))   # 0, then +1 -2 +3 -4 ...
    print(f"Test 6: {'PASS' if chain == expected else 'FAIL'} | a chain of 2000 calls (no recursion involved) | Expected: {expected}, Got: {int(chain)}")

    print(f"Test 7: {'PASS' if str(add_subtract(1)(2)(3)) == '0' and add_subtract(4)(1) + 1 == 6 else 'FAIL'} | the result prints and does arithmetic like an int")

    rejected = 0
    for attempt in (lambda: add_subtract(1.5), lambda: add_subtract("5"), lambda: add_subtract(1)(2.5), lambda: add_subtract(1)("2"), lambda: add_subtract(None), lambda: add_subtract(True)):
        try:
            attempt()
        except TypeError:
            rejected += 1
    print(f"Test 8: {'PASS' if rejected == 6 else 'FAIL'} | floats, strings, None and bools raise TypeError instead of being silently truncated by the int base class")


if __name__ == "__main__":
    run_tests()
