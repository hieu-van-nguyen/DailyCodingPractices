/*
 * This problem was asked by Quora.
 *
 * You are given a list of (website, user) pairs that represent users visiting
 * websites. Come up with a program that identifies the top k pairs of
 * websites with the greatest similarity.
 *
 * For example, suppose k = 1, and the list of tuples is:
 *
 * [('a', 1), ('a', 3), ('a', 5),
 *  ('b', 2), ('b', 6),
 *  ('c', 1), ('c', 2), ('c', 3), ('c', 4), ('c', 5)
 *  ('d', 4), ('d', 5), ('d', 6), ('d', 7),
 *  ('e', 1), ('e', 3), ('e': 5), ('e', 6)]
 * Then a reasonable similarity metric would most likely conclude that a and e
 * are the most similar, so your program should return [('a', 'e')]
 *
 * (In Java a (website, user) tuple is a Visit and a returned pair of websites is a Pair.)
 */

import java.math.BigInteger;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeMap;

public final class SimilarWebsites {

    private SimilarWebsites() {
    }

    /** One (website, user) row. */
    public record Visit<S, U>(S site, U user) {
    }

    /** A pair of websites, always (smaller name, larger name). */
    public record Pair<S extends Comparable<? super S>>(S first, S second) implements Comparable<Pair<S>> {
        @Override
        public int compareTo(Pair<S> other) {
            int byFirst = first.compareTo(other.first);
            return byFirst != 0 ? byFirst : second.compareTo(other.second);
        }

        @Override
        public String toString() {
            return "('" + first + "', '" + second + "')";
        }
    }

    /** Exact non-negative-denominator fraction in lowest terms (plays the role of Python's Fraction). */
    public static final class Fraction implements Comparable<Fraction> {
        public static final Fraction ZERO = new Fraction(0, 1);

        private final BigInteger num;
        private final BigInteger den;

        private Fraction(long numerator, long denominator) {
            BigInteger n = BigInteger.valueOf(numerator);
            BigInteger d = BigInteger.valueOf(denominator);
            BigInteger g = n.gcd(d);
            if (g.signum() != 0) {
                n = n.divide(g);
                d = d.divide(g);
            }
            this.num = n;
            this.den = d;
        }

        public static Fraction of(long numerator, long denominator) {
            if (denominator <= 0) {
                throw new ArithmeticException("denominator must be positive");
            }
            return new Fraction(numerator, denominator);
        }

        @Override
        public int compareTo(Fraction other) {
            return num.multiply(other.den).compareTo(other.num.multiply(den));
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Fraction && num.equals(((Fraction) o).num) && den.equals(((Fraction) o).den);
        }

        @Override
        public int hashCode() {
            return 31 * num.hashCode() + den.hashCode();
        }

        @Override
        public String toString() {
            return den.equals(BigInteger.ONE) ? num.toString() : num + "/" + den;
        }
    }

    /** Jaccard similarity of two user sets: |intersection| / |union| (0 for two empty sets), as an exact Fraction. */
    public static <U> Fraction similarity(Set<U> usersA, Set<U> usersB) {
        Set<U> union = new HashSet<>(usersA);
        union.addAll(usersB);
        if (union.isEmpty()) {
            return Fraction.ZERO;
        }
        int intersection = 0;
        for (U user : usersA) {
            if (usersB.contains(user)) {
                intersection++;
            }
        }
        return Fraction.of(intersection, union.size());
    }

