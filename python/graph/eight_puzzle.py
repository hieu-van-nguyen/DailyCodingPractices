"""
This problem was asked by Airbnb.

An 8-puzzle is a game played on a 3 x 3 board of tiles, with the ninth tile
missing. The remaining tiles are labeled 1 through 8 but shuffled randomly.
Tiles may slide horizontally or vertically into an empty space, but may not
be removed from the board.

Design a class to represent the board, and find a series of steps to bring
the board to the state [[1, 2, 3], [4, 5, 6], [7, 8, None]].
"""

import heapq

SIZE = 3
GOAL_FLAT = (1, 2, 3, 4, 5, 6, 7, 8, 0)             # 0 stands for the empty space inside this module


class EightPuzzle:
    """
    A 3 x 3 sliding-tile board, immutable once built. `rows` is a 3 x 3
    list of lists holding the numbers 1-8 exactly once and one None for the
    empty space, the same format as the prompt's goal
    [[1, 2, 3], [4, 5, 6], [7, 8, None]].
    """

    GOAL = [[1, 2, 3], [4, 5, 6], [7, 8, None]]

    def __init__(self, rows):
        flat = tuple(0 if tile is None else tile for row in rows for tile in row)
        if len(rows) != SIZE or any(len(row) != SIZE for row in rows) or sorted(flat) != list(range(9)):
            raise ValueError("the board must be 3 x 3 with the tiles 1-8 once each and one None")
        self._tiles = flat

    @classmethod
    def _from_flat(cls, flat):
        board = cls.__new__(cls)
        board._tiles = flat
        return board

    def rows(self):
        """The board in the input format (a new list of lists, None for the empty space)."""
        return [[self._tiles[r * SIZE + c] or None for c in range(SIZE)] for r in range(SIZE)]

    def __eq__(self, other):
        return isinstance(other, EightPuzzle) and self._tiles == other._tiles

    def __hash__(self):
        return hash(self._tiles)

    def __repr__(self):
        return f"EightPuzzle({self.rows()})"

    def is_goal(self):
        return self._tiles == GOAL_FLAT

    def is_solvable(self):
        """
        Sliding a tile sideways never changes the order of the tiles read
        row by row, and sliding one up or down moves it past exactly two
        others, which flips the count of out-of-order pairs (inversions) by
        an even amount. So the parity of the inversions never changes, and
        on a board of odd width the goal (zero inversions) is reachable
        exactly when the number of inversions is even. (The empty space is
        left out of the count.)
        """
        tiles = [t for t in self._tiles if t]
        inversions = sum(1 for i in range(len(tiles)) for j in range(i + 1, len(tiles)) if tiles[i] > tiles[j])
        return inversions % 2 == 0

    def moves(self):
        """The legal moves as (tile, resulting board): each tile next to the empty space may slide into it."""
        blank = self._tiles.index(0)
        r, c = divmod(blank, SIZE)
        result = []
        for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < SIZE and 0 <= nc < SIZE:
                other = nr * SIZE + nc
                tiles = list(self._tiles)
                tiles[blank], tiles[other] = tiles[other], 0
                result.append((self._tiles[other], EightPuzzle._from_flat(tuple(tiles))))
        return result

    def slide(self, tile):
        """Returns the board after sliding `tile` into the empty space; ValueError if it is not next to it."""
        for moved, board in self.moves():
            if moved == tile:
                return board
        raise ValueError(f"tile {tile} cannot move: it is not next to the empty space")

    def apply(self, tiles):
        """Applies a series of steps, each the number of the tile to slide, and returns the final board."""
        board = self
        for tile in tiles:
            board = board.slide(tile)
        return board

    def _manhattan(self):
        total = 0
        for index, tile in enumerate(self._tiles):
            if tile:
                goal_row, goal_col = divmod(tile - 1, SIZE)
                total += abs(index // SIZE - goal_row) + abs(index % SIZE - goal_col)
        return total

    def solve(self):
        """
        Finds a SHORTEST series of steps to the goal with A* search. Each
        step is the number of the tile that slides into the empty space; the
        list is [] when the board is already solved, and None if the board
        is unsolvable (half of all shuffles are: see is_solvable).

        A* always expands the state with the smallest (steps so far +
        estimate of the steps left). The estimate is the sum over tiles of
        their Manhattan distance to their goal square, which never
        overestimates (each step moves one tile by one square), so the
        first time the goal is taken from the queue the route is optimal.
        The hardest boards need 31 steps; the search stays quick because the
        estimate prunes the 181440 reachable boards heavily.

        Time Complexity: O(b^d) states in the worst case, far fewer in practice
        Space Complexity: O(states visited)
        """
        if not self.is_solvable():
            return None
        counter = 0
        start = self._tiles
        best_cost = {start: 0}
        came_from = {start: (None, None)}
        queue = [(self._manhattan(), 0, counter, start)]
        while queue:
            _, cost, _, tiles = heapq.heappop(queue)
            if tiles == GOAL_FLAT:
                path = []
                while came_from[tiles][0] is not None:
                    tiles, tile = came_from[tiles]
                    path.append(tile)
                return path[::-1]
            if cost > best_cost[tiles]:
                continue
            for tile, board in EightPuzzle._from_flat(tiles).moves():
                new_cost = cost + 1
                if new_cost < best_cost.get(board._tiles, float("inf")):
                    best_cost[board._tiles] = new_cost
                    came_from[board._tiles] = (tiles, tile)
                    counter += 1
                    heapq.heappush(queue, (new_cost + board._manhattan(), new_cost, counter, board._tiles))
        return None


def all_distances_from_goal():
    """
    Independent oracle: a plain breadth-first search from the goal over
    every board that can be reached by sliding. Returns {flat tiles: fewest
    steps}. Moves are reversible, so this equals the distance TO the goal.
    """
    from collections import deque
    distance = {GOAL_FLAT: 0}
    queue = deque([GOAL_FLAT])
    while queue:
        tiles = queue.popleft()
        for _, board in EightPuzzle._from_flat(tiles).moves():
            if board._tiles not in distance:
                distance[board._tiles] = distance[tiles] + 1
                queue.append(board._tiles)
    return distance


# --- Test Suite ---

def run_tests():
    import random
    goal = EightPuzzle(EightPuzzle.GOAL)
    print(f"Test 1: {'PASS' if goal.is_goal() and goal.solve() == [] and goal.rows() == [[1, 2, 3], [4, 5, 6], [7, 8, None]] else 'FAIL'} | the goal board needs no steps and prints back in the input format")

    board = EightPuzzle([[1, 2, 3], [4, 5, 6], [7, None, 8]])
    print(f"Test 2: {'PASS' if board.solve() == [8] else 'FAIL'} | one slide away: tile 8 moves right | Got: {board.solve()}")

    board = EightPuzzle([[1, 2, 3], [4, 5, 6], [8, 7, None]])
    print(f"Test 3: {'PASS' if board.is_solvable() is False and board.solve() is None else 'FAIL'} | swapping two tiles of the goal gives an unsolvable board | Got: {board.solve()}")

    board = EightPuzzle([[1, 2, 3], [4, None, 6], [7, 5, 8]])
    steps = board.solve()
    print(f"Test 4: {'PASS' if steps is not None and len(steps) == 2 and board.apply(steps).is_goal() else 'FAIL'} | a two-step board | Got: {steps}")

    errors = []
    for bad in ([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[1, 2], [3, None]], [[1, 2, 3], [4, 5, 6], [7, 8, 8]], [[1, 2, 3], [4, 5, 6], [7, None, None]]):
        try:
            EightPuzzle(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test 5: {'PASS' if not errors else 'FAIL'} | malformed boards raise ValueError | Accepted: {errors}")

    board = EightPuzzle([[1, 2, 3], [4, 5, 6], [7, None, 8]])
    try:
        board.slide(1)
        print("Test 6: FAIL | sliding a tile that is not next to the empty space | Expected: ValueError")
    except ValueError:
        print("Test 6: PASS | sliding a tile that is not next to the empty space raises ValueError")

    distance = all_distances_from_goal()
    print(f"Test 7: {'PASS' if len(distance) == 181440 and max(distance.values()) == 31 else 'FAIL'} | oracle sanity: 181440 = 9!/2 reachable boards, the farthest 31 steps away | Got: {len(distance)} boards, max {max(distance.values())}")

    rng = random.Random(131)
    bad = []
    for _ in range(3000):
        tiles = list(range(9))
        rng.shuffle(tiles)
        board = EightPuzzle._from_flat(tuple(tiles))
        if board.is_solvable() != (tuple(tiles) in distance):
            bad.append(tiles)
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | the inversion-parity rule agrees with true reachability on 3000 random shuffles | Bad: {bad[:2]}")

    bad, lengths = [], set()
    for _ in range(40):
        board = goal
        previous = None
        for _ in range(rng.randint(5, 40)):
            options = [(tile, b) for tile, b in board.moves() if tile != previous]
            previous, board = rng.choice(options)
        steps = board.solve()
        lengths.add(len(steps))
        if steps is None or len(steps) != distance[board._tiles] or not board.apply(steps).is_goal():
            bad.append(board.rows())
    print(f"Test 9: {'PASS' if not bad and len(lengths) > 5 else 'FAIL'} | 40 boards scrambled by random walks: A* finds a legal series of exactly the shortest length (lengths seen: {sorted(lengths)}) | Bad: {bad[:1]}")

    hardest = [t for t, d in distance.items() if d == 31][0]
    board = EightPuzzle._from_flat(hardest)
    steps = board.solve()
    print(f"Test 10: {'PASS' if steps is not None and len(steps) == 31 and board.apply(steps).is_goal() else 'FAIL'} | a hardest-possible board is solved in its true minimum of 31 steps | Got: {None if steps is None else len(steps)}")


if __name__ == "__main__":
    run_tests()
