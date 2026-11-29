"""
This problem was asked by Palantir.

A typical American-style crossword puzzle grid is an N x N matrix with
black and white squares, which obeys the following rules:

Every white square must be part of an "across" word and a "down" word.
No word can be fewer than three letters long.
Every white square must be reachable from every other white square.
The grid is rotationally symmetric (for example, the colors of the top left
and bottom right squares must match).
Write a program to determine whether a given matrix qualifies as a
crossword grid.
"""

from collections import deque

BLACK = "#"


def is_valid_crossword(grid):
    """
    `grid` is a list of N strings (or lists) of N cells; BLACK ('#') is a
    black square and anything else is a white one. The four rules become:
      1. Across and down words: a white square's across word is the run of
         white squares around it in its row, its down word the run in its
         column, and each must be 3 or more squares long. A run of 1 is
         not a word (the square would lack an across or a down word
         entirely) and a run of 2 is a word that is too short. So every white
         square must sit in a horizontal run AND a vertical run of length at
         least 3, which covers the first two rules together.
      2. Connectivity: a flood fill from any white square must reach all
         the white squares (moving up, down, left, right).
      3. Rotational symmetry: cell (r, c) and cell (N-1-r, N-1-c) have the
         same colour, a 180 degree turn.
    A grid that is not square raises ValueError. An empty grid has no
    squares to violate any rule and is valid; an all-black grid has no white
    squares and is valid too (there is nothing to connect or fill).

    Time Complexity: O(N^2)
    Space Complexity: O(N^2)
    """
    n = len(grid)
    if any(len(row) != n for row in grid):
        raise ValueError("the grid must be square")
    white = [[grid[r][c] != BLACK for c in range(n)] for r in range(n)]

    for r in range(n):                                                  # rule 4: 180 degree symmetry
        for c in range(n):
            if white[r][c] != white[n - 1 - r][n - 1 - c]:
                return False

    across = [[0] * n for _ in range(n)]                                # length of the run each cell belongs to
    down = [[0] * n for _ in range(n)]
    for r in range(n):
        c = 0
        while c < n:
            if not white[r][c]:
                c += 1
                continue
            end = c
            while end < n and white[r][end]:
                end += 1
            for k in range(c, end):
                across[r][k] = end - c
            c = end
    for c in range(n):
        r = 0
        while r < n:
            if not white[r][c]:
                r += 1
                continue
            end = r
            while end < n and white[end][c]:
                end += 1
            for k in range(r, end):
                down[k][c] = end - r
            r = end
    for r in range(n):
        for c in range(n):
            if white[r][c] and (across[r][c] < 3 or down[r][c] < 3):    # rules 1 and 2
                return False

    whites = [(r, c) for r in range(n) for c in range(n) if white[r][c]]
    if whites:                                                          # rule 3: connected
        seen = {whites[0]}
        queue = deque([whites[0]])
        while queue:
            r, c = queue.popleft()
            for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= nr < n and 0 <= nc < n and white[nr][nc] and (nr, nc) not in seen:
                    seen.add((nr, nc))
                    queue.append((nr, nc))
        if len(seen) != len(whites):
            return False
    return True


def is_valid_crossword_by_words(grid):
    """
    Independent oracle: extract the actual words (maximal runs of white
    squares, found by splitting each row and column string on black
    squares), and check the rules on those words and on the cells.
    """
    n = len(grid)
    if any(len(row) != n for row in grid):
        raise ValueError("the grid must be square")
    rows = ["".join("." if cell != BLACK else BLACK for cell in row) for row in grid]
    cols = ["".join(rows[r][c] for r in range(n)) for c in range(n)]

    def slots(lines):
        found = []
        for index, line in enumerate(lines):
            position = 0
            for piece in line.split(BLACK):
                if piece:
                    found.append((index, position, len(piece)))
                position += len(piece) + 1
        return found

    across, down = slots(rows), slots(cols)
    if any(length < 3 for _, _, length in across + down):
        return False
    covered_across = {(r, c) for r, start, length in across for c in range(start, start + length)}
    covered_down = {(r, c) for c, start, length in down for r in range(start, start + length)}
    white = {(r, c) for r in range(n) for c in range(n) if rows[r][c] == "."}
    if white != covered_across or white != covered_down:
        return False
    if any((rows[r][c] == ".") != (rows[n - 1 - r][n - 1 - c] == ".") for r in range(n) for c in range(n)):
        return False
    if white:                                                           # connectivity by repeatedly growing a region
        region = {next(iter(white))}
        grew = True
        while grew:
            grew = False
            for r, c in list(region):
                for cell in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                    if cell in white and cell not in region:
                        region.add(cell)
                        grew = True
        if region != white:
            return False
    return True


