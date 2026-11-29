"""
Good morning! Here's your coding interview problem for today.

Given a list, sort it using this method: reverse(lst, i, j), which
reverses lst from i to j
"""


def reverse(lst, i, j):
    """The one allowed primitive: reverses lst[i..j] (inclusive) in place."""
    while i < j:
        lst[i], lst[j] = lst[j], lst[i]
        i += 1
        j -= 1


def sort_with_reverse(lst, reverse_fn=reverse):
    """
    Selection sort driven only by reversals (pancake sorting). For each
    position `end` from the back of the list down to 1: find the index
    of the largest element in lst[0..end], reverse lst[0..index] to
    bring it to the front, then reverse lst[0..end] to drop it into its
    final place at `end`. All mutation goes through `reverse_fn`, so a
    caller can count or inspect the operations. If the maximum is
    already in place no reversals are made for that position.

    Mutates `lst` in place and returns it. Uses at most 2(n - 1)
    reversals.

    Time Complexity: O(n^2)
    Space Complexity: O(1)
    """
    for end in range(len(lst) - 1, 0, -1):
        max_index = 0
        for k in range(1, end + 1):
            if lst[k] > lst[max_index]:
                max_index = k
        if max_index == end:
            continue
        if max_index != 0:
            reverse_fn(lst, 0, max_index)
        reverse_fn(lst, 0, end)
    return lst


# --- Test Suite ---

def run_tests():
    test_cases = [
        [3, 1, 2],
        [5, 4, 3, 2, 1],
        [1, 2, 3, 4, 5],
        [],
        [7],
        [2, 2, 1, 1],
        [9, -3, 5, 0, -3, 12],
        [4, 3, 5, 1, 2],
    ]

    test_number = 0
    for lst in test_cases:
        test_number += 1
        original = list(lst)
        target = lst
        result = sort_with_reverse(lst)
        ok = result is target and result == sorted(original)
        status = "PASS" if ok else "FAIL"
        print(f"Test {test_number}: {status} | {original} | Expected: {sorted(original)}, Got: {result}")

    # Every mutation must route through reverse(): a spy that records the
    # calls and applies them to a shadow list must reproduce the result.
    test_number += 1
    calls = []

    def spy(lst, i, j):
        calls.append((i, j))
        reverse(lst, i, j)

    data = [4, 3, 5, 1, 2]
    sort_with_reverse(data, spy)
    replay = [4, 3, 5, 1, 2]
    for i, j in calls:
        reverse(replay, i, j)
    ok = replay == data == [1, 2, 3, 4, 5] and 0 < len(calls) <= 2 * (len(data) - 1)
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | replaying only the recorded reverse() calls reproduces the sort ({len(calls)} calls, limit 2(n-1)={2 * (len(data) - 1)})")

    test_number += 1
    calls.clear()
    sort_with_reverse([1, 2, 3], spy)
    print(f"Test {test_number}: {'PASS' if calls == [] else 'FAIL'} | already-sorted input makes no reversals | Got: {calls}")


if __name__ == "__main__":
    run_tests()
