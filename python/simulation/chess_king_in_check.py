"""
This problem was asked by Oracle.

You are presented with an 8 by 8 matrix representing the positions of
pieces on a chess board. The only pieces on the board are the black king
and various white pieces. Given this matrix, determine whether the king is
in check.

For details on how each piece moves, see here.

For example, given the following matrix:

...K....
........
.B......
......P.
.......R
..N.....
........
.....Q..

You should return True, since the bishop is attacking the king diagonally
"""

KNIGHT_JUMPS = [(-2, -1), (-2, 1), (-1, -2), (-1, 2), (1, -2), (1, 2), (2, -1), (2, 1)]
STRAIGHT = [(-1, 0), (1, 0), (0, -1), (0, 1)]
DIAGONAL = [(-1, -1), (-1, 1), (1, -1), (1, 1)]


def is_in_check(board):
    """
    Look outwards from the black king instead of from every white piece. If
    a piece attacks the king, the king can "see" that piece along the same
    line or jump, so check:
      - the four straight directions: the first piece met must be a rook
        or queen;
      - the four diagonals: the first piece met must be a bishop or queen;
      - the eight knight jumps: a white knight on any of those squares;
      - the two squares a white pawn would attack from.
    Pieces block each other, so only the FIRST piece in a sliding direction
    counts.

    Board: 8 strings (or lists) of 8 characters; '.' is empty, 'K' is the
    black king, and white pieces are 'P' pawn, 'N' knight, 'B' bishop, 'R'
    rook, 'Q' queen. (There is no white king on this board.) Row 0 is the
    top, the side the black pieces start on, so White's pawns advance
    towards row 0 and capture diagonally forward: a white pawn at (r, c)
    attacks (r - 1, c - 1) and (r - 1, c + 1). Hence a pawn threatens the
    king from the square diagonally BELOW it, not from above.

    Raises ValueError unless the board is 8 x 8 with exactly one king.

    Time Complexity: O(1) (a fixed 8 x 8 board)
    Space Complexity: O(1)
    """
    if len(board) != 8 or any(len(row) != 8 for row in board):
        raise ValueError("board must be 8 x 8")
    kings = [(r, c) for r in range(8) for c in range(8) if board[r][c] == "K"]
    if len(kings) != 1:
        raise ValueError("board must contain exactly one king")
    king_row, king_col = kings[0]

    def first_piece(d_row, d_col):
        r, c = king_row + d_row, king_col + d_col
        while 0 <= r < 8 and 0 <= c < 8:
            if board[r][c] != ".":
                return board[r][c]
            r, c = r + d_row, c + d_col
        return None

    if any(first_piece(*d) in ("R", "Q") for d in STRAIGHT):
        return True
    if any(first_piece(*d) in ("B", "Q") for d in DIAGONAL):
        return True
    for d_row, d_col in KNIGHT_JUMPS:
        r, c = king_row + d_row, king_col + d_col
        if 0 <= r < 8 and 0 <= c < 8 and board[r][c] == "N":
            return True
    for d_col in (-1, 1):
        r, c = king_row + 1, king_col + d_col          # a white pawn below the king attacks upwards
        if 0 <= r < 8 and 0 <= c < 8 and board[r][c] == "P":
            return True
    return False


def attacked_squares(board):
    """
    Independent oracle: project attacks FROM every white piece (the
    opposite direction to is_in_check) and return the set of attacked squares.
    """
    attacked = set()

    def slide(r, c, directions):
        for d_row, d_col in directions:
            rr, cc = r + d_row, c + d_col
            while 0 <= rr < 8 and 0 <= cc < 8:
                attacked.add((rr, cc))
                if board[rr][cc] != ".":
                    break
                rr, cc = rr + d_row, cc + d_col

    for r in range(8):
        for c in range(8):
            piece = board[r][c]
            if piece == "R":
                slide(r, c, STRAIGHT)
            elif piece == "B":
                slide(r, c, DIAGONAL)
            elif piece == "Q":
                slide(r, c, STRAIGHT + DIAGONAL)
            elif piece == "N":
                attacked.update((r + dr, c + dc) for dr, dc in KNIGHT_JUMPS if 0 <= r + dr < 8 and 0 <= c + dc < 8)
            elif piece == "P":
                attacked.update((r - 1, c + dc) for dc in (-1, 1) if r - 1 >= 0 and 0 <= c + dc < 8)
    return attacked