    /**
     * The chosen metric is Jaccard similarity of the websites' sets of users: shared users divided by all users
     * of either site. It rewards overlap but not sheer size (a huge site that merely contains a small one's
     * users is not "the same"), and it gives a and e 3/4 in the prompt's example, the top pair, as the prompt
     * expects. Ratios are exact fractions, so ties are exact, never decided by rounding.
     *
     * <p>To avoid comparing every pair of sites, build user -&gt; sites and, for each user, count one shared
     * visit for every pair of sites that user visited. That yields |intersection| for every pair that overlaps
     * at all, and |union| = |A| + |B| - |intersection|. Pairs with no shared user have similarity 0 and are
     * only used, in alphabetical order, if fewer than k overlapping pairs exist.
     *
     * <p>Ranking: highest similarity first; ties go to the alphabetically smaller pair. Each pair is returned as
     * (smaller name, larger name). Repeated (website, user) rows count once. k &lt;= 0 returns an empty list, and
     * k larger than the number of pairs returns all of them. Site names must be comparable.
     *
     * <p>(The prompt's sample list has typos: a missing comma after ('c', 5) and ('e': 5) written with a colon.
     * They are read as ('c', 5), ('e', 5).)
     *
     * <p>Time Complexity: O(sum over users of (sites per user)^2 + P log P) for P overlapping pairs
     * <p>Space Complexity: O(P + visits)
     */
    public static <S extends Comparable<? super S>, U> List<Pair<S>> topSimilarWebsites(List<Visit<S, U>> visits, int k) {
        if (k <= 0) {
            return new ArrayList<>();
        }

        Map<S, Set<U>> usersOf = new TreeMap<>();
        Map<U, Set<S>> sitesOf = new HashMap<>();
        for (Visit<S, U> visit : visits) {
            usersOf.computeIfAbsent(visit.site(), s -> new HashSet<>()).add(visit.user());
            sitesOf.computeIfAbsent(visit.user(), u -> new HashSet<>()).add(visit.site());
        }

        Map<Pair<S>, Integer> shared = new HashMap<>();
        for (Set<S> siteSet : sitesOf.values()) {
            List<S> sites = new ArrayList<>(siteSet);
            Collections.sort(sites);
            for (int i = 0; i < sites.size(); i++) {
                for (int j = i + 1; j < sites.size(); j++) {
                    shared.merge(new Pair<>(sites.get(i), sites.get(j)), 1, Integer::sum);
                }
            }
        }

        record Scored<T extends Comparable<? super T>>(Fraction score, Pair<T> pair) {
        }
        List<Scored<S>> scored = new ArrayList<>();
        for (Map.Entry<Pair<S>, Integer> entry : shared.entrySet()) {
            Pair<S> pair = entry.getKey();
            int count = entry.getValue();
            int union = usersOf.get(pair.first()).size() + usersOf.get(pair.second()).size() - count;
            scored.add(new Scored<>(Fraction.of(count, union), pair));
        }
        scored.sort((x, y) -> {
            int byScore = y.score().compareTo(x.score());
            return byScore != 0 ? byScore : x.pair().compareTo(y.pair());
        });
        List<Pair<S>> result = new ArrayList<>();
        for (int i = 0; i < scored.size() && i < k; i++) {
            result.add(scored.get(i).pair());
        }

        if (result.size() < k) {                                   // fill with zero-overlap pairs, alphabetically
            List<S> names = new ArrayList<>(usersOf.keySet());     // a TreeMap's keys are already sorted
            fill:
            for (int i = 0; i < names.size(); i++) {
                for (int j = i + 1; j < names.size(); j++) {
                    Pair<S> pair = new Pair<>(names.get(i), names.get(j));
                    if (!shared.containsKey(pair)) {
                        result.add(pair);
                        if (result.size() == k) {
                            break fill;
                        }
                    }
                }
            }
        }
        return result;
    }

