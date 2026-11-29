"""
This problem was asked by Dropbox.

Given an undirected graph G, check whether it is bipartite. Recall that a
graph is bipartite if its vertices can be divided into two independent
sets, U and V, such that no edge connects vertices of the same set
"""

from collections import deque
from itertools import product


def is_bipartite(graph):
    """
    Two-colour the graph with BFS. Colour a start vertex 0, give every
    neighbour the opposite colour, and fail on an edge whose ends already
    share a colour, which exposes an odd cycle. Run from every
    uncoloured vertex so that disconnected graphs are handled; each
    component is checked on its own. A self-loop joins a vertex to itself
    and so is never bipartite.

    `graph` is an adjacency list {vertex: iterable of neighbours}. An edge
    may be listed from one end only; vertices that appear only as
    neighbours are included. The empty graph is bipartite.

    Time Complexity: O(V + E)
    Space Complexity: O(V + E)
    """
    adjacency = {}
    for u, neighbours in graph.items():
        adjacency.setdefault(u, set())
        for v in neighbours:
            adjacency[u].add(v)
            adjacency.setdefault(v, set()).add(u)

    colour = {}
    for start in adjacency:
        if start in colour:
            continue
        colour[start] = 0
        queue = deque([start])
        while queue:
            u = queue.popleft()
            for v in adjacency[u]:
                if v not in colour:
                    colour[v] = 1 - colour[u]
                    queue.append(v)
                elif colour[v] == colour[u]:
                    return False
    return True


def is_bipartite_brute_force(graph):
    """Independent oracle: try every assignment of the vertices to two sets."""
    vertices = sorted(set(graph) | {v for ns in graph.values() for v in ns})
    edges = {(u, v) for u, ns in graph.items() for v in ns}
    for assignment in product((0, 1), repeat=len(vertices)):
        side = dict(zip(vertices, assignment))
        if all(side[u] != side[v] for u, v in edges):
            return True
    return False


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("empty graph", {}, True),
        ("single vertex", {1: []}, True),
        ("one edge", {1: [2]}, True),
        ("path", {1: [2], 2: [3], 3: [4]}, True),
        ("even cycle (square)", {1: [2], 2: [3], 3: [4], 4: [1]}, True),
        ("odd cycle (triangle)", {1: [2], 2: [3], 3: [1]}, False),
        ("pentagon", {1: [2], 2: [3], 3: [4], 4: [5], 5: [1]}, False),
        ("tree", {1: [2, 3], 2: [4, 5], 3: [6]}, True),
        ("complete bipartite K2,3", {"a": [1, 2, 3], "b": [1, 2, 3]}, True),
        ("disconnected: square plus triangle", {1: [2], 2: [3], 3: [4], 4: [1], 5: [6], 6: [7], 7: [5]}, False),
        ("disconnected, both bipartite", {1: [2], 3: [4]}, True),
        ("self-loop", {1: [1]}, False),
        ("edge listed from both ends", {1: [2], 2: [1]}, True),
        ("odd cycle only found from the far end", {1: [], 2: [3], 3: [4], 4: [2]}, False),
    ]

    test_number = 0
    for name, graph, expected in test_cases:
        test_number += 1
        result = is_bipartite(graph)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {name} | Expected: {expected}, Got: {result}")

    import random
    test_number += 1
    rng = random.Random(33)
    bad, outcomes = [], set()
    for _ in range(400):
        n = rng.randint(0, 7)
        graph = {v: [] for v in range(n)}
        for u in range(n):
            for v in range(u, n):
                if rng.random() < 0.25:
                    graph[u].append(v)
        result = is_bipartite(graph)
        outcomes.add(result)
        if result != is_bipartite_brute_force(graph):
            bad.append(graph)
    ok = not bad and outcomes == {True, False}
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 400 seeded random graphs match the two-set brute force (both outcomes occur) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