# --- Test Suite ---

def run_tests():
    test_cases = [
        ("empty grid", [], True),
        ("a single black square", ["#"], True),
        ("a single white square (a word of length 1)", ["."], False),
        ("3 x 3 all white", ["...", "...", "..."], True),
        ("5 x 5 all white", ["....." for _ in range(5)], True),
        ("2 x 2 all white (words of length 2)", ["..", ".."], False),
        ("5 x 5 with a black centre: runs of length 2", ["..... ".strip(), ".....", "..#..", ".....", "....."], False),
        ("5 x 5 with all four corners black: symmetric, every run has 3 squares", ["#...#", ".....", ".....", ".....", "#...#"], True),
        ("a symmetric 7 x 7 pattern with black squares", ["...#...", ".......", ".......", "##...##", ".......", ".......", "...#..."], True),
        ("a white square isolated in a black wall has runs of length 1", ["...#...", "...#...", "...#...", "###.###", "...#...", "...#...", "...#..."], False),
        ("not symmetric", ["#....", ".....", ".....", ".....", "....."], False),
        ("four 3 x 3 blocks cut apart by a black cross: symmetric, all runs are 3 long, but not connected", ["...#...", "...#...", "...#...", "#######", "...#...", "...#...", "...#..."], False),
        ("all black 3 x 3", ["###", "###", "###"], True),
        ("a column of black squares making two 3-wide blocks, 7 x 7 split", [".#.#.#.", ".#.#.#.", ".#.#.#.", ".#.#.#.", ".#.#.#.", ".#.#.#.", ".#.#.#."], False),
    ]
    test_number = 0
    for name, grid, expected in test_cases:
        test_number += 1
        result = is_valid_crossword(grid)
        oracle = is_valid_crossword_by_words(grid)
        print(f"Test {test_number}: {'PASS' if result is expected and oracle is expected else 'FAIL'} | {name} | Expected: {expected}, Got: {result}, word-extraction oracle: {oracle}")

    test_number += 1
    errors = []
    for bad in (["...", ".."], ["....", "....", "...."]):
        try:
            is_valid_crossword(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | non-square grids raise ValueError")

    test_number += 1
    print(f"Test {test_number}: {'PASS' if is_valid_crossword([[ 'a', 'b', 'c' ], [ 'd', 'e', 'f' ], [ 'g', 'h', 'i' ]]) and is_valid_crossword([[0, 0, 0], [0, 0, 0], [0, 0, 0]]) else 'FAIL'} | any non-'#' cell is white, so letters or numbers work too")

    import random
    test_number += 1
    rng = random.Random(157)
    bad, valid_count, invalid_count = [], 0, 0
    for _ in range(4000):
        n = rng.randint(1, 8)
        grid = [[BLACK if rng.random() < 0.15 else "." for _ in range(n)] for _ in range(n)]
        if rng.random() < 0.8:                                   # make it symmetric most of the time
            for r in range(n):
                for c in range(n):
                    grid[n - 1 - r][n - 1 - c] = grid[r][c]
        result = is_valid_crossword(grid)
        valid_count += result
        invalid_count += not result
        if result != is_valid_crossword_by_words(grid):
            bad.append(["".join(row) for row in grid])
    ok = not bad and valid_count > 100 and invalid_count > 100
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 4000 seeded random grids match the word-extraction oracle ({valid_count} valid, {invalid_count} invalid) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
