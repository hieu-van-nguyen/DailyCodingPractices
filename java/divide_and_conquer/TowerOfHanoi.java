/*
 * The Tower of Hanoi is a puzzle game with three rods and n disks, each a
 * different size.
 *
 * All the disks start off on the first rod in a stack. They are ordered by
 * size, with the largest disk on the bottom and the smallest one at the
 * top.
 *
 * The goal of this puzzle is to move all the disks from the first rod to
 * the last rod while following these rules:
 *
 * - You can only move one disk at a time.
 * - A move consists of taking the uppermost disk from one of the stacks
 *   and placing it on top of another stack.
 * - You cannot place a larger disk on top of a smaller disk.
 *
 * Write a function that prints out all the steps necessary to complete the
 * Tower of Hanoi. You should assume that the rods are numbered, with the
 * first rod being 1, the second (auxiliary) rod being 2, and the last
 * (goal) rod being 3.
 *
 * For example, with n = 3, we can do this in 7 moves:
 *
 * Move 1 to 3
 * Move 1 to 2
 * Move 3 to 2
 * Move 1 to 3
 * Move 2 to 1
 * Move 2 to 3
 * Move 1 to 3
 */

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;

public final class TowerOfHanoi {

    private TowerOfHanoi() {
    }

    /** Moves n disks from rod 1 to rod 3 using rod 2 as the auxiliary rod; each move is {fromRod, toRod}. */
    public static List<int[]> hanoiMoves(int n) {
        return hanoiMoves(n, 1, 2, 3);
    }

    /**
     * Divide and conquer: to move n disks from source to target, first move the top n - 1 disks out of the way
     * onto the auxiliary rod, move the largest disk straight to the target, then move the n - 1 disks from the
     * auxiliary rod onto the target. Each level makes two recursive calls, so the total is 2^n - 1 moves, which
     * is the proven minimum.
     *
     * <p>Returns the moves as {fromRod, toRod} pairs. Throws {@link IllegalArgumentException} if n is negative.
     * The move list holds 2^n - 1 entries, so n is limited by memory (n up to about 25 is comfortable).
     *
     * <p>Time Complexity: O(2^n)
     * <p>Space Complexity: O(n) recursion depth (plus the output)
     */
    public static List<int[]> hanoiMoves(int n, int source, int auxiliary, int target) {
        if (n < 0) {
            throw new IllegalArgumentException("n must be non-negative");
        }
        List<int[]> moves = new ArrayList<>();
        collect(n, source, auxiliary, target, moves);
        return moves;
    }

    private static void collect(int n, int source, int auxiliary, int target, List<int[]> moves) {
        if (n == 0) {
            return;
        }
        collect(n - 1, source, target, auxiliary, moves);
        moves.add(new int[]{source, target});
        collect(n - 1, auxiliary, source, target, moves);
    }

    /** Prints one line "Move X to Y" per step to standard output. */
    public static void printHanoi(int n) {
        for (int[] move : hanoiMoves(n)) {
            System.out.println("Move " + move[0] + " to " + move[1]);
        }
    }

    /**
     * Independent check: replay the moves on real stacks (rods 1..3, disks 1..n with the largest at the bottom)
     * and verify every rule, ending with all disks on rod 3.
     */
    public static boolean isValidSolution(int n, List<int[]> moves) {
        @SuppressWarnings({"unchecked", "rawtypes"})
        Deque<Integer>[] rods = new Deque[4];
        for (int r = 1; r <= 3; r++) {
            rods[r] = new ArrayDeque<>();
        }
        for (int disk = n; disk >= 1; disk--) {
            rods[1].push(disk);
        }
        for (int[] move : moves) {
            Deque<Integer> from = rods[move[0]];
            Deque<Integer> to = rods[move[1]];
            if (from.isEmpty()) {
                return false;
            }
            int disk = from.peek();
            if (!to.isEmpty() && to.peek() < disk) {
                return false;
            }
            to.push(from.pop());
        }
        if (!rods[1].isEmpty() || !rods[2].isEmpty() || rods[3].size() != n) {
            return false;
        }
        int expectedTop = 1;
        for (int disk : rods[3]) {          // iteration goes from the top of the stack downwards
            if (disk != expectedTop++) {
                return false;
            }
        }
        return true;
    }

    private static String show(List<int[]> moves) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < moves.size(); i++) {
            sb.append(i > 0 ? ", " : "").append('(').append(moves.get(i)[0]).append(", ").append(moves.get(i)[1]).append(')');
        }
        return sb.append(']').toString();
    }

    private static boolean sameMoves(List<int[]> actual, int[][] expected) {
        if (actual.size() != expected.length) {
            return false;
        }
        for (int i = 0; i < expected.length; i++) {
            if (actual.get(i)[0] != expected[i][0] || actual.get(i)[1] != expected[i][1]) {
                return false;
            }
        }
        return true;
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
        int[][] expected3 = {{1, 3}, {1, 2}, {3, 2}, {1, 3}, {2, 1}, {2, 3}, {1, 3}};
        List<int[]> result = hanoiMoves(3);
        check(1, sameMoves(result, expected3), "n=3 matches the prompt | Got: " + show(result));

        result = hanoiMoves(1);
        check(2, sameMoves(result, new int[][]{{1, 3}}), "n=1 | Expected: [(1, 3)], Got: " + show(result));

        result = hanoiMoves(0);
        check(3, result.isEmpty(), "n=0 | Expected: [], Got: " + show(result));

        int count = hanoiMoves(10).size();
        check(4, count == 1023, "n=10 needs 2^10 - 1 moves | Expected: 1023, Got: " + count);

        PrintStream original = System.out;
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        System.setOut(new PrintStream(buffer, true));
        try {
            printHanoi(3);
        } finally {
            System.setOut(original);
        }
        String printed = buffer.toString().replace("\r\n", "\n");
        String expectedText = "Move 1 to 3\nMove 1 to 2\nMove 3 to 2\nMove 1 to 3\nMove 2 to 1\nMove 2 to 3\nMove 1 to 3\n";
        check(5, printed.equals(expectedText), "printed output matches the prompt | Got: " + printed.replace("\n", "\\n"));

        boolean valid = isValidSolution(5, hanoiMoves(5));
        check(6, valid, "n=5 replayed on real stacks follows every rule and ends on rod 3");

        boolean countsOk = true;
        for (int i = 1; i < 9; i++) {
            countsOk &= hanoiMoves(i).size() == (1 << i) - 1;
        }
        check(7, countsOk, "move count is 2^n - 1 for n = 1..8");

        boolean threw = false;
        try {
            hanoiMoves(-1);
        } catch (IllegalArgumentException e) {
            threw = true;
        }
        check(8, threw, "n=-1 raises IllegalArgumentException");

        // Java-only: the rods can be renamed; the replay oracle also rejects a corrupted solution.
        List<int[]> renamed = hanoiMoves(2, 3, 2, 1);
        boolean renamedOk = sameMoves(renamed, new int[][]{{3, 2}, {3, 1}, {2, 1}});
        List<int[]> broken = hanoiMoves(3);
        int[] first = broken.get(0);
        broken.set(0, new int[]{first[1], first[0]});     // moves from the empty rod 3
        check(9, renamedOk && !isValidSolution(3, broken) && !isValidSolution(3, hanoiMoves(2)),
                "custom rod numbering works and the replay check rejects corrupted or incomplete solutions");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
