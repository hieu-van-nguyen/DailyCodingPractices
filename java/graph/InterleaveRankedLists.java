/*
 * This problem was asked by Spotify.
 *
 * You have access to ranked lists of songs for various users. Each song is
 * represented as an integer, and more preferred songs appear earlier in each
 * list. For example, the list [4, 1, 7] indicates that a user likes song 4 the
 * best, followed by songs 1 and 7.
 *
 * Given a set of these ranked lists, interleave them to create a playlist that
 * satisfies everyone's priorities.
 *
 * For example, suppose your input is {[1, 7, 3], [2, 1, 6, 7, 9], [3, 9, 5]}. In
 * this case a satisfactory playlist could be [2, 1, 6, 7, 3, 9, 5]
 */

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Set;
import java.util.TreeSet;

public final class InterleaveRankedLists {

    private InterleaveRankedLists() {
    }

    /**
     * A playlist satisfies everyone when, for every user, their songs appear in the playlist in the same relative
     * order as in their list. That is a topological ordering problem: each consecutive pair (a, b) in a list is an
     * edge a -> b ("a before b"), and consecutive pairs are enough because the order is transitive.
     * <ol>
     * <li>Build the edge set and the in-degrees (duplicate edges from different users are counted once).</li>
     * <li>Kahn's algorithm: repeatedly emit a song with no unmet predecessor. A min-heap picks the smallest song
     * number among the ready ones, so the answer is deterministic and is the lexicographically smallest valid
     * playlist. For the prompt example it is exactly [2, 1, 6, 7, 3, 9, 5].</li>
     * <li>If songs remain when no song is ready, the users disagree in a cycle (one wants a before b, another b
     * before a, possibly through other songs): no playlist exists, so {@link IllegalArgumentException}.</li>
     * </ol>
     * Every song appears once in the playlist, including songs liked by only one user. A list that repeats a song
     * cannot be ranked and throws {@link IllegalArgumentException}. Songs are integers (they need an ordering for
     * the tie-break).
     *
     * <p>Time Complexity: O(S log S + L) for S distinct songs and L total list length
     * <p>Space Complexity: O(S + L)
     */
    public static List<Integer> buildPlaylist(List<List<Integer>> rankedLists) {
        Map<Integer, Set<Integer>> successors = new HashMap<>();
        Map<Integer, Integer> inDegree = new HashMap<>();
        for (List<Integer> ranking : rankedLists) {
            if (new HashSet<>(ranking).size() != ranking.size()) {
                throw new IllegalArgumentException("a ranked list repeats a song: " + ranking);
            }
            for (int song : ranking) {
                successors.computeIfAbsent(song, k -> new HashSet<>());
                inDegree.putIfAbsent(song, 0);
            }
            for (int i = 0; i + 1 < ranking.size(); i++) {
                int earlier = ranking.get(i);
                int later = ranking.get(i + 1);
                if (successors.get(earlier).add(later)) {
                    inDegree.merge(later, 1, Integer::sum);
                }
            }
        }

        PriorityQueue<Integer> ready = new PriorityQueue<>();
        for (Map.Entry<Integer, Integer> entry : inDegree.entrySet()) {
            if (entry.getValue() == 0) {
                ready.add(entry.getKey());
            }
        }
        List<Integer> playlist = new ArrayList<>();
        while (!ready.isEmpty()) {
            int song = ready.poll();
            playlist.add(song);
            for (int later : successors.get(song)) {
                if (inDegree.merge(later, -1, Integer::sum) == 0) {
                    ready.add(later);
                }
            }
        }
        if (playlist.size() != inDegree.size()) {
            throw new IllegalArgumentException("the ranked lists contradict each other: no playlist satisfies everyone");
        }
        return playlist;
    }

    /** True if the playlist holds every song once and keeps each user's songs in their order. */
    public static boolean satisfiesEveryone(List<Integer> playlist, List<List<Integer>> rankedLists) {
        Set<Integer> songs = new HashSet<>();
        for (List<Integer> ranking : rankedLists) {
            songs.addAll(ranking);
        }
        if (playlist.size() != new HashSet<>(playlist).size() || !new HashSet<>(playlist).equals(songs)) {
            return false;
        }
        Map<Integer, Integer> position = new HashMap<>();
        for (int i = 0; i < playlist.size(); i++) {
            position.put(playlist.get(i), i);
        }
        for (List<Integer> ranking : rankedLists) {
            for (int i = 0; i + 1 < ranking.size(); i++) {
                if (position.get(ranking.get(i)) >= position.get(ranking.get(i + 1))) {
                    return false;
                }
            }
        }
        return true;
    }

