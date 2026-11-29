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

import java.util.Arrays;

public final class WordSearchGrid {

    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    private WordSearchGrid() {
    }

    /**
     * Backtracking DFS from every starting cell: at each step, try extending the current path to each of the 4
     * neighboring cells that matches the next required letter and hasn't been used yet in this path. Mark a
     * cell visited by temporarily overwriting it (and restore it on backtrack) rather than a separate visited
     * set, which is O(1) extra space per step instead of O(path length). The board is therefore modified
     * temporarily but is identical again when the method returns. An empty word is always found; an empty
     * board never contains a non-empty word. The marker character is '#', so a word containing '#' is not
     * supported.
     *
     * <p>Time Complexity: O(rows * cols * 4^L), where L is the word length
     * <p>Space Complexity: O(L) recursion depth
     */
    public static boolean exists(char[][] board, String word) {
        if (word.isEmpty()) {
            return true;
        }
        if (board.length == 0 || board[0].length == 0) {
            return false;
        }

        for (int r = 0; r < board.length; r++) {
            for (int c = 0; c < board[0].length; c++) {
                if (dfs(board, word, r, c, 0)) {
                    return true;
                }
            }
        }
        return false;
    }

    private static boolean dfs(char[][] board, String word, int r, int c, int index) {
        if (board[r][c] != word.charAt(index)) {
            return false;
        }
        if (index == word.length() - 1) {
            return true;
        }

        char original = board[r][c];
        board[r][c] = '#'; // mark visited for this path

        boolean found = false;
        for (int[] d : DIRECTIONS) {
            int nr = r + d[0];
            int nc = c + d[1];
            if (nr >= 0 && nr < board.length && nc >= 0 && nc < board[0].length
                    && dfs(board, word, nr, nc, index + 1)) {
                found = true;
                break;
            }
        }

        board[r][c] = original; // restore before returning
        return found;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static char[][] copyOf(char[][] board) {
        char[][] copy = new char[board.length][];
        for (int i = 0; i < board.length; i++) {
            copy[i] = board[i].clone();
        }
        return copy;
    }

    public static void main(String[] args) {
        char[][] board = {
                {'A', 'B', 'C', 'E'},
                {'S', 'F', 'C', 'S'},
                {'A', 'D', 'E', 'E'},
        };

        String[] words = {"ABCCED", "SEE", "ABCB", "", "ABCESEEFS"};
        // "ABCB" would need to reuse the 'B' cell -- not allowed
        boolean[] expected = {true, true, false, true, false};
        for (int i = 0; i < words.length; i++) {
            boolean result = exists(copyOf(board), words[i]);
            check(i + 1, result == expected[i], "word='" + words[i] + "' | Expected: " + expected[i] + ", Got: " + result);
        }

        char[][] boardCopy2 = copyOf(board);
        exists(boardCopy2, "ABCCED");
        check(6, Arrays.deepEquals(boardCopy2, board), "Board restored after search | Got: " + Arrays.deepToString(boardCopy2));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
