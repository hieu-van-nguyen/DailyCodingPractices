/*
 * This problem was asked by Citrix.
 *
 * You are given a circular lock with three wheels, each of which display the
 * numbers 0 through 9 in order. Each of these wheels rotate clockwise and
 * counterclockwise.
 *
 * In addition, the lock has a certain number of "dead ends", meaning that if
 * you turn the wheels to one of these combinations, the lock becomes stuck in
 * that state and cannot be opened.
 *
 * Let us consider a "move" to be a rotation of a single wheel by one digit,
 * in either direction. Given a lock initially set to 000, a target
 * combination, and a list of dead ends, write a function that returns the
 * minimum number of moves required to reach the target state, or None if this
 * is impossible.
 *
 * (In Java, "None" is represented by returning null from minMoves.)
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;
import java.util.Set;

public final class CombinationLock {

    private CombinationLock() {
    }

    private static void checkCode(String code) {
        boolean ok = code != null && code.length() == 3;
        for (int i = 0; ok && i < 3; i++) {
            ok = code.charAt(i) >= '0' && code.charAt(i) <= '9';
        }
        if (!ok) {
            throw new IllegalArgumentException("a combination is three digits like '027', got " + code);
        }
    }

    /**
     * The six combinations one move away: each wheel up or down by one, wrapping 9 <-> 0.
     *
     * <p>Time Complexity: O(1)
     * <p>Space Complexity: O(1)
     */
    public static List<String> neighbours(String code) {
        List<String> result = new ArrayList<>(6);
        for (int wheel = 0; wheel < 3; wheel++) {
            int digit = code.charAt(wheel) - '0';
            for (int step : new int[]{1, -1}) {
                result.add(code.substring(0, wheel) + (char) ('0' + (digit + step + 10) % 10) + code.substring(wheel + 1));
            }
        }
        return result;
    }

    /**
     * Breadth-first search over the 1000 possible combinations: each combination is a node, the six one-wheel
     * turns are its edges, dead ends are removed from the graph, and the first time the target is reached is
     * the shortest route (every move costs 1).
     *
     * <p>Combinations are strings of three digits, such as "019" (anything else, including null, throws
     * {@link IllegalArgumentException}). If the starting combination 000 is itself a dead end the lock is stuck
     * immediately, and if the target is a dead end it can never be reached: both give null. A target of "000"
     * (that is not a dead end) takes 0 moves. Returns null whenever dead ends wall the target off.
     *
     * <p>Time Complexity: O(1000 * 6), bounded by the size of the lock
     * <p>Space Complexity: O(1000)
     */
    public static Integer minMoves(String target, Collection<String> deadEnds) {
        checkCode(target);
        if (deadEnds == null) {
            throw new IllegalArgumentException("deadEnds must not be null");
        }
        Set<String> dead = new HashSet<>(deadEnds);
        for (String code : dead) {
            checkCode(code);
        }
        String start = "000";
        if (dead.contains(start) || dead.contains(target)) {
            return null;
        }

        Map<String, Integer> distance = new HashMap<>();
        distance.put(start, 0);
        ArrayDeque<String> queue = new ArrayDeque<>();
        queue.add(start);
        while (!queue.isEmpty()) {
            String current = queue.poll();
            if (current.equals(target)) {
                return distance.get(current);
            }
            for (String next : neighbours(current)) {
                if (!dead.contains(next) && !distance.containsKey(next)) {
                    distance.put(next, distance.get(current) + 1);
                    queue.add(next);
                }
            }
        }
        return null;
    }

    public static Integer minMoves(String target) {
        return minMoves(target, Collections.emptyList());
    }

    /**
     * Independent oracle: no queue. Start with every distance unknown except 000 = 0 and keep improving
     * distances along allowed edges until nothing changes (Bellman-Ford style).
     */
    public static Integer minMovesByRelaxation(String target, Collection<String> deadEnds) {
        Set<String> dead = new HashSet<>(deadEnds);
        if (dead.contains("000") || dead.contains(target)) {
            return null;
        }
        int infinity = Integer.MAX_VALUE;
        Map<String, Integer> distance = new LinkedHashMap<>();
        for (int i = 0; i < 1000; i++) {
            String code = String.format("%03d", i);
            if (!dead.contains(code)) {
                distance.put(code, infinity);
            }
        }
        distance.put("000", 0);
        boolean changed = true;
        while (changed) {
            changed = false;
            for (Map.Entry<String, Integer> entry : distance.entrySet()) {
                int here = entry.getValue();
                if (here == infinity) {
                    continue;
                }
                for (String next : neighbours(entry.getKey())) {
                    Integer known = distance.get(next);
                    if (known != null && here + 1 < known) {
                        distance.put(next, here + 1);
                        changed = true;
                    }
                }
            }
        }
        int result = distance.get(target);
        return result == infinity ? null : result;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private record Case(String target, List<String> dead, Integer expected) {
    }

    public static void main(String[] args) {
        List<Case> cases = List.of(
                new Case("000", List.of(), 0),
                new Case("001", List.of(), 1),
                new Case("009", List.of(), 1),                  // the wheels wrap around: 0 -> 9 is one move
                new Case("202", List.of(), 4),
                new Case("555", List.of(), 15),
                new Case("019", List.of(), 2),                  // 0 + 1 + 1: the 9 is one turn back from 0
                new Case("002", List.of("001"), 4),             // 000 -> 010 -> 011 -> 012 -> 002 goes around the dead end
                new Case("001", List.of("001"), null),          // the target itself is a dead end
                new Case("123", List.of("000"), null),          // stuck from the start
                new Case("001", List.of("010", "100", "900", "090", "009", "001"), null));
        int number = 0;
        for (Case c : cases) {
            number++;
            Integer result = minMoves(c.target(), c.dead());
            Integer oracle = minMovesByRelaxation(c.target(), c.dead());
            check(number, Objects.equals(result, c.expected()) && Objects.equals(c.expected(), oracle),
                    "target=" + c.target() + ", dead ends=" + c.dead() + " | Expected: " + c.expected() + ", Got: "
                            + result + ", relaxation: " + oracle);
        }

        number++;
        List<String> walled = neighbours("555");
        check(number, minMoves("555", walled) == null,
                "all six neighbours of the target are dead: it is walled off | Expected: None");

        number++;
        List<String> bad = new ArrayList<>();
        for (int i = 0; i < 1000; i++) {
            String t = String.format("%03d", i);
            int expectedMoves = 0;
            for (int k = 0; k < 3; k++) {
                int d = t.charAt(k) - '0';
                expectedMoves += Math.min(d, 10 - d);
            }
            Integer got = minMoves(t);
            if (got == null || got != expectedMoves) {
                bad.add(t);
            }
        }
        check(number, bad.isEmpty(), "without dead ends every target takes the sum of the wheel distances (each at most 5)"
                + " | Bad: " + bad.subList(0, Math.min(3, bad.size())));

        number++;
        List<String> accepted = new ArrayList<>();
        Object[][] malformed = {
            {"12", List.of()}, {"abc", List.of()}, {"1234", List.of()}, {"001", List.of("12")},
            {null, List.of()}, {"001", Arrays.asList((String) null)}, {"00\u0663", List.of()},
        };
        for (Object[] args2 : malformed) {
            try {
                @SuppressWarnings("unchecked")
                List<String> dead = (List<String>) args2[1];
                minMoves((String) args2[0], dead);
                accepted.add(String.valueOf(args2[0]));
            } catch (IllegalArgumentException expected) {
                // rejected as required
            }
        }
        check(number, accepted.isEmpty(), "malformed combinations (wrong length, non-digits, null, non-ASCII digit)"
                + " raise IllegalArgumentException | Accepted: " + accepted);

        number++;
        Random rng = new Random(126);
        List<String> badRandom = new ArrayList<>();
        int unreachable = 0;
        int reachable = 0;
        for (int round = 0; round < 40; round++) {
            List<String> dead = new ArrayList<>();
            int count = rng.nextInt(301);
            for (int i = 0; i < count; i++) {
                dead.add(String.format("%03d", rng.nextInt(1000)));
            }
            String target = String.format("%03d", rng.nextInt(1000));
            Integer result = minMoves(target, dead);
            if (result == null) {
                unreachable++;
            } else {
                reachable++;
            }
            if (!Objects.equals(result, minMovesByRelaxation(target, dead))) {
                badRandom.add(target);
            }
        }
        boolean ok = badRandom.isEmpty() && reachable > 5 && unreachable > 2;
        check(number, ok, "40 seeded random locks with up to 300 dead ends match the relaxation oracle (" + reachable
                + " reachable, " + unreachable + " impossible) | Bad: " + badRandom);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
