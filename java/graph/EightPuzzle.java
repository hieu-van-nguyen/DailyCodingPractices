/*
 * This problem was asked by Airbnb.
 *
 * An 8-puzzle is a game played on a 3 x 3 board of tiles, with the ninth tile
 * missing. The remaining tiles are labeled 1 through 8 but shuffled randomly.
 * Tiles may slide horizontally or vertically into an empty space, but may not
 * be removed from the board.
 *
 * Design a class to represent the board, and find a series of steps to bring
 * the board to the state [[1, 2, 3], [4, 5, 6], [7, 8, None]].
 *
 * (In Java the board is an Integer[][] and null stands for the empty space: [[1, 2, 3], [4, 5, 6], [7, 8, null]].)
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Random;

/**
 * A 3 x 3 sliding-tile board, immutable once built. {@code rows} is a 3 x 3 array holding the numbers 1-8
 * exactly once and one null for the empty space, the same format as the prompt's goal
 * [[1, 2, 3], [4, 5, 6], [7, 8, null]]. Internally the board is a flat array read row by row, with 0 standing
 * for the empty space.
 */
public final class EightPuzzle {

    private static final int SIZE = 3;
    private static final int[] GOAL_FLAT = {1, 2, 3, 4, 5, 6, 7, 8, 0};

    private final int[] tiles;

    /** Builds a board; anything but a 3 x 3 arrangement of 1-8 once each plus one null throws IllegalArgumentException. */
    public EightPuzzle(Integer[][] rows) {
        boolean ok = rows != null && rows.length == SIZE;
        int[] flat = new int[SIZE * SIZE];
        boolean[] seen = new boolean[SIZE * SIZE];
        for (int r = 0; ok && r < SIZE; r++) {
            if (rows[r] == null || rows[r].length != SIZE) {
                ok = false;
                break;
            }
            for (int c = 0; c < SIZE; c++) {
                int tile = rows[r][c] == null ? 0 : rows[r][c];
                if (tile < 0 || tile >= SIZE * SIZE || seen[tile]) {
                    ok = false;
                    break;
                }
                seen[tile] = true;
                flat[r * SIZE + c] = tile;
            }
        }
        if (!ok) {
            throw new IllegalArgumentException("the board must be 3 x 3 with the tiles 1-8 once each and one null");
        }
        this.tiles = flat;
    }

    private EightPuzzle(int[] flat, boolean trusted) {
        this.tiles = flat;
    }

    /** Internal constructor for an already-valid flat arrangement (0 = empty space). */
    private static EightPuzzle fromFlat(int[] flat) {
        return new EightPuzzle(flat, true);
    }

    /** The goal board in the input format (a fresh array each call). */
    public static Integer[][] goal() {
        return new Integer[][]{{1, 2, 3}, {4, 5, 6}, {7, 8, null}};
    }

    /** The board in the input format (a new array, null for the empty space). */
    public Integer[][] rows() {
        Integer[][] result = new Integer[SIZE][SIZE];
        for (int r = 0; r < SIZE; r++) {
            for (int c = 0; c < SIZE; c++) {
                int tile = tiles[r * SIZE + c];
                result[r][c] = tile == 0 ? null : tile;
            }
        }
        return result;
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof EightPuzzle && Arrays.equals(tiles, ((EightPuzzle) other).tiles);
    }

    @Override
    public int hashCode() {
        return Arrays.hashCode(tiles);
    }

    @Override
    public String toString() {
        return "EightPuzzle(" + Arrays.deepToString(rows()) + ")";
    }

    public boolean isGoal() {
        return Arrays.equals(tiles, GOAL_FLAT);
    }

    /**
     * Sliding a tile sideways never changes the order of the tiles read row by row, and sliding one up or down
     * moves it past exactly two others, which flips the count of out-of-order pairs (inversions) by an even
     * amount. So the parity of the inversions never changes, and on a board of odd width the goal (zero
     * inversions) is reachable exactly when the number of inversions is even. (The empty space is left out of
     * the count.)
     */
    public boolean isSolvable() {
        int inversions = 0;
        for (int i = 0; i < tiles.length; i++) {
            for (int j = i + 1; j < tiles.length; j++) {
                if (tiles[i] != 0 && tiles[j] != 0 && tiles[i] > tiles[j]) {
                    inversions++;
                }
            }
        }
        return inversions % 2 == 0;
    }

