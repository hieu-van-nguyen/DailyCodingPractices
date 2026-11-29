"""
This problem was asked by Uber.

A rule looks like this:

A NE B

This means this means point A is located northeast of point B.

A SW C

means that A is southwest of C.

Given a list of rules, check if the sum of the rules validate. For
example:

A N B
B NE C
C N A

does not validate, since A cannot be both north and south of C.

A NW B
A N B

is considered valid.
"""

DIRECTION_DELTAS = {
    'N': (1, 0),
    'S': (-1, 0),
    'E': (0, 1),
    'W': (0, -1),
    'NE': (1, 1),
    'NW': (1, -1),
    'SE': (-1, 1),
    'SW': (-1, -1),
}


def _add_edge(graph, u, v):
    graph.setdefault(u, []).append(v)
    graph.setdefault(v, [])


def _has_cycle(graph):
    WHITE, GRAY, BLACK = 0, 1, 2
    color = {node: WHITE for node in graph}

    def visit(node):
        color[node] = GRAY
        for neighbor in graph[node]:
            if color[neighbor] == GRAY:
                return True
            if color[neighbor] == WHITE and visit(neighbor):
                return True
        color[node] = BLACK
        return False

    return any(color[node] == WHITE and visit(node) for node in graph)


def rules_are_valid(rules):
    """
    Each rule "A <dir> B" implies strict-inequality constraints on A and
    B's (unknown) coordinates along one or both axes -- e.g. "N" means
    A.y > B.y, "NE" means both A.y > B.y and A.x > B.x. Model each axis
    as its own directed "greater than" graph (edge u -> v means u > v on
    that axis) and add the implied edge(s) for every rule. The rules are
    jointly satisfiable (some assignment of coordinates exists) exactly
    when neither graph has a cycle -- a cycle would require some point
    to be strictly greater than itself.

    Time Complexity: O(n + m), where n is the number of points and m the
    number of rules
    Space Complexity: O(n + m)
    """
    y_graph = {}
    x_graph = {}

    for a, direction, b in rules:
        dy, dx = DIRECTION_DELTAS[direction]
        if dy == 1:
            _add_edge(y_graph, a, b)
        elif dy == -1:
            _add_edge(y_graph, b, a)
        else:
            y_graph.setdefault(a, [])
            y_graph.setdefault(b, [])

        if dx == 1:
            _add_edge(x_graph, a, b)
        elif dx == -1:
            _add_edge(x_graph, b, a)
        else:
            x_graph.setdefault(a, [])
            x_graph.setdefault(b, [])

    return not _has_cycle(y_graph) and not _has_cycle(x_graph)


# --- Test Suite ---

def run_tests():
    test_cases = [
        ([('A', 'N', 'B'), ('B', 'NE', 'C'), ('C', 'N', 'A')], False),
        ([('A', 'NW', 'B'), ('A', 'N', 'B')], True),
        ([('A', 'N', 'B'), ('A', 'N', 'B')], True),        # duplicate rule, no contradiction
        ([('A', 'N', 'B'), ('B', 'N', 'A')], False),       # direct 2-cycle: A>B and B>A on the y-axis
        ([('A', 'E', 'B'), ('B', 'E', 'C')], True),        # transitive chain, no contradiction
        ([], True),                                        # no rules at all
    ]

    for i, (rules, expected) in enumerate(test_cases, 1):
        result = rules_are_valid(rules)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | rules={rules} | Expected: {expected}, Got: {result}")


if __name__ == "__main__":
    run_tests()
