"""
This problem was asked by Microsoft.

Recall that the minimum spanning tree is the subset of edges of a tree
that connect all its vertices with the smallest possible total edge
weight. Given an undirected graph with weighted edges, compute the
maximum weight spanning tree
"""

from itertools import combinations


def maximum_spanning_tree(edges, vertices=()):
    """
    Kruskal's algorithm run from the heaviest edge down: sort the edges by
    weight descending and keep an edge exactly when it joins two groups
    not yet connected (tracked with a union-find structure), skipping edges
    that would close a cycle. The same exchange argument that makes
    Kruskal optimal for minimum trees works for maximum ones (it is the
    minimum spanning tree of the negated weights).

    `edges` is a list of (u, v, weight); weights may be negative or equal,
    parallel edges and self-loops are fine (loops are never chosen).
    `vertices` lists extra vertices that have no edges. Returns
    (total_weight, chosen_edges), the edges in the order chosen. A graph
    with one vertex yields (0, []). Raises ValueError if the graph is
    disconnected, since no spanning tree exists.

    Time Complexity: O(E log E)
    Space Complexity: O(V)
    """
    all_vertices = set(vertices)
    for u, v, _ in edges:
        all_vertices.update((u, v))

    parent = {v: v for v in all_vertices}

    def find(v):
        while parent[v] != v:
            parent[v] = parent[parent[v]]          # path halving
            v = parent[v]
        return v

    chosen, total = [], 0
    for u, v, weight in sorted(edges, key=lambda edge: edge[2], reverse=True):
        root_u, root_v = find(u), find(v)
        if root_u != root_v:
            parent[root_u] = root_v
            chosen.append((u, v, weight))
            total += weight

    if len(chosen) != max(len(all_vertices) - 1, 0):
        raise ValueError("graph is not connected, so it has no spanning tree")
    return total, chosen


def maximum_spanning_tree_weight_brute_force(edges, vertices=()):
    """Independent oracle: try every set of V - 1 edges, keep those that connect everything."""
    all_vertices = set(vertices)
    for u, v, _ in edges:
        all_vertices.update((u, v))
    n = len(all_vertices)
    if n <= 1:
        return 0

    best = None
    for subset in combinations(edges, n - 1):
        reached = {next(iter(all_vertices))}
        grew = True
        while grew:
            grew = False
            for u, v, _ in subset:
                if (u in reached) != (v in reached):
                    reached.update((u, v))
                    grew = True
        if len(reached) == n:
            weight = sum(w for _, _, w in subset)
            best = weight if best is None else max(best, weight)
    if best is None:
        raise ValueError("graph is not connected")
    return best


# --- Test Suite ---

def run_tests():
    edges = [("a", "b", 1), ("b", "c", 2), ("a", "c", 3)]
    total, chosen = maximum_spanning_tree(edges)
    print(f"Test 1: {'PASS' if total == 5 and len(chosen) == 2 else 'FAIL'} | triangle keeps the two heaviest edges | Expected: 5, Got: {total}, {chosen}")

    edges = [(1, 2, 10), (2, 3, 5), (3, 4, 7), (1, 4, 2), (1, 3, 9)]
    total, chosen = maximum_spanning_tree(edges)
    print(f"Test 2: {'PASS' if total == 26 else 'FAIL'} | 4 vertices: 10 + 9 + 7 | Expected: 26, Got: {total}, {chosen}")

    print(f"Test 3: {'PASS' if maximum_spanning_tree([], vertices=['x']) == (0, []) else 'FAIL'} | one vertex, no edges")

    total, chosen = maximum_spanning_tree([(1, 2, -4), (2, 3, -1), (1, 3, -9)])
    print(f"Test 4: {'PASS' if total == -5 else 'FAIL'} | all weights negative: the least negative edges win | Expected: -5, Got: {total}")

    total, chosen = maximum_spanning_tree([(1, 1, 100), (1, 2, 3), (1, 2, 8)])
    print(f"Test 5: {'PASS' if total == 8 and chosen == [(1, 2, 8)] else 'FAIL'} | self-loops are ignored and the heavier parallel edge wins | Got: {total}, {chosen}")

    for number, name, graph in ((6, "two components", ([(1, 2, 5), (3, 4, 6)], ())),
                                (7, "an isolated extra vertex", ([(1, 2, 5)], (9,)))):
        try:
            maximum_spanning_tree(*graph)
            print(f"Test {number}: FAIL | {name} | Expected: ValueError")
        except ValueError:
            print(f"Test {number}: PASS | {name} raises ValueError")

    import random
    rng = random.Random(53)
    bad, tested = [], 0
    for _ in range(300):
        n = rng.randint(1, 6)
        edges = [(u, v, rng.randint(-5, 9)) for u in range(n) for v in range(u + 1, n) if rng.random() < 0.6]
        try:
            expected = maximum_spanning_tree_weight_brute_force(edges, vertices=range(n))
        except ValueError:
            continue                                  # disconnected sample: covered by tests 6 and 7
        tested += 1
        total, chosen = maximum_spanning_tree(edges, vertices=range(n))
        if total != expected or len(chosen) != n - 1 or sum(w for _, _, w in chosen) != total:
            bad.append(edges)
    print(f"Test 8: {'PASS' if not bad and tested > 50 else 'FAIL'} | {tested} connected random graphs match the exhaustive best tree | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