    /** Independent oracle: score every pair of sites with plain set operations and sort. */
    public static <S extends Comparable<? super S>, U> List<Pair<S>> topSimilarWebsitesBruteForce(List<Visit<S, U>> visits, int k) {
        Map<S, Set<U>> usersOf = new TreeMap<>();
        for (Visit<S, U> visit : visits) {
            usersOf.computeIfAbsent(visit.site(), s -> new HashSet<>()).add(visit.user());
        }
        List<S> names = new ArrayList<>(usersOf.keySet());
        List<Object[]> scored = new ArrayList<>();
        for (int i = 0; i < names.size(); i++) {
            for (int j = i + 1; j < names.size(); j++) {
                scored.add(new Object[]{similarity(usersOf.get(names.get(i)), usersOf.get(names.get(j))),
                    new Pair<>(names.get(i), names.get(j))});
            }
        }
        scored.sort((x, y) -> {
            int byScore = ((Fraction) y[0]).compareTo((Fraction) x[0]);
            @SuppressWarnings("unchecked")
            Pair<S> px = (Pair<S>) x[1];
            @SuppressWarnings("unchecked")
            Pair<S> py = (Pair<S>) y[1];
            return byScore != 0 ? byScore : px.compareTo(py);
        });
        List<Pair<S>> result = new ArrayList<>();
        for (int i = 0; i < scored.size() && i < Math.max(k, 0); i++) {
            @SuppressWarnings("unchecked")
            Pair<S> pair = (Pair<S>) scored.get(i)[1];
            result.add(pair);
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

    private static Visit<String, Integer> v(String site, int user) {
        return new Visit<>(site, user);
    }

    private static List<Pair<String>> pairs(String... names) {
        List<Pair<String>> result = new ArrayList<>();
        for (int i = 0; i < names.length; i += 2) {
            result.add(new Pair<>(names[i], names[i + 1]));
        }
        return result;
    }

    public static void main(String[] args) {
        List<Visit<String, Integer>> visits = List.of(v("a", 1), v("a", 3), v("a", 5),
                v("b", 2), v("b", 6),
                v("c", 1), v("c", 2), v("c", 3), v("c", 4), v("c", 5),
                v("d", 4), v("d", 5), v("d", 6), v("d", 7),
                v("e", 1), v("e", 3), v("e", 5), v("e", 6));

        List<Pair<String>> result = topSimilarWebsites(visits, 1);
        check(1, result.equals(pairs("a", "e")), "prompt example, k = 1 | Expected: [('a', 'e')], Got: " + result);

        result = topSimilarWebsites(visits, 3);
        check(2, result.equals(pairs("a", "e", "a", "c", "c", "e")), "k = 3: a-e (3/4), a-c (3/5), c-e (1/2) | Got: " + result);

        Map<String, Set<Integer>> users = new HashMap<>();
        for (Visit<String, Integer> visit : visits) {
            users.computeIfAbsent(visit.site(), s -> new HashSet<>()).add(visit.user());
        }
        List<Fraction> scores = List.of(similarity(users.get("a"), users.get("e")), similarity(users.get("a"), users.get("c")),
                similarity(users.get("c"), users.get("e")));
        check(3, scores.equals(List.of(Fraction.of(3, 4), Fraction.of(3, 5), Fraction.of(1, 2))),
                "the Jaccard scores worked out by hand | Got: " + scores);

        result = topSimilarWebsites(visits, 100);
        check(4, result.size() == 10 && new HashSet<>(result).size() == 10
                        && result.subList(0, 3).equals(pairs("a", "e", "a", "c", "c", "e")),
                "k above the number of pairs returns all 10, best first | Got: " + result);

        check(5, topSimilarWebsites(visits, 0).isEmpty() && topSimilarWebsites(visits, -2).isEmpty(), "k <= 0 gives no pairs");
        check(6, topSimilarWebsites(List.<Visit<String, Integer>>of(), 3).isEmpty()
                        && topSimilarWebsites(List.of(v("a", 1)), 3).isEmpty(),
                "fewer than two websites gives no pairs");

        result = topSimilarWebsites(List.of(v("a", 1), v("b", 1), v("c", 1)), 3);
        check(7, result.equals(pairs("a", "b", "a", "c", "b", "c")), "identical audiences tie: alphabetical order | Got: " + result);

        result = topSimilarWebsites(List.of(v("x", 1), v("y", 2), v("z", 3)), 2);
        check(8, result.equals(pairs("x", "y", "x", "z")), "no shared users: zero-similarity pairs fill in alphabetically | Got: " + result);

        result = topSimilarWebsites(List.of(v("a", 1), v("a", 1), v("b", 1), v("b", 1), v("a", 2)), 1);
        check(9, result.equals(pairs("a", "b")), "repeated (site, user) rows count once");

        List<Visit<String, Integer>> bigAudience = new ArrayList<>();
        for (int u = 0; u < 100; u++) {
            bigAudience.add(v("big", u));
        }
        bigAudience.addAll(List.of(v("small", 1), v("small", 2), v("twin1", 500), v("twin1", 501), v("twin2", 500), v("twin2", 501)));
        result = topSimilarWebsites(bigAudience, 1);
        check(10, result.equals(pairs("twin1", "twin2")),
                "a small site inside a huge one is less similar than two sites with identical audiences | Got: " + result);

        Random rng = new Random(109);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            int siteCount = rng.nextInt(6) + 1;
            int rows = rng.nextInt(21);
            List<Visit<String, Integer>> data = new ArrayList<>();
            for (int i = 0; i < rows; i++) {
                data.add(v(String.valueOf((char) ('a' + rng.nextInt(siteCount))), rng.nextInt(8) + 1));
            }
            int k = rng.nextInt(18) - 1;
            if (!topSimilarWebsites(data, k).equals(topSimilarWebsitesBruteForce(data, k))) {
                bad++;
            }
        }
        check(11, bad == 0, "500 seeded random visit logs match scoring every pair directly | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