def in_check_by_projection(board):
    king = next((r, c) for r in range(8) for c in range(8) if board[r][c] == "K")
    return king in attacked_squares(board)


# --- Test Suite ---

def make_board(**pieces):
    """make_board(K=(0, 3), B=[(2, 1)]) -> a board with the pieces placed; a tuple means one piece."""
    grid = [["."] * 8 for _ in range(8)]
    for symbol, places in pieces.items():
        for r, c in ([places] if isinstance(places, tuple) else places):
            grid[r][c] = symbol
    return ["".join(row) for row in grid]


def run_tests():
    prompt_board = ["...K....",
                    "........",
                    ".B......",
                    "......P.",
                    ".......R",
                    "..N.....",
                    "........",
                    ".....Q.."]
    print(f"Test 1: {'PASS' if is_in_check(prompt_board) is True else 'FAIL'} | prompt example: the bishop attacks along the diagonal | Expected: True")

    without_bishop = [row.replace("B", ".") for row in prompt_board]
    print(f"Test 2: {'PASS' if is_in_check(without_bishop) is False else 'FAIL'} | the same board with the bishop removed is not check | Expected: False")

    cases = [
        ("rook on the same file", make_board(K=(4, 4), R=(0, 4)), True),
        ("rook on the same rank", make_board(K=(4, 4), R=(4, 0)), True),
        ("rook blocked by a pawn", make_board(K=(4, 4), R=(4, 0), P=(4, 2)), False),
        ("queen on a diagonal", make_board(K=(4, 4), Q=(7, 7)), True),
        ("queen blocked by a knight", make_board(K=(4, 4), Q=(7, 7), N=(5, 5)), False),
        ("bishop on a file does not attack", make_board(K=(4, 4), B=(0, 4)), False),
        ("rook on a diagonal does not attack", make_board(K=(4, 4), R=(2, 2)), False),
        ("knight jump", make_board(K=(4, 4), N=(2, 3)), True),
        ("knight one square off", make_board(K=(4, 4), N=(2, 2)), False),
        ("pawn below-left attacks", make_board(K=(3, 3), P=(4, 2)), True),
        ("pawn below-right attacks", make_board(K=(3, 3), P=(4, 4)), True),
        ("pawn above does not attack (it moves up the board)", make_board(K=(3, 3), P=(2, 2)), False),
        ("pawn directly below does not attack", make_board(K=(3, 3), P=(4, 3)), False),
        ("king in a corner, queen far away on the file", make_board(K=(0, 0), Q=(7, 0)), True),
        ("only a king", make_board(K=(0, 0)), False),
        ("second piece behind a blocker does not count", make_board(K=(4, 4), N=(4, 6), R=(4, 7)), False),
    ]
    test_number = 2
    for name, board, expected in cases:
        test_number += 1
        result = is_in_check(board)
        print(f"Test {test_number}: {'PASS' if result == expected else 'FAIL'} | {name} | Expected: {expected}, Got: {result}")

    errors = []
    for name, board in (("no king", make_board(R=(0, 0))), ("two kings", make_board(K=[(0, 0), (7, 7)])),
                        ("short board", ["........"] * 7)):
        try:
            is_in_check(board)
            errors.append(name)
        except ValueError:
            pass
    test_number += 1
    print(f"Test {test_number}: {'PASS' if not errors else 'FAIL'} | malformed boards raise ValueError | Not rejected: {errors}")

    import random
    test_number += 1
    rng = random.Random(95)
    bad, checks, safe = [], 0, 0
    for _ in range(3000):
        grid = [["."] * 8 for _ in range(8)]
        squares = rng.sample([(r, c) for r in range(8) for c in range(8)], rng.randint(2, 8))
        grid[squares[0][0]][squares[0][1]] = "K"
        for r, c in squares[1:]:
            grid[r][c] = rng.choice("PNBRQ")
        board = ["".join(row) for row in grid]
        result = is_in_check(board)
        checks += result
        safe += not result
        if result != in_check_by_projection(board):
            bad.append(board)
    ok = not bad and checks > 300 and safe > 300
    print(f"Test {test_number}: {'PASS' if ok else 'FAIL'} | 3000 seeded random boards: looking out from the king equals projecting every piece's attacks ({checks} check, {safe} not) | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
