"""
This problem was asked by Netflix.

Given a sorted list of integers of length N, determine if an element x is
in the list without performing any multiplication, division, or bit-shift
operations.

Do this in O(log N) time
"""


def fibonacci_search(sorted_list, x):
    """
    Fibonacci search: like binary search, but the probe positions come
    from Fibonacci numbers, so the interval is split in a golden-ratio
    proportion using ONLY addition and subtraction (a binary search needs
    `//` or `>>` to find the middle).

    Let F(k) be the smallest Fibonacci number >= N. Keep three consecutive
    ones (fib_m = F(k), fib_1 = F(k-1), fib_2 = F(k-2)) and `offset`, the
    last index known to be smaller than x. Probe index offset + fib_2:
      - value < x: the target lies in the part after the probe, which has
        F(k-1) slots: step the Fibonacci window down by one, offset = probe;
      - value > x: the target lies before the probe, in F(k-2) slots: step
        the window down by two;
      - equal: found.
    The window shrinks by a Fibonacci step every probe, so there are at
    most about log_phi(N) = 1.44 log2(N) probes. Probes past the end are
    clamped to the last index. One element may remain unchecked at the end
    (offset + 1), so it is tested separately.

    Returns an index holding x, or -1 if x is absent (with duplicates it
    may be any of them). Uses only + and - on integers.

    Time Complexity: O(log N)
    Space Complexity: O(1)
    """
    n = len(sorted_list)
    if n == 0:
        return -1

    fib_2, fib_1 = 0, 1
    fib_m = fib_2 + fib_1
    while fib_m < n:
        fib_2 = fib_1
        fib_1 = fib_m
        fib_m = fib_2 + fib_1

    offset = -1
    while fib_m > 1:
        probe = min(offset + fib_2, n - 1)
        value = sorted_list[probe]
        if value < x:
            fib_m = fib_1
            fib_1 = fib_2
            fib_2 = fib_m - fib_1
            offset = probe
        elif value > x:
            fib_m = fib_2
            fib_1 = fib_1 - fib_2
            fib_2 = fib_m - fib_1
        else:
            return probe

    if fib_1 and offset + 1 < n and sorted_list[offset + 1] == x:
        return offset + 1
    return -1


def contains(sorted_list, x):
    """The yes/no answer the prompt asks for."""
    return fibonacci_search(sorted_list, x) != -1


# --- Test Suite ---

class CountingList:
    """Wraps a list and counts element reads; rejects negative indices."""

    def __init__(self, data):
        self.data = data
        self.reads = 0

    def __len__(self):
        return len(self.data)

    def __getitem__(self, index):
        if index < 0 or index >= len(self.data):
            raise IndexError(f"probe {index} outside the list")
        self.reads += 1
        return self.data[index]


def run_tests():
    data = [2, 3, 5, 8, 13, 21, 34, 55, 89]
    print(f"Test 1: {'PASS' if contains(data, 21) is True else 'FAIL'} | present element | Expected: True")
    print(f"Test 2: {'PASS' if contains(data, 22) is False else 'FAIL'} | absent element | Expected: False")
    print(f"Test 3: {'PASS' if contains([], 5) is False else 'FAIL'} | empty list")
    print(f"Test 4: {'PASS' if contains([7], 7) is True and contains([7], 8) is False else 'FAIL'} | single element")
    print(f"Test 5: {'PASS' if contains(data, 2) and contains(data, 89) and not contains(data, 1) and not contains(data, 90) else 'FAIL'} | both ends and values outside the range")

    ok = all(data[fibonacci_search(data, v)] == v for v in data)
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | the returned index really holds the value")

    import random
    rng = random.Random(98)
    bad = []
    for n in range(0, 60):
        for _ in range(8):
            values = sorted(rng.randint(0, 2 * n) for _ in range(n))       # duplicates allowed
            for x in range(-2, 2 * n + 3):
                index = fibonacci_search(values, x)
                if (index != -1) != (x in values) or (index != -1 and values[index] != x):
                    bad.append((values, x, index))
    print(f"Test 7: {'PASS' if not bad else 'FAIL'} | every size 0..59, random lists with duplicates, every query value: agrees with `in` | Bad: {bad[:2]}")

    n = 100_000
    big = list(range(0, 3 * n, 3))
    limit = 2 * n.bit_length() + 4
    worst = 0
    wrapped_bad = []
    for x in [0, 3, 3 * (n - 1), 1, 3 * n, -5, 3 * (n // 2), 99_999, 150_000, 149_997] + [rng.randrange(-5, 3 * n + 5) for _ in range(300)]:
        counter = CountingList(big)
        found = contains(counter, x)
        worst = max(worst, counter.reads)
        if found != (x % 3 == 0 and 0 <= x < 3 * n):
            wrapped_bad.append(x)
    ok = not wrapped_bad and worst <= limit
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | N = {n}: correct answers and at most {worst} reads (limit {limit}, log2 N = {n.bit_length()}) | Wrong: {wrapped_bad[:3]}")

    import ast
    import inspect
    import textwrap
    forbidden = (ast.Mult, ast.Div, ast.FloorDiv, ast.Mod, ast.Pow, ast.LShift, ast.RShift, ast.MatMult)
    offenders = []
    for function in (fibonacci_search, contains):
        tree = ast.parse(textwrap.dedent(inspect.getsource(function)))
        offenders += [type(node).__name__ for node in ast.walk(tree) if isinstance(node, forbidden)]
        offenders += [node.func.id for node in ast.walk(tree) if isinstance(node, ast.Call)
                      and isinstance(node.func, ast.Name) and node.func.id in ("pow", "divmod")]
    print(f"Test 9: {'PASS' if not offenders else 'FAIL'} | the solution uses no * / // % ** << >> (also inside augmented assignments) | Found: {offenders}")


if __name__ == "__main__":
    run_tests()
