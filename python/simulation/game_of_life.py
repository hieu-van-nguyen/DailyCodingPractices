"""
This problem was asked by Dropbox.

Conway's Game of Life takes place on an infinite two-dimensional board of
square cells. Each cell is either dead or alive, and at each tick, the
following rules apply:

Any live cell with less than two live neighbours dies.
Any live cell with two or three live neighbours remains living.
Any live cell with more than three live neighbours dies.
Any dead cell with exactly three live neighbours becomes a live cell.
A cell neighbours another cell if it is horizontally, vertically, or
diagonally adjacent.

Implement Conway's Game of Life. It should be able to be initialized with
a starting list of live cell coordinates and the number of steps it
should run for. Once initialized, it should print out the board state at
each step. Since it's an infinite board, print out only the relevant
coordinates, i.e. from the top-leftmost live cell to bottom-rightmost
live cell.

You can represent a live cell with an asterisk (*) and a dead cell with a
dot (.).
"""

from collections import Counter

NEIGHBOR_OFFSETS = [(-1, -1), (-1, 0), (-1, 1),
                     (0, -1),           (0, 1),
                     (1, -1),  (1, 0),  (1, 1)]


def step(live_cells):
    """
    Sparse representation: only live cells are tracked, so the "infinite"
    board costs nothing when mostly dead. Neighbor counts are tallied by
    incrementing a counter for every neighbor of every live cell -- a
    dead cell that ends up alive next tick will show up here even though
    it was never itself alive this tick.

    Time Complexity: O(L), where L is the number of live cells (each has
        a constant 8 neighbors)
    Space Complexity: O(L)
    """
    neighbor_counts = Counter()
    for r, c in live_cells:
        for dr, dc in NEIGHBOR_OFFSETS:
            neighbor_counts[(r + dr, c + dc)] += 1

    next_live = set()
    for cell, count in neighbor_counts.items():
        if count == 3 or (count == 2 and cell in live_cells):
            next_live.add(cell)

    return next_live


def render(live_cells):
    """
    Renders only the bounding box from the top-leftmost to the
    bottom-rightmost live cell. An empty board renders as an empty list
    of lines.
    """
    if not live_cells:
        return []

    rows = [r for r, _ in live_cells]
    cols = [c for _, c in live_cells]
    min_r, max_r = min(rows), max(rows)
    min_c, max_c = min(cols), max(cols)

    lines = []
    for r in range(min_r, max_r + 1):
        line = "".join(
            "*" if (r, c) in live_cells else "."
            for c in range(min_c, max_c + 1)
        )
        lines.append(line)
    return lines


def simulate(initial_live_cells, steps):
    """
    Returns a list of board renders, one per tick, starting with the
    initial state (tick 0) through `steps` ticks later.
    """
    live_cells = set(initial_live_cells)
    boards = [render(live_cells)]

    for _ in range(steps):
        live_cells = step(live_cells)
        boards.append(render(live_cells))

    return boards


# --- Test Suite ---

def run_tests():
    # Blinker: a 3-cell horizontal line oscillates with a 3-cell vertical
    # line every other tick.
    blinker = [(0, 0), (0, 1), (0, 2)]
    boards = simulate(blinker, 2)

    expected_tick0 = ["***"]
    # Vertical blinker after one tick is the column through (0,1):
    # live cells become {(-1, 1), (0, 1), (1, 1)}, which renders as a
    # single-column 3-row board.
    expected_tick1 = ["*", "*", "*"]
    expected_tick2 = ["***"]  # back to horizontal (period-2 oscillator)

    print(f"Test 1: {'PASS' if boards[0] == expected_tick0 else 'FAIL'} | Tick 0: {boards[0]}")
    print(f"Test 2: {'PASS' if boards[1] == expected_tick1 else 'FAIL'} | Tick 1: {boards[1]}")
    print(f"Test 3: {'PASS' if boards[2] == expected_tick2 else 'FAIL'} | Tick 2: {boards[2]}")

    # Single live cell (and any 1x1/2x2 sparse pattern with <2 or >3
    # neighbours per cell) dies out completely within one tick.
    lonely = [(5, 5)]
    dead_boards = simulate(lonely, 1)
    print(f"Test 4: {'PASS' if dead_boards[0] == ['*'] else 'FAIL'} | Tick 0: {dead_boards[0]}")
    print(f"Test 5: {'PASS' if dead_boards[1] == [] else 'FAIL'} | Tick 1 (died out): {dead_boards[1]}")

    # Empty starting board stays empty.
    empty_boards = simulate([], 1)
    print(f"Test 6: {'PASS' if empty_boards[0] == [] and empty_boards[1] == [] else 'FAIL'} | Empty board stays empty")


if __name__ == "__main__":
    run_tests()
