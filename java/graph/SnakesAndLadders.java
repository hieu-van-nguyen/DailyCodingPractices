/*
 * This problem was asked by Flipkart.
 *
 * Snakes and Ladders is a game played on a 10 x 10 board, the goal of which
 * is get from square 1 to square 100. On each turn players will roll a
 * six-sided die and move forward a number of spaces equal to the result. If
 * they land on a square that represents a snake or ladder, they will be
 * transported ahead or behind, respectively, to a new square.
 *
 * Find the smallest number of turns it takes to play snakes and ladders.
 *
 * For convenience, here are the squares representing snakes and ladders,
 * and their outcomes:
 *
 * snakes = {16: 6, 48: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78}
 * ladders = {1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100}
 *
 * Notes on the prompt: "ahead or behind, respectively" is the wrong way
 * round for its own tables (ladders go ahead, snakes go behind); the two
 * tables are simply merged here. Two rules are not stated and are options:
 *   - ladderAtStart: a player begins ON square 1, which has a ladder.
 *     By default that ladder does not apply (a ladder is taken by landing on
 *     its square after a roll), giving 7 turns. With ladderAtStart=true
 *     the player is lifted to 38 before the first roll, giving 6.
 *   - exactFinish: with true (default) a roll that would pass square 100 is
 *     not allowed; with false it simply finishes the game. On this board
 *     both rules give the same answer.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

public final class SnakesAndLadders {

    private SnakesAndLadders() {
    }

    public static final Map<Integer, Integer> SNAKES = Map.ofEntries(
            Map.entry(16, 6), Map.entry(48, 26), Map.entry(49, 11), Map.entry(56, 53), Map.entry(62, 19),
            Map.entry(64, 60), Map.entry(87, 24), Map.entry(93, 73), Map.entry(95, 75), Map.entry(98, 78));
    public static final Map<Integer, Integer> LADDERS = Map.ofEntries(
            Map.entry(1, 38), Map.entry(4, 14), Map.entry(9, 31), Map.entry(21, 42), Map.entry(28, 84),
            Map.entry(36, 44), Map.entry(51, 67), Map.entry(71, 91), Map.entry(80, 100));

    /**
     * The minimum number of turns and one list of die values that achieves it. Both are null when the end is
     * unreachable.
     */
    public record Result(Integer turns, List<Integer> rolls) {
    }

    /** Prompt board, ladder not applied at the start, exact finish. */
    public static Result minTurns() {
        return minTurns(SNAKES, LADDERS, 100, false, true);
    }

    public static Result minTurns(boolean ladderAtStart, boolean exactFinish) {
        return minTurns(SNAKES, LADDERS, 100, ladderAtStart, exactFinish);
    }

    private static Map<Integer, Integer> merge(Map<Integer, Integer> snakes, Map<Integer, Integer> ladders) {
        Map<Integer, Integer> jumps = new HashMap<>(snakes);
        jumps.putAll(ladders);   // like Python's {**snakes, **ladders}: a ladder wins on a clash
        return jumps;
    }

    /**
     * Breadth-first search over squares: every roll of 1..6 from a square is one edge, so the first time the
     * final square is reached is by the fewest turns. A square hit by a roll is replaced by its snake or ladder
     * destination (jumps are not chained: a destination is final, which cannot matter here because no
     * destination is itself a jump).
     *
     * <p>Returns the minimum number of turns and one list of die values that achieves it, or a Result of
     * (null, null) if the end is unreachable (for example, a snake guarding every approach).
     *
     * <p>Time Complexity: O(size * 6)
     * <p>Space Complexity: O(size)
     */
    public static Result minTurns(Map<Integer, Integer> snakes, Map<Integer, Integer> ladders, int size,
                                  boolean ladderAtStart, boolean exactFinish) {
        Map<Integer, Integer> jumps = merge(snakes, ladders);
        int start = ladderAtStart ? jumps.getOrDefault(1, 1) : 1;

        // came_from: square -> {previous square, roll}; the start maps to null.
        Map<Integer, int[]> cameFrom = new HashMap<>();
        cameFrom.put(start, null);
        Deque<Integer> queue = new ArrayDeque<>();
        queue.add(start);
        while (!queue.isEmpty()) {
            int square = queue.poll();
            if (square == size) {
                List<Integer> rolls = new ArrayList<>();
                int current = square;
                while (cameFrom.get(current) != null) {
                    int[] step = cameFrom.get(current);
                    current = step[0];
                    rolls.add(step[1]);
                }
                Collections.reverse(rolls);
                return new Result(rolls.size(), rolls);
            }
            for (int roll = 1; roll <= 6; roll++) {
                int target = square + roll;
                if (target > size) {
                    if (exactFinish) {
                        continue;
                    }
                    target = size;
                }
                target = jumps.getOrDefault(target, target);
                if (!cameFrom.containsKey(target)) {
                    cameFrom.put(target, new int[]{square, roll});
                    queue.add(target);
                }
            }
        }
        return new Result(null, null);
    }

    /** Independent check: play a list of rolls from the start and return the square reached. */
    public static int replay(List<Integer> rolls) {
        return replay(rolls, SNAKES, LADDERS, 100, false, true);
    }

    public static int replay(List<Integer> rolls, Map<Integer, Integer> snakes, Map<Integer, Integer> ladders,
                             int size, boolean ladderAtStart, boolean exactFinish) {
        Map<Integer, Integer> jumps = merge(snakes, ladders);
        int square = ladderAtStart ? jumps.getOrDefault(1, 1) : 1;
        for (int roll : rolls) {
            int target = square + roll;
            if (target > size) {
                if (exactFinish) {
                    throw new IllegalArgumentException("overshoot");
                }
                target = size;
            }
            square = jumps.getOrDefault(target, target);
        }
        return square;
    }

    /**
     * Independent oracle: Bellman-Ford style. Keep a best-known turn count for every square and repeatedly
     * relax all moves until nothing improves. Returns null if the end is never reached.
     */
    public static Integer minTurnsByRelaxation(Map<Integer, Integer> snakes, Map<Integer, Integer> ladders, int size,
                                               boolean ladderAtStart, boolean exactFinish) {
        Map<Integer, Integer> jumps = merge(snakes, ladders);
        int start = ladderAtStart ? jumps.getOrDefault(1, 1) : 1;
        Map<Integer, Integer> best = new HashMap<>();
        best.put(start, 0);
        boolean changed = true;
        while (changed) {
            changed = false;
            List<Map.Entry<Integer, Integer>> snapshot = new ArrayList<>(best.entrySet());
            for (Map.Entry<Integer, Integer> entry : snapshot) {
                int square = entry.getKey();
                int turns = entry.getValue();
                for (int roll = 1; roll <= 6; roll++) {
                    int target = square + roll;
                    if (target > size) {
                        if (exactFinish) {
                            continue;
                        }
                        target = size;
                    }
                    target = jumps.getOrDefault(target, target);
                    if (best.getOrDefault(target, Integer.MAX_VALUE) > turns + 1) {
                        best.put(target, turns + 1);
                        changed = true;
                    }
                }
            }
        }
        return best.get(size);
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
        Map<Integer, Integer> none = Map.of();

        Result base = minTurns();
        check(1, base.turns() != null && base.turns() == 7,
                "prompt board, player starts on square 1 without taking its ladder | Expected: 7, Got: " + base.turns());

        check(2, base.turns() != null && base.turns() == base.rolls().size() && replay(base.rolls()) == 100,
                "the returned rolls, replayed by independent code, finish on square 100 | Rolls: " + base.rolls());

        Result lifted = minTurns(true, true);
        check(3, lifted.turns() != null && lifted.turns() == 6
                        && replay(lifted.rolls(), SNAKES, LADDERS, 100, true, true) == 100,
                "with the ladder on square 1 applied at the start | Expected: 6, Got: " + lifted.turns());

        Result free = minTurns(false, false);
        check(4, free.turns() != null && free.turns() == 7,
                "letting an overshoot finish the game does not change the answer | Got: " + free.turns());

        List<Integer> oracle = new ArrayList<>();
        List<Integer> solver = new ArrayList<>();
        for (boolean ladderAtStart : new boolean[]{false, true}) {
            for (boolean exact : new boolean[]{true, false}) {
                oracle.add(minTurnsByRelaxation(SNAKES, LADDERS, 100, ladderAtStart, exact));
                solver.add(minTurns(ladderAtStart, exact).turns());
            }
        }
        check(5, oracle.equals(solver) && solver.equals(List.of(7, 7, 6, 6)),
                "BFS equals the relaxation oracle under all four rule combinations | Got: " + solver + " vs " + oracle);

        Result empty = minTurns(none, none, 100, false, true);
        check(6, empty.turns() != null && empty.turns() == 17 && replay(empty.rolls(), none, none, 100, false, true) == 100,
                "empty board from square 1: ceil(99 / 6) = 17 turns | Got: " + empty.turns());

        // Every approach to square 10 is a snake back to 1: unreachable.
        Map<Integer, Integer> blocked = new HashMap<>();
        for (int s = 5; s <= 10; s++) {
            blocked.put(s, 1);
        }
        Result wall = minTurns(blocked, none, 10, false, true);
        check(7, wall.turns() == null && wall.rolls() == null,
                "a wall of snakes makes the end unreachable | Got: " + wall.turns());

        Result tiny = minTurns(none, Map.of(2, 10), 10, false, true);
        check(8, tiny.turns() != null && tiny.turns() == 1 && tiny.rolls().equals(List.of(1)),
                "a ladder shortens a tiny board: roll 1 lands on square 2, which lifts to the end | Got: " + tiny.turns()
                        + ", " + tiny.rolls());

        Random rng = new Random(48);
        int bad = 0;
        for (int round = 0; round < 200; round++) {
            int size = 7 + rng.nextInt(24);
            Map<Integer, Integer> jumps = new HashMap<>();
            int count = rng.nextInt(7);
            for (int k = 0; k < count; k++) {
                int a = 2 + rng.nextInt(size - 2);
                int b = 2 + rng.nextInt(size - 3);
                if (b >= a) {
                    b++;   // two distinct squares from 2..size-1, like Python's rng.sample
                }
                jumps.put(a, b);
            }
            boolean startLift = rng.nextBoolean();
            boolean exact = rng.nextBoolean();
            Result r = minTurns(jumps, none, size, startLift, exact);
            Integer expected = minTurnsByRelaxation(jumps, none, size, startLift, exact);
            boolean valid = r.turns() == null || replay(r.rolls(), jumps, none, size, startLift, exact) == size;
            if (!java.util.Objects.equals(r.turns(), expected) || !valid) {
                bad++;
            }
        }
        check(9, bad == 0, "200 seeded random boards: same minimum as the relaxation oracle and a valid roll list | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
