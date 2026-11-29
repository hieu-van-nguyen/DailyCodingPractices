r"""
This problem was asked by Uber.

You are given a 2-d matrix where each cell consists of either /, \, or an
empty space. Write an algorithm that determines into how many regions the
slashes divide the space.

For example, suppose the input for a three-by-six grid is the following:

\    /
 \  /
  \/

Considering the edges of the matrix as boundaries, this divides the grid
into three triangles, so you should return 3
"""


def count_regions(grid):
    """
    Cut every cell into four triangles by its two diagonals: top (0),
    right (1), bottom (2) and left (3). Inside a cell the characters
    decide which triangles are connected:
      ' ' : no wall, all four are one piece;
      '/' : the wall runs from bottom-left to top-right, so top joins left
            and bottom joins right;
      '\' : the wall runs from top-left to bottom-right, so top joins right
            and bottom joins left.
    Between cells there is never a wall: a cell's bottom triangle joins the
    top triangle of the cell below, and its right triangle joins the left
    triangle of the cell to the right. The edges of the grid are the outer
    boundary, so nothing outside is counted. The regions are then the
    connected components of the triangles, counted with union-find.

    `grid` is a list of strings. Rows shorter than the longest are padded
    on the right with spaces (editors strip trailing blanks, as in the
    prompt's picture). Any character other than '/', '\' and ' ' raises
    ValueError. An empty grid has 0 regions.

    Time Complexity: O(R * C * alpha(R * C))
    Space Complexity: O(R * C)
    """
    rows = len(grid)
    cols = max((len(row) for row in grid), default=0)
    if any(char not in " /\\" for row in grid for char in row):
        raise ValueError("cells must be '/', '\\' or ' '")
    if rows == 0 or cols == 0:
        return 0

    parent = list(range(4 * rows * cols))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a, b):
        parent[find(a)] = find(b)

    def triangle(r, c, side):
        return 4 * (r * cols + c) + side

    TOP, RIGHT, BOTTOM, LEFT = 0, 1, 2, 3
    for r in range(rows):
        padded = grid[r].ljust(cols)
        for c in range(cols):
            char = padded[c]
            if char == " ":
                union(triangle(r, c, TOP), triangle(r, c, RIGHT))
                union(triangle(r, c, TOP), triangle(r, c, BOTTOM))
                union(triangle(r, c, TOP), triangle(r, c, LEFT))
            elif char == "/":
                union(triangle(r, c, TOP), triangle(r, c, LEFT))
                union(triangle(r, c, BOTTOM), triangle(r, c, RIGHT))
            else:
                union(triangle(r, c, TOP), triangle(r, c, RIGHT))
                union(triangle(r, c, BOTTOM), triangle(r, c, LEFT))
            if r + 1 < rows:
                union(triangle(r, c, BOTTOM), triangle(r + 1, c, TOP))
            if c + 1 < cols:
                union(triangle(r, c, RIGHT), triangle(r, c + 1, LEFT))
    return len({find(x) for x in range(len(parent))})


def count_regions_by_flood_fill(grid):
    """
    Independent oracle: draw each cell as a 3 x 3 block of pixels with the
    slash drawn as three blocked pixels along a diagonal, then count the
    4-connected groups of open pixels with an ordinary flood fill.
    """
    rows = len(grid)
    cols = max((len(row) for row in grid), default=0)
    if rows == 0 or cols == 0:
        return 0
    blocked = [[False] * (3 * cols) for _ in range(3 * rows)]
    for r in range(rows):
        for c, char in enumerate(grid[r].ljust(cols)):
            for i in range(3):
                if char == "/":
                    blocked[3 * r + i][3 * c + 2 - i] = True
                elif char == "\\":
                    blocked[3 * r + i][3 * c + i] = True
    seen, regions = set(), 0
    for r in range(3 * rows):
        for c in range(3 * cols):
            if blocked[r][c] or (r, c) in seen:
                continue
            regions += 1
            seen.add((r, c))
            stack = [(r, c)]
            while stack:
                y, x = stack.pop()
                for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if 0 <= ny < 3 * rows and 0 <= nx < 3 * cols and not blocked[ny][nx] and (ny, nx) not in seen:
                        seen.add((ny, nx))
                        stack.append((ny, nx))
    return regions


# --- Test Suite ---

def run_tests():
    prompt_grid = [r"\    /", r" \  / ", r"  \/  "]
    result = count_regions(prompt_grid)
    print(f"Test 1: {'PASS' if result == 3 else 'FAIL'} | prompt example (a V of slashes) | Expected: 3, Got: {result}")

    trimmed = [r"\    /", r" \  /", r"  \/"]
    print(f"Test 2: {'PASS' if count_regions(trimmed) == 3 else 'FAIL'} | the same picture with trailing blanks stripped is padded back to width 6")

    test_cases = [
        ("empty grid", [], 0),
        ("one blank cell", [" "], 1),
        ("one slash splits its cell", ["/"], 2),
        ("one backslash splits its cell", ["\\"], 2),
        ("all blank 3 x 3", ["   ", "   ", "   "], 1),
        ("a diamond of four slashes", ["/\\", "\\/"], 5),
        ("four parallel slashes", ["//", "//"], 4),
        ("an X: four triangles meeting in the middle", ["\\/", "/\\"], 4),
        ("a lone row of slashes", ["/ /"], 3),
    ]
    test_number = 2
    for name, grid, expected in test_cases:
        test_number += 1
        result = count_regions(grid)
        oracle = count_regions_by_flood_fill(grid)
        print(f"Test {test_number}: {'PASS' if result == expected == oracle else 'FAIL'} | {name} | Expected: {expected}, Got: {result}, flood fill: {oracle}")

    test_number += 1
    errors = []
    for bad in (["a"], ["/ x"]):
        try:
            count_regions(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | other characters raise ValueError | Accepted: {errors}")

    import random
    test_number += 1
    rng = random.Random(119)
    bad, seen = [], set()
    for _ in range(1500):
        rows, cols = rng.randint(1, 5), rng.randint(1, 6)
        grid = ["".join(rng.choice(" /\\") for _ in range(cols)) for _ in range(rows)]
        result = count_regions(grid)
        seen.add(result)
        if result != count_regions_by_flood_fill(grid):
            bad.append(grid)
    print(f"Test {test_number}: {'PASS' if not bad and len(seen) >= 6 else 'FAIL'} | 1500 seeded random grids match the 3x-upscaled flood fill (region counts seen: {sorted(seen)}) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
