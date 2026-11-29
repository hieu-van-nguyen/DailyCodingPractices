"""
This problem was asked by Google.

The power set of a set is the set of all its subsets. Write a function
that, given a set, generates its power set.

For example, given the set {1, 2, 3}, it should return
{{}, {1}, {2}, {3}, {1, 2}, {1, 3}, {2, 3}, {1, 2, 3}}.

You may also use a list or array to represent a set.
"""


def power_set(elements):
    """
    Iterative doubling: starting from just the empty subset, each new
    element doubles the collection of subsets built so far by adding a
    copy of every existing subset with that element appended.

    Time Complexity: O(n * 2^n) (2^n subsets, each up to size n)
    Space Complexity: O(n * 2^n) for the output
    """
    elements = list(elements)
    subsets = [[]]

    for elem in elements:
        subsets += [subset + [elem] for subset in subsets]

    return subsets


# --- Test Suite ---

def run_tests():
    def as_set_of_frozensets(subsets):
        return {frozenset(s) for s in subsets}

    test_cases = [
        ([1, 2, 3], {frozenset(), frozenset({1}), frozenset({2}), frozenset({3}),
                     frozenset({1, 2}), frozenset({1, 3}), frozenset({2, 3}),
                     frozenset({1, 2, 3})}),
        ([], {frozenset()}),
        ([1], {frozenset(), frozenset({1})}),
    ]

    for i, (elements, expected) in enumerate(test_cases, 1):
        result = power_set(elements)
        got = as_set_of_frozensets(result)
        count_ok = len(result) == 2 ** len(elements)
        status = "PASS" if got == expected and count_ok else "FAIL"
        print(f"Test {i}: {status} | Input: {elements} | Expected {2 ** len(elements)} subsets, Got {len(result)}")


if __name__ == "__main__":
    run_tests()
