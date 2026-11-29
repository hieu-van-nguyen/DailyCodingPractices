"""
This problem was asked by Microsoft.

The transitive closure of a graph is a measure of which vertices are
reachable from other vertices. It can be represented as a matrix M, where
M[i][j] == 1 if there is a path between vertices i and j, and otherwise 0.

For example, suppose we are given the following graph in adjacency list
form:

graph = [
    [0, 1, 3],
    [1, 2],
    [2],
    [3]
]

The transitive closure of this graph would be:

[1, 1, 1, 1]
[0, 1, 1, 0]
[0, 0, 1, 0]
[0, 0, 0, 1]

Given a graph, find its transitive closure.
"""

from collections import deque


def transitive_closure(graph):
    """
    Search from every vertex. graph[i] lists the vertices that vertex i has
    a (directed) edge to; a breadth-first search from i marks everything
    reachable from it, and that set is row i of the matrix. Every vertex
    reaches itself (the prompt's matrix has 1s on the diagonal, whether or
    not the adjacency list mentions a self-loop), so the closure is the
    reflexive-transitive one. Neighbour indices outside 0..n-1 raise
    ValueError.

    Time Complexity: O(V * (V + E))
    Space Complexity: O(V^2) for the matrix
    """
    n = len(graph)
    for neighbours in graph:
        for v in neighbours:
            if not 0 <= v < n:
                raise ValueError(f"vertex {v} is outside 0..{n - 1}")

    closure = []
    for start in range(n):
        seen = [0] * n
        seen[start] = 1
        queue = deque([start])
        while queue:
            u = queue.popleft()
            for v in graph[u]:
                if not seen[v]:
                    seen[v] = 1
                    queue.append(v)
        closure.append(seen)
    return closure


def transitive_closure_warshall(graph):
    """
    Independent method (Warshall's algorithm): allow one more vertex k at
    a time as an intermediate stop, so reach[i][j] becomes true if i
    reaches k and k reaches j.

    Time Complexity: O(V^3)
    Space Complexity: O(V^2)
    """
    n = len(graph)
    reach = [[1 if i == j else 0 for j in range(n)] for i in range(n)]
    for u, neighbours in enumerate(graph):
        for v in neighbours:
            reach[u][v] = 1
    for k in range(n):
        for i in range(n):
            if reach[i][k]:
                for j in range(n):
                    if reach[k][j]:
                        reach[i][j] = 1
    return reach


# --- Test Suite ---

def run_tests():
    graph = [[0, 1, 3], [1, 2], [2], [3]]
    expected = [[1, 1, 1, 1],
                [0, 1, 1, 0],
                [0, 0, 1, 0],
                [0, 0, 0, 1]]
    result = transitive_closure(graph)
    print(f"Test 1: {'PASS' if result == expected else 'FAIL'} | prompt example | Got: {result}")

    print(f"Test 2: {'PASS' if transitive_closure([]) == [] else 'FAIL'} | empty graph")
    print(f"Test 3: {'PASS' if transitive_closure([[]]) == [[1]] else 'FAIL'} | one vertex reaches itself")

    result = transitive_closure([[1], [2], [3], []])
    expected = [[1, 1, 1, 1], [0, 1, 1, 1], [0, 0, 1, 1], [0, 0, 0, 1]]
    print(f"Test 4: {'PASS' if result == expected else 'FAIL'} | a path 0 -> 1 -> 2 -> 3 reaches forward only | Got: {result}")

    result = transitive_closure([[1], [2], [0]])
    print(f"Test 5: {'PASS' if result == [[1, 1, 1]] * 3 else 'FAIL'} | a cycle makes everything reach everything | Got: {result}")

    result = transitive_closure([[1], [0], [3], [2]])
    expected = [[1, 1, 0, 0], [1, 1, 0, 0], [0, 0, 1, 1], [0, 0, 1, 1]]
    print(f"Test 6: {'PASS' if result == expected else 'FAIL'} | two separate components | Got: {result}")

    try:
        transitive_closure([[1], [5]])
        print("Test 7: FAIL | neighbour out of range | Expected: ValueError")
    except ValueError:
        print("Test 7: PASS | neighbour out of range raises ValueError")

    import random
    rng = random.Random(74)
    bad = []
    for _ in range(400):
        n = rng.randint(0, 8)
        graph = [[rng.randrange(n) for _ in range(rng.randint(0, 2))] for _ in range(n)]
        if transitive_closure(graph) != transitive_closure_warshall(graph):
            bad.append(graph)
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | 400 seeded random graphs: the search per vertex equals Warshall's algorithm | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
