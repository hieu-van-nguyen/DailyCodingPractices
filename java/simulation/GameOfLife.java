/*
 * This problem was asked by Dropbox.
 *
 * Conway's Game of Life takes place on an infinite two-dimensional board of
 * square cells. Each cell is either dead or alive, and at each tick, the
 * following rules apply:
 *
 * Any live cell with less than two live neighbours dies.
 * Any live cell with two or three live neighbours remains living.
 * Any live cell with more than three live neighbours dies.
 * Any dead cell with exactly three live neighbours becomes a live cell.
 * A cell neighbours another cell if it is horizontally, vertically, or
 * diagonally adjacent.
 *
 * Implement Conway's Game of Life. It should be able to be initialized with
 * a starting list of live cell coordinates and the number of steps it
 * should run for. Once initialized, it should print out the board state at
 * each step. Since it's an infinite board, print out only the relevant
 * coordinates, i.e. from the top-leftmost live cell to bottom-rightmost
 * live cell.
 *
 * You can represent a live cell with an asterisk (*) and a dead cell with a
 * dot (.).
 */

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

public final class GameOfLife {

    private GameOfLife() {
    }

    /** A cell coordinate (row, column). Coordinates must stay well inside the int range (no overflow handling). */
    public record Cell(int row, int col) {
    }

    private static final int[][] NEIGHBOR_OFFSETS = {
        {-1, -1}, {-1, 0}, {-1, 1},
        {0, -1}, {0, 1},
        {1, -1}, {1, 0}, {1, 1},
    };

    /**
     * Sparse representation: only live cells are tracked, so the "infinite" board costs nothing when mostly dead.
     * Neighbor counts are tallied by incrementing a counter for every neighbor of every live cell -- a dead cell
     * that ends up alive next tick will show up here even though it was never itself alive this tick.
     *
     * <p>Time Complexity: O(L), where L is the number of live cells (each has a constant 8 neighbors)
     * <p>Space Complexity: O(L)
     */
    public static Set<Cell> step(Set<Cell> liveCells) {
        Map<Cell, Integer> neighborCounts = new HashMap<>();
        for (Cell cell : liveCells) {
            for (int[] offset : NEIGHBOR_OFFSETS) {
                neighborCounts.merge(new Cell(cell.row() + offset[0], cell.col() + offset[1]), 1, Integer::sum);
            }
        }

        Set<Cell> nextLive = new HashSet<>();
        for (Map.Entry<Cell, Integer> entry : neighborCounts.entrySet()) {
            int count = entry.getValue();
            if (count == 3 || (count == 2 && liveCells.contains(entry.getKey()))) {
                nextLive.add(entry.getKey());
            }
        }
        return nextLive;
    }

    /**
     * Renders only the bounding box from the top-leftmost to the bottom-rightmost live cell. An empty board
     * renders as an empty list of lines.
     */
    public static List<String> render(Set<Cell> liveCells) {
        if (liveCells.isEmpty()) {
            return new ArrayList<>();
        }

        int minR = Integer.MAX_VALUE;
        int maxR = Integer.MIN_VALUE;
        int minC = Integer.MAX_VALUE;
        int maxC = Integer.MIN_VALUE;
        for (Cell cell : liveCells) {
            minR = Math.min(minR, cell.row());
            maxR = Math.max(maxR, cell.row());
            minC = Math.min(minC, cell.col());
            maxC = Math.max(maxC, cell.col());
        }

        List<String> lines = new ArrayList<>();
        for (int r = minR; r <= maxR; r++) {
            StringBuilder line = new StringBuilder();
            for (int c = minC; c <= maxC; c++) {
                line.append(liveCells.contains(new Cell(r, c)) ? '*' : '.');
            }
            lines.add(line.toString());
        }
        return lines;
    }

    /**
     * Returns a list of board renders, one per tick, starting with the initial state (tick 0) through
     * {@code steps} ticks later. A non-positive {@code steps} yields just the initial render.
     */
    public static List<List<String>> simulate(Collection<Cell> initialLiveCells, int steps) {
        Set<Cell> liveCells = new HashSet<>(initialLiveCells);
        List<List<String>> boards = new ArrayList<>();
        boards.add(render(liveCells));

        for (int i = 0; i < steps; i++) {
            liveCells = step(liveCells);
            boards.add(render(liveCells));
        }
        return boards;
    }

