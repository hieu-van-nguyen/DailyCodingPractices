"""
This problem was asked by Snapchat.

Given an array of time intervals (start, end) for classroom lectures
(possibly overlapping), find the minimum number of rooms required.

For example, given [(30, 75), (0, 50), (60, 150)], you should return 2.
"""


def min_meeting_rooms(intervals):
    """
    Split starts and ends into two sorted arrays and sweep them together.
    Every start we encounter needs a room; every end we encounter before
    the next start frees one up. The running count's peak is the answer.

    Time Complexity: O(n log n)
    Space Complexity: O(n)
    """
    if not intervals:
        return 0

    starts = sorted(start for start, _ in intervals)
    ends = sorted(end for _, end in intervals)

    rooms = 0
    max_rooms = 0
    s = e = 0

    while s < len(starts):
        if starts[s] < ends[e]:
            rooms += 1
            max_rooms = max(max_rooms, rooms)
            s += 1
        else:
            rooms -= 1
            e += 1

    return max_rooms


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([(30, 75), (0, 50), (60, 150)], 2),
        ([], 0),
        ([(0, 10)], 1),
        ([(0, 10), (10, 20)], 1),                       # back-to-back, not overlapping
        ([(0, 10), (5, 15), (10, 20)], 2),
        ([(0, 30), (5, 10), (15, 20)], 2),
        ([(0, 5), (0, 5), (0, 5)], 3),                  # all identical, fully overlapping
    ]

    for i, (intervals, expected) in enumerate(test_cases, 1):
        result = min_meeting_rooms(intervals)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | Input: {intervals} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
