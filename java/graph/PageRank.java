/*
 * This problem was asked by Google.
 *
 * PageRank is an algorithm used by Google to rank the importance of different
 * websites. While there have been changes over the years, the central idea is
 * to assign each site a score based on the importance of other pages that
 * link to that page.
 *
 * More mathematically, suppose there are N sites, and each site i has a
 * certain count Ci of outgoing links. Then the score for a particular site Sj
 * is defined as :
 *
 * score(Sj) = (1 - d) / N + d * (score(Sx) / Cx+ score(Sy) / Cy+ ... +
 * score(Sz) / Cz))
 *
 * Here, Sx, Sy, ..., Sz denote the scores of all the other sites that have
 * outgoing links to Sj, and d is a damping factor, usually set to around
 * 0.85, used to model the probability that a user will stop searching.
 *
 * Given a directed graph of links between various websites, write a program
 * that calculates each site's page rank.
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;

public final class PageRank {

    private PageRank() {
    }

    /**
     * Power iteration on the prompt's formula, with defaults damping 0.85, tolerance 1e-12 and at most 100000
     * iterations.
     */
    public static <T> Map<T, Double> pagerank(Map<T, ? extends Collection<T>> links) {
        return pagerank(links, 0.85, 1e-12, 100_000);
    }

    public static <T> Map<T, Double> pagerank(Map<T, ? extends Collection<T>> links, double damping) {
        return pagerank(links, damping, 1e-12, 100_000);
    }

    /**
     * Power iteration on the prompt's formula. Start every site at 1 / N and repeatedly recompute
     * <pre>score(j) = (1 - d) / N + d * sum(score(i) / C_i  for each i linking to j)</pre>
     * until no score changes by more than {@code tolerance}. For d &lt; 1 the update is a contraction, so it
     * converges to the unique fixed point.
     *
     * <p>{@code links} maps a site to the sites it links to. Sites that appear only as targets are included.
     * Repeated links count once, and a link from a site to itself is ignored (the prompt sums over OTHER sites).
     * A "dangling" site with no outgoing links would otherwise leak its score away; the standard convention,
     * used here, is to treat it as linking to every site equally, so scores always add up to 1.
     *
     * <p>Returns {site: score} (ordered by the site's string form, like Python's sort by repr). The damping d
     * must be in [0, 1), otherwise {@link IllegalArgumentException}.
     *
     * <p>Time Complexity: O(iterations * (N + E))
     * <p>Space Complexity: O(N + E)
     */
    public static <T> Map<T, Double> pagerank(Map<T, ? extends Collection<T>> links, double damping, double tolerance,
                                              int maxIterations) {
        if (!(0 <= damping && damping < 1)) {
            throw new IllegalArgumentException("damping must be in [0, 1)");
        }
        List<T> sites = sortedSites(links);
        int n = sites.size();
        if (n == 0) {
            return new LinkedHashMap<>();
        }
        int[][] outgoing = outgoingIndices(links, sites);
        double[] scores = new double[n];
        Arrays.fill(scores, 1.0 / n);
        for (int iteration = 0; iteration < maxIterations; iteration++) {
            double dangling = 0;
            for (int s = 0; s < n; s++) {
                if (outgoing[s].length == 0) {
                    dangling += scores[s];
                }
            }
            double base = (1 - damping) / n + damping * dangling / n;
            double[] next = new double[n];
            Arrays.fill(next, base);
            for (int s = 0; s < n; s++) {
                if (outgoing[s].length > 0) {
                    double share = damping * scores[s] / outgoing[s].length;
                    for (int target : outgoing[s]) {
                        next[target] += share;
                    }
                }
            }
            double change = 0;
            for (int s = 0; s < n; s++) {
                change = Math.max(change, Math.abs(next[s] - scores[s]));
            }
            scores = next;
            if (change < tolerance) {
                break;
            }
        }
        return toMap(sites, scores);
    }

    /**
     * Independent oracle: the scores are the solution of the linear system (I - d * M) s = (1 - d) / N * 1, with
     * M the column-stochastic link matrix (dangling columns uniform). Solved by Gaussian elimination with
     * partial pivoting, no iteration.
     */
    public static <T> Map<T, Double> pagerankByLinearSolve(Map<T, ? extends Collection<T>> links, double damping) {
        List<T> sites = sortedSites(links);
        int n = sites.size();
        int[][] outgoing = outgoingIndices(links, sites);
        double[][] matrix = new double[n][n];
        for (int column = 0; column < n; column++) {
            if (outgoing[column].length > 0) {
                for (int target : outgoing[column]) {
                    matrix[target][column] += 1.0 / outgoing[column].length;
                }
            } else {
                for (int row = 0; row < n; row++) {
                    matrix[row][column] += 1.0 / n;
                }
            }
        }
        double[][] system = new double[n][n + 1];
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                system[r][c] = (r == c ? 1.0 : 0.0) - damping * matrix[r][c];
            }
            system[r][n] = (1 - damping) / n;
        }
        for (int col = 0; col < n; col++) {
            int pivot = col;
            for (int r = col + 1; r < n; r++) {
                if (Math.abs(system[r][col]) > Math.abs(system[pivot][col])) {
                    pivot = r;
                }
            }
            double[] swap = system[col];
            system[col] = system[pivot];
            system[pivot] = swap;
            for (int row = 0; row < n; row++) {
                if (row != col) {
                    double factor = system[row][col] / system[col][col];
                    for (int k = col; k <= n; k++) {
                        system[row][k] -= factor * system[col][k];
                    }
                }
            }
        }
        double[] scores = new double[n];
        for (int i = 0; i < n; i++) {
            scores[i] = system[i][n] / system[i][i];
        }
        return toMap(sites, scores);
    }

    /** All sites (sources and targets), ordered by string form (ties keep first-seen order). */
    private static <T> List<T> sortedSites(Map<T, ? extends Collection<T>> links) {
        Set<T> all = new LinkedHashSet<>(links.keySet());
        for (Collection<T> targets : links.values()) {
            all.addAll(targets);
        }
        List<T> sites = new ArrayList<>(all);
        sites.sort(Comparator.comparing(String::valueOf));
        return sites;
    }

    /** For each site index, the distinct other sites (as indices) it links to. */
    private static <T> int[][] outgoingIndices(Map<T, ? extends Collection<T>> links, List<T> sites) {
        Map<T, Integer> index = new HashMap<>();
        for (int i = 0; i < sites.size(); i++) {
            index.put(sites.get(i), i);
        }
        int[][] outgoing = new int[sites.size()][];
        for (int i = 0; i < sites.size(); i++) {
            Collection<T> targets = links.get(sites.get(i));
            Set<Integer> distinct = new LinkedHashSet<>();
            if (targets != null) {
                for (T target : targets) {
                    if (i != index.get(target)) {
                        distinct.add(index.get(target));
                    }
                }
            }
            outgoing[i] = distinct.stream().mapToInt(Integer::intValue).toArray();
        }
        return outgoing;
    }

    private static <T> Map<T, Double> toMap(List<T> sites, double[] scores) {
        Map<T, Double> result = new LinkedHashMap<>();
        for (int i = 0; i < sites.size(); i++) {
            result.put(sites.get(i), scores[i]);
        }
        return result;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean isClose(double a, double b, double tol) {
        return Math.abs(a - b) <= Math.max(1e-9 * Math.max(Math.abs(a), Math.abs(b)), tol);
    }

    private static <T> boolean close(Map<T, Double> a, Map<T, Double> b, double tol) {
        if (!a.keySet().equals(b.keySet())) {
            return false;
        }
        for (Map.Entry<T, Double> entry : a.entrySet()) {
            if (!isClose(entry.getValue(), b.get(entry.getKey()), tol)) {
                return false;
            }
        }
        return true;
    }

    private static <T> boolean close(Map<T, Double> a, Map<T, Double> b) {
        return close(a, b, 1e-9);
    }

    private static double total(Map<?, Double> scores) {
        double sum = 0;
        for (double v : scores.values()) {
            sum += v;
        }
        return sum;
    }

    public static void main(String[] args) {
        Map<String, List<String>> twoSites = new LinkedHashMap<>();
        twoSites.put("a", List.of("b"));
        twoSites.put("b", List.of("a"));
        Map<String, Double> result = pagerank(twoSites);
        check(1, close(result, Map.of("a", 0.5, "b", 0.5)),
                "two sites linking to each other share the rank equally | Got: " + result);

        Map<String, List<String>> links = new LinkedHashMap<>();
        links.put("a", List.of("b", "c"));
        links.put("b", List.of("c"));
        links.put("c", List.of("a"));
        result = pagerank(links);
        check(2, isClose(total(result), 1, 1e-9) && result.get("c") > result.get("a") && result.get("a") > result.get("b"),
                "a 3-site web: scores sum to 1, c (linked from both) first, then a, then b | Got: " + result);

        Map<String, Double> first = result;
        double d = 0.85;
        boolean ok = isClose(first.get("a"), (1 - d) / 3 + d * first.get("c"), 1e-9)
                && isClose(first.get("b"), (1 - d) / 3 + d * first.get("a") / 2, 1e-9)
                && isClose(first.get("c"), (1 - d) / 3 + d * (first.get("a") / 2 + first.get("b")), 1e-9);
        check(3, ok, "the scores satisfy the prompt's formula exactly for every site");

        check(4, pagerank(new HashMap<String, List<String>>()).equals(new HashMap<String, Double>()), "no sites");

        Map<String, List<String>> single = new LinkedHashMap<>();
        single.put("x", List.of());
        check(5, close(pagerank(single), Map.of("x", 1.0)), "a single site holds all the rank");

        Map<String, List<String>> star = new LinkedHashMap<>();
        star.put("hub", List.of());
        star.put("s1", List.of("hub"));
        star.put("s2", List.of("hub"));
        star.put("s3", List.of("hub"));
        result = pagerank(star);
        check(6, isClose(total(result), 1, 1e-9) && result.get("hub") > 2 * result.get("s1")
                        && isClose(result.get("s1"), result.get("s2"), 0),
                "a dangling hub (no outgoing links) keeps the total at 1 | Got: " + result);

        Map<Integer, List<Integer>> ring = new LinkedHashMap<>();
        Map<Integer, Double> uniform = new LinkedHashMap<>();
        for (int i = 0; i < 6; i++) {
            ring.put(i, List.of((i + 1) % 6));
            uniform.put(i, 1.0 / 6);
        }
        check(7, close(pagerank(ring), uniform), "a symmetric ring gives every site 1/6");

        check(8, close(pagerank(links, 0), Map.of("a", 1.0 / 3, "b", 1.0 / 3, "c", 1.0 / 3)),
                "with damping 0 every site scores exactly 1/N");

        List<Double> errors = new ArrayList<>();
        for (double bad : new double[]{1, 1.5, -0.1}) {
            try {
                pagerank(links, bad);
                errors.add(bad);
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(9, errors.isEmpty(), "damping outside [0, 1) raises IllegalArgumentException | Accepted: " + errors);

        Random rng = new Random(143);
        double[] dampings = {0.5, 0.85, 0.99};
        int bad = 0;
        for (int round = 0; round < 200; round++) {
            int n = 1 + rng.nextInt(8);
            Map<Integer, List<Integer>> data = new LinkedHashMap<>();
            for (int i = 0; i < n; i++) {
                List<Integer> targets = new ArrayList<>();
                int count = rng.nextInt(4);
                for (int k = 0; k < count; k++) {
                    targets.add(rng.nextInt(n));
                }
                data.put(i, targets);
            }
            double damping = dampings[rng.nextInt(dampings.length)];
            Map<Integer, Double> iterated = pagerank(data, damping);
            if (!close(iterated, pagerankByLinearSolve(data, damping), 1e-8) || !isClose(total(iterated), 1, 1e-8)) {
                bad++;
            }
        }
        check(10, bad == 0,
                "200 seeded random webs (dangling sites, self-links, repeats) match the direct linear-system solution and sum to 1 | Bad: "
                        + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
