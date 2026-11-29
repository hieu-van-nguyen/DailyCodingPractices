"""
This problem was asked by Google.

In a directed graph, each node is assigned an uppercase letter. We define
a path's value as the number of most frequently-occurring letter along
that path. For example, if a path in the graph goes through "ABACA", the
value of the path is 3, since there are 3 occurrences of 'A' on the
path.

Given a graph with n nodes and m directed edges, return the largest
value path of the graph. If the largest value is infinite, then return
null.

The graph is represented with a string and an edge list. The i-th
character represents the uppercase letter of the i-th node. Each tuple
in the edge list (i, j) means there is a directed edge from the i-th
node to the j-th node. Self-edges are possible, as well as multi-edges.

For example, the following input graph:

ABACA
[(0, 1),
 (0, 2),
 (2, 3),
 (3, 4)]

Would have maximum value 3 using the path of vertices [0, 2, 3, 4],
(A, A, C, A).

The following input graph:

A
[(0, 0)]

Should return null, since we have an infinite loop.
"""

from collections import deque


def largest_value_path(letters, edges):
    """
    If the graph has any cycle reachable in a path, the path can loop
    around it forever, driving the value to infinity -- detect that via
    Kahn's topological sort (in-degree counted per edge occurrence,
    since multi-edges are allowed): if topological order can't include
    every node, a cycle exists, so return None.

    Otherwise, process nodes in topological order with a DP table
    dp[node][letter] = the maximum count of `letter` along any path
    ending at `node`. Every node starts with a floor of 1 for its own
    letter (the trivial length-1 path). Each outgoing edge u -> v merges
    *all 26* of u's letter counts into v, not just the one matching v's
    own letter -- every other letter's running count must also carry
    forward unchanged, since a later node further down the path could
    match any of them. Only the component matching v's own letter gets
    the extra +1 for visiting v. The answer is the max single count over
    every node/letter pair.

    Time Complexity: O((n + m) * 26)
    Space Complexity: O(n * 26)
    """
    n = len(letters)
    adjacency = [[] for _ in range(n)]
    in_degree = [0] * n
    for u, v in edges:
        adjacency[u].append(v)
        in_degree[v] += 1

    dp = [[0] * 26 for _ in range(n)]
    for node in range(n):
        dp[node][ord(letters[node]) - ord('A')] = 1

    queue = deque(node for node in range(n) if in_degree[node] == 0)
    visited_count = 0
    best = 0

    while queue:
        node = queue.popleft()
        visited_count += 1
        best = max(best, max(dp[node]))

        for neighbor in adjacency[node]:
            neighbor_letter_index = ord(letters[neighbor]) - ord('A')
            for letter_index in range(26):
                bonus = 1 if letter_index == neighbor_letter_index else 0
                candidate = dp[node][letter_index] + bonus
                if candidate > dp[neighbor][letter_index]:
                    dp[neighbor][letter_index] = candidate
            in_degree[neighbor] -= 1
            if in_degree[neighbor] == 0:
                queue.append(neighbor)

    if visited_count != n:
        return None   # a cycle exists -- value is unbounded

    return best


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("ABACA", [(0, 1), (0, 2), (2, 3), (3, 4)], 3),
        ("A", [(0, 0)], None),                               # self-edge -> infinite loop
        ("A", [], 1),                                        # single isolated node
        # Multi-edge between 0 and 1, then 1->2. The duplicate (0,1) edge
        # contributes nothing extra to the *answer* (path value is still
        # 2, from "AAB"'s two A's) but it does need to decrement
        # in_degree[1] exactly as many times as it was counted when
        # building in_degree -- an implementation that de-dupes the
        # adjacency list while still counting in-degree per raw edge
        # occurrence (or vice versa) returns None here instead of 2
        # (verified empirically against this exact mismatch).
        ("AAB", [(0, 1), (0, 1), (1, 2)], 2),
        ("AAB", [(0, 1), (1, 2), (2, 0)], None),             # 3-cycle -> infinite loop
    ]

    for i, (letters, edges, expected) in enumerate(test_cases, 1):
        result = largest_value_path(letters, edges)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | letters={letters!r}, edges={edges} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
