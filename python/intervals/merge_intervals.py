"""
This problem was asked by Snapchat.

Given a list of possibly overlapping intervals, return a new list of
intervals where all overlapping intervals have been merged.

The input list is not necessarily ordered in any way.

For example, given [(1, 3), (5, 8), (4, 10), (20, 25)], you should
return [(1, 3), (4, 10), (20, 25)].
"""


def merge_intervals(intervals):
    """
    Sort by start so any intervals that overlap become adjacent in the
    list. Walk through once, extending the current merged interval's end
    whenever the next interval starts at or before it; otherwise the
    current merged interval is final and a new one begins.

    Time Complexity: O(n log n), dominated by the sort
    Space Complexity: O(n) for the output
    """
    if not intervals:
        return []

    sorted_intervals = sorted(intervals, key=lambda interval: interval[0])
    merged = [sorted_intervals[0]]

    for start, end in sorted_intervals[1:]:
        last_start, last_end = merged[-1]
        if start <= last_end:
            merged[-1] = (last_start, max(last_end, end))
        else:
            merged.append((start, end))

    return merged


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([(1, 3), (5, 8), (4, 10), (20, 25)], [(1, 3), (4, 10), (20, 25)]),
        ([], []),
        ([(1, 5)], [(1, 5)]),
        ([(1, 4), (4, 5)], [(1, 5)]),          # touching endpoints merge
        ([(1, 10), (2, 3), (4, 5)], [(1, 10)]),  # fully nested intervals
        ([(5, 6), (1, 2)], [(1, 2), (5, 6)]),  # unordered input, no overlap
    ]

    for i, (intervals, expected) in enumerate(test_cases, 1):
        result = merge_intervals(intervals)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | intervals={intervals} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
