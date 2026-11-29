/*
 * This problem was asked by Twitter.
 *
 * A teacher must divide a class of students into two teams to play dodgeball.
 * Unfortunately, not all the kids get along, and several refuse to be put on
 * the same team as that of their enemies.
 *
 * Given an adjacency list of students and their enemies, write an algorithm
 * that finds a satisfactory pair of teams, or returns False if none exists.
 *
 * For example, given the following enemy graph you should return the teams
 * {0, 1, 4, 5} and {2, 3}.
 *
 * students = {
 *     0: [3],
 *     1: [2],
 *     2: [1, 4],
 *     3: [0, 4, 5],
 *     4: [2, 3],
 *     5: [3]
 * }
 *
 * On the other hand, given the input below, you should return False.
 *
 * students = {
 *     0: [3],
 *     1: [2],
 *     2: [1, 3, 4],
 *     3: [0, 2, 4, 5],
 *     4: [2, 3],
 *     5: [3]
 * }
 *
 * (In Java the students are a Map from each student to the List of their enemies, and "False" is represented
 * by returning null from splitIntoTeams.)
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

public final class DodgeballTeams {

    private DodgeballTeams() {
    }

    /** The two teams of a valid split. */
    public record Teams<T>(Set<T> teamA, Set<T> teamB) {
        @Override
        public String toString() {
            return "(" + teamA + ", " + teamB + ")";
        }
    }

    /**
     * Two teams with no enemies inside a team exist exactly when the enemy graph is bipartite. Colour it with a
     * breadth-first search: put the first student of each connected group on team A, every enemy of a team-A
     * student on team B and vice versa; if some enemy turns out to be on the same team already, there is an odd
     * cycle and no valid split.
     *
     * <p>Enmity is treated as mutual even if only one side lists the other (a student who appears only inside
     * someone's list is included). Groups are started from the smallest student first, and the first student of
     * each group goes to team A, so the result is deterministic; for the prompt's first graph it is
     * ({0, 1, 4, 5}, {2, 3}). A student listed as their own enemy can never satisfy the condition: null. A
     * student with no enemies is placed on team A. An empty class gives two empty teams.
     *
     * <p>Returns the two teams (sorted sets), or null when no split exists.
     *
     * <p>Time Complexity: O(V + E)
     * <p>Space Complexity: O(V + E)
     */
    public static <T extends Comparable<T>> Teams<T> splitIntoTeams(Map<T, List<T>> students) {
        Map<T, Set<T>> enemies = new TreeMap<>();
        for (Map.Entry<T, List<T>> entry : students.entrySet()) {
            T student = entry.getKey();
            enemies.computeIfAbsent(student, k -> new TreeSet<>());
            for (T enemy : entry.getValue()) {
                enemies.computeIfAbsent(enemy, k -> new TreeSet<>());
                enemies.get(student).add(enemy);
                enemies.get(enemy).add(student);
            }
        }

        Map<T, Integer> team = new HashMap<>();
        for (T start : enemies.keySet()) {
            if (team.containsKey(start)) {
                continue;
            }
            team.put(start, 0);
            ArrayDeque<T> queue = new ArrayDeque<>();
            queue.add(start);
            while (!queue.isEmpty()) {
                T current = queue.poll();
                for (T enemy : enemies.get(current)) {
                    Integer side = team.get(enemy);
                    if (side == null) {
                        team.put(enemy, 1 - team.get(current));
                        queue.add(enemy);
                    } else if (side.equals(team.get(current))) {
                        return null;
                    }
                }
            }
        }
        Set<T> teamA = new TreeSet<>();
        Set<T> teamB = new TreeSet<>();
        for (Map.Entry<T, Integer> entry : team.entrySet()) {
            (entry.getValue() == 0 ? teamA : teamB).add(entry.getKey());
        }
        return new Teams<>(teamA, teamB);
    }

    private static <T extends Comparable<T>> TreeSet<T> everyone(Map<T, List<T>> students) {
        TreeSet<T> names = new TreeSet<>(students.keySet());
        for (List<T> listed : students.values()) {
            names.addAll(listed);
        }
        return names;
    }

    /** Independent oracle: try every assignment of students to two teams. */
    public static <T extends Comparable<T>> boolean teamsExistByBruteForce(Map<T, List<T>> students) {
        List<T> names = new ArrayList<>(everyone(students));
        Map<T, Integer> index = new HashMap<>();
        for (int i = 0; i < names.size(); i++) {
            index.put(names.get(i), i);
        }
        List<int[]> pairs = new ArrayList<>();
        for (Map.Entry<T, List<T>> entry : students.entrySet()) {
            for (T enemy : entry.getValue()) {
                pairs.add(new int[]{index.get(entry.getKey()), index.get(enemy)});
            }
        }
        for (long mask = 0; mask < (1L << names.size()); mask++) {
            boolean ok = true;
            for (int[] pair : pairs) {
                if (((mask >> pair[0]) & 1) == ((mask >> pair[1]) & 1)) {
                    ok = false;
                    break;
                }
            }
            if (ok) {
                return true;
            }
        }
        return false;
    }

    /** True if the teams partition every student and no enemy pair shares a team. */
    public static <T extends Comparable<T>> boolean isValidSplit(Map<T, List<T>> students, Teams<T> teams) {
        Set<T> teamA = teams.teamA();
        Set<T> teamB = teams.teamB();
        TreeSet<T> all = everyone(students);
        for (T s : teamA) {
            if (teamB.contains(s)) {
                return false;
            }
        }
        TreeSet<T> union = new TreeSet<>(teamA);
        union.addAll(teamB);
        if (!union.equals(all)) {
            return false;
        }
        for (Map.Entry<T, List<T>> entry : students.entrySet()) {
            for (T e : entry.getValue()) {
                T s = entry.getKey();
                if ((teamA.contains(s) && teamA.contains(e)) || (teamB.contains(s) && teamB.contains(e))) {
                    return false;
                }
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

    private static Map<Integer, List<Integer>> graph(int[][] adjacency) {
        Map<Integer, List<Integer>> g = new LinkedHashMap<>();
        for (int i = 0; i < adjacency.length; i++) {
            List<Integer> list = new ArrayList<>();
            for (int e : adjacency[i]) {
                list.add(e);
            }
            g.put(i, list);
        }
        return g;
    }

    public static void main(String[] args) {
        Map<Integer, List<Integer>> students = graph(new int[][]{{3}, {2}, {1, 4}, {0, 4, 5}, {2, 3}, {3}});
        Teams<Integer> result = splitIntoTeams(students);
        check(1, new Teams<>(Set.of(0, 1, 4, 5), Set.of(2, 3)).equals(result),
                "prompt example | Expected: ({0, 1, 4, 5}, {2, 3}), Got: " + result);

        Map<Integer, List<Integer>> impossible = graph(new int[][]{{3}, {2}, {1, 3, 4}, {0, 2, 4, 5}, {2, 3}, {3}});
        result = splitIntoTeams(impossible);
        check(2, result == null, "prompt example with the 2-3-4 triangle | Expected: False, Got: " + result);

        result = splitIntoTeams(new LinkedHashMap<Integer, List<Integer>>());
        check(3, new Teams<Integer>(Set.of(), Set.of()).equals(result), "empty class | Got: " + result);

        result = splitIntoTeams(graph(new int[][]{{}, {}, {}}));
        check(4, new Teams<>(Set.of(0, 1, 2), Set.<Integer>of()).equals(result),
                "nobody has enemies: all on team A | Got: " + result);

        Map<Integer, List<Integer>> oneWay = new LinkedHashMap<>();
        oneWay.put(0, List.of(1));
        result = splitIntoTeams(oneWay);
        check(5, new Teams<>(Set.of(0), Set.of(1)).equals(result),
                "an enemy listed one way only still separates them | Got: " + result);

        Map<Integer, List<Integer>> self = new LinkedHashMap<>();
        self.put(0, List.of(0));
        result = splitIntoTeams(self);
        check(6, result == null, "a student who is their own enemy cannot be placed | Got: " + result);

        result = splitIntoTeams(graph(new int[][]{{1}, {2}, {3}, {0}}));
        check(7, new Teams<>(Set.of(0, 2), Set.of(1, 3)).equals(result), "an even cycle splits | Got: " + result);

        result = splitIntoTeams(graph(new int[][]{{1}, {2}, {0}}));
        check(8, result == null, "an odd cycle cannot | Got: " + result);

        Map<String, List<String>> named = new LinkedHashMap<>();
        named.put("ann", List.of("bob"));
        named.put("cy", List.of("dee"));
        named.put("dee", List.of("eve"));
        Teams<String> namedResult = splitIntoTeams(named);
        check(9, new Teams<>(Set.of("ann", "cy", "eve"), Set.of("bob", "dee")).equals(namedResult),
                "two separate groups, string names | Got: " + namedResult);

        Random rng = new Random(112);
        List<Map<Integer, List<Integer>>> bad = new ArrayList<>();
        int possible = 0;
        int impossibleCount = 0;
        for (int round = 0; round < 1000; round++) {
            int n = rng.nextInt(9);
            Map<Integer, List<Integer>> data = new LinkedHashMap<>();
            for (int i = 0; i < n; i++) {
                List<Integer> listed = new ArrayList<>();
                int count = rng.nextInt(3);
                for (int k = 0; k < count; k++) {
                    listed.add(rng.nextInt(n));
                }
                data.put(i, listed);
            }
            Teams<Integer> split = splitIntoTeams(data);
            boolean exists = teamsExistByBruteForce(data);
            if (exists) {
                possible++;
            } else {
                impossibleCount++;
            }
            if ((split != null) != exists || (split != null && !isValidSplit(data, split))) {
                bad.add(data);
            }
        }
        boolean ok = bad.isEmpty() && possible > 100 && impossibleCount > 100;
        check(10, ok, "1000 seeded random classes: a split is found exactly when one exists, and it is valid (" + possible
                + " possible, " + impossibleCount + " not) | Bad: " + (bad.isEmpty() ? "[]" : bad.get(0)));

        if (failures > 0) {
            System.exit(1);
        }
    }
}
