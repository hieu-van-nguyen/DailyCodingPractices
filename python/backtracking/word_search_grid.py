"""
This problem was asked by Coursera.

Given a 2D board of characters and a word, find if the word exists in
the grid.

The word can be constructed from letters of sequentially adjacent cell,
where "adjacent" cells are those horizontally or vertically neighboring.
The same letter cell may not be used more than once.

For example, given the following board:

[
  ['A','B','C','E'],
  ['S','F','C','S'],
  ['A','D','E','E']
]

exists(board, "ABCCED") returns true, exists(board, "SEE") returns true,
exists(board, "ABCB") returns false.

(Unlike `array/word_search_straight_lines.py`'s p63 -- which only allows
straight left-to-right/top-to-bottom runs -- this version allows the
path to turn in any of the 4 directions at each step, and explicitly
forbids revisiting the same cell within one path.)
"""


def exists(board, word):
    """
    Backtracking DFS from every starting cell: at each step, try
    extending the current path to each of the 4 neighboring cells that
    matches the next required letter and hasn't been used yet in this
    path. Mark a cell visited by temporarily overwriting it (and restore
    it on backtrack) rather than a separate visited set, which is O(1)
    extra space per step instead of O(path length).

    Time Complexity: O(rows * cols * 4^L), where L is the word length
    Space Complexity: O(L) recursion depth
    """
    if not word:
        return True
    if not board or not board[0]:
        return False

    rows, cols = len(board), len(board[0])

    def dfs(r, c, index):
        if board[r][c] != word[index]:
            return False
        if index == len(word) - 1:
            return True

        original = board[r][c]
        board[r][c] = '#'   # mark visited for this path

        found = False
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols and dfs(nr, nc, index + 1):
                found = True
                break

        board[r][c] = original   # restore before returning
        return found

    for r in range(rows):
        for c in range(cols):
            if dfs(r, c, 0):
                return True

    return False


# --- Test Suite ---

def run_tests():
    board = [
        ['A', 'B', 'C', 'E'],
        ['S', 'F', 'C', 'S'],
        ['A', 'D', 'E', 'E'],
    ]

    test_cases = [
        (board, "ABCCED", True),
        (board, "SEE", True),
        (board, "ABCB", False),   # would need to reuse the 'B' cell -- not allowed
        (board, "", True),
        (board, "ABCESEEFS", False),
    ]

    for i, (b, word, expected) in enumerate(test_cases, 1):
        board_copy = [row[:] for row in b]
        result = exists(board_copy, word)
        status = "PASS" if result == expected else "FAIL"
        print(f"Test {i}: {status} | word={word!r} | Expected: {expected}, Got: {result}")

    # Board must be fully restored after a search (no leftover '#' markers).
    board_copy2 = [row[:] for row in board]
    exists(board_copy2, "ABCCED")
    restored = board_copy2 == board
    print(f"Test 6: {'PASS' if restored else 'FAIL'} | Board restored after search | Got: {board_copy2}")


if __name__ == "__main__":
    run_tests()
