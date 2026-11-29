"""
This problem was asked by Google.

Given an undirected graph represented as an adjacency matrix and an
integer k, write a function to determine whether each vertex in the
graph can be colored such that no two adjacent vertices share the same
color using at most k colors.
"""


def is_safe(matrix, colors, vertex, color):
    for neighbor in range(len(matrix)):
        if matrix[vertex][neighbor] and colors[neighbor] == color:
            return False
    return True


def can_color(matrix, k):
    """
    Backtracking: assign colors 1..k to vertices one at a time, skipping
    any color that conflicts with an already-colored neighbor. If every
    vertex gets colored, return True; if every color fails for some
    vertex no matter what came before, backtrack and try the previous
    vertex's next color.

    Time Complexity: O(k^n) worst case, where n is the number of
    vertices (pruned by the adjacency check in practice)
    Space Complexity: O(n) for the color assignment and recursion depth
    """
    n = len(matrix)
    colors = [0] * n

    def assign(vertex):
        if vertex == n:
            return True
        for color in range(1, k + 1):
            if is_safe(matrix, colors, vertex, color):
                colors[vertex] = color
                if assign(vertex + 1):
                    return True
                colors[vertex] = 0
        return False

    return assign(0)


# --- Test Suite ---

def run_tests():
    # Triangle (3-cycle): every vertex adjacent to both others -> needs 3 colors.
    triangle = [
        [0, 1, 1],
        [1, 0, 1],
        [1, 1, 0],
    ]
    result1 = can_color(triangle, 3)
    print(f"Test 1: {'PASS' if result1 is True else 'FAIL'} | Triangle, k=3 | Expected: True, Got: {result1}")

    result2 = can_color(triangle, 2)
    print(f"Test 2: {'PASS' if result2 is False else 'FAIL'} | Triangle, k=2 | Expected: False, Got: {result2}")

    # 4-cycle (bipartite) is 2-colorable.
    square = [
        [0, 1, 0, 1],
        [1, 0, 1, 0],
        [0, 1, 0, 1],
        [1, 0, 1, 0],
    ]
    result3 = can_color(square, 2)
    print(f"Test 3: {'PASS' if result3 is True else 'FAIL'} | 4-cycle, k=2 | Expected: True, Got: {result3}")

    result4 = can_color(square, 1)
    print(f"Test 4: {'PASS' if result4 is False else 'FAIL'} | 4-cycle, k=1 | Expected: False, Got: {result4}")

    # Single edge, k=1 -> impossible (two adjacent vertices can't share a color).
    single_edge = [
        [0, 1],
        [1, 0],
    ]
    result5 = can_color(single_edge, 1)
    print(f"Test 5: {'PASS' if result5 is False else 'FAIL'} | Single edge, k=1 | Expected: False, Got: {result5}")

    # Edgeless graph, k=1 -> trivially colorable.
    edgeless = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
    ]
    result6 = can_color(edgeless, 1)
    print(f"Test 6: {'PASS' if result6 is True else 'FAIL'} | Edgeless graph, k=1 | Expected: True, Got: {result6}")


if __name__ == "__main__":
    run_tests()
