"""
This problem was asked by Square.

A competitive runner would like to create a route that starts and ends at
his house, with the condition that the route goes entirely uphill at first,
and then entirely downhill.

Given a dictionary of places of the form {location: elevation}, and a
dictionary mapping paths between some of these locations to their
corresponding distances, find the length of the shortest route satisfying
the condition above. Assume the runner's home is location 0.

For example, suppose you are given the following input:

elevations = {0: 5, 1: 25, 2: 15, 3: 20, 4: 10}
paths = {
    (0, 1): 10,
    (0, 2): 8,
    (0, 3): 15,
    (1, 3): 12,
    (2, 4): 10,
    (3, 4): 5,
    (3, 0): 17,
    (4, 0): 10
}

In this case, the shortest valid path would be 0 -> 2 -> 4 -> 0, with a
distance of 28.
"""

import heapq


def _shortest_distances(source, adjacency):
    distance = {source: 0}
    heap = [(0, source)]
    while heap:
        d, node = heapq.heappop(heap)
        if d > distance[node]:
            continue
        for neighbour, length in adjacency.get(node, []):
            if d + length < distance.get(neighbour, float("inf")):
                distance[neighbour] = d + length
                heapq.heappush(heap, (d + length, neighbour))
    return distance


def shortest_uphill_downhill_route(elevations, paths, home=0):
    """
    A route is an uphill climb from home to a turning point t followed by
    a descent from t back home. The two halves do not interact, so the
    best route through t costs
        (shortest all-uphill path home -> t) + (shortest all-downhill path t -> home),
    and the answer is the minimum over every turning point t other than
    home. Each half is a Dijkstra search:
      - climb: from home, using only paths that go to a strictly higher
        place;
      - descent: from home on the REVERSED downhill paths (an edge u -> v
        that loses height becomes v -> u), which gives the distance of
        every place's descent to home.
    Paths are directed, (a, b) meaning the run from a to b, and a path
    between places at the same elevation is neither uphill nor downhill, so
    it is never used. A route needs at least one climbing leg, so home
    itself is not a valid turning point. Places may be revisited if that is
    shorter (the prompt does not forbid it).

    Returns the length of the shortest valid route, or None if none exists.

    Time Complexity: O(E log V)
    Space Complexity: O(V + E)
    """
    uphill, downhill_reversed = {}, {}
    for (a, b), length in paths.items():
        if length < 0:
            raise ValueError("path lengths must not be negative")
        if elevations[b] > elevations[a]:
            uphill.setdefault(a, []).append((b, length))
        elif elevations[b] < elevations[a]:
            downhill_reversed.setdefault(b, []).append((a, length))

    climb = _shortest_distances(home, uphill)
    descent = _shortest_distances(home, downhill_reversed)
    totals = [climb[t] + descent[t] for t in climb if t != home and t in descent]
    return min(totals) if totals else None


def shortest_uphill_downhill_route_by_enumeration(elevations, paths, home=0):
    """
    Independent oracle: depth-first enumeration of every walk that climbs
    and then descends, recording each arrival back home. Elevation strictly
    changes along every step of a phase, so each walk is finite.
    """
    outgoing = {}
    for (a, b), length in paths.items():
        outgoing.setdefault(a, []).append((b, length))
    best = [None]

    def walk(place, travelled, climbing, edges):
        if not climbing and place == home and edges:
            if best[0] is None or travelled < best[0]:
                best[0] = travelled
            return
        for neighbour, length in outgoing.get(place, []):
            if elevations[neighbour] > elevations[place] and climbing:
                walk(neighbour, travelled + length, True, edges + 1)
            elif elevations[neighbour] < elevations[place] and edges:
                walk(neighbour, travelled + length, False, edges + 1)

    walk(home, 0, True, 0)
    return best[0]


# --- Test Suite ---

