/*
 * This problem was asked by Salesforce.
 *
 * Connect 4 is a game where opponents take turns dropping red or black
 * discs into a 7 x 6 vertically suspended grid. The game ends either when
 * one player creates a line of four consecutive discs of their color
 * (horizontally, vertically, or diagonally), or when there are no more
 * spots left in the grid.
 *
 * Design and implement Connect 4
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Random;

/**
 * A 7-column, 6-row game. Red moves first and the players alternate.
 *
 * <p>State: {@code grid[row][column]}, where row 0 is the BOTTOM row (discs fall to the lowest empty row, so each
 * column is filled upward), the player to move, the winner (null until someone connects four), and a move counter.
 * {@link #drop(int)} is the only way to change the game.
 *
 * <p>A new disc can only complete a line that passes through it, so after each drop only the four lines through that
 * one cell are examined (counting the connected run in both directions), which keeps every move O(1) instead of
 * rescanning the whole board.
 */
public class ConnectFour {

    public static final char RED = 'R';
    public static final char BLACK = 'B';
    public static final char EMPTY = '.';

    /** Raised when a move is attempted after the game has ended. */
    public static class GameOver extends IllegalStateException {
        private static final long serialVersionUID = 1L;

        public GameOver(String message) {
            super(message);
        }
    }

    public static final int ROWS = 6;
    public static final int COLUMNS = 7;
    public static final int TO_WIN = 4;

    private final char[][] grid = new char[ROWS][COLUMNS];
    private char currentPlayer = RED;
    private Character winner = null;
    private int movesPlayed = 0;
    private final int[] columnHeights = new int[COLUMNS];

    public ConnectFour() {
        for (char[] row : grid) {
            Arrays.fill(row, EMPTY);
        }
    }

    /** A copy of the grid, indexed {@code [row][column]} with row 0 at the bottom. */
    public char[][] grid() {
        char[][] copy = new char[ROWS][];
        for (int r = 0; r < ROWS; r++) {
            copy[r] = grid[r].clone();
        }
        return copy;
    }

    public char currentPlayer() {
        return currentPlayer;
    }

    /** The winner, or null until someone connects four. */
    public Character winner() {
        return winner;
    }

    public int movesPlayed() {
        return movesPlayed;
    }

    public boolean isDraw() {
        return winner == null && movesPlayed == ROWS * COLUMNS;
    }

    public boolean isOver() {
        return winner != null || isDraw();
    }

    /** Columns that can still take a disc (none once the game is over). */
    public List<Integer> validColumns() {
        List<Integer> columns = new ArrayList<>();
        if (isOver()) {
            return columns;
        }
        for (int c = 0; c < COLUMNS; c++) {
            if (columnHeights[c] < ROWS) {
                columns.add(c);
            }
        }
        return columns;
    }

    /**
     * Drops the current player's disc into {@code column} and returns the row it landed on. Throws
     * {@link GameOver} after the end, and {@link IllegalArgumentException} for a column outside 0..6 or one that
     * is already full (the player keeps the turn after an invalid move).
     *
     * <p>Time Complexity: O(1)
     * <p>Space Complexity: O(1)
     */
    public int drop(int column) {
        if (isOver()) {
            throw new GameOver("the game is already over");
        }
        if (column < 0 || column >= COLUMNS) {
            throw new IllegalArgumentException("column must be between 0 and " + (COLUMNS - 1));
        }
        int row = columnHeights[column];
        if (row >= ROWS) {
            throw new IllegalArgumentException("column " + column + " is full");
        }

        char player = currentPlayer;
        grid[row][column] = player;
        columnHeights[column]++;
        movesPlayed++;

        if (connectsFour(row, column, player)) {
            winner = player;
        } else {
            currentPlayer = player == RED ? BLACK : RED;
        }
        return row;
    }

    private boolean connectsFour(int row, int column, char player) {
        int[][] lines = {{0, 1}, {1, 0}, {1, 1}, {1, -1}};
        for (int[] line : lines) {
            int run = 1;
            for (int direction = 1; direction >= -1; direction -= 2) {
                int r = row + line[0] * direction;
                int c = column + line[1] * direction;
                while (r >= 0 && r < ROWS && c >= 0 && c < COLUMNS && grid[r][c] == player) {
                    run++;
                    r += line[0] * direction;
                    c += line[1] * direction;
                }
            }
            if (run >= TO_WIN) {
                return true;
            }
        }
        return false;
    }

    /** The board as text, top row first, with column numbers underneath. */
    public String render() {
        StringBuilder sb = new StringBuilder();
        for (int r = ROWS - 1; r >= 0; r--) {
            sb.append(new String(grid[r])).append('\n');
        }
        for (int c = 0; c < COLUMNS; c++) {
            sb.append(c);
        }
        return sb.toString();
    }

