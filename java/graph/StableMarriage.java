/*
 * This problem was asked by Amazon.
 *
 * The stable marriage problem is defined as follows:
 *
 * Suppose you have N men and N women, and each person has ranked their
 * prospective opposite-sex partners in order of preference.
 *
 * For example, if N = 3, the input could be something like this (in Java, a
 * Map from each person's name to the List of names they rank, best first):
 *
 * guyPreferences = {
 *     "andrew":  ["caroline", "abigail", "betty"],
 *     "bill":    ["caroline", "betty", "abigail"],
 *     "chester": ["betty", "caroline", "abigail"],
 * }
 *
 * galPreferences = {
 *     "abigail":  ["andrew", "bill", "chester"],
 *     "betty":    ["bill", "andrew", "chester"],
 *     "caroline": ["bill", "chester", "andrew"]
 * }
 *
 * Write an algorithm that pairs the men and women together in such a way that
 * no two people of opposite sex would both rather be with each other than
 * with their current partners.
 */

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Set;

public final class StableMarriage {

    private StableMarriage() {
    }

    /** A (man, woman) pair. */
    public record Pair<M, W>(M man, W woman) {
    }

    private static <M, W> void validate(Map<M, List<W>> guyPreferences, Map<W, List<M>> galPreferences) {
        Set<M> guys = guyPreferences.keySet();
        Set<W> gals = galPreferences.keySet();
        if (guys.size() != gals.size()) {
            throw new IllegalArgumentException("there must be as many men as women");
        }
        for (List<W> prefs : guyPreferences.values()) {
            if (prefs.size() != gals.size() || !new HashSet<>(prefs).equals(gals)) {
                throw new IllegalArgumentException("each man must rank every woman exactly once");
            }
        }
        for (List<M> prefs : galPreferences.values()) {
            if (prefs.size() != guys.size() || !new HashSet<>(prefs).equals(guys)) {
                throw new IllegalArgumentException("each woman must rank every man exactly once");
            }
        }
    }

    /**
     * The Gale-Shapley algorithm. Every free man proposes to the woman he likes best among those he has not yet
     * proposed to. A woman who is free accepts; one who is engaged keeps whichever of her current partner and the
     * new proposer she ranks higher and releases the other, who becomes free and proposes to his next choice.
     * Women only ever trade up, men only ever work down their lists, and nobody proposes to the same woman twice,
     * so it ends after at most N^2 proposals with everyone paired.
     *
     * <p>The result is stable: a man m and woman w who prefer each other to their partners cannot exist, because
     * m must have proposed to w before reaching his partner, and w would only have turned him down (or later
     * dropped him) for someone she likes better than m. It is also the best stable outcome for the proposing
     * side: every man gets the best partner he could have in ANY stable matching (and every woman the worst she
     * could).
     *
     * <p>Both preference maps must be complete: N men, N women, and each list a ranking of the whole other side
     * ({@link IllegalArgumentException} otherwise). Free men are processed in the iteration order of the map.
     *
     * <p>Returns a map {man to woman}.
     *
     * <p>Time Complexity: O(N^2)
     * <p>Space Complexity: O(N^2) for the rank tables
     */
    public static <M, W> Map<M, W> stableMatching(Map<M, List<W>> guyPreferences, Map<W, List<M>> galPreferences) {
        validate(guyPreferences, galPreferences);
        Map<W, Map<M, Integer>> rank = new HashMap<>();
        for (Map.Entry<W, List<M>> entry : galPreferences.entrySet()) {
            Map<M, Integer> positions = new HashMap<>();
            List<M> prefs = entry.getValue();
            for (int position = 0; position < prefs.size(); position++) {
                positions.put(prefs.get(position), position);
            }
            rank.put(entry.getKey(), positions);
        }
        Map<M, Integer> nextProposal = new HashMap<>();
        for (M guy : guyPreferences.keySet()) {
            nextProposal.put(guy, 0);
        }
        Map<W, M> fiance = new LinkedHashMap<>();                       // woman -> man she is engaged to
        Deque<M> free = new ArrayDeque<>(guyPreferences.keySet());
        while (!free.isEmpty()) {
            M guy = free.pollFirst();
            int next = nextProposal.get(guy);
            W gal = guyPreferences.get(guy).get(next);
            nextProposal.put(guy, next + 1);
            if (!fiance.containsKey(gal)) {
                fiance.put(gal, guy);
            } else if (rank.get(gal).get(guy) < rank.get(gal).get(fiance.get(gal))) {
                free.addLast(fiance.get(gal));
                fiance.put(gal, guy);
            } else {
                free.addLast(guy);
            }
        }
        Map<M, W> result = new LinkedHashMap<>();
        for (Map.Entry<W, M> entry : fiance.entrySet()) {
            result.put(entry.getValue(), entry.getKey());
        }
        return result;
    }

