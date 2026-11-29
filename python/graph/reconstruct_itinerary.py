"""
This problem was asked by Facebook.

Given an unordered list of flights taken by someone, each represented as
(origin, destination) pairs, and a starting airport, compute the
person's itinerary. If no such itinerary exists, return null. If there
are multiple possible itineraries, return the lexicographically smallest
one. All flights must be used in the itinerary.

For example, given the list of flights
[('SFO', 'HKO'), ('YYZ', 'SFO'), ('YUL', 'YYZ'), ('HKO', 'ORD')] and
starting airport 'YUL', you should return the list
['YUL', 'YYZ', 'SFO', 'HKO', 'ORD'].

Given the list of flights [('SFO', 'COM'), ('COM', 'YYZ')] and starting
airport 'COM', you should return null.

Given the list of flights
[('A', 'B'), ('A', 'C'), ('B', 'C'), ('C', 'A')] and starting airport
'A', you should return the list ['A', 'B', 'C', 'A', 'C'] even though
['A', 'C', 'A', 'B', 'C'] is also a valid itinerary. However, the first
one is lexicographically smaller.
"""

import heapq
from collections import defaultdict


def find_itinerary(flights, start):
    """
    This is an Eulerian-path problem: use every edge (flight) exactly
    once. Hierholzer's algorithm builds such a path by repeatedly
    following unused edges until stuck, then backtracking; a node is
    appended to the route only once it has no unused outgoing edges left,
    which -- after reversing -- produces a valid Eulerian path. Using a
    min-heap of destinations per airport (instead of a plain list) makes
    the algorithm always explore the lexicographically smallest next hop
    first, which yields the lexicographically smallest overall route
    among all valid Eulerian paths.

    Time Complexity: O(E log E), where E is the number of flights
    Space Complexity: O(E)
    """
    graph = defaultdict(list)
    for origin, dest in flights:
        heapq.heappush(graph[origin], dest)

    route = []

    def visit(airport):
        while graph[airport]:
            visit(heapq.heappop(graph[airport]))
        route.append(airport)

    visit(start)
    route.reverse()

    if len(route) != len(flights) + 1:
        return None
    return route


# --- Test Suite ---

def run_tests():
    test_cases = [
        (
            [('SFO', 'HKO'), ('YYZ', 'SFO'), ('YUL', 'YYZ'), ('HKO', 'ORD')],
            'YUL',
            ['YUL', 'YYZ', 'SFO', 'HKO', 'ORD'],
        ),
        (
            [('SFO', 'COM'), ('COM', 'YYZ')],
            'COM',
            None,
        ),
        (
            [('A', 'B'), ('A', 'C'), ('B', 'C'), ('C', 'A')],
            'A',
            ['A', 'B', 'C', 'A', 'C'],
        ),
        ([], 'X', ['X']),  # no flights at all -- itinerary is just the start
    ]

    for i, (flights, start, expected) in enumerate(test_cases, 1):
        result = find_itinerary(flights, start)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | flights={flights}, start={start} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