    /** Independent oracle: look for four in a row anywhere on a finished grid. */
    public static boolean hasFourByScanning(char[][] grid, char player) {
        int rows = grid.length;
        int columns = grid[0].length;
        int[][] lines = {{0, 1}, {1, 0}, {1, 1}, {1, -1}};
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < columns; c++) {
                for (int[] line : lines) {
                    boolean all = true;
                    for (int k = 0; k < 4 && all; k++) {
                        int rr = r + line[0] * k;
                        int cc = c + line[1] * k;
                        all = rr >= 0 && rr < rows && cc >= 0 && cc < columns && grid[rr][cc] == player;
                    }
                    if (all) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static ConnectFour play(int... columns) {
        ConnectFour game = new ConnectFour();
        for (int column : columns) {
            game.drop(column);
        }
        return game;
    }

    public static void main(String[] args) {
        ConnectFour game = play(0, 1, 0, 1, 0, 1);
        boolean ok = game.winner() == null && game.currentPlayer() == RED && game.movesPlayed() == 6;
        check(1, ok, "three each in two columns: no winner, Red to move | Got: winner=" + game.winner() + ", to move=" + game.currentPlayer());

        game = play(0, 1, 0, 1, 0, 1, 0);
        ok = game.winner() != null && game.winner() == RED && game.isOver() && !game.isDraw();
        check(2, ok, "vertical four wins for Red on move 7 | Got: " + game.winner());

        game = play(0, 0, 1, 1, 2, 2, 3);
        check(3, game.winner() != null && game.winner() == RED, "horizontal four along the bottom row | Got: " + game.winner());

        game = play(0, 0, 1, 1, 3, 3, 2);
        check(4, game.winner() != null && game.winner() == RED, "the last disc fills the middle of a horizontal line | Got: " + game.winner());

        game = play(0, 1, 1, 2, 3, 2, 2, 3, 6, 3, 3);
        check(5, game.winner() != null && game.winner() == RED && game.movesPlayed() == 11, "rising diagonal (/) | Got: " + game.winner());

        game = play(6, 5, 5, 4, 3, 4, 4, 3, 0, 3, 3);
        check(6, game.winner() != null && game.winner() == RED && game.movesPlayed() == 11, "falling diagonal (\\) | Got: " + game.winner());

        // Black wins too: Red wastes moves while Black stacks column 1.
        game = play(0, 1, 2, 1, 4, 1, 6, 1);
        check(7, game.winner() != null && game.winner() == BLACK, "Black can win | Got: " + game.winner());

        // A full draw, found once by a backtracking search and checked here by the engine.
        int[] drawMoves = {2, 3, 1, 5, 0, 2, 4, 1, 2, 4, 2, 0, 1, 4, 3, 2, 5, 6, 6, 1, 5, 6, 2, 6, 6, 4,
                           4, 5, 4, 1, 1, 3, 0, 0, 0, 0, 3, 3, 6, 3, 5, 5};
        game = play(drawMoves);
        ok = game.isDraw() && game.winner() == null && game.movesPlayed() == 42 && game.validColumns().isEmpty()
                && !hasFourByScanning(game.grid(), RED) && !hasFourByScanning(game.grid(), BLACK);
        check(8, ok, "a full board with no four is a draw | Got: draw=" + game.isDraw() + ", moves=" + game.movesPlayed());

        game = new ConnectFour();
        int[] rows = {game.drop(3), game.drop(3), game.drop(4)};
        char[][] cells = game.grid();
        ok = Arrays.equals(rows, new int[]{0, 1, 0}) && cells[0][3] == RED && cells[1][3] == BLACK && cells[0][4] == RED;
        check(9, ok, "discs fall to the lowest free row | Got rows: " + Arrays.toString(rows));

        game = new ConnectFour();
        for (int i = 0; i < 6; i++) {
            game.drop(0);                       // alternating R/B: no four in column 0
        }
        List<String> results = new ArrayList<>();
        for (int bad : new int[]{0, 7, -1}) {
            try {
                game.drop(bad);
                results.add("no error");
            } catch (IllegalArgumentException e) {
                results.add("IllegalArgumentException");
            }
        }
        ok = results.equals(List.of("IllegalArgumentException", "IllegalArgumentException", "IllegalArgumentException"))
                && game.currentPlayer() == RED && game.movesPlayed() == 6;
        check(10, ok, "full or out-of-range columns raise IllegalArgumentException and keep the turn | Got: " + results);

        game = play(0, 1, 0, 1, 0, 1, 0);
        try {
            game.drop(2);
            check(11, false, "move after the game ended | Expected: GameOver");
        } catch (GameOver e) {
            check(11, true, "move after the game ended raises GameOver");
        }

        game = new ConnectFour();
        game.drop(3);
        game.drop(3);
        String[] topDown = game.render().split("\n");
        ok = topDown[topDown.length - 2].equals("...R...") && topDown[topDown.length - 3].equals("...B...")
                && topDown[topDown.length - 1].equals("0123456") && topDown.length == 7;
        check(12, ok, "render shows the bottom row last, above the column numbers");

        Random rng = new Random(41);
        int mismatches = 0;
        int wins = 0;
        int draws = 0;
        for (int g = 0; g < 300; g++) {
            game = new ConnectFour();
            while (!game.isOver()) {
                char mover = game.currentPlayer();
                List<Integer> valid = game.validColumns();
                game.drop(valid.get(rng.nextInt(valid.size())));
                // The incremental winner check must agree with a full-board scan after every move.
                char other = mover == RED ? BLACK : RED;
                boolean moverWon = game.winner() != null && game.winner() == mover;
                if (moverWon != hasFourByScanning(game.grid(), mover) || hasFourByScanning(game.grid(), other)) {
                    mismatches++;
                    break;
                }
            }
            if (game.winner() != null) {
                wins++;
            } else {
                draws++;
            }
        }
        ok = mismatches == 0 && wins > 0;
        check(13, ok, "300 seeded random games: incremental win detection equals a full-board scan after every move | Outcomes: {win="
                + wins + ", draw=" + draws + "}");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