    /**
     * Every (man, woman) pair who are NOT matched but each prefer the other to their own partner. A matching is
     * stable exactly when there are none. A man missing from the matching raises {@link NoSuchElementException}.
     */
    public static <M, W> List<Pair<M, W>> blockingPairs(Map<M, W> matching, Map<M, List<W>> guyPreferences,
                                                        Map<W, List<M>> galPreferences) {
        Map<W, M> partnerOfGal = new HashMap<>();
        for (Map.Entry<M, W> entry : matching.entrySet()) {
            partnerOfGal.put(entry.getValue(), entry.getKey());
        }
        List<Pair<M, W>> pairs = new ArrayList<>();
        for (Map.Entry<M, List<W>> entry : guyPreferences.entrySet()) {
            M guy = entry.getKey();
            List<W> prefs = entry.getValue();
            W partner = matching.get(guy);
            if (partner == null) {
                throw new NoSuchElementException("no partner for " + guy);
            }
            for (W gal : prefs.subList(0, prefs.indexOf(partner))) {      // women he likes better than his partner
                List<M> herPrefs = galPreferences.get(gal);
                if (herPrefs.indexOf(guy) < herPrefs.indexOf(partnerOfGal.get(gal))) {
                    pairs.add(new Pair<>(guy, gal));
                }
            }
        }
        return pairs;
    }

    /** Independent oracle: try every one-to-one assignment (small N only) and keep those with no blocking pair. */
    public static <M, W> List<Map<M, W>> allStableMatchings(Map<M, List<W>> guyPreferences,
                                                            Map<W, List<M>> galPreferences) {
        List<M> guys = new ArrayList<>(guyPreferences.keySet());
        List<W> gals = new ArrayList<>(galPreferences.keySet());
        List<Map<M, W>> result = new ArrayList<>();
        permute(guys, gals, new ArrayList<>(), new boolean[gals.size()], guyPreferences, galPreferences, result);
        return result;
    }

