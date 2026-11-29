"""
This problem was asked by Google.

You are given an N by N matrix of random letters and a dictionary of words.
Find the maximum number of words that can be packed on the board from the
given dictionary.

A word is considered to be able to be packed on the board if:

- It can be found in the dictionary
- It can be constructed from untaken letters by other words found so far on
  the board
- The letters are adjacent to each other (vertically and horizontally, not
  diagonally).
- Each tile can be visited only once by any word.

For example, given the following dictionary:

{ 'eat', 'rain', 'in', 'rat' }

and matrix:

[['e', 'a', 'n'],
 ['t', 't', 'i'],
 ['a', 'r', 'a']]

Your function should return 3, since we can make the words 'eat', 'in', and
'rat' without them touching each other. We could have alternatively made
'eat' and 'rain', but that would be incorrect since that's only 2 words.
"""


def _placements(board, word):
    """Every distinct set of cells (as a bitmask) on which `word` can be traced by a path of adjacent tiles, each used once."""
    n = len(board)
    found = set()

    def extend(r, c, index, mask):
        if board[r][c] != word[index]:
            return
        mask |= 1 << (r * n + c)
        if index == len(word) - 1:
            found.add(mask)
            return
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < n and 0 <= nc < n and not mask >> (nr * n + nc) & 1:
                extend(nr, nc, index + 1, mask)

    for r in range(n):
        for c in range(n):
            extend(r, c, 0, 0)
    return found


def max_words_packed(board, dictionary):
    """
    Two steps. First find, for every dictionary word, every distinct group
    of tiles it can occupy (a path of horizontally/vertically adjacent
    tiles, no tile twice), recorded as a bitmask over the n*n tiles.
    Second, pick the largest set of words with pairwise DISJOINT tiles: a
    set-packing search over the words, branching for each word on "skip
    it" or "place it on any placement that avoids the tiles already
    taken", memoised on (word index, taken tiles). Each dictionary word is
    used at most once (the prompt counts distinct words from the dictionary).

    `board` is a square list of rows of single characters; the dictionary
    is any collection of words. Empty words are ignored. Letters match
    exactly (case-sensitive).

    The packing is NP-hard in general, so the worst case is exponential;
    it is fast for the board sizes this puzzle is posed on.

    Time Complexity: exponential in the number of words in the worst case
    Space Complexity: O(states memoised)
    """
    n = len(board)
    if any(len(row) != n for row in board):
        raise ValueError("the board must be square")
    words = [w for w in sorted(set(dictionary)) if w]
    options = [sorted(_placements(board, word)) for word in words]
    words_with_options = [opts for opts in options if opts]
    memo = {}

    def best(index, taken):
        if index == len(words_with_options):
            return 0
        key = (index, taken)
        if key not in memo:
            result = best(index + 1, taken)
            for mask in words_with_options[index]:
                if not mask & taken:
                    result = max(result, 1 + best(index + 1, taken | mask))
            memo[key] = result
        return memo[key]

    return best(0, 0)


def max_words_by_board_search(board, dictionary):
    """
    Independent oracle that works on the board itself rather than on
    precomputed placements: for each word in turn, either skip it or trace
    it on the CURRENT set of free tiles (marking tiles taken, backing out
    on failure) and continue with the remaining words.
    """
    n = len(board)
    words = [w for w in sorted(set(dictionary)) if w]
    taken = [[False] * n for _ in range(n)]
    best = 0

    def place_word(word, index, r, c, continuation):
        if board[r][c] != word[index] or taken[r][c]:
            return
        taken[r][c] = True
        if index == len(word) - 1:
            continuation()
        else:
            for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nr, nc = r + dr, c + dc
                if 0 <= nr < n and 0 <= nc < n:
                    place_word(word, index + 1, nr, nc, continuation)
        taken[r][c] = False

    def go(i, count):
        nonlocal best
        best = max(best, count)
        if i == len(words):
            return
        go(i + 1, count)
        for r in range(n):
            for c in range(n):
                place_word(words[i], 0, r, c, lambda: go(i + 1, count + 1))

    go(0, 0)
    return best


# --- Test Suite ---

def run_tests():
    board = [['e', 'a', 'n'], ['t', 't', 'i'], ['a', 'r', 'a']]
    dictionary = {'eat', 'rain', 'in', 'rat'}
    result = max_words_packed(board, dictionary)
    print(f"Test 1: {'PASS' if result == 3 else 'FAIL'} | prompt example: eat, in and rat fit together; eat + rain only gives 2 | Expected: 3, Got: {result}")

    print(f"Test 2: {'PASS' if max_words_packed(board, {'eat', 'rain'}) == 2 else 'FAIL'} | eat and rain do fit together (2 words), so the answer is 2 here")
    print(f"Test 3: {'PASS' if max_words_packed(board, {'rain'}) == 1 and max_words_packed(board, {'xyz'}) == 0 and max_words_packed(board, set()) == 0 else 'FAIL'} | one word, an absent word, an empty dictionary")
    print(f"Test 4: {'PASS' if max_words_packed([['a']], {'a'}) == 1 and max_words_packed([['a']], {'a', 'aa'}) == 1 else 'FAIL'} | a 1 x 1 board")
    print(f"Test 5: {'PASS' if max_words_packed([['a', 'a'], ['a', 'a']], {'a', 'aa', 'aaa', 'aaaa'}) == 2 else 'FAIL'} | a 2 x 2 board of a's has 4 tiles: 'a' + 'aaa' (or 'a' + 'aa') fit, but three words would need 1 + 2 + 3 = 6 tiles")

    errors = []
    try:
        max_words_packed([['a', 'b']], {'a'})
        errors.append("rectangular")
    except ValueError:
        pass
    print(f"Test 6: {'PASS' if not errors else 'FAIL'} | a non-square board raises ValueError")

    import random
    rng = random.Random(148)
    bad = []
    for _ in range(150):
        n = rng.randint(1, 3)
        letters = "abc"[:rng.randint(1, 3)]
        grid = [[rng.choice(letters) for _ in range(n)] for _ in range(n)]
        words = {"".join(rng.choice(letters) for _ in range(rng.randint(1, 4))) for _ in range(rng.randint(0, 5))}
        if max_words_packed(grid, words) != max_words_by_board_search(grid, words):
            bad.append((grid, words))
    print(f"Test 7: {'PASS' if not bad else 'FAIL'} | 150 seeded random boards (up to 3 x 3) match the independent board-search oracle | Bad: {bad[:1]}")


if __name__ == "__main__":
    run_tests()
