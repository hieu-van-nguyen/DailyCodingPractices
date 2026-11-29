"""
This problem was asked by Facebook.

A graph is minimally-connected if it is connected and there is no edge
that can be removed while still leaving the graph connected. For example,
any binary tree is minimally-connected.

Given an undirected graph, check if the graph is minimally-connected. You
can choose to represent the graph as either an adjacency matrix or
adjacency list.
"""


def _edge_set(graph):
    """Distinct undirected edges (as frozensets) and the full vertex set of an adjacency list."""
    vertices = set(graph)
    edges = set()
    for u, neighbours in graph.items():
        for v in neighbours:
            vertices.add(v)
            edges.add(frozenset((u, v)))
    return vertices, edges


def _is_connected(vertices, edges):
    if not vertices:
        return False
    adjacency = {v: [] for v in vertices}
    for edge in edges:
        ends = tuple(edge)
        u, v = (ends[0], ends[0]) if len(ends) == 1 else ends
        adjacency[u].append(v)
        adjacency[v].append(u)

    start = next(iter(vertices))
    seen, stack = {start}, [start]
    while stack:
        for neighbour in adjacency[stack.pop()]:
            if neighbour not in seen:
                seen.add(neighbour)
                stack.append(neighbour)
    return len(seen) == len(vertices)


def is_minimally_connected(graph):
    """
    A connected graph on n vertices has at least n - 1 edges, and it is
    minimally connected exactly when it has exactly n - 1, i.e. when it is
    a tree: with any extra edge there is a cycle, and an edge on a cycle
    can be removed without disconnecting anything; with exactly n - 1
    every edge is a bridge. So: count distinct edges, require n - 1, then
    check connectivity with an iterative DFS.

    `graph` is an adjacency list {vertex: iterable of neighbours} of an
    undirected graph (listing an edge from either end or both is fine;
    duplicates are collapsed). A self-loop is an extra edge, so it makes
    the graph not minimally connected. A graph with no vertices is
    treated as not connected.

    Time Complexity: O(V + E)
    Space Complexity: O(V + E)
    """
    vertices, edges = _edge_set(graph)
    if len(edges) != len(vertices) - 1:
        return False
    return _is_connected(vertices, edges)


def is_minimally_connected_matrix(matrix):
    """The same check for a symmetric 0/1 adjacency matrix."""
    graph = {i: [j for j, flag in enumerate(row) if flag] for i, row in enumerate(matrix)}
    return is_minimally_connected(graph)


def is_minimally_connected_by_definition(graph):
    """Oracle straight from the definition: connected, and removing any single edge disconnects it."""
    vertices, edges = _edge_set(graph)
    if not _is_connected(vertices, edges):
        return False
    return all(not _is_connected(vertices, edges - {edge}) for edge in edges)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("binary tree", {1: [2, 3], 2: [4, 5], 3: [], 4: [], 5: []}, True),
        ("path", {"a": ["b"], "b": ["c"]}, True),
        ("triangle (cycle)", {1: [2, 3], 2: [3]}, False),
        ("disconnected", {1: [2], 3: [4]}, False),
        ("single vertex", {1: []}, True),
        ("two isolated vertices", {1: [], 2: []}, False),
        ("empty graph", {}, False),
        ("cycle plus a tail", {1: [2], 2: [3], 3: [1, 4]}, False),
        ("edge listed from both ends", {1: [2], 2: [1]}, True),
        ("self-loop on a single vertex", {1: [1]}, False),
        ("connected with a cycle but n-1 edges is impossible; 4-cycle", {1: [2], 2: [3], 3: [4], 4: [1]}, False),
    ]

    for i, (name, graph, expected) in enumerate(test_cases, 1):
        result = is_minimally_connected(graph)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | {name} | Expected: {expected}, Got: {result}")

    test_number = len(test_cases) + 1
    matrix_tree = [[0, 1, 0], [1, 0, 1], [0, 1, 0]]
    matrix_cycle = [[0, 1, 1], [1, 0, 1], [1, 1, 0]]
    ok = is_minimally_connected_matrix(matrix_tree) is True and is_minimally_connected_matrix(matrix_cycle) is False
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | adjacency matrix: path is minimal, triangle is not")

    import random
    test_number += 1
    rng = random.Random(5)
    disagreements, seen = [], set()
    for _ in range(600):
        n = rng.randint(1, 6)
        graph = {v: [] for v in range(n)}
        for u in range(n):
            for v in range(u + 1, n):
                if rng.random() < 0.35:
                    graph[u].append(v)
        fast = is_minimally_connected(graph)
        seen.add(fast)
        if fast != is_minimally_connected_by_definition(graph):
            disagreements.append(graph)
    ok = not disagreements and seen == {True, False}
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 600 seeded random graphs match the remove-any-edge definition (both outcomes occur) | Bad: {disagreements[:2]}, outcomes: {sorted(seen)}")


if __name__ == "__main__":
    run_tests()
