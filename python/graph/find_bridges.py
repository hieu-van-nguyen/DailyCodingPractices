"""
This problem was asked by Mozilla.

A bridge in a connected (undirected) graph is an edge that, if removed,
causes the graph to become disconnected. Find all the bridges in a graph
"""


def find_bridges(edges):
    """
    Tarjan's bridge-finding algorithm with a depth-first search that
    records, for every vertex v, its discovery time and `low[v]`: the
    earliest discovery time reachable from v's subtree using tree edges
    and at most one back edge. A tree edge (parent, v) is a bridge exactly
    when low[v] > discovery[parent], i.e. nothing in v's subtree can reach
    parent or above except through that edge. Edges are tracked by their
    position in the input, so two parallel edges between the same pair are
    correctly not bridges (the second one is a way around the first), and
    self-loops are ignored. The DFS uses an explicit stack, so long paths
    cannot hit the recursion limit.

    `edges` is a list of (u, v) pairs of an undirected graph. The graph
    need not be connected: bridges are reported for every component. The
    result is a sorted list of (smaller, larger) vertex pairs.

    Time Complexity: O(V + E)
    Space Complexity: O(V + E)
    """
    adjacency = {}
    for index, (u, v) in enumerate(edges):
        adjacency.setdefault(u, [])
        adjacency.setdefault(v, [])
        if u != v:
            adjacency[u].append((v, index))
            adjacency[v].append((u, index))

    discovery, low = {}, {}
    bridges = []
    clock = 0

    for root in adjacency:
        if root in discovery:
            continue
        discovery[root] = low[root] = clock
        clock += 1
        stack = [(root, None, iter(adjacency[root]))]       # (vertex, edge used to arrive, neighbour iterator)
        while stack:
            vertex, arrival_edge, neighbours = stack[-1]
            advanced = False
            for neighbour, edge_index in neighbours:
                if edge_index == arrival_edge:
                    continue
                if neighbour in discovery:
                    low[vertex] = min(low[vertex], discovery[neighbour])      # a back edge
                else:
                    discovery[neighbour] = low[neighbour] = clock
                    clock += 1
                    stack.append((neighbour, edge_index, iter(adjacency[neighbour])))
                    advanced = True
                    break
            if advanced:
                continue
            stack.pop()
            if stack:
                parent = stack[-1][0]
                low[parent] = min(low[parent], low[vertex])
                if low[vertex] > discovery[parent]:
                    bridges.append(tuple(sorted((parent, vertex))))
    return sorted(bridges)


def find_bridges_by_removal(edges):
    """Independent oracle: an edge is a bridge if deleting it increases the number of connected components."""
    def components(edge_list):
        vertices = {v for edge in edges for v in edge}
        parent = {v: v for v in vertices}

        def find(v):
            while parent[v] != v:
                parent[v] = parent[parent[v]]
                v = parent[v]
            return v

        for u, v in edge_list:
            parent[find(u)] = find(v)
        return len({find(v) for v in vertices})

    base = components(edges)
    return sorted(tuple(sorted(edges[i])) for i in range(len(edges))
                  if edges[i][0] != edges[i][1] and components(edges[:i] + edges[i + 1:]) > base)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("path A-B-C: every edge is a bridge", [("A", "B"), ("B", "C")], [("A", "B"), ("B", "C")]),
        ("triangle: no bridges", [(1, 2), (2, 3), (3, 1)], []),
        ("triangle with a tail", [(1, 2), (2, 3), (3, 1), (3, 4)], [(3, 4)]),
        ("two triangles joined by one edge", [(1, 2), (2, 3), (3, 1), (3, 4), (4, 5), (5, 6), (6, 4)], [(3, 4)]),
        ("a tree: all edges", [(1, 2), (1, 3), (3, 4), (3, 5)], [(1, 2), (1, 3), (3, 4), (3, 5)]),
        ("parallel edges are not bridges", [(1, 2), (1, 2), (2, 3)], [(2, 3)]),
        ("self-loops are ignored", [(1, 1), (1, 2)], [(1, 2)]),
        ("empty graph", [], []),
        ("two components", [(1, 2), (3, 4), (4, 5), (5, 3)], [(1, 2)]),
        ("square with a diagonal: none", [(1, 2), (2, 3), (3, 4), (4, 1), (1, 3)], []),
    ]

    test_number = 0
    for name, edges, expected in test_cases:
        test_number += 1
        result = find_bridges(edges)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {name} | Expected: {expected}, Got: {result}")

    test_number += 1
    path = [(i, i + 1) for i in range(5000)]
    print(f"Test {test_number}: {'PASS' if find_bridges(path) == path else 'FAIL'} | a 5000-edge path is handled without recursion")

    import random
    test_number += 1
    rng = random.Random(92)
    bad, with_bridges, without = [], 0, 0
    for _ in range(500):
        n = rng.randint(1, 8)
        edges = [(rng.randrange(n), rng.randrange(n)) for _ in range(rng.randint(0, 12))]
        result = find_bridges(edges)
        with_bridges += bool(result)
        without += not result
        if result != find_bridges_by_removal(edges):
            bad.append(edges)
    ok = not bad and with_bridges > 50 and without > 50
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 500 seeded random multigraphs match 'remove each edge and count components' ({with_bridges} with bridges, {without} without) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
