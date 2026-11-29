"""
This problem was asked by Yahoo.

Write an algorithm that computes the reversal of a directed graph. For
example, if a graph consists of A -> B -> C, it should become A <- B <- C
"""

from collections import Counter


def reverse_graph(graph):
    """
    Every edge u -> v becomes v -> u. Walk each adjacency list once and
    append u to v's list in the new graph. Every vertex that appears
    anywhere (as a source or only as a target) is a key of the result,
    possibly with an empty list, so no vertex is lost. Parallel edges are
    preserved, and the input graph is not modified.

    `graph` is an adjacency list {vertex: iterable of successors}.

    Time Complexity: O(V + E)
    Space Complexity: O(V + E)
    """
    reversed_graph = {u: [] for u in graph}
    for u, successors in graph.items():
        for v in successors:
            reversed_graph.setdefault(v, []).append(u)
    return reversed_graph


def edge_multiset(graph):
    return Counter((u, v) for u, successors in graph.items() for v in successors)


# --- Test Suite ---

def run_tests():
    # A -> B -> C becomes A <- B <- C, i.e. B -> A and C -> B.
    result = reverse_graph({"A": ["B"], "B": ["C"], "C": []})
    expected = {"A": [], "B": ["A"], "C": ["B"]}
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | prompt example | Expected: {expected}, Got: {result}")

    print(f"Test 2: {'PASS' if reverse_graph({}) == {} else 'FAIL'} | empty graph")

    result = reverse_graph({"A": ["B"]})
    print(f"Test 3: {'PASS' if result == {'A': [], 'B': ['A']} else 'FAIL'} | a vertex that is only a target is kept | Got: {result}")

    result = reverse_graph({1: [2, 3], 2: [3], 3: [1]})
    expected = {1: [3], 2: [1], 3: [1, 2]}
    print(f"Test 4: {'PASS' if result == expected else 'FAIL'} | cycle with a shortcut | Expected: {expected}, Got: {result}")

    result = reverse_graph({1: [1]})
    print(f"Test 5: {'PASS' if result == {1: [1]} else 'FAIL'} | self-loop is its own reverse | Got: {result}")

    result = reverse_graph({1: [2, 2]})
    print(f"Test 6: {'PASS' if result == {1: [], 2: [1, 1]} else 'FAIL'} | parallel edges are preserved | Got: {result}")

    original = {"A": ["B", "C"], "B": ["C"]}
    snapshot = {k: list(v) for k, v in original.items()}
    reverse_graph(original)
    print(f"Test 7: {'PASS' if original == snapshot else 'FAIL'} | input is not modified")

    twice = reverse_graph(reverse_graph(original))
    ok = edge_multiset(twice) == edge_multiset(original) and set(twice) == {"A", "B", "C"}
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | reversing twice gives back the same edges")

    import random
    rng = random.Random(39)
    bad = []
    for _ in range(300):
        n = rng.randint(0, 7)
        graph = {v: [rng.randrange(n) for _ in range(rng.randint(0, 3))] for v in range(n)}
        flipped = Counter({(v, u): c for (u, v), c in edge_multiset(graph).items()})
        if edge_multiset(reverse_graph(graph)) != flipped:
            bad.append(graph)
    print(f"Test 9: {'PASS' if not bad else 'FAIL'} | 300 seeded random graphs: the edge multiset is exactly flipped | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
