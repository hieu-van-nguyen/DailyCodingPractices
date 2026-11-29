"""
This problem was asked by Facebook.

Boggle is a game played on a 4 x 4 grid of letters. The goal is to find
as many words as possible that can be formed by a sequence of adjacent
letters in the grid, using each cell at most once. Given a game board and
a dictionary of valid words, implement a Boggle solver.
"""

NEIGHBOURS = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def solve_boggle(board, dictionary, min_length=1):
    """
    Build a trie of the dictionary, then run a depth-first search from
    every cell. The trie is what makes this fast: a path is abandoned the
    moment its letters are no longer a prefix of any dictionary word,
    instead of exploring every possible path. Adjacent means any of the 8
    surrounding cells (diagonals included, as in real Boggle), a cell is
    used at most once per word (marked while on the current path), and each
    distinct word is reported once however many paths spell it.

    `board` is a list of equal-length strings or lists of single letters,
    any rectangular size. Words shorter than `min_length` are ignored
    (real Boggle uses 3; the default of 1 leaves the dictionary in
    charge). The result is a sorted list.

    Time Complexity: O(cells * 8^L) in the worst case for the longest word
    length L, but pruned heavily by the trie in practice
    Space Complexity: O(total dictionary letters + L)
    """
    root = {}
    for word in dictionary:
        if len(word) >= min_length:
            node = root
            for letter in word:
                node = node.setdefault(letter, {})
            node["$"] = word

    rows = len(board)
    columns = len(board[0]) if rows else 0
    found = set()
    on_path = [[False] * columns for _ in range(rows)]

    def search(r, c, node):
        letter = board[r][c]
        child = node.get(letter)
        if child is None:
            return
        if "$" in child:
            found.add(child["$"])
        on_path[r][c] = True
        for d_row, d_col in NEIGHBOURS:
            nr, nc = r + d_row, c + d_col
            if 0 <= nr < rows and 0 <= nc < columns and not on_path[nr][nc]:
                search(nr, nc, child)
        on_path[r][c] = False

    for r in range(rows):
        for c in range(columns):
            search(r, c, root)
    return sorted(found)


def word_on_board(board, word):
    """Independent oracle: is this one word spelled by some path? (Plain DFS per word, no trie.)"""
    rows = len(board)
    columns = len(board[0]) if rows else 0

    def extend(r, c, index, used):
        if board[r][c] != word[index]:
            return False
        if index == len(word) - 1:
            return True
        used = used | {(r, c)}
        return any(0 <= r + dr < rows and 0 <= c + dc < columns and (r + dr, c + dc) not in used
                   and extend(r + dr, c + dc, index + 1, used) for dr, dc in NEIGHBOURS)

    return bool(word) and any(extend(r, c, 0, frozenset()) for r in range(rows) for c in range(columns))


# --- Test Suite ---

def run_tests():
    board = ["oaan",
             "etae",
             "ihkr",
             "iflv"]

    result = solve_boggle(board, ["oath", "pea", "eat", "rain"])
    print(f"Test 1: {'PASS' if result == ['eat', 'oath'] else 'FAIL'} | 4x4 board, two of four words are on it | Expected: ['eat', 'oath'], Got: {result}")

    result = solve_boggle(board, ["tat"])
    print(f"Test 2: {'PASS' if result == [] else 'FAIL'} | a cell cannot be reused (there is only one t) | Got: {result}")

    result = solve_boggle(board, ["aaa", "aaaa"])
    print(f"Test 3: {'PASS' if result == ['aaa'] else 'FAIL'} | three mutually adjacent a's allow aaa but not aaaa | Got: {result}")

    result = solve_boggle(board, ["oath", "oath", "oa"])
    print(f"Test 4: {'PASS' if result == ['oa', 'oath'] else 'FAIL'} | duplicates reported once; a word and its prefix both count | Got: {result}")

    result = solve_boggle(board, ["oa", "oath", "eat"], min_length=3)
    print(f"Test 5: {'PASS' if result == ['eat', 'oath'] else 'FAIL'} | min_length=3 drops 'oa' | Got: {result}")

    print(f"Test 6: {'PASS' if solve_boggle([], ['a']) == [] and solve_boggle(board, []) == [] else 'FAIL'} | empty board or empty dictionary")

    result = solve_boggle([["a", "b"], ["c", "d"]], ["abdc", "acdb", "ad", "ac", "bc", "abcd"])
    print(f"Test 7: {'PASS' if result == ['abcd', 'abdc', 'ac', 'acdb', 'ad', 'bc'] else 'FAIL'} | 2x2 board: every cell is adjacent to every other, diagonals included | Got: {result}")

    import random
    rng = random.Random(46)
    bad = []
    for _ in range(200):
        rows, columns = rng.randint(1, 4), rng.randint(1, 4)
        grid = ["".join(rng.choice("abc") for _ in range(columns)) for _ in range(rows)]
        words = list({"".join(rng.choice("abc") for _ in range(rng.randint(1, 5))) for _ in range(12)})
        expected = sorted(w for w in words if word_on_board(grid, w))
        if solve_boggle(grid, words) != expected:
            bad.append((grid, words))
    print(f"Test 8: {'PASS' if not bad else 'FAIL'} | 200 seeded random boards match a per-word DFS oracle | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
