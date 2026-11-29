/*
 * This problem was asked by Facebook.
 *
 * Boggle is a game played on a 4 x 4 grid of letters. The goal is to find
 * as many words as possible that can be formed by a sequence of adjacent
 * letters in the grid, using each cell at most once. Given a game board and
 * a dictionary of valid words, implement a Boggle solver.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

public final class BoggleSolver {

    private BoggleSolver() {
    }

    private static final int[][] NEIGHBOURS = {{-1, -1}, {-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, -1}, {1, 0}, {1, 1}};

    private static final class TrieNode {
        final Map<Character, TrieNode> children = new HashMap<>();
        String word;   // non-null when a dictionary word ends here
    }

    /**
     * Build a trie of the dictionary, then run a depth-first search from every cell. The trie is what makes this
     * fast: a path is abandoned the moment its letters are no longer a prefix of any dictionary word, instead of
     * exploring every possible path. Adjacent means any of the 8 surrounding cells (diagonals included, as in real
     * Boggle), a cell is used at most once per word (marked while on the current path), and each distinct word is
     * reported once however many paths spell it.
     *
     * <p>{@code board} is an array of equal-length strings (any rectangular size; a ragged board throws
     * {@link IllegalArgumentException}). Words shorter than {@code minLength} are ignored (real Boggle uses 3;
     * the default of 1 in the overload without it leaves the dictionary in charge). Empty words are never found.
     * The result is a sorted list.
     *
     * <p>Time Complexity: O(cells * 8^L) in the worst case for the longest word length L, but pruned heavily by
     * the trie in practice
     * <p>Space Complexity: O(total dictionary letters + L)
     */
    public static List<String> solveBoggle(String[] board, Collection<String> dictionary, int minLength) {
        return solveBoggle(toGrid(board), dictionary, minLength);
    }

    public static List<String> solveBoggle(String[] board, Collection<String> dictionary) {
        return solveBoggle(board, dictionary, 1);
    }

    /** Same as the String[] version, for a board given as a grid of single letters. */
    public static List<String> solveBoggle(char[][] board, Collection<String> dictionary, int minLength) {
        TrieNode root = new TrieNode();
        for (String word : dictionary) {
            if (!word.isEmpty() && word.length() >= minLength) {
                TrieNode node = root;
                for (int i = 0; i < word.length(); i++) {
                    node = node.children.computeIfAbsent(word.charAt(i), k -> new TrieNode());
                }
                node.word = word;
            }
        }

        int rows = board.length;
        int columns = rows > 0 ? board[0].length : 0;
        for (char[] row : board) {
            if (row.length != columns) {
                throw new IllegalArgumentException("all board rows must have the same length");
            }
        }
        Set<String> found = new TreeSet<>();
        boolean[][] onPath = new boolean[rows][columns];
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < columns; c++) {
                search(board, onPath, found, r, c, root);
            }
        }
        return new ArrayList<>(found);
    }

    public static List<String> solveBoggle(char[][] board, Collection<String> dictionary) {
        return solveBoggle(board, dictionary, 1);
    }

    private static void search(char[][] board, boolean[][] onPath, Set<String> found, int r, int c, TrieNode node) {
        TrieNode child = node.children.get(board[r][c]);
        if (child == null) {
            return;
        }
        if (child.word != null) {
            found.add(child.word);
        }
        onPath[r][c] = true;
        for (int[] d : NEIGHBOURS) {
            int nr = r + d[0];
            int nc = c + d[1];
            if (nr >= 0 && nr < board.length && nc >= 0 && nc < board[0].length && !onPath[nr][nc]) {
                search(board, onPath, found, nr, nc, child);
            }
        }
        onPath[r][c] = false;
    }

    private static char[][] toGrid(String[] board) {
        char[][] grid = new char[board.length][];
        for (int i = 0; i < board.length; i++) {
            grid[i] = board[i].toCharArray();
        }
        return grid;
    }

    /** Independent oracle: is this one word spelled by some path? (Plain DFS per word, no trie.) */
    public static boolean wordOnBoard(char[][] board, String word) {
        if (word.isEmpty()) {
            return false;
        }
        boolean[][] used = new boolean[board.length][board.length == 0 ? 0 : board[0].length];
        for (int r = 0; r < board.length; r++) {
            for (int c = 0; c < board[0].length; c++) {
                if (extend(board, word, used, r, c, 0)) {
                    return true;
                }
            }
        }
        return false;
    }

    public static boolean wordOnBoard(String[] board, String word) {
        return wordOnBoard(toGrid(board), word);
    }

    private static boolean extend(char[][] board, String word, boolean[][] used, int r, int c, int index) {
        if (board[r][c] != word.charAt(index)) {
            return false;
        }
        if (index == word.length() - 1) {
            return true;
        }
        used[r][c] = true;
        boolean result = false;
        for (int[] d : NEIGHBOURS) {
            int nr = r + d[0];
            int nc = c + d[1];
            if (nr >= 0 && nr < board.length && nc >= 0 && nc < board[0].length && !used[nr][nc]
                    && extend(board, word, used, nr, nc, index + 1)) {
                result = true;
                break;
            }
        }
        used[r][c] = false;
        return result;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    public static void main(String[] args) {
        String[] board = {"oaan",
                          "etae",
                          "ihkr",
                          "iflv"};

        List<String> result = solveBoggle(board, List.of("oath", "pea", "eat", "rain"));
        check(1, result.equals(List.of("eat", "oath")),
                "4x4 board, two of four words are on it | Expected: [eat, oath], Got: " + result);

        result = solveBoggle(board, List.of("tat"));
        check(2, result.isEmpty(), "a cell cannot be reused (there is only one t) | Got: " + result);

        result = solveBoggle(board, List.of("aaa", "aaaa"));
        check(3, result.equals(List.of("aaa")), "three mutually adjacent a's allow aaa but not aaaa | Got: " + result);

        result = solveBoggle(board, List.of("oath", "oath", "oa"));
        check(4, result.equals(List.of("oa", "oath")),
                "duplicates reported once; a word and its prefix both count | Got: " + result);

        result = solveBoggle(board, List.of("oa", "oath", "eat"), 3);
        check(5, result.equals(List.of("eat", "oath")), "minLength=3 drops 'oa' | Got: " + result);

        check(6, solveBoggle(new String[0], List.of("a")).isEmpty() && solveBoggle(board, List.of()).isEmpty(),
                "empty board or empty dictionary");

        char[][] twoByTwo = {{'a', 'b'}, {'c', 'd'}};
        result = solveBoggle(twoByTwo, List.of("abdc", "acdb", "ad", "ac", "bc", "abcd"));
        check(7, result.equals(List.of("abcd", "abdc", "ac", "acdb", "ad", "bc")),
                "2x2 board: every cell is adjacent to every other, diagonals included | Got: " + result);

        Random rng = new Random(46);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 200; round++) {
            int rows = 1 + rng.nextInt(4);
            int columns = 1 + rng.nextInt(4);
            String[] grid = new String[rows];
            for (int r = 0; r < rows; r++) {
                grid[r] = randomWord(rng, columns);
            }
            Set<String> words = new LinkedHashSet<>();
            for (int i = 0; i < 12; i++) {
                words.add(randomWord(rng, 1 + rng.nextInt(5)));
            }
            TreeSet<String> expected = new TreeSet<>();
            for (String w : words) {
                if (wordOnBoard(grid, w)) {
                    expected.add(w);
                }
            }
            if (!solveBoggle(grid, words).equals(new ArrayList<>(expected))) {
                bad.add(Arrays.toString(grid) + " " + words);
            }
        }
        check(8, bad.isEmpty(), "200 seeded random boards match a per-word DFS oracle | Bad: "
                + (bad.isEmpty() ? "[]" : bad.get(0)));

        if (failures > 0) {
            System.exit(1);
        }
    }

    private static String randomWord(Random rng, int length) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < length; i++) {
            sb.append("abc".charAt(rng.nextInt(3)));
        }
        return sb.toString();
    }
}
