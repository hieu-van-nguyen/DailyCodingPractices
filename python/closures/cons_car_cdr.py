"""
This problem was asked by Jane Street.

cons(a, b) constructs a pair, and car(pair) and cdr(pair) returns the first
and last element of that pair. For example, car(cons(3, 4)) returns 3, and
cdr(cons(3, 4)) returns 4.

Given this implementation of cons:

def cons(a, b):
    def pair(f):
        return f(a, b)
    return pair

Implement car and cdr.
"""


def cons(a, b):
    def pair(f):
        return f(a, b)
    return pair


def car(pair):
    """
    A pair is a function that, when called with a selector f, applies f to
    (a, b). Passing a selector that returns the first argument recovers a.

    Time Complexity: O(1)
    Space Complexity: O(1)
    """
    return pair(lambda a, b: a)


def cdr(pair):
    """
    Same idea as car, but the selector returns the second argument.

    Time Complexity: O(1)
    Space Complexity: O(1)
    """
    return pair(lambda a, b: b)


# --- Test Suite ---

def run_tests():
    test_cases = [
        (cons(3, 4), 3, 4),
        (cons("left", "right"), "left", "right"),
        (cons(0, -1), 0, -1),
        (cons(None, 42), None, 42),
    ]

    for i, (p, expected_car, expected_cdr) in enumerate(test_cases, 1):
        got_car = car(p)
        got_cdr = cdr(p)
        status = "PASS" if (got_car == expected_car and got_cdr == expected_cdr) else "FAIL"
        print(
            f"Test {i}: {status} | Expected: car={expected_car}, cdr={expected_cdr} "
            f"| Got: car={got_car}, cdr={got_cdr}"
        )


if __name__ == "__main__":
    run_tests()
