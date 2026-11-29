"""
This problem was asked by Salesforce.

Connect 4 is a game where opponents take turns dropping red or black
discs into a 7 x 6 vertically suspended grid. The game ends either when
one player creates a line of four consecutive discs of their color
(horizontally, vertically, or diagonally), or when there are no more
spots left in the grid.

Design and implement Connect 4
"""

RED, BLACK = "R", "B"
EMPTY = "."


class GameOver(Exception):
    """Raised when a move is attempted after the game has ended."""


class ConnectFour:
    """
    A 7-column, 6-row game. Red moves first and the players alternate.

    State: `grid[row][column]`, where row 0 is the BOTTOM row (discs fall
    to the lowest empty row, so each column is filled upward), the player
    to move, the winner (None until someone connects four), and a move
    counter. `drop(column)` is the only way to change the game.

    A new disc can only complete a line that passes through it, so after
    each drop only the four lines through that one cell are examined
    (counting the connected run in both directions), which keeps every
    move O(1) instead of rescanning the whole board.
    """

    ROWS = 6
    COLUMNS = 7
    TO_WIN = 4

    def __init__(self):
        self.grid = [[EMPTY] * self.COLUMNS for _ in range(self.ROWS)]
        self.current_player = RED
        self.winner = None
        self.moves_played = 0
        self._column_heights = [0] * self.COLUMNS

    @property
    def is_draw(self):
        return self.winner is None and self.moves_played == self.ROWS * self.COLUMNS

    @property
    def is_over(self):
        return self.winner is not None or self.is_draw

    def valid_columns(self):
        """Columns that can still take a disc (none once the game is over)."""
        if self.is_over:
            return []
        return [c for c in range(self.COLUMNS) if self._column_heights[c] < self.ROWS]

    def drop(self, column):
        """
        Drops the current player's disc into `column` and returns the row
        it landed on. Raises GameOver after the end, and ValueError for a
        column outside 0..6 or one that is already full (the player keeps
        the turn after an invalid move).

        Time Complexity: O(1)
        Space Complexity: O(1)
        """
        if self.is_over:
            raise GameOver("the game is already over")
        if not 0 <= column < self.COLUMNS:
            raise ValueError(f"column must be between 0 and {self.COLUMNS - 1}")
        row = self._column_heights[column]
        if row >= self.ROWS:
            raise ValueError(f"column {column} is full")

        player = self.current_player
        self.grid[row][column] = player
        self._column_heights[column] += 1
        self.moves_played += 1

        if self._connects_four(row, column, player):
            self.winner = player
        else:
            self.current_player = BLACK if player == RED else RED
        return row

    def _connects_four(self, row, column, player):
        for d_row, d_col in ((0, 1), (1, 0), (1, 1), (1, -1)):
            run = 1
            for direction in (1, -1):
                r, c = row + d_row * direction, column + d_col * direction
                while 0 <= r < self.ROWS and 0 <= c < self.COLUMNS and self.grid[r][c] == player:
                    run += 1
                    r += d_row * direction
                    c += d_col * direction
            if run >= self.TO_WIN:
                return True
        return False

    def render(self):
        """The board as text, top row first, with column numbers underneath."""
        lines = ["".join(row) for row in reversed(self.grid)]
        lines.append("".join(str(c) for c in range(self.COLUMNS)))
        return "\n".join(lines)


def has_four_by_scanning(grid, player):
    """Independent oracle: look for four in a row anywhere on a finished grid."""
    rows, columns = len(grid), len(grid[0])
    for r in range(rows):
        for c in range(columns):
            for d_row, d_col in ((0, 1), (1, 0), (1, 1), (1, -1)):
                cells = [(r + d_row * k, c + d_col * k) for k in range(4)]
                if all(0 <= rr < rows and 0 <= cc < columns and grid[rr][cc] == player for rr, cc in cells):
                    return True
    return False


# --- Test Suite ---

def play(columns):
    game = ConnectFour()
    for column in columns:
        game.drop(column)
    return game


