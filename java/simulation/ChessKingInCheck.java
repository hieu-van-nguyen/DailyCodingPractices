/*
 * This problem was asked by Oracle.
 *
 * You are presented with an 8 by 8 matrix representing the positions of
 * pieces on a chess board. The only pieces on the board are the black king
 * and various white pieces. Given this matrix, determine whether the king is
 * in check.
 *
 * For details on how each piece moves, see here.
 *
 * For example, given the following matrix:
 *
 * ...K....
 * ........
 * .B......
 * ......P.
 * .......R
 * ..N.....
 * ........
 * .....Q..
 *
 * You should return True, since the bishop is attacking the king diagonally
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;

public final class ChessKingInCheck {

    private ChessKingInCheck() {
    }

    private static final int[][] KNIGHT_JUMPS = {{-2, -1}, {-2, 1}, {-1, -2}, {-1, 2}, {1, -2}, {1, 2}, {2, -1}, {2, 1}};
    private static final int[][] STRAIGHT = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
    private static final int[][] DIAGONAL = {{-1, -1}, {-1, 1}, {1, -1}, {1, 1}};

    private static boolean inside(int r, int c) {
        return r >= 0 && r < 8 && c >= 0 && c < 8;
    }

    private static char[][] toGrid(String[] board) {
        char[][] grid = new char[board.length][];
        for (int i = 0; i < board.length; i++) {
            grid[i] = board[i].toCharArray();
        }
        return grid;
    }

    /** Same as {@link #isInCheck(char[][])} for a board given as 8 strings of 8 characters. */
    public static boolean isInCheck(String[] board) {
        return isInCheck(toGrid(board));
    }

    /**
     * Look outwards from the black king instead of from every white piece. If a piece attacks the king, the king
     * can "see" that piece along the same line or jump, so check:
     * <ul>
     * <li>the four straight directions: the first piece met must be a rook or queen;</li>
     * <li>the four diagonals: the first piece met must be a bishop or queen;</li>
     * <li>the eight knight jumps: a white knight on any of those squares;</li>
     * <li>the two squares a white pawn would attack from.</li>
     * </ul>
     * Pieces block each other, so only the FIRST piece in a sliding direction counts.
     *
     * <p>Board: 8 rows of 8 characters; '.' is empty, 'K' is the black king, and white pieces are 'P' pawn,
     * 'N' knight, 'B' bishop, 'R' rook, 'Q' queen. (There is no white king on this board.) Row 0 is the top, the
     * side the black pieces start on, so White's pawns advance towards row 0 and capture diagonally forward: a
     * white pawn at (r, c) attacks (r - 1, c - 1) and (r - 1, c + 1). Hence a pawn threatens the king from the
     * square diagonally BELOW it, not from above.
     *
     * <p>Throws {@link IllegalArgumentException} unless the board is 8 x 8 with exactly one king.
     *
     * <p>Time Complexity: O(1) (a fixed 8 x 8 board)
     * <p>Space Complexity: O(1)
     */
    public static boolean isInCheck(char[][] board) {
        validateShape(board);
        int kingRow = -1;
        int kingCol = -1;
        int kings = 0;
        for (int r = 0; r < 8; r++) {
            for (int c = 0; c < 8; c++) {
                if (board[r][c] == 'K') {
                    kings++;
                    kingRow = r;
                    kingCol = c;
                }
            }
        }
        if (kings != 1) {
            throw new IllegalArgumentException("board must contain exactly one king");
        }

        for (int[] d : STRAIGHT) {
            char piece = firstPiece(board, kingRow, kingCol, d[0], d[1]);
            if (piece == 'R' || piece == 'Q') {
                return true;
            }
        }
        for (int[] d : DIAGONAL) {
            char piece = firstPiece(board, kingRow, kingCol, d[0], d[1]);
            if (piece == 'B' || piece == 'Q') {
                return true;
            }
        }
        for (int[] d : KNIGHT_JUMPS) {
            int r = kingRow + d[0];
            int c = kingCol + d[1];
            if (inside(r, c) && board[r][c] == 'N') {
                return true;
            }
        }
        for (int dCol = -1; dCol <= 1; dCol += 2) {
            int r = kingRow + 1;                       // a white pawn below the king attacks upwards
            int c = kingCol + dCol;
            if (inside(r, c) && board[r][c] == 'P') {
                return true;
            }
        }
        return false;
    }

    private static void validateShape(char[][] board) {
        if (board.length != 8) {
            throw new IllegalArgumentException("board must be 8 x 8");
        }
        for (char[] row : board) {
            if (row.length != 8) {
                throw new IllegalArgumentException("board must be 8 x 8");
            }
        }
    }

    /** First non-empty cell met walking from the king in the given direction, or '.' if there is none. */
    private static char firstPiece(char[][] board, int kingRow, int kingCol, int dRow, int dCol) {
        int r = kingRow + dRow;
        int c = kingCol + dCol;
        while (inside(r, c)) {
            if (board[r][c] != '.') {
                return board[r][c];
            }
            r += dRow;
            c += dCol;
        }
        return '.';
    }

    /**
     * Independent oracle: project attacks FROM every white piece (the opposite direction to isInCheck) and return
     * the set of attacked squares, each encoded as {@code row * 8 + column}.
     */
    public static Set<Integer> attackedSquares(String[] board) {
        char[][] grid = toGrid(board);
        Set<Integer> attacked = new HashSet<>();
        for (int r = 0; r < 8; r++) {
            for (int c = 0; c < 8; c++) {
                switch (grid[r][c]) {
                    case 'R' -> slide(grid, attacked, r, c, STRAIGHT);
                    case 'B' -> slide(grid, attacked, r, c, DIAGONAL);
                    case 'Q' -> {
                        slide(grid, attacked, r, c, STRAIGHT);
                        slide(grid, attacked, r, c, DIAGONAL);
                    }
                    case 'N' -> {
                        for (int[] d : KNIGHT_JUMPS) {
                            if (inside(r + d[0], c + d[1])) {
                                attacked.add((r + d[0]) * 8 + c + d[1]);
                            }
                        }
                    }
                    case 'P' -> {
                        for (int dc = -1; dc <= 1; dc += 2) {
                            if (r - 1 >= 0 && inside(r - 1, c + dc)) {
                                attacked.add((r - 1) * 8 + c + dc);
                            }
                        }
                    }
                    default -> {
                    }
                }
            }
        }
        return attacked;
    }

    private static void slide(char[][] board, Set<Integer> attacked, int r, int c, int[][] directions) {
        for (int[] d : directions) {
            int rr = r + d[0];
            int cc = c + d[1];
            while (inside(rr, cc)) {
                attacked.add(rr * 8 + cc);
                if (board[rr][cc] != '.') {
                    break;
                }
                rr += d[0];
                cc += d[1];
            }
        }
    }

    public static boolean inCheckByProjection(String[] board) {
        for (int r = 0; r < 8; r++) {
            for (int c = 0; c < 8; c++) {
                if (board[r].charAt(c) == 'K') {
                    return attackedSquares(board).contains(r * 8 + c);
                }
            }
        }
        throw new java.util.NoSuchElementException("no king on the board");
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** makeBoard("K44 B21") -> a board with the pieces placed; each token is a symbol, a row digit, a column digit. */
    private static String[] makeBoard(String placements) {
        char[][] grid = new char[8][8];
        for (char[] row : grid) {
            Arrays.fill(row, '.');
        }
        for (String token : placements.trim().split("\\s+")) {
            if (!token.isEmpty()) {
                grid[token.charAt(1) - '0'][token.charAt(2) - '0'] = token.charAt(0);
            }
        }
        String[] board = new String[8];
        for (int r = 0; r < 8; r++) {
            board[r] = new String(grid[r]);
        }
        return board;
    }

    public static void main(String[] args) {
        String[] promptBoard = {"...K....",
                                "........",
                                ".B......",
                                "......P.",
                                ".......R",
                                "..N.....",
                                "........",
                                ".....Q.."};
        check(1, isInCheck(promptBoard), "prompt example: the bishop attacks along the diagonal | Expected: true");

        String[] withoutBishop = new String[8];
        for (int r = 0; r < 8; r++) {
            withoutBishop[r] = promptBoard[r].replace('B', '.');
        }
        check(2, !isInCheck(withoutBishop), "the same board with the bishop removed is not check | Expected: false");

        Object[][] cases = {
            {"rook on the same file", makeBoard("K44 R04"), true},
            {"rook on the same rank", makeBoard("K44 R40"), true},
            {"rook blocked by a pawn", makeBoard("K44 R40 P42"), false},
            {"queen on a diagonal", makeBoard("K44 Q77"), true},
            {"queen blocked by a knight", makeBoard("K44 Q77 N55"), false},
            {"bishop on a file does not attack", makeBoard("K44 B04"), false},
            {"rook on a diagonal does not attack", makeBoard("K44 R22"), false},
            {"knight jump", makeBoard("K44 N23"), true},
            {"knight one square off", makeBoard("K44 N22"), false},
            {"pawn below-left attacks", makeBoard("K33 P42"), true},
            {"pawn below-right attacks", makeBoard("K33 P44"), true},
            {"pawn above does not attack (it moves up the board)", makeBoard("K33 P22"), false},
            {"pawn directly below does not attack", makeBoard("K33 P43"), false},
            {"king in a corner, queen far away on the file", makeBoard("K00 Q70"), true},
            {"only a king", makeBoard("K00"), false},
            {"second piece behind a blocker does not count", makeBoard("K44 N46 R47"), false},
        };
        int number = 2;
        for (Object[] testCase : cases) {
            number++;
            boolean result = isInCheck((String[]) testCase[1]);
            boolean expected = (Boolean) testCase[2];
            check(number, result == expected, testCase[0] + " | Expected: " + expected + ", Got: " + result);
        }

        List<String> notRejected = new ArrayList<>();
        String[] shortBoard = new String[7];
        Arrays.fill(shortBoard, "........");
        String[] badNames = {"no king", "two kings", "short board"};
        String[][] badBoards = {makeBoard("R00"), makeBoard("K00 K77"), shortBoard};
        for (int i = 0; i < badBoards.length; i++) {
            try {
                isInCheck(badBoards[i]);
                notRejected.add(badNames[i]);
            } catch (IllegalArgumentException expected) {
                // rejected as required
            }
        }
        number++;
        check(number, notRejected.isEmpty(), "malformed boards raise IllegalArgumentException | Not rejected: " + notRejected);

        number++;
        Random rng = new Random(95);
        List<String[]> bad = new ArrayList<>();
        int checks = 0;
        int safe = 0;
        for (int round = 0; round < 3000; round++) {
            char[][] grid = new char[8][8];
            for (char[] row : grid) {
                Arrays.fill(row, '.');
            }
            List<Integer> squares = new ArrayList<>();
            for (int s = 0; s < 64; s++) {
                squares.add(s);
            }
            Collections.shuffle(squares, rng);
            int count = 2 + rng.nextInt(7);                       // 2..8 pieces
            grid[squares.get(0) / 8][squares.get(0) % 8] = 'K';
            for (int s = 1; s < count; s++) {
                grid[squares.get(s) / 8][squares.get(s) % 8] = "PNBRQ".charAt(rng.nextInt(5));
            }
            String[] board = new String[8];
            for (int r = 0; r < 8; r++) {
                board[r] = new String(grid[r]);
            }
            boolean result = isInCheck(board);
            if (result) {
                checks++;
            } else {
                safe++;
            }
            if (result != inCheckByProjection(board)) {
                bad.add(board);
            }
        }
        boolean ok = bad.isEmpty() && checks > 300 && safe > 300;
        check(number, ok, "3000 seeded random boards: looking out from the king equals projecting every piece's attacks ("
                + checks + " check, " + safe + " not) | Bad: " + (bad.isEmpty() ? "[]" : Arrays.toString(bad.get(0))));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