def run_tests():
    elevations = {0: 5, 1: 25, 2: 15, 3: 20, 4: 10}
    paths = {(0, 1): 10, (0, 2): 8, (0, 3): 15, (1, 3): 12, (2, 4): 10, (3, 4): 5, (3, 0): 17, (4, 0): 10}
    result = shortest_uphill_downhill_route(elevations, paths)
    print(f"Test 1: {'PASS' if result == 28 else 'FAIL'} | prompt example: 0 -> 2 -> 4 -> 0 | Expected: 28, Got: {result}")

    other = {(0, 1): 10, (1, 3): 12, (3, 0): 17}
    result = shortest_uphill_downhill_route(elevations, other)
    print(f"Test 2: {'PASS' if result == 39 else 'FAIL'} | only the route 0 -> 1 -> 3 -> 0 (up, down, down) exists | Expected: 39, Got: {result}")

    result = shortest_uphill_downhill_route({0: 5, 1: 9}, {(0, 1): 4, (1, 0): 6})
    print(f"Test 3: {'PASS' if result == 10 else 'FAIL'} | up to one place and straight back | Got: {result}")

    result = shortest_uphill_downhill_route({0: 5, 1: 9}, {(0, 1): 4})
    print(f"Test 4: {'PASS' if result is None else 'FAIL'} | no way back | Got: {result}")

    result = shortest_uphill_downhill_route({0: 5, 1: 9}, {(1, 0): 4})
    print(f"Test 5: {'PASS' if result is None else 'FAIL'} | no way up | Got: {result}")

    result = shortest_uphill_downhill_route({0: 5, 1: 5}, {(0, 1): 1, (1, 0): 1})
    print(f"Test 6: {'PASS' if result is None else 'FAIL'} | paths between equal elevations are neither up nor down | Got: {result}")

    result = shortest_uphill_downhill_route({0: 5}, {})
    print(f"Test 7: {'PASS' if result is None else 'FAIL'} | home alone: no route (a route needs a climb) | Got: {result}")

    # Up 0 -> 1 -> 2 (cost 1 + 1), down 2 -> 0 directly (cost 10) = 12; or turn at 1: up 1, down 1 -> 0 (cost 3) = 4.
    result = shortest_uphill_downhill_route({0: 0, 1: 5, 2: 9}, {(0, 1): 1, (1, 2): 1, (2, 0): 10, (1, 0): 3})
    print(f"Test 8: {'PASS' if result == 4 else 'FAIL'} | the best turning point is not the highest place | Got: {result}")

    # The climb and the descent may pass through the same middle place.
    result = shortest_uphill_downhill_route({0: 0, 1: 5, 2: 9}, {(0, 1): 1, (1, 2): 1, (2, 1): 1, (1, 0): 1})
    print(f"Test 9: {'PASS' if result == 2 else 'FAIL'} | up 0 -> 1 and straight back down | Got: {result}")

    try:
        shortest_uphill_downhill_route({0: 1, 1: 2}, {(0, 1): -1})
        print("Test 10: FAIL | negative length | Expected: ValueError")
    except ValueError:
        print("Test 10: PASS | a negative path length raises ValueError")

    import random
    rng = random.Random(114)
    bad, found, missing = [], 0, 0
    for _ in range(1500):
        n = rng.randint(1, 7)
        elev = {i: rng.randint(0, 6) for i in range(n)}
        data = {}
        for _ in range(rng.randint(0, 14)):
            a, b = rng.randrange(n), rng.randrange(n)
            if a != b:
                data[(a, b)] = rng.randint(1, 9)
        result = shortest_uphill_downhill_route(elev, data)
        found += result is not None
        missing += result is None
        if result != shortest_uphill_downhill_route_by_enumeration(elev, data):
            bad.append((elev, data))
    ok = not bad and found > 100 and missing > 100
    print(f"Test 11: {'PASS' if ok else 'FAIL'} | 1500 seeded random maps match enumerating every up-then-down walk ({found} with a route, {missing} without) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