def run_tests():
    game = play([0, 1, 0, 1, 0, 1])
    ok = game.winner is None and game.current_player == RED and game.moves_played == 6
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | three each in two columns: no winner, Red to move | Got: winner={game.winner}, to move={game.current_player}")

    game = play([0, 1, 0, 1, 0, 1, 0])
    ok = game.winner == RED and game.is_over and not game.is_draw
    print(f"Test 2: {'PASS' if ok else 'FAIL'} | vertical four wins for Red on move 7 | Got: {game.winner}")

    game = play([0, 0, 1, 1, 2, 2, 3])
    print(f"Test 3: {'PASS' if game.winner == RED else 'FAIL'} | horizontal four along the bottom row | Got: {game.winner}")

    game = play([0, 0, 1, 1, 3, 3, 2])
    print(f"Test 4: {'PASS' if game.winner == RED else 'FAIL'} | the last disc fills the middle of a horizontal line | Got: {game.winner}")

    game = play([0, 1, 1, 2, 3, 2, 2, 3, 6, 3, 3])
    print(f"Test 5: {'PASS' if game.winner == RED and game.moves_played == 11 else 'FAIL'} | rising diagonal (/) | Got: {game.winner}")

    game = play([6, 5, 5, 4, 3, 4, 4, 3, 0, 3, 3])
    print(f"Test 6: {'PASS' if game.winner == RED and game.moves_played == 11 else 'FAIL'} | falling diagonal (\\) | Got: {game.winner}")

    # Black wins too: Red wastes moves while Black stacks column 1.
    game = play([0, 1, 2, 1, 4, 1, 6, 1])
    print(f"Test 7: {'PASS' if game.winner == BLACK else 'FAIL'} | Black can win | Got: {game.winner}")

    # A full draw, found once by a backtracking search and checked here by the engine.
    draw_moves = [2, 3, 1, 5, 0, 2, 4, 1, 2, 4, 2, 0, 1, 4, 3, 2, 5, 6, 6, 1, 5, 6, 2, 6, 6, 4,
                  4, 5, 4, 1, 1, 3, 0, 0, 0, 0, 3, 3, 6, 3, 5, 5]
    game = play(draw_moves)
    ok = (game.is_draw and game.winner is None and game.moves_played == 42 and game.valid_columns() == []
          and not has_four_by_scanning(game.grid, RED) and not has_four_by_scanning(game.grid, BLACK))
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | a full board with no four is a draw | Got: draw={game.is_draw}, moves={game.moves_played}")

    game = ConnectFour()
    rows = [game.drop(3), game.drop(3), game.drop(4)]
    ok = rows == [0, 1, 0] and game.grid[0][3] == RED and game.grid[1][3] == BLACK and game.grid[0][4] == RED
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | discs fall to the lowest free row | Got rows: {rows}")

    game = ConnectFour()
    for _ in range(6):
        game.drop(0)                       # alternating R/B: no four in column 0
    results = []
    for bad in (0, 7, -1):
        try:
            game.drop(bad)
            results.append("no error")
        except ValueError:
            results.append("ValueError")
    ok = results == ["ValueError"] * 3 and game.current_player == RED and game.moves_played == 6
    print(f"Test 10: {'PASS' if ok else 'FAIL'} | full or out-of-range columns raise ValueError and keep the turn | Got: {results}")

    game = play([0, 1, 0, 1, 0, 1, 0])
    try:
        game.drop(2)
        print("Test 11: FAIL | move after the game ended | Expected: GameOver")
    except GameOver:
        print("Test 11: PASS | move after the game ended raises GameOver")

    game = ConnectFour()
    game.drop(3)
    game.drop(3)
    top_down = game.render().split("\n")
    ok = top_down[-2] == "...R..." and top_down[-3] == "...B..." and top_down[-1] == "0123456" and len(top_down) == 7
    print(f"Test 12: {'PASS' if ok else 'FAIL'} | render shows the bottom row last, above the column numbers")

    import random
    rng = random.Random(41)
    mismatches, finished = [], {"win": 0, "draw": 0}
    for _ in range(300):
        game = ConnectFour()
        while not game.is_over:
            mover = game.current_player
            game.drop(rng.choice(game.valid_columns()))
            # The incremental winner check must agree with a full-board scan after every move.
            if (game.winner == mover) != has_four_by_scanning(game.grid, mover) or has_four_by_scanning(
                    game.grid, BLACK if mover == RED else RED):
                mismatches.append(game.render())
                break
        finished["win" if game.winner else "draw"] += 1
    ok = not mismatches and finished["win"] > 0
    print(f"Test 13: {'PASS' if ok else 'FAIL'} | 300 seeded random games: incremental win detection equals a full-board scan after every move | Outcomes: {finished}")


if __name__ == "__main__":
    run_tests()