    /** A legal move: the tile that slides into the empty space and the board that results. */
    public record Move(int tile, EightPuzzle board) {
    }

    /** The legal moves as (tile, resulting board): each tile next to the empty space may slide into it. */
    public List<Move> moves() {
        int blank = 0;
        while (tiles[blank] != 0) {
            blank++;
        }
        int r = blank / SIZE;
        int c = blank % SIZE;
        List<Move> result = new ArrayList<>();
        int[][] steps = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
        for (int[] step : steps) {
            int nr = r + step[0];
            int nc = c + step[1];
            if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
                int other = nr * SIZE + nc;
                int[] next = tiles.clone();
                next[blank] = next[other];
                next[other] = 0;
                result.add(new Move(tiles[other], fromFlat(next)));
            }
        }
        return result;
    }

    /** Returns the board after sliding {@code tile} into the empty space; IllegalArgumentException if it is not next to it. */
    public EightPuzzle slide(int tile) {
        for (Move move : moves()) {
            if (move.tile() == tile) {
                return move.board();
            }
        }
        throw new IllegalArgumentException("tile " + tile + " cannot move: it is not next to the empty space");
    }

    /** Applies a series of steps, each the number of the tile to slide, and returns the final board. */
    public EightPuzzle apply(List<Integer> steps) {
        EightPuzzle board = this;
        for (int tile : steps) {
            board = board.slide(tile);
        }
        return board;
    }

    private static int manhattan(int[] tiles) {
        int total = 0;
        for (int index = 0; index < tiles.length; index++) {
            int tile = tiles[index];
            if (tile != 0) {
                int goalRow = (tile - 1) / SIZE;
                int goalCol = (tile - 1) % SIZE;
                total += Math.abs(index / SIZE - goalRow) + Math.abs(index % SIZE - goalCol);
            }
        }
        return total;
    }

    /** Packs a flat board into one int (base 9, 9^9 fits easily) for use as a map key. */
    private static int encode(int[] flat) {
        int key = 0;
        for (int tile : flat) {
            key = key * 9 + tile;
        }
        return key;
    }

    private static int[] decode(int key) {
        int[] flat = new int[SIZE * SIZE];
        for (int i = flat.length - 1; i >= 0; i--) {
            flat[i] = key % 9;
            key /= 9;
        }
        return flat;
    }

    private record Node(int priority, int cost, int counter, int[] tiles) {
    }

    private record Came(int previousKey, int tile) {
    }

    /**
     * Finds a SHORTEST series of steps to the goal with A* search. Each step is the number of the tile that
     * slides into the empty space; the list is empty when the board is already solved, and null if the board
     * is unsolvable (half of all shuffles are: see {@link #isSolvable()}).
     *
     * <p>A* always expands the state with the smallest (steps so far + estimate of the steps left). The
     * estimate is the sum over tiles of their Manhattan distance to their goal square, which never
     * overestimates (each step moves one tile by one square), so the first time the goal is taken from the
     * queue the route is optimal. The hardest boards need 31 steps; the search stays quick because the
     * estimate prunes the 181440 reachable boards heavily.
     *
     * <p>Time Complexity: O(b^d) states in the worst case, far fewer in practice
     * <p>Space Complexity: O(states visited)
     */
    public List<Integer> solve() {
        if (!isSolvable()) {
            return null;
        }
        int counter = 0;
        int startKey = encode(tiles);
        int goalKey = encode(GOAL_FLAT);
        Map<Integer, Integer> bestCost = new HashMap<>();
        bestCost.put(startKey, 0);
        Map<Integer, Came> cameFrom = new HashMap<>();
        PriorityQueue<Node> queue = new PriorityQueue<>((a, b) -> {
            if (a.priority() != b.priority()) {
                return Integer.compare(a.priority(), b.priority());
            }
            if (a.cost() != b.cost()) {
                return Integer.compare(a.cost(), b.cost());
            }
            return Integer.compare(a.counter(), b.counter());
        });
        queue.add(new Node(manhattan(tiles), 0, counter, tiles));
        while (!queue.isEmpty()) {
            Node node = queue.poll();
            int key = encode(node.tiles());
            if (key == goalKey) {
                List<Integer> path = new ArrayList<>();
                Came came = cameFrom.get(key);
                while (came != null) {
                    path.add(came.tile());
                    key = came.previousKey();
                    came = cameFrom.get(key);
                }
                Collections.reverse(path);
                return path;
            }
            if (node.cost() > bestCost.get(key)) {
                continue;
            }
            for (Move move : fromFlat(node.tiles()).moves()) {
                int newCost = node.cost() + 1;
                int nextKey = encode(move.board().tiles);
                if (newCost < bestCost.getOrDefault(nextKey, Integer.MAX_VALUE)) {
                    bestCost.put(nextKey, newCost);
                    cameFrom.put(nextKey, new Came(key, move.tile()));
                    counter++;
                    queue.add(new Node(newCost + manhattan(move.board().tiles), newCost, counter, move.board().tiles));
                }
            }
        }
        return null;
    }

    /**
     * Independent oracle: a plain breadth-first search from the goal over every board that can be reached by
     * sliding. Returns {packed flat tiles: fewest steps} (keys are the base-9 packing used internally; see
     * {@link #keyOf(EightPuzzle)}). Moves are reversible, so this equals the distance TO the goal.
     */
    public static Map<Integer, Integer> allDistancesFromGoal() {
        Map<Integer, Integer> distance = new HashMap<>();
        distance.put(encode(GOAL_FLAT), 0);
        ArrayDeque<int[]> queue = new ArrayDeque<>();
        queue.add(GOAL_FLAT);
        while (!queue.isEmpty()) {
            int[] current = queue.poll();
            int currentDistance = distance.get(encode(current));
            for (Move move : fromFlat(current).moves()) {
                int key = encode(move.board().tiles);
                if (!distance.containsKey(key)) {
                    distance.put(key, currentDistance + 1);
                    queue.add(move.board().tiles);
                }
            }
        }
        return distance;
    }

    /** The key of a board in the map returned by {@link #allDistancesFromGoal()}. */
    public static int keyOf(EightPuzzle board) {
        return encode(board.tiles);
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
        EightPuzzle goal = new EightPuzzle(goal());
        check(1, goal.isGoal() && goal.solve().isEmpty() && Arrays.deepEquals(goal.rows(), goal()),
                "the goal board needs no steps and prints back in the input format");

        EightPuzzle board = new EightPuzzle(new Integer[][]{{1, 2, 3}, {4, 5, 6}, {7, null, 8}});
        check(2, List.of(8).equals(board.solve()), "one slide away: tile 8 moves right | Got: " + board.solve());

        board = new EightPuzzle(new Integer[][]{{1, 2, 3}, {4, 5, 6}, {8, 7, null}});
        check(3, !board.isSolvable() && board.solve() == null,
                "swapping two tiles of the goal gives an unsolvable board | Got: " + board.solve());

        board = new EightPuzzle(new Integer[][]{{1, 2, 3}, {4, null, 6}, {7, 5, 8}});
        List<Integer> steps = board.solve();
        check(4, steps != null && steps.size() == 2 && board.apply(steps).isGoal(), "a two-step board | Got: " + steps);

        List<String> errors = new ArrayList<>();
        Integer[][][] malformed = {
            {{1, 2, 3}, {4, 5, 6}, {7, 8, 9}},
            {{1, 2}, {3, null}},
            {{1, 2, 3}, {4, 5, 6}, {7, 8, 8}},
            {{1, 2, 3}, {4, 5, 6}, {7, null, null}},
        };
        for (Integer[][] bad : malformed) {
            try {
                new EightPuzzle(bad);
                errors.add(Arrays.deepToString(bad));
            } catch (IllegalArgumentException expected) {
                // rejected as required
            }
        }
        check(5, errors.isEmpty(), "malformed boards raise IllegalArgumentException | Accepted: " + errors);

        board = new EightPuzzle(new Integer[][]{{1, 2, 3}, {4, 5, 6}, {7, null, 8}});
        try {
            board.slide(1);
            check(6, false, "sliding a tile that is not next to the empty space | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException expected) {
            check(6, true, "sliding a tile that is not next to the empty space raises IllegalArgumentException");
        }

        Map<Integer, Integer> distance = allDistancesFromGoal();
        int maxDistance = Collections.max(distance.values());
        check(7, distance.size() == 181440 && maxDistance == 31,
                "oracle sanity: 181440 = 9!/2 reachable boards, the farthest 31 steps away | Got: " + distance.size()
                        + " boards, max " + maxDistance);

        Random rng = new Random(131);
        List<List<Integer>> bad = new ArrayList<>();
        for (int round = 0; round < 3000; round++) {
            List<Integer> shuffled = new ArrayList<>();
            for (int i = 0; i < 9; i++) {
                shuffled.add(i);
            }
            Collections.shuffle(shuffled, rng);
            int[] flat = new int[9];
            for (int i = 0; i < 9; i++) {
                flat[i] = shuffled.get(i);
            }
            EightPuzzle shuffledBoard = fromFlat(flat);
            if (shuffledBoard.isSolvable() != distance.containsKey(keyOf(shuffledBoard))) {
                bad.add(shuffled);
            }
        }
        check(8, bad.isEmpty(), "the inversion-parity rule agrees with true reachability on 3000 random shuffles | Bad: "
                + bad.subList(0, Math.min(2, bad.size())));

        List<String> badWalks = new ArrayList<>();
        java.util.TreeSet<Integer> lengths = new java.util.TreeSet<>();
        for (int round = 0; round < 40; round++) {
            EightPuzzle walker = goal;
            Integer previous = null;
            int walkLength = 5 + rng.nextInt(36);
            for (int step = 0; step < walkLength; step++) {
                List<Move> options = new ArrayList<>();
                for (Move move : walker.moves()) {
                    if (previous == null || move.tile() != previous) {
                        options.add(move);
                    }
                }
                Move chosen = options.get(rng.nextInt(options.size()));
                previous = chosen.tile();
                walker = chosen.board();
            }
            List<Integer> found = walker.solve();
            if (found == null) {
                badWalks.add(walker.toString());
                continue;
            }
            lengths.add(found.size());
            if (found.size() != distance.get(keyOf(walker)) || !walker.apply(found).isGoal()) {
                badWalks.add(walker.toString());
            }
        }
        check(9, badWalks.isEmpty() && lengths.size() > 5, "40 boards scrambled by random walks: A* finds a legal series of "
                + "exactly the shortest length (lengths seen: " + lengths + ") | Bad: " + badWalks);

        int hardestKey = -1;
        for (Map.Entry<Integer, Integer> entry : distance.entrySet()) {
            if (entry.getValue() == 31) {
                hardestKey = entry.getKey();
                break;
            }
        }
        EightPuzzle hardest = fromFlat(decode(hardestKey));
        List<Integer> hardSteps = hardest.solve();
        check(10, hardSteps != null && hardSteps.size() == 31 && hardest.apply(hardSteps).isGoal(),
                "a hardest-possible board is solved in its true minimum of 31 steps | Got: "
                        + (hardSteps == null ? null : hardSteps.size()));

        // Extra Java-side checks: value semantics and immutability (replaces Python's __eq__/__hash__/__repr__ checks).
        Integer[][] input = {{1, 2, 3}, {4, 5, 6}, {7, null, 8}};
        EightPuzzle a = new EightPuzzle(input);
        input[0][0] = 99;
        Integer[][] out = a.rows();
        out[0][0] = 77;
        EightPuzzle b = new EightPuzzle(new Integer[][]{{1, 2, 3}, {4, 5, 6}, {7, null, 8}});
        check(11, a.equals(b) && a.hashCode() == b.hashCode() && !a.equals(goal) && !a.equals("board")
                        && a.rows()[0][0] == 1 && a.slide(8).isGoal() && a.toString().contains("[7, null, 8]"),
                "boards have value equality and are immutable (the input and rows() arrays are copies)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