    /** Independent oracle: the lexicographically smallest permutation of the songs that satisfies everyone, or null. */
    public static List<Integer> bestPlaylistByBruteForce(List<List<Integer>> rankedLists) {
        TreeSet<Integer> sorted = new TreeSet<>();
        for (List<Integer> ranking : rankedLists) {
            sorted.addAll(ranking);
        }
        return search(new ArrayList<>(sorted), new ArrayList<>(), new boolean[sorted.size()], rankedLists);
    }

    /** Generates permutations in lexicographic order (like itertools.permutations on a sorted list); first valid wins. */
    private static List<Integer> search(List<Integer> songs, List<Integer> prefix, boolean[] used,
                                        List<List<Integer>> rankedLists) {
        if (prefix.size() == songs.size()) {
            return satisfiesEveryone(prefix, rankedLists) ? new ArrayList<>(prefix) : null;
        }
        for (int i = 0; i < songs.size(); i++) {
            if (used[i]) {
                continue;
            }
            used[i] = true;
            prefix.add(songs.get(i));
            List<Integer> found = search(songs, prefix, used, rankedLists);
            prefix.remove(prefix.size() - 1);
            used[i] = false;
            if (found != null) {
                return found;
            }
        }
        return null;
    }

    private static List<List<Integer>> lists(int[]... rows) {
        List<List<Integer>> result = new ArrayList<>();
        for (int[] row : rows) {
            List<Integer> list = new ArrayList<>();
            for (int x : row) {
                list.add(x);
            }
            result.add(list);
        }
        return result;
    }

