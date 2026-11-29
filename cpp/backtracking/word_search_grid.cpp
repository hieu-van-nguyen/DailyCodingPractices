/*
 * This problem was asked by Coursera.
 *
 * Given a 2D board of characters and a word, find if the word exists in
 * the grid.
 *
 * The word can be constructed from letters of sequentially adjacent cell,
 * where "adjacent" cells are those horizontally or vertically neighboring.
 * The same letter cell may not be used more than once.
 *
 * For example, given the following board:
 *
 * [
 *   ['A','B','C','E'],
 *   ['S','F','C','S'],
 *   ['A','D','E','E']
 * ]
 *
 * exists(board, "ABCCED") returns true, exists(board, "SEE") returns true,
 * exists(board, "ABCB") returns false.
 *
 * (Unlike `WordSearchStraightLines`'s p63 -- which only allows
 * straight left-to-right/top-to-bottom runs -- this version allows the
 * path to turn in any of the 4 directions at each step, and explicitly
 * forbids revisiting the same cell within one path.)
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <string>
#include <vector>

using CharBoard = std::vector<std::vector<char>>;

static constexpr std::array<std::array<int32_t, 2>, 4> DIRECTIONS = {{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}};

static bool dfs(CharBoard& board, const std::string& word, int32_t r, int32_t c, std::size_t index) {
    const std::size_t ur = static_cast<std::size_t>(r);
    const std::size_t uc = static_cast<std::size_t>(c);
    if (board[ur][uc] != word[index]) {
        return false;
    }
    if (index == word.size() - 1) {
        return true;
    }

    const char original = board[ur][uc];
    board[ur][uc] = '#';  // mark visited for this path

    bool found = false;
    const int32_t rows = static_cast<int32_t>(board.size());
    const int32_t cols = static_cast<int32_t>(board[0].size());
    for (const std::array<int32_t, 2>& d : DIRECTIONS) {
        const int32_t nr = r + d[0];
        const int32_t nc = c + d[1];
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && dfs(board, word, nr, nc, index + 1)) {
            found = true;
            break;
        }
    }

    board[ur][uc] = original;  // restore before returning
    return found;
}

/**
 * Backtracking DFS from every starting cell: at each step, try extending the current path to each of the 4
 * neighboring cells that matches the next required letter and hasn't been used yet in this path. Mark a
 * cell visited by temporarily overwriting it (and restore it on backtrack) rather than a separate visited
 * set, which is O(1) extra space per step instead of O(path length). The board is therefore modified
 * temporarily but is identical again when the function returns. An empty word is always found; an empty
 * board never contains a non-empty word. The marker character is '#', so a word containing '#' is not
 * supported.
 *
 * Time Complexity: O(rows * cols * 4^L), where L is the word length
 * Space Complexity: O(L) recursion depth
 */
static bool exists(CharBoard& board, const std::string& word) {
    if (word.empty()) {
        return true;
    }
    if (board.empty() || board[0].empty()) {
        return false;
    }

    const int32_t rows = static_cast<int32_t>(board.size());
    const int32_t cols = static_cast<int32_t>(board[0].size());
    for (int32_t r = 0; r < rows; r++) {
        for (int32_t c = 0; c < cols; c++) {
            if (dfs(board, word, r, c, 0)) {
                return true;
            }
        }
    }
    return false;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.deepToString form: [[A, B], [C, D]]. */
static std::string deepToString(const CharBoard& board) {
    std::string out = "[";
    for (std::size_t i = 0; i < board.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += "[";
        for (std::size_t j = 0; j < board[i].size(); j++) {
            if (j > 0) {
                out += ", ";
            }
            out += board[i][j];
        }
        out += "]";
    }
    return out + "]";
}

static const char* boolText(bool b) {
    return b ? "true" : "false";
}

int main() {
    const CharBoard board = {
        {'A', 'B', 'C', 'E'},
        {'S', 'F', 'C', 'S'},
        {'A', 'D', 'E', 'E'},
    };

    const std::vector<std::string> words = {"ABCCED", "SEE", "ABCB", "", "ABCESEEFS"};
    // "ABCB" would need to reuse the 'B' cell -- not allowed
    const std::vector<bool> expected = {true, true, false, true, false};
    for (std::size_t i = 0; i < words.size(); i++) {
        CharBoard copy = board;
        const bool result = exists(copy, words[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::string("word='") + words[i] + "' | Expected: " + boolText(expected[i]) + ", Got: "
                  + boolText(result));
    }

    CharBoard boardCopy2 = board;
    exists(boardCopy2, "ABCCED");
    check(6, boardCopy2 == board, "Board restored after search | Got: " + deepToString(boardCopy2));

    return failures > 0 ? 1 : 0;
}
