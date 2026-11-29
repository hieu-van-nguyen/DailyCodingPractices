"""
This problem was asked by Twitter.

A network consists of nodes labeled 0 to N. You are given a list of edges
(a, b, t), describing the time t it takes for a message to be sent from
node a to node b. Whenever a node receives a message, it immediately
passes the message on to a neighboring node, if possible.

Assuming all nodes are connected, determine how long it will take for
every node to receive a message that begins at node 0.

For example, given N = 5, and the following edges:

edges = [
    (0, 1, 5),
    (0, 2, 3),
    (0, 5, 4),
    (1, 3, 8),
    (2, 3, 1),
    (3, 5, 10),
    (3, 4, 5)
]

You should return 9, because propagating the message from 0 -> 2 -> 3 -> 4
will take that much time.
"""

import heapq


def network_delay_time(n, edges):
    """
    A node hears the message at the length of the shortest path from node
    0, because every node forwards it immediately along all of its edges
    (the message travels all routes at once). So run Dijkstra from node 0
    and the answer is the largest shortest-path distance: the moment the
    last node is reached.

    Nodes are labelled 0..n inclusive (n + 1 nodes, as in the prompt, where
    N = 5 gives nodes 0 to 5). Edges are directed (a -> b, time t >= 0);
    parallel edges are fine. Raises ValueError for a bad node label, a
    negative time, or if some node can never receive the message (the
    prompt promises this does not happen).

    Time Complexity: O(E log V)
    Space Complexity: O(V + E)
    """
    adjacency = [[] for _ in range(n + 1)]
    for a, b, t in edges:
        if not (0 <= a <= n and 0 <= b <= n):
            raise ValueError(f"edge {(a, b, t)} uses a node outside 0..{n}")
        if t < 0:
            raise ValueError("times must not be negative")
        adjacency[a].append((b, t))

    distance = [float("inf")] * (n + 1)
    distance[0] = 0
    heap = [(0, 0)]
    while heap:
        d, node = heapq.heappop(heap)
        if d > distance[node]:
            continue
        for neighbour, t in adjacency[node]:
            if d + t < distance[neighbour]:
                distance[neighbour] = d + t
                heapq.heappush(heap, (d + t, neighbour))

    slowest = max(distance)
    if slowest == float("inf"):
        raise ValueError("some node never receives the message")
    return slowest


def network_delay_time_bellman_ford(n, edges):
    """Independent oracle: relax every edge n times (no heap, no adjacency lists)."""
    distance = [float("inf")] * (n + 1)
    distance[0] = 0
    for _ in range(n):
        for a, b, t in edges:
            if distance[a] + t < distance[b]:
                distance[b] = distance[a] + t
    slowest = max(distance)
    if slowest == float("inf"):
        raise ValueError("unreachable")
    return slowest


# --- Test Suite ---

def run_tests():
    edges = [(0, 1, 5), (0, 2, 3), (0, 5, 4), (1, 3, 8), (2, 3, 1), (3, 5, 10), (3, 4, 5)]
    result = network_delay_time(5, edges)
    print(f"Test 1: {'PASS' if result == 9 else 'FAIL'} | prompt example: 0 -> 2 -> 3 -> 4 | Expected: 9, Got: {result}")

    result = network_delay_time(0, [])
    print(f"Test 2: {'PASS' if result == 0 else 'FAIL'} | a single node already has the message | Got: {result}")

    result = network_delay_time(3, [(0, 1, 2), (1, 2, 2), (2, 3, 2)])
    print(f"Test 3: {'PASS' if result == 6 else 'FAIL'} | a chain adds up | Got: {result}")

    result = network_delay_time(2, [(0, 1, 10), (0, 1, 3), (1, 2, 1)])
    print(f"Test 4: {'PASS' if result == 4 else 'FAIL'} | parallel edges use the faster one | Got: {result}")

    result = network_delay_time(2, [(0, 1, 10), (0, 2, 1), (2, 1, 2)])
    print(f"Test 5: {'PASS' if result == 3 else 'FAIL'} | a longer route can be faster (0 -> 2 -> 1 = 3 beats 10) | Got: {result}")

    result = network_delay_time(2, [(0, 1, 0), (1, 2, 0)])
    print(f"Test 6: {'PASS' if result == 0 else 'FAIL'} | zero-time edges | Got: {result}")

    result = network_delay_time(1, [(0, 1, 4), (1, 0, 100)])
    print(f"Test 7: {'PASS' if result == 4 else 'FAIL'} | edges are directed; the return edge is irrelevant | Got: {result}")

    for number, (name, n, bad_edges) in enumerate((
        ("node 2 unreachable", 2, [(0, 1, 1)]),
        ("edges only point towards node 0", 1, [(1, 0, 1)]),
        ("label outside 0..N", 1, [(0, 5, 1)]),
        ("negative time", 1, [(0, 1, -1)]),
    ), start=8):
        try:
            network_delay_time(n, bad_edges)
            print(f"Test {number}: FAIL | {name} | Expected: ValueError")
        except ValueError:
            print(f"Test {number}: PASS | {name} raises ValueError")

    import random
    rng = random.Random(97)
    bad, reachable, unreachable = [], 0, 0
    for _ in range(600):
        n = rng.randint(0, 7)
        edges = [(rng.randint(0, n), rng.randint(0, n), rng.randint(0, 9)) for _ in range(rng.randint(0, 14))]
        outcomes = []
        for function in (network_delay_time, network_delay_time_bellman_ford):
            try:
                outcomes.append(function(n, edges))
            except ValueError:
                outcomes.append("unreachable")
        reachable += outcomes[0] != "unreachable"
        unreachable += outcomes[0] == "unreachable"
        if outcomes[0] != outcomes[1]:
            bad.append((n, edges, outcomes))
    ok = not bad and reachable > 50 and unreachable > 50
    print(f"Test 12: {'PASS' if ok else 'FAIL'} | 600 seeded random directed graphs match Bellman-Ford, including which are unreachable ({reachable} reachable, {unreachable} not) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