    /** Prints every board of {@link #simulate}, separated by a blank line, as the prompt asks. */
    public static void printSimulation(Collection<Cell> initialLiveCells, int steps) {
        for (List<String> board : simulate(initialLiveCells, steps)) {
            board.forEach(System.out::println);
            System.out.println();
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

    /** Independent oracle: a dense padded grid (the pattern cannot grow beyond the padding in the steps tested). */
    private static Set<Cell> denseSteps(Set<Cell> start, int steps, int pad, int size) {
        boolean[][] grid = new boolean[size + 2 * pad][size + 2 * pad];
        for (Cell cell : start) {
            grid[cell.row() + pad][cell.col() + pad] = true;
        }
        int n = grid.length;
        for (int s = 0; s < steps; s++) {
            boolean[][] next = new boolean[n][n];
            for (int r = 0; r < n; r++) {
                for (int c = 0; c < n; c++) {
                    int count = 0;
                    for (int dr = -1; dr <= 1; dr++) {
                        for (int dc = -1; dc <= 1; dc++) {
                            int rr = r + dr;
                            int cc = c + dc;
                            if ((dr != 0 || dc != 0) && rr >= 0 && rr < n && cc >= 0 && cc < n && grid[rr][cc]) {
                                count++;
                            }
                        }
                    }
                    next[r][c] = count == 3 || (count == 2 && grid[r][c]);
                }
            }
            grid = next;
        }
        Set<Cell> result = new HashSet<>();
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                if (grid[r][c]) {
                    result.add(new Cell(r - pad, c - pad));
                }
            }
        }
        return result;
    }

    public static void main(String[] args) {
        // Blinker: a 3-cell horizontal line oscillates with a 3-cell vertical line every other tick.
        List<Cell> blinker = List.of(new Cell(0, 0), new Cell(0, 1), new Cell(0, 2));
        List<List<String>> boards = simulate(blinker, 2);

        List<String> expectedTick0 = List.of("***");
        // Vertical blinker after one tick is the column through (0,1): live cells become {(-1, 1), (0, 1), (1, 1)},
        // which renders as a single-column 3-row board.
        List<String> expectedTick1 = List.of("*", "*", "*");
        List<String> expectedTick2 = List.of("***");  // back to horizontal (period-2 oscillator)

        check(1, boards.get(0).equals(expectedTick0), "Tick 0: " + boards.get(0));
        check(2, boards.get(1).equals(expectedTick1), "Tick 1: " + boards.get(1));
        check(3, boards.get(2).equals(expectedTick2), "Tick 2: " + boards.get(2));

        // Single live cell dies out completely within one tick.
        List<List<String>> deadBoards = simulate(List.of(new Cell(5, 5)), 1);
        check(4, deadBoards.get(0).equals(List.of("*")), "Tick 0: " + deadBoards.get(0));
        check(5, deadBoards.get(1).isEmpty(), "Tick 1 (died out): " + deadBoards.get(1));

        // Empty starting board stays empty.
        List<List<String>> emptyBoards = simulate(List.of(), 1);
        check(6, emptyBoards.get(0).isEmpty() && emptyBoards.get(1).isEmpty(), "Empty board stays empty");

        // Extra (Java): a 2x2 block is a still life.
        Set<Cell> block = Set.of(new Cell(0, 0), new Cell(0, 1), new Cell(1, 0), new Cell(1, 1));
        check(7, step(block).equals(block), "a 2x2 block is a still life");

        // Extra (Java): a glider moves one cell down and right every 4 ticks, including through negative coordinates.
        Set<Cell> glider = Set.of(new Cell(-3, -2), new Cell(-2, -1), new Cell(-1, -3), new Cell(-1, -2), new Cell(-1, -1));
        Set<Cell> moved = glider;
        for (int i = 0; i < 4; i++) {
            moved = step(moved);
        }
        Set<Cell> expectedGlider = new HashSet<>();
        for (Cell cell : glider) {
            expectedGlider.add(new Cell(cell.row() + 1, cell.col() + 1));
        }
        check(8, moved.equals(expectedGlider), "a glider translates by (1, 1) after 4 ticks (negative coordinates work)");

        // Extra (Java): 200 seeded random 8x8 patterns match a dense-grid simulation for 5 ticks.
        Random rng = new Random(77);
        int bad = 0;
        for (int round = 0; round < 200; round++) {
            Set<Cell> start = new HashSet<>();
            for (int r = 0; r < 8; r++) {
                for (int c = 0; c < 8; c++) {
                    if (rng.nextDouble() < 0.4) {
                        start.add(new Cell(r, c));
                    }
                }
            }
            Set<Cell> sparse = start;
            for (int i = 0; i < 5; i++) {
                sparse = step(sparse);
            }
            if (!sparse.equals(denseSteps(start, 5, 8, 8))) {
                bad++;
            }
        }
        check(9, bad == 0, "200 seeded random patterns match a dense-grid oracle over 5 ticks | Bad: " + bad);

        // Extra (Java): the render covers exactly the bounding box of the live cells.
        List<String> lShape = render(Set.of(new Cell(2, 3), new Cell(4, 3), new Cell(4, 5)));
        check(10, lShape.equals(List.of("*..", "...", "*.*")), "render shows only the bounding box | Got: " + lShape);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