    private static List<Integer> list(int... values) {
        return lists(values).get(0);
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
        List<List<Integer>> prompt = lists(new int[]{1, 7, 3}, new int[]{2, 1, 6, 7, 9}, new int[]{3, 9, 5});
        List<Integer> result = buildPlaylist(prompt);
        check(1, result.equals(list(2, 1, 6, 7, 3, 9, 5)) && satisfiesEveryone(result, prompt),
                "prompt example | Expected: [2, 1, 6, 7, 3, 9, 5], Got: " + result);

        check(2, satisfiesEveryone(list(2, 1, 6, 7, 3, 9, 5), prompt) && !satisfiesEveryone(list(1, 2, 6, 7, 3, 9, 5), prompt)
                        && !satisfiesEveryone(list(2, 1, 6, 7, 3, 9), prompt),
                "sanity check of the validator itself (the prompt's playlist is valid; swapping 2 and 1 breaks the second "
                        + "list; dropping 5 loses a song)");

        List<List<List<Integer>>> inputs = new ArrayList<>();
        List<List<Integer>> expecteds = new ArrayList<>();
        inputs.add(lists());                                                inputs.add(lists(new int[]{}));
        expecteds.add(list());                                              expecteds.add(list());
        inputs.add(lists(new int[]{4, 1, 7}));                              expecteds.add(list(4, 1, 7));
        inputs.add(lists(new int[]{3, 2, 1}, new int[]{5, 4}));             expecteds.add(list(3, 2, 1, 5, 4));  // independent lists: smallest ready song first
        inputs.add(lists(new int[]{1, 2}, new int[]{1, 2}));                expecteds.add(list(1, 2));           // identical users
        inputs.add(lists(new int[]{1, 3}, new int[]{2, 3}));                expecteds.add(list(1, 2, 3));
        inputs.add(lists(new int[]{3, 1}, new int[]{3, 2}));                expecteds.add(list(3, 1, 2));
        inputs.add(lists(new int[]{9}, new int[]{8}, new int[]{7}));        expecteds.add(list(7, 8, 9));
        inputs.add(lists(new int[]{1, 2, 3}, new int[]{3, 4}, new int[]{2, 4}));
        expecteds.add(list(1, 2, 3, 4));
        int testNumber = 2;
        for (int i = 0; i < inputs.size(); i++) {
            testNumber++;
            List<Integer> got = buildPlaylist(inputs.get(i));
            List<Integer> oracle = bestPlaylistByBruteForce(inputs.get(i));
            check(testNumber, got.equals(expecteds.get(i)) && expecteds.get(i).equals(oracle == null ? List.of() : oracle),
                    inputs.get(i) + " | Expected: " + expecteds.get(i) + ", Got: " + got);
        }

        List<List<List<Integer>>> conflicts = List.of(
                lists(new int[]{1, 2}, new int[]{2, 1}),
                lists(new int[]{1, 2}, new int[]{2, 3}, new int[]{3, 1}),
                lists(new int[]{1, 2, 3}, new int[]{3, 1}),
                lists(new int[]{1, 1}),
                lists(new int[]{1, 2, 1}));
        testNumber++;
        List<List<List<Integer>>> accepted = new ArrayList<>();
        for (List<List<Integer>> ranked : conflicts) {
            try {
                buildPlaylist(ranked);
                accepted.add(ranked);
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(testNumber, accepted.isEmpty(), "contradicting users (direct, three-way and long cycles) and a list that "
                + "repeats a song raise IllegalArgumentException | Accepted: " + accepted);

        testNumber++;
        java.util.Random rng = new java.util.Random(164);
        List<List<Integer>> firstBad = null;
        int bad = 0;
        int solved = 0;
        int impossible = 0;
        for (int round = 0; round < 1200; round++) {
            List<Integer> pool = new ArrayList<>();
            for (int s = 1; s < 30; s++) {
                pool.add(s);
            }
            java.util.Collections.shuffle(pool, rng);
            List<Integer> universe = new ArrayList<>(pool.subList(0, 1 + rng.nextInt(7)));
            List<List<Integer>> ranked = new ArrayList<>();
            if (rng.nextDouble() < 0.6) {
                List<Integer> hidden = new ArrayList<>(universe);                    // users' tastes are consistent with one hidden order
                java.util.Collections.shuffle(hidden, rng);
                int users = 1 + rng.nextInt(4);
                for (int u = 0; u < users; u++) {
                    List<Integer> ranking = new ArrayList<>();
                    for (int s : hidden) {
                        if (rng.nextDouble() < 0.6) {
                            ranking.add(s);
                        }
                    }
                    ranked.add(ranking);
                }
            } else {
                int users = 1 + rng.nextInt(4);
                for (int u = 0; u < users; u++) {
                    List<Integer> copy = new ArrayList<>(universe);
                    java.util.Collections.shuffle(copy, rng);
                    ranked.add(new ArrayList<>(copy.subList(0, rng.nextInt(universe.size() + 1))));
                }
            }
            List<Integer> expected = bestPlaylistByBruteForce(ranked);
            List<Integer> got;
            try {
                got = buildPlaylist(ranked);
            } catch (IllegalArgumentException e) {
                got = null;
            }
            if (!java.util.Objects.equals(got, expected)) {
                bad++;
                if (firstBad == null) {
                    firstBad = ranked;
                }
            }
            if (got != null && !got.isEmpty()) {
                solved++;
            }
            if (got == null) {
                impossible++;
            }
        }
        check(testNumber, bad == 0 && solved > 300 && impossible > 100, "1200 seeded random inputs (" + solved
                + " solvable, " + impossible + " contradictory): result and failure both equal the lexicographically "
                + "smallest valid permutation from brute force | Bad: " + firstBad);

        testNumber++;
        int n = 50_000;
        int[] evens = new int[n / 2];
        int[] odds = new int[n / 2];
        for (int i = 0; i < n / 2; i++) {
            evens[i] = 2 * i;
            odds[i] = 2 * i + 1;
        }
        List<List<Integer>> big = lists(evens, odds, new int[]{0, 1}, new int[]{n - 2, n - 1});
        List<Integer> bigResult = buildPlaylist(big);
        check(testNumber, bigResult.size() == n && satisfiesEveryone(bigResult, big),
                n + " songs across four lists in near-linear time, result satisfies everyone");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
