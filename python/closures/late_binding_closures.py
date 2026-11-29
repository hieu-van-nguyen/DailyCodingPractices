"""
This problem was asked by Dropbox.

What does the below code snippet print out? How can we fix the anonymous
functions to behave as we'd expect?

functions = []
for i in range(10):
    functions.append(lambda: i)

for f in functions:
    print(f())

This problem was asked by Google.

What will this code print out?

def make_functions():
    flist = []

    for i in [1, 2, 3]:
        def print_i():
            print(i)
        flist.append(print_i)

    return flist

functions = make_functions()
for f in functions:
    f()

How can we make it print out what we apparently want?
"""

import contextlib
import io
from functools import partial


def buggy_functions():
    """
    Prints 9 ten times, not 0 through 9. Each lambda doesn't capture the
    *value* of `i` at the time it was created -- it captures the
    *variable* `i` itself (Python closures are late-binding: the loop
    variable is looked up at call time, not definition time). By the
    time any lambda is actually called, the loop has finished and `i`
    is stuck at its final value, 9.
    """
    functions = []
    for i in range(10):
        functions.append(lambda: i)
    return functions


def fixed_functions():
    """
    Fix: force early binding by capturing the current value of `i` as a
    default argument, which *is* evaluated at lambda-definition time
    (each call to range's loop body creates a fresh default-argument
    binding snapshot of i's value at that moment).

    Time Complexity: O(1) per call
    Space Complexity: O(1) per closure
    """
    functions = []
    for i in range(10):
        functions.append(lambda i=i: i)
    return functions


def make_functions_buggy():
    """
    Second prompt. Prints 3, 3, 3 rather than 1, 2, 3: a `def` inside the
    loop is the same trap as the lambda above. Each print_i closes over
    the *variable* i of make_functions' scope, and by the time the
    functions are called the loop has ended with i == 3.
    """
    flist = []
    for i in [1, 2, 3]:
        def print_i():
            print(i)
        flist.append(print_i)
    return flist


def make_functions_fixed_default_arg():
    """Fix 1: bind the current value at definition time with a default argument."""
    flist = []
    for i in [1, 2, 3]:
        def print_i(i=i):
            print(i)
        flist.append(print_i)
    return flist


def make_functions_fixed_factory():
    """Fix 2: build each closure in its own function call, so every one gets its own `value` variable."""
    def make_printer(value):
        def print_value():
            print(value)
        return print_value

    return [make_printer(i) for i in [1, 2, 3]]


def make_functions_fixed_partial():
    """Fix 3: functools.partial stores the argument value immediately."""
    return [partial(print, i) for i in [1, 2, 3]]


def _printed(functions):
    """What calling every function in turn writes to stdout, as a list of lines."""
    buffer = io.StringIO()
    with contextlib.redirect_stdout(buffer):
        for f in functions:
            f()
    return buffer.getvalue().split()


# --- Test Suite ---

def run_tests():
    buggy_results = [f() for f in buggy_functions()]
    expected_buggy = [9] * 10
    print(f"Test 1: {'PASS' if buggy_results == expected_buggy else 'FAIL'} | Buggy version prints all 9s | Expected: {expected_buggy}, Got: {buggy_results}")

    fixed_results = [f() for f in fixed_functions()]
    expected_fixed = list(range(10))
    print(f"Test 2: {'PASS' if fixed_results == expected_fixed else 'FAIL'} | Fixed version prints 0-9 | Expected: {expected_fixed}, Got: {fixed_results}")

    printed = _printed(make_functions_buggy())
    print(f"Test 3: {'PASS' if printed == ['3', '3', '3'] else 'FAIL'} | p188 snippet prints 3 3 3, not 1 2 3 | Got: {printed}")

    fixes = {
        "default argument": make_functions_fixed_default_arg,
        "factory function": make_functions_fixed_factory,
        "functools.partial": make_functions_fixed_partial,
    }
    results = {name: _printed(make()) for name, make in fixes.items()}
    ok = all(printed == ['1', '2', '3'] for printed in results.values())
    print(f"Test 4: {'PASS' if ok else 'FAIL'} | all three fixes print 1 2 3 | Got: {results}")


if __name__ == "__main__":
    run_tests()