    private static <M, W> void permute(List<M> guys, List<W> gals, List<W> order, boolean[] used,
                                       Map<M, List<W>> guyPreferences, Map<W, List<M>> galPreferences,
                                       List<Map<M, W>> result) {
        if (order.size() == gals.size()) {
            Map<M, W> matching = new LinkedHashMap<>();
            for (int i = 0; i < guys.size(); i++) {
                matching.put(guys.get(i), order.get(i));
            }
            if (blockingPairs(matching, guyPreferences, galPreferences).isEmpty()) {
                result.add(matching);
            }
            return;
        }
        for (int i = 0; i < gals.size(); i++) {
            if (!used[i]) {
                used[i] = true;
                order.add(gals.get(i));
                permute(guys, gals, order, used, guyPreferences, galPreferences, result);
                order.remove(order.size() - 1);
                used[i] = false;
            }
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

    /** Builds a preference map from rows of the form {name, best, ..., worst}. */
    private static Map<String, List<String>> prefs(String[]... rows) {
        Map<String, List<String>> map = new LinkedHashMap<>();
        for (String[] row : rows) {
            map.put(row[0], new ArrayList<>(List.of(row).subList(1, row.length)));
        }
        return map;
    }

    private static <A, B> Map<B, A> invert(Map<A, B> map) {
        Map<B, A> inverse = new LinkedHashMap<>();
        for (Map.Entry<A, B> entry : map.entrySet()) {
            inverse.put(entry.getValue(), entry.getKey());
        }
        return inverse;
    }

    public static void main(String[] args) {
        Map<String, List<String>> guys = prefs(
                new String[]{"andrew", "caroline", "abigail", "betty"},
                new String[]{"bill", "caroline", "betty", "abigail"},
                new String[]{"chester", "betty", "caroline", "abigail"});
        Map<String, List<String>> gals = prefs(
                new String[]{"abigail", "andrew", "bill", "chester"},
                new String[]{"betty", "bill", "andrew", "chester"},
                new String[]{"caroline", "bill", "chester", "andrew"});

        Map<String, String> result = stableMatching(guys, gals);
        Map<String, String> expected = new LinkedHashMap<>();
        expected.put("andrew", "abigail");
        expected.put("bill", "caroline");
        expected.put("chester", "betty");
        check(1, result.equals(expected),
                "prompt example (Caroline prefers Bill to Andrew, so Andrew falls back to Abigail) | Expected: "
                        + expected + ", Got: " + result);

        List<Map<String, String>> stable = allStableMatchings(guys, gals);
        check(2, blockingPairs(result, guys, gals).isEmpty() && stable.contains(result),
                "no pair prefers each other to their partners, and exhaustive search agrees it is stable ("
                        + stable.size() + " stable matching(s) exist)");

        // A classic instance with two stable matchings: each side's favourites differ.
        Map<String, List<String>> guys2 = prefs(new String[]{"a", "x", "y"}, new String[]{"b", "y", "x"});
        Map<String, List<String>> gals2 = prefs(new String[]{"x", "b", "a"}, new String[]{"y", "a", "b"});
        Map<String, String> menFirst = stableMatching(guys2, gals2);
        Map<String, String> womenFirst = invert(stableMatching(gals2, guys2));
        Map<String, String> expectedMen = Map.of("a", "x", "b", "y");
        Map<String, String> expectedWomen = Map.of("a", "y", "b", "x");
        check(3, menFirst.equals(expectedMen) && womenFirst.equals(expectedWomen)
                        && allStableMatchings(guys2, gals2).size() == 2,
                "with two stable matchings the proposing side gets its favourites (swap the roles to favour the women)"
                        + " | Men propose: " + menFirst + ", women propose: " + womenFirst);

        check(4, stableMatching(new LinkedHashMap<String, List<String>>(),
                new LinkedHashMap<String, List<String>>()).isEmpty(), "nobody to pair");
        check(5, stableMatching(prefs(new String[]{"a", "x"}), prefs(new String[]{"x", "a"}))
                .equals(Map.of("a", "x")), "a single couple");

        String[][][][] badCases = {
            {{{"a", "x", "y"}, {"b", "x", "y"}}, {{"x", "a", "b"}}},                                  // unequal sizes
            {{{"a", "x"}}, {{"x", "a"}, {"y", "a"}}},
            {{{"a", "x"}, {"b", "x", "y"}}, {{"x", "a", "b"}, {"y", "a", "b"}}},                      // a man ranks only one woman
            {{{"a", "x", "x"}, {"b", "y", "x"}}, {{"x", "a", "b"}, {"y", "a", "b"}}},                 // a repeated name
            {{{"a", "x", "z"}, {"b", "y", "x"}}, {{"x", "a", "b"}, {"y", "a", "b"}}},                 // an unknown woman
            {{{"a", "x", "y"}, {"b", "y", "x"}}, {{"x", "a", "a"}, {"y", "a", "b"}}},
        };
        int accepted = 0;
        for (String[][][] badCase : badCases) {
            try {
                stableMatching(prefs(badCase[0]), prefs(badCase[1]));
                accepted++;
            } catch (IllegalArgumentException expectedError) {
                // rejected, as required
            }
        }
        check(6, accepted == 0,
                "incomplete, mismatched or inconsistent preference lists raise IllegalArgumentException | Accepted: "
                        + accepted);

        java.util.Random rng = new java.util.Random(140);
        int bad = 0;
        int multiple = 0;
        for (int round = 0; round < 400; round++) {
            int n = 1 + rng.nextInt(6);
            List<String> men = new ArrayList<>();
            List<String> women = new ArrayList<>();
            for (int i = 0; i < n; i++) {
                men.add("m" + i);
                women.add("w" + i);
            }
            Map<String, List<String>> g = randomPreferences(men, women, rng);
            Map<String, List<String>> w = randomPreferences(women, men, rng);
            Map<String, String> matching = stableMatching(g, w);
            List<Map<String, String>> every = allStableMatchings(g, w);
            if (every.size() > 1) {
                multiple++;
            }
            Map<String, String> womanToMan = invert(matching);
            boolean manOptimal = true;
            boolean womanPessimal = true;
            for (Map<String, String> other : every) {
                Map<String, String> otherWomanToMan = invert(other);
                for (String m : men) {
                    manOptimal &= g.get(m).indexOf(matching.get(m)) <= g.get(m).indexOf(other.get(m));
                }
                for (String x : women) {
                    womanPessimal &= w.get(x).indexOf(womanToMan.get(x)) >= w.get(x).indexOf(otherWomanToMan.get(x));
                }
            }
            if (!matching.keySet().equals(new HashSet<>(men)) || !new HashSet<>(matching.values()).equals(new HashSet<>(women))
                    || !blockingPairs(matching, g, w).isEmpty() || !every.contains(matching) || !manOptimal
                    || !womanPessimal) {
                bad++;
            }
        }
        check(7, bad == 0 && multiple > 30,
                "400 seeded random markets (N up to 6): a complete matching, no blocking pair, in the exhaustive list, "
                        + "best possible for every man and worst for every woman (" + multiple
                        + " markets have several stable matchings) | Bad: " + bad);

        int n = 300;
        List<String> men = new ArrayList<>();
        List<String> women = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            men.add("m" + i);
            women.add("w" + i);
        }
        Map<String, List<String>> g = randomPreferences(men, women, rng);
        Map<String, List<String>> w = randomPreferences(women, men, rng);
        Map<String, String> big = stableMatching(g, w);
        check(8, big.size() == n && blockingPairs(big, g, w).isEmpty(),
                "300 men and 300 women: a stable matching of everyone in O(N^2)");

        Map<String, List<String>> worstG = new LinkedHashMap<>();
        Map<String, List<String>> worstW = new LinkedHashMap<>();
        for (int i = 0; i < n; i++) {
            List<String> guyList = new ArrayList<>();
            List<String> galList = new ArrayList<>();
            for (int j = 0; j < n; j++) {
                guyList.add("w" + ((i + j) % n));
                galList.add("m" + Math.floorMod(i - j, n));
            }
            worstG.put("m" + i, guyList);
            worstW.put("w" + i, galList);
        }
        Map<String, String> cyclic = stableMatching(worstG, worstW);
        check(9, cyclic.size() == n && blockingPairs(cyclic, worstG, worstW).isEmpty(),
                "cyclic preferences (many proposals needed) are still resolved and stable");

        if (failures > 0) {
            System.exit(1);
        }
    }

    private static Map<String, List<String>> randomPreferences(List<String> owners, List<String> others,
                                                               java.util.Random rng) {
        Map<String, List<String>> map = new LinkedHashMap<>();
        for (String owner : owners) {
            List<String> shuffled = new ArrayList<>(others);
            Collections.shuffle(shuffled, rng);
            map.put(owner, shuffled);
        }
        return map;
    }
}
