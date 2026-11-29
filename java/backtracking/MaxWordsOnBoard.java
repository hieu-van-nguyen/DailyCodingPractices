/*
 * This problem was asked by Google.
 *
 * You are given an N by N matrix of random letters and a dictionary of words.
 * Find the maximum number of words that can be packed on the board from the
 * given dictionary.
 *
 * A word is considered to be able to be packed on the board if:
 *
 * - It can be found in the dictionary
 * - It can be constructed from untaken letters by other words found so far on
 *   the board
 * - The letters are adjacent to each other (vertically and horizontally, not
 *   diagonally).
 * - Each tile can be visited only once by any word.
 *
 * For example, given the following dictionary:
 *
 * { 'eat', 'rain', 'in', 'rat' }
 *
 * and matrix:
 *
 * [['e', 'a', 'n'],
 *  ['t', 't', 'i'],
 *  ['a', 'r', 'a']]
 *
 * Your function should return 3, since we can make the words 'eat', 'in', and
 * 'rat' without them touching each other. We could have alternatively made
 * 'eat' and 'rain', but that would be incorrect since that's only 2 words.
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

public final class MaxWordsOnBoard {

    private MaxWordsOnBoard() {
    }

    private static final int[][] DIRECTIONS = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};

    /**
     * Every distinct set of cells (as a BigInteger bitmask, so any board size works) on which {@code word} can be
     * traced by a path of adjacent tiles, each used once.
     */
    private static Set<BigInteger> placements(char[][] board, String word) {
        int n = board.length;
        Set<BigInteger> found = new TreeSet<>();
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                extend(board, word, found, r, c, 0, BigInteger.ZERO);
            }
        }
        return found;
    }

    private static void extend(char[][] board, String word, Set<BigInteger> found, int r, int c, int index,
                               BigInteger maskIn) {
        if (board[r][c] != word.charAt(index)) {
            return;
        }
        int n = board.length;
        BigInteger mask = maskIn.setBit(r * n + c);
        if (index == word.length() - 1) {
            found.add(mask);
            return;
        }
        for (int[] d : DIRECTIONS) {
            int nr = r + d[0];
            int nc = c + d[1];
            if (nr >= 0 && nr < n && nc >= 0 && nc < n && !mask.testBit(nr * n + nc)) {
                extend(board, word, found, nr, nc, index + 1, mask);
            }
        }
    }

    private record State(int index, BigInteger taken) {
    }

    /**
     * Two steps. First find, for every dictionary word, every distinct group of tiles it can occupy (a path of
     * horizontally/vertically adjacent tiles, no tile twice), recorded as a bitmask over the n*n tiles. Second,
     * pick the largest set of words with pairwise DISJOINT tiles: a set-packing search over the words, branching
     * for each word on "skip it" or "place it on any placement that avoids the tiles already taken", memoised on
     * (word index, taken tiles). Each dictionary word is used at most once (the prompt counts distinct words from
     * the dictionary).
     *
     * <p>{@code board} is a square grid of single characters (a non-square board throws
     * {@link IllegalArgumentException}); the dictionary is any collection of words. Empty words are ignored.
     * Letters match exactly (case-sensitive).
     *
     * <p>The packing is NP-hard in general, so the worst case is exponential; it is fast for the board sizes
     * this puzzle is posed on.
     *
     * <p>Time Complexity: exponential in the number of words in the worst case
     * <p>Space Complexity: O(states memoised)
     */
    public static int maxWordsPacked(char[][] board, Collection<String> dictionary) {
        int n = board.length;
        for (char[] row : board) {
            if (row.length != n) {
                throw new IllegalArgumentException("the board must be square");
            }
        }
        List<List<BigInteger>> wordsWithOptions = new ArrayList<>();
        for (String word : new TreeSet<>(dictionary)) {
            if (!word.isEmpty()) {
                Set<BigInteger> options = placements(board, word);
                if (!options.isEmpty()) {
                    wordsWithOptions.add(new ArrayList<>(options));
                }
            }
        }
        return best(wordsWithOptions, new HashMap<>(), 0, BigInteger.ZERO);
    }

    private static int best(List<List<BigInteger>> wordsWithOptions, Map<State, Integer> memo, int index,
                            BigInteger taken) {
        if (index == wordsWithOptions.size()) {
            return 0;
        }
        State key = new State(index, taken);
        Integer cached = memo.get(key);
        if (cached != null) {
            return cached;
        }
        int result = best(wordsWithOptions, memo, index + 1, taken);
        for (BigInteger mask : wordsWithOptions.get(index)) {
            if (mask.and(taken).signum() == 0) {
                result = Math.max(result, 1 + best(wordsWithOptions, memo, index + 1, taken.or(mask)));
            }
        }
        memo.put(key, result);
        return result;
    }

    /**
     * Independent oracle that works on the board itself rather than on precomputed placements: for each word in
     * turn, either skip it or trace it on the CURRENT set of free tiles (marking tiles taken, backing out on
     * failure) and continue with the remaining words.
     */
    public static int maxWordsByBoardSearch(char[][] board, Collection<String> dictionary) {
        int n = board.length;
        List<String> words = new ArrayList<>();
        for (String word : new TreeSet<>(dictionary)) {
            if (!word.isEmpty()) {
                words.add(word);
            }
        }
        BoardSearch search = new BoardSearch(board, n, words);
        search.go(0, 0);
        return search.best;
    }

    private static final class BoardSearch {
        private final char[][] board;
        private final int n;
        private final List<String> words;
        private final boolean[][] taken;
        int best = 0;

        BoardSearch(char[][] board, int n, List<String> words) {
            this.board = board;
            this.n = n;
            this.words = words;
            this.taken = new boolean[n][n];
        }

        void go(int i, int count) {
            best = Math.max(best, count);
            if (i == words.size()) {
                return;
            }
            go(i + 1, count);
            for (int r = 0; r < n; r++) {
                for (int c = 0; c < n; c++) {
                    placeWord(words.get(i), 0, r, c, () -> go(i + 1, count + 1));
                }
            }
        }

        void placeWord(String word, int index, int r, int c, Runnable continuation) {
            if (board[r][c] != word.charAt(index) || taken[r][c]) {
                return;
            }
            taken[r][c] = true;
            if (index == word.length() - 1) {
                continuation.run();
            } else {
                for (int[] d : DIRECTIONS) {
                    int nr = r + d[0];
                    int nc = c + d[1];
                    if (nr >= 0 && nr < n && nc >= 0 && nc < n) {
                        placeWord(word, index + 1, nr, nc, continuation);
                    }
                }
            }
            taken[r][c] = false;
        }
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
        char[][] board = {{'e', 'a', 'n'}, {'t', 't', 'i'}, {'a', 'r', 'a'}};
        Set<String> dictionary = Set.of("eat", "rain", "in", "rat");
        int result = maxWordsPacked(board, dictionary);
        check(1, result == 3, "prompt example: eat, in and rat fit together; eat + rain only gives 2 | Expected: 3, "
                + "Got: " + result);

        check(2, maxWordsPacked(board, Set.of("eat", "rain")) == 2,
                "eat and rain do fit together (2 words), so the answer is 2 here");
        check(3, maxWordsPacked(board, Set.of("rain")) == 1 && maxWordsPacked(board, Set.of("xyz")) == 0
                && maxWordsPacked(board, Set.of()) == 0, "one word, an absent word, an empty dictionary");
        char[][] single = {{'a'}};
        check(4, maxWordsPacked(single, Set.of("a")) == 1 && maxWordsPacked(single, Set.of("a", "aa")) == 1,
                "a 1 x 1 board");
        char[][] allA = {{'a', 'a'}, {'a', 'a'}};
        check(5, maxWordsPacked(allA, Set.of("a", "aa", "aaa", "aaaa")) == 2,
                "a 2 x 2 board of a's has 4 tiles: 'a' + 'aaa' (or 'a' + 'aa') fit, but three words would need "
                        + "1 + 2 + 3 = 6 tiles");

        boolean raised = false;
        try {
            maxWordsPacked(new char[][]{{'a', 'b'}}, Set.of("a"));
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(6, raised, "a non-square board raises IllegalArgumentException");

        Random rng = new Random(148);
        List<String> bad = new ArrayList<>();
        for (int round = 0; round < 150; round++) {
            int n = 1 + rng.nextInt(3);
            int alphabet = 1 + rng.nextInt(3);
            char[][] grid = new char[n][n];
            for (int r = 0; r < n; r++) {
                for (int c = 0; c < n; c++) {
                    grid[r][c] = (char) ('a' + rng.nextInt(alphabet));
                }
            }
            Set<String> words = new TreeSet<>();
            int wordCount = rng.nextInt(6);
            for (int w = 0; w < wordCount; w++) {
                StringBuilder sb = new StringBuilder();
                int length = 1 + rng.nextInt(4);
                for (int i = 0; i < length; i++) {
                    sb.append((char) ('a' + rng.nextInt(alphabet)));
                }
                words.add(sb.toString());
            }
            if (maxWordsPacked(grid, words) != maxWordsByBoardSearch(grid, words)) {
                bad.add(java.util.Arrays.deepToString(grid) + " " + words);
            }
        }
        check(7, bad.isEmpty(), "150 seeded random boards (up to 3 x 3) match the independent board-search oracle "
                + "| Bad: " + bad.subList(0, Math.min(1, bad.size())));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
