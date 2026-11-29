"""
This problem was asked by Microsoft.

Compute the running median of a sequence of numbers. That is, given a
stream of numbers, print out the median of the list so far on each new
element.

Recall that the median of an even-numbered list is the average of the
two middle numbers.

For example, given the sequence [2, 1, 5, 7, 2, 0, 5], your algorithm
should print out:

2
1.5
2
3.5
2
2
2
"""

import heapq


class RunningMedian:
    def __init__(self):
        # `low` is a max-heap (values negated) holding the smaller half;
        # `high` is a min-heap holding the larger half. Kept balanced so
        # `low` has either the same number of elements as `high` or
        # exactly one more -- the median is then always derivable from
        # the heap tops in O(1).
        self.low = []
        self.high = []

    def insert(self, num):
        """
        Time Complexity: O(log n) per insertion
        Space Complexity: O(n) total across all insertions
        """
        heapq.heappush(self.low, -num)
        heapq.heappush(self.high, -heapq.heappop(self.low))

        if len(self.high) > len(self.low):
            heapq.heappush(self.low, -heapq.heappop(self.high))

    def median(self):
        """
        Time Complexity: O(1)
        """
        if len(self.low) > len(self.high):
            return -self.low[0]

        total = -self.low[0] + self.high[0]
        avg = total / 2
        # Match the prompt's own output style: a whole-number average
        # (e.g. "2", not "2.0") prints as an int; only a true half-value
        # (e.g. "1.5") is returned as a float.
        return int(avg) if total % 2 == 0 else avg


def running_medians(stream):
    rm = RunningMedian()
    medians = []
    for num in stream:
        rm.insert(num)
        medians.append(rm.median())
    return medians


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([2, 1, 5, 7, 2, 0, 5], [2, 1.5, 2, 3.5, 2, 2, 2]),
        ([5], [5]),
        ([1, 2], [1, 1.5]),
        ([3, 1, 2], [3, 2, 2]),
    ]

    for i, (stream, expected) in enumerate(test_cases, 1):
        result = running_medians(stream)
        types_match = [type(a) is type(b) for a, b in zip(result, expected)]
        status = "PASS" if result == expected and all(types_match) else "FAIL"
        print(f"Test {i}: {status} | Input: {stream} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
