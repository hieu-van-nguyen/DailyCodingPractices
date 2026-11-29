/*
 * This problem was asked by Twitter.
 *
 * A classroom consists of N students, whose friendships can be represented in
 * an adjacency list. For example, the following descibes a situation where 0
 * is friends with 1 and 2, 3 is friends with 6, and so on.
 *
 * {0: [1, 2],
 *  1: [0, 5],
 *  2: [0],
 *  3: [6],
 *  4: [],
 *  5: [1],
 *  6: [3]}
 *
 * Each student can be placed in a friend group, which can be defined as the
 * transitive closure of that student's friendship relations. In other words,
 * this is the smallest set such that no student in the group has any friends
 * outside this group. For the example above, the friend groups would be {0,
 * 1, 2, 5}, {3, 6}, {4}.
 *
 * Given a friendship list such as the one above, determine the number of
 * friend groups in the class.
 *
 * (In Java the adjacency list is a Map from student to a collection of friends.)
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

public final class FriendGroups {

    private FriendGroups() {
    }

    /**
     * The groups are the connected components of the friendship graph, found with an iterative depth-first search
     * from each student not yet placed. Friendship is treated as mutual even if only one side lists it (a student who
     * appears only inside someone else's list is still a student and is included).
     *
     * <p>Returns a list of sets, ordered by their smallest member.
     *
     * <p>Time Complexity: O(V + E)
     * <p>Space Complexity: O(V + E)
     */
    public static <T extends Comparable<? super T>> List<Set<T>> friendGroups(
            Map<T, ? extends Collection<T>> friendships) {
        Map<T, Set<T>> neighbours = new TreeMap<>();
        for (Map.Entry<T, ? extends Collection<T>> entry : friendships.entrySet()) {
            T student = entry.getKey();
            neighbours.computeIfAbsent(student, k -> new HashSet<>());
            for (T friend : entry.getValue()) {
                neighbours.computeIfAbsent(friend, k -> new HashSet<>());
                neighbours.get(student).add(friend);
                neighbours.get(friend).add(student);
            }
        }

        List<Set<T>> groups = new ArrayList<>();
        Set<T> placed = new HashSet<>();
        for (T start : neighbours.keySet()) {            // TreeMap: sorted order
            if (placed.contains(start)) {
                continue;
            }
            Set<T> group = new TreeSet<>();
            group.add(start);
            ArrayDeque<T> stack = new ArrayDeque<>();
            stack.push(start);
            placed.add(start);
            while (!stack.isEmpty()) {
                for (T friend : neighbours.get(stack.pop())) {
                    if (placed.add(friend)) {
                        group.add(friend);
                        stack.push(friend);
                    }
                }
            }
            groups.add(group);
        }
        return groups;
    }

    /** The number the prompt asks for. */
    public static <T extends Comparable<? super T>> int countFriendGroups(Map<T, ? extends Collection<T>> friendships) {
        return friendGroups(friendships).size();
    }

    /** Independent oracle: Warshall's transitive closure on a boolean matrix; a group is a set of mutually reachable students. */
    public static <T extends Comparable<? super T>> List<Set<T>> friendGroupsByClosure(
            Map<T, ? extends Collection<T>> friendships) {
        TreeSet<T> studentSet = new TreeSet<>(friendships.keySet());
        for (Collection<T> friends : friendships.values()) {
            studentSet.addAll(friends);
        }
        List<T> students = new ArrayList<>(studentSet);
        Map<T, Integer> index = new HashMap<>();
        for (int i = 0; i < students.size(); i++) {
            index.put(students.get(i), i);
        }
        int n = students.size();
        boolean[][] reach = new boolean[n][n];
        for (int i = 0; i < n; i++) {
            reach[i][i] = true;
        }
        for (Map.Entry<T, ? extends Collection<T>> entry : friendships.entrySet()) {
            for (T f : entry.getValue()) {
                int s = index.get(entry.getKey());
                int t = index.get(f);
                reach[s][t] = true;
                reach[t][s] = true;
            }
        }
        for (int k = 0; k < n; k++) {
            for (int i = 0; i < n; i++) {
                if (reach[i][k]) {
                    for (int j = 0; j < n; j++) {
                        if (reach[k][j]) {
                            reach[i][j] = true;
                        }
                    }
                }
            }
        }
        Set<Set<T>> distinct = new HashSet<>();
        for (int i = 0; i < n; i++) {
            Set<T> group = new TreeSet<>();
            for (int j = 0; j < n; j++) {
                if (reach[i][j]) {
                    group.add(students.get(j));
                }
            }
            distinct.add(group);
        }
        List<Set<T>> groups = new ArrayList<>(distinct);
        groups.sort(Comparator.comparing(g -> ((TreeSet<T>) g).first()));
        return groups;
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
        Map<Integer, List<Integer>> classroom = new LinkedHashMap<>();
        classroom.put(0, List.of(1, 2));
        classroom.put(1, List.of(0, 5));
        classroom.put(2, List.of(0));
        classroom.put(3, List.of(6));
        classroom.put(4, List.of());
        classroom.put(5, List.of(1));
        classroom.put(6, List.of(3));
        List<Set<Integer>> result = friendGroups(classroom);
        check(1, result.equals(List.of(Set.of(0, 1, 2, 5), Set.of(3, 6), Set.of(4))),
                "prompt example | Expected: [{0, 1, 2, 5}, {3, 6}, {4}], Got: " + result);
        check(2, countFriendGroups(classroom) == 3, "the prompt example has 3 groups");

        Map<Integer, List<Integer>> empty = new HashMap<>();
        check(3, friendGroups(empty).isEmpty() && countFriendGroups(empty) == 0, "empty class");

        Map<Integer, List<Integer>> alone = new LinkedHashMap<>();
        alone.put(0, List.of());
        alone.put(1, List.of());
        alone.put(2, List.of());
        check(4, countFriendGroups(alone) == 3, "nobody has friends: every student is alone");

        Map<Integer, List<Integer>> smallChain = new LinkedHashMap<>();
        smallChain.put(0, List.of(1));
        smallChain.put(1, List.of(2));
        smallChain.put(2, List.of(3));
        smallChain.put(3, List.of(4));
        smallChain.put(4, List.of());
        check(5, countFriendGroups(smallChain) == 1, "a chain, each friendship listed one way only");

        Map<Integer, List<Integer>> onlyFriend = new HashMap<>();
        onlyFriend.put(0, List.of(9));
        result = friendGroups(onlyFriend);
        check(6, result.equals(List.of(Set.of(0, 9))),
                "a student who appears only as someone's friend is included | Got: " + result);

        Map<String, List<String>> names = new LinkedHashMap<>();
        names.put("a", List.of("b"));
        names.put("b", List.of("a"));
        names.put("c", List.of("c"));
        List<Set<String>> named = friendGroups(names);
        check(7, named.equals(List.of(Set.of("a", "b"), Set.of("c"))),
                "string names, and a student listed as their own friend | Got: " + named);

        java.util.Random rng = new java.util.Random(102);
        Map<Integer, List<Integer>> firstBad = null;
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            int n = rng.nextInt(10);
            Map<Integer, List<Integer>> friendships = new LinkedHashMap<>();
            for (int i = 0; i < n; i++) {
                List<Integer> friends = new ArrayList<>();
                int count = rng.nextInt(3);
                for (int k = 0; k < count; k++) {
                    friends.add(rng.nextInt(n));
                }
                friendships.put(i, friends);
            }
            if (!friendGroups(friendships).equals(friendGroupsByClosure(friendships))) {
                bad++;
                if (firstBad == null) {
                    firstBad = friendships;
                }
            }
        }
        check(8, bad == 0, "500 seeded random classes match the transitive-closure oracle | Bad: " + firstBad);

        Map<Integer, List<Integer>> chain = new HashMap<>();
        for (int i = 0; i < 50000; i++) {
            chain.put(i, List.of(i + 1));
        }
        check(9, countFriendGroups(chain) == 1, "a 50000-student chain (no recursion)");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
