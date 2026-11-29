"""
This problem was asked by Pandora.

Given an undirected graph, determine if it contains a cycle.
"""


def has_cycle(edges):
    """
    Iterative depth-first search over an edge list `[(u, v), ...]`.
    Walking from a vertex, any edge that leads to an already-visited
    vertex, other than the very edge we arrived by, closes a cycle. Edges
    are identified by their position in the list rather than by their
    endpoints, so that
      - two parallel edges between the same vertices ARE a cycle (the
        second is a different edge from the one arrived by), and
      - a self-loop (u, u) IS a cycle.
    Each connected component is searched separately.

    (The graph is given as edges rather than an adjacency list, because an
    adjacency list cannot tell one friendship listed twice from two real
    parallel edges. `edges_from_adjacency` converts a symmetric adjacency
    list, treating a repeated pair as one edge.)

    Time Complexity: O(V + E)
    Space Complexity: O(V + E)
    """
    adjacency = {}
    for index, (u, v) in enumerate(edges):
        if u == v:
            return True
        adjacency.setdefault(u, []).append((v, index))
        adjacency.setdefault(v, []).append((u, index))

    visited = set()
    for root in adjacency:
        if root in visited:
            continue
        visited.add(root)
        stack = [(root, None)]                                  # (vertex, edge used to reach it)
        while stack:
            vertex, arrival_edge = stack.pop()
            for neighbour, edge_index in adjacency[vertex]:
                if edge_index == arrival_edge:
                    continue
                if neighbour in visited:
                    return True
                visited.add(neighbour)
                stack.append((neighbour, edge_index))
    return False


def edges_from_adjacency(graph):
    """
    Turns {vertex: neighbours} into an edge list. In an undirected graph
    every edge appears at both ends (u lists v and v lists u), so the
    mirrored entries collapse into one edge: between two different
    vertices the multiplicity is the larger of the two directed counts
    (listing a pair twice from the same side means two parallel edges).
    A vertex listing itself is a self-loop, once per listing.
    """
    counts = {}
    for u, neighbours in graph.items():
        for v in neighbours:
            counts[(u, v)] = counts.get((u, v), 0) + 1
    edges, done = [], set()
    for (u, v), count in counts.items():
        if u == v:
            edges.extend([(u, v)] * count)
            continue
        key = frozenset((u, v))
        if key in done:
            continue
        done.add(key)
        edges.extend([(u, v)] * max(count, counts.get((v, u), 0)))
    return edges


def has_cycle_by_counting(edges):
    """
    Independent oracle: a graph is a forest exactly when E = V - C
    (edges = vertices - components); any extra edge, including a parallel
    edge or a self-loop, means a cycle. Components come from union-find.
    """
    parent = {}

    def find(v):
        parent.setdefault(v, v)
        while parent[v] != v:
            parent[v] = parent[parent[v]]
            v = parent[v]
        return v

    for u, v in edges:
        parent[find(u)] = find(v)
    vertices = {x for edge in edges for x in edge}
    components = len({find(v) for v in vertices})
    return len(edges) > len(vertices) - components


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("empty graph", [], False),
        ("single edge", [(1, 2)], False),
        ("path", [(1, 2), (2, 3), (3, 4)], False),
        ("triangle", [(1, 2), (2, 3), (3, 1)], True),
        ("tree", [(1, 2), (1, 3), (2, 4), (2, 5)], False),
        ("tree plus one edge", [(1, 2), (1, 3), (2, 4), (2, 5), (4, 5)], True),
        ("self-loop", [(1, 1)], True),
        ("parallel edges", [(1, 2), (1, 2)], True),
        ("cycle in the second component", [(1, 2), (3, 4), (4, 5), (5, 3)], True),
        ("two separate trees", [(1, 2), (3, 4)], False),
        ("a 4-cycle", ["ab", "bc", "cd", "da"], True),
        ("reversed duplicate of the same pair", [(1, 2), (2, 1)], True),
    ]

    test_number = 0
    for name, edges, expected in test_cases:
        test_number += 1
        result = has_cycle(edges)
        print(f"Test {test_number}: {'PASS' if result is expected else 'FAIL'} | {name} | Expected: {expected}, Got: {result}")

    test_number += 1
    mirrored = {0: [1, 2], 1: [0, 3], 2: [0], 3: [1]}
    cyclic = {0: [1, 2], 1: [0, 2], 2: [0, 1]}
    ok = (has_cycle(edges_from_adjacency(mirrored)) is False and has_cycle(edges_from_adjacency(cyclic)) is True
          and len(edges_from_adjacency(mirrored)) == 3 and len(edges_from_adjacency(cyclic)) == 3)
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | adjacency-list input: mirrored entries are one edge (a tree is acyclic), a triangle is a cycle")

    import random
    test_number += 1
    rng = random.Random(103)
    bad, cyclic_count, acyclic_count = [], 0, 0
    for _ in range(1500):
        n = rng.randint(1, 8)
        edges = [(rng.randrange(n), rng.randrange(n)) for _ in range(rng.randint(0, 8))]
        result = has_cycle(edges)
        cyclic_count += result
        acyclic_count += not result
        if result != has_cycle_by_counting(edges):
            bad.append(edges)
    ok = not bad and cyclic_count > 100 and acyclic_count > 100
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 1500 seeded random multigraphs match the E > V - C oracle ({cyclic_count} cyclic, {acyclic_count} acyclic) | Bad: {bad[:2]}")

    test_number += 1
    path = [(i, i + 1) for i in range(100_000)]
    print(f"Test {test_number}: {'PASS' if has_cycle(path) is False and has_cycle(path + [(100_000, 0)]) is True else 'FAIL'} | a 100000-edge path, then closed into a ring (no recursion)")


if __name__ == "__main__":
    run_tests()
