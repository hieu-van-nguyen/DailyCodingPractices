/*
 * This problem was asked by Airbnb.
 *
 * We're given a hashmap associating each courseId key with a list of
 * courseIds values, which represents that the prerequisites of courseId
 * are courseIds. Return a sorted ordering of courses such that we can
 * finish all courses.
 *
 * Return null if there is no such ordering.
 *
 * For example, given {'CSC300': ['CSC100', 'CSC200'], 'CSC200': ['CSC100'],
 * 'CSC100': []}, should return ['CSC100', 'CSC200', 'CSC300'].
 *
 * (The prompt's own expected output has a typo -- 'CSCS300' -- corrected
 * to 'CSC300' here to match the actual course id used in the input.)
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

public final class CourseScheduleOrder {

    private CourseScheduleOrder() {
    }

    /**
     * Kahn's algorithm: in-degree here means "number of prerequisites not yet scheduled." Courses with no
     * remaining prerequisites can be taken first; taking a course lets every course that depended on it move
     * one step closer to having zero remaining prerequisites. Repeatedly peel off zero-in-degree courses until
     * none remain. If every course gets scheduled, that order is valid; if some are left over, a cycle exists
     * and no valid order is possible (null is returned).
     *
     * <p>A prerequisite that is not itself a key of the map throws {@link NoSuchElementException} (the Python
     * version raises KeyError). Courses are processed in the map's iteration order, so pass a
     * {@link LinkedHashMap} for a deterministic result.
     *
     * <p>Time Complexity: O(V + E)
     * <p>Space Complexity: O(V + E)
     */
    public static <C> List<C> findOrder(Map<C, List<C>> prerequisites) {
        Map<C, Integer> inDegree = new LinkedHashMap<>();
        Map<C, List<C>> dependents = new HashMap<>();
        for (Map.Entry<C, List<C>> entry : prerequisites.entrySet()) {
            inDegree.put(entry.getKey(), entry.getValue().size());
            dependents.put(entry.getKey(), new ArrayList<>());
        }
        for (Map.Entry<C, List<C>> entry : prerequisites.entrySet()) {
            for (C prereq : entry.getValue()) {
                List<C> list = dependents.get(prereq);
                if (list == null) {
                    throw new NoSuchElementException("unknown prerequisite: " + prereq);
                }
                list.add(entry.getKey());
            }
        }

        ArrayDeque<C> queue = new ArrayDeque<>();
        for (Map.Entry<C, Integer> entry : inDegree.entrySet()) {
            if (entry.getValue() == 0) {
                queue.add(entry.getKey());
            }
        }
        List<C> order = new ArrayList<>();

        while (!queue.isEmpty()) {
            C course = queue.poll();
            order.add(course);
            for (C dependent : dependents.get(course)) {
                int remaining = inDegree.merge(dependent, -1, Integer::sum);
                if (remaining == 0) {
                    queue.add(dependent);
                }
            }
        }

        if (order.size() != prerequisites.size()) {
            return null;
        }
        return order;
    }

    /** A valid order just needs every prerequisite to appear before its course. */
    public static <C> boolean isValidOrder(List<C> order, Map<C, List<C>> prerequisites) {
        if (order == null) {
            return false;
        }
        Map<C, Integer> position = new HashMap<>();
        for (int i = 0; i < order.size(); i++) {
            position.put(order.get(i), i);
        }
        for (Map.Entry<C, List<C>> entry : prerequisites.entrySet()) {
            for (C prereq : entry.getValue()) {
                if (position.get(prereq) >= position.get(entry.getKey())) {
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

    public static void main(String[] args) {
        Map<String, List<String>> prereqs1 = new LinkedHashMap<>();
        prereqs1.put("CSC300", List.of("CSC100", "CSC200"));
        prereqs1.put("CSC200", List.of("CSC100"));
        prereqs1.put("CSC100", List.of());
        List<String> result1 = findOrder(prereqs1);
        check(1, isValidOrder(result1, prereqs1) && result1.size() == 3, "Prompt example | Got: " + result1);

        Map<String, List<String>> prereqs2 = new LinkedHashMap<>();
        prereqs2.put("A", List.of("B"));
        prereqs2.put("B", List.of("C"));
        prereqs2.put("C", List.of("A"));
        List<String> result2 = findOrder(prereqs2);
        check(2, result2 == null, "Cycle detected | Expected: None, Got: " + result2);

        Map<String, List<String>> prereqs3 = new LinkedHashMap<>();
        prereqs3.put("X", List.of());
        prereqs3.put("Y", List.of());
        prereqs3.put("Z", List.of());
        List<String> result3 = findOrder(prereqs3);
        List<String> sorted3 = result3 == null ? null : new ArrayList<>(result3);
        if (sorted3 != null) {
            java.util.Collections.sort(sorted3);
        }
        check(3, isValidOrder(result3, prereqs3) && Arrays.asList("X", "Y", "Z").equals(sorted3),
                "No prerequisites | Got: " + result3);

        Map<String, List<String>> prereqs4 = new LinkedHashMap<>();
        prereqs4.put("A", List.of());
        List<String> result4 = findOrder(prereqs4);
        check(4, List.of("A").equals(result4), "Single course | Expected: [A], Got: " + result4);

        List<String> result5 = findOrder(new LinkedHashMap<String, List<String>>());
        check(5, result5 != null && result5.isEmpty(), "No courses | Expected: [], Got: " + result5);

        // Extra Java-side checks.
        check(6, List.of("CSC100", "CSC200", "CSC300").equals(result1),
                "Prompt example gives exactly ['CSC100', 'CSC200', 'CSC300'] | Got: " + result1);

        boolean threw = false;
        try {
            Map<String, List<String>> unknown = new LinkedHashMap<>();
            unknown.put("A", List.of("B"));
            findOrder(unknown);
        } catch (NoSuchElementException expected) {
            threw = true;
        }
        check(7, threw, "a prerequisite that is not a key of the map throws NoSuchElementException");

        Map<Integer, List<Integer>> chain = new LinkedHashMap<>();
        for (int i = 0; i < 100_000; i++) {
            chain.put(i, i == 0 ? List.of() : List.of(i - 1));
        }
        List<Integer> chainOrder = findOrder(chain);
        check(8, chainOrder != null && isValidOrder(chainOrder, chain) && chainOrder.size() == 100_000,
                "a 100000-course prerequisite chain is ordered without recursion");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
