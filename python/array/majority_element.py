"""
This problem was asked by MongoDB.

Given a list of elements, find the majority element, which appears more
than half the time (> floor(len(lst) / 2.0)).

You can assume that such element exists.

For example, given [1, 2, 1, 1, 3, 4, 0], return 1.

Erratum: the prompt's own example has no majority element under its own
definition -- 1 appears 3 times in 7 elements, and 3 is not > floor(7 /
2) = 3. It is the most frequent element (a plurality), which is why the
expected answer is 1. Two functions are provided: `most_frequent`
reproduces the prompt's example (and equals the majority element
whenever one exists), and `majority_element` is the O(1)-space
Boyer-Moore solution for inputs that really do have a majority.
"""

from collections import Counter


def most_frequent(lst):
    """
    The element with the highest count. When a true majority exists this
    is that element; on the prompt's example (no strict majority) it
    still returns the intended answer, 1. Ties go to the element that
    appears first in the list. Returns None for an empty list.

    Time Complexity: O(n)
    Space Complexity: O(k), where k is the number of distinct elements
    """
    if not lst:
        return None
    counts = Counter(lst)
    top = max(counts.values())
    for item in lst:
        if counts[item] == top:
            return item


def majority_element(lst):
    """
    Boyer-Moore voting. Keep a candidate and a counter: a matching
    element increments the counter, a different one decrements it, and
    when the counter hits zero the next element becomes the candidate.
    Every decrement cancels one occurrence of the candidate against one
    occurrence of something else; since a strict majority outnumbers all
    other elements combined, it is the one left standing.

    Only valid when a strict majority really exists, as the prompt
    promises; no verification pass is made, so on input without one the
    result is just whatever candidate survives. (That is exactly why it
    cannot be used on the prompt's example -- see the erratum above.)

    Time Complexity: O(n)
    Space Complexity: O(1)
    """
    candidate, count = None, 0
    for item in lst:
        if count == 0:
            candidate = item
        count += 1 if item == candidate else -1
    return candidate


# --- Test Suite ---

def run_tests():
    prompt_example = [1, 2, 1, 1, 3, 4, 0]
    result = most_frequent(prompt_example)
    print(f"Test 1: {'PASS' if result == 1 else 'FAIL'} | most_frequent on the prompt's example | Expected: 1, Got: {result}")

    # Inputs that genuinely have a strict majority: both functions must agree.
    majority_cases = [
        ([5], 5),
        ([2, 2], 2),
        ([3, 3, 4], 3),
        ([4, 3, 3], 3),                     # majority at the end
        ([1, 2, 2, 1, 1], 1),               # candidate flips before settling
        (["a", "b", "a", "c", "a"], "a"),   # non-numeric elements
        ([7, 7, 7, 7], 7),
        ([1, 2, 3, 3, 3, 3, 2, 1, 3], 3),
        ([0, 0, 1, 1, 0], 0),               # falsy value as the majority
    ]

    test_number = 1
    for lst, expected in majority_cases:
        test_number += 1
        snapshot = list(lst)
        boyer_moore = majority_element(lst)
        frequent = most_frequent(lst)
        ok = boyer_moore == expected and frequent == expected and lst == snapshot
        status = "PASS" if ok else "FAIL"
        print(f"Test {test_number}: {status} | lst={lst} | Expected: {expected}, Boyer-Moore: {boyer_moore}, most_frequent: {frequent}")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if most_frequent([]) is None else 'FAIL'} | most_frequent on an empty list | Expected: None")


if __name__ == "__main__":
    run_tests()
