/*
 * This problem was asked by Pinterest.
 *
 * At a party, there is a single person who everyone knows, but who does not
 * know anyone in return (the "celebrity").
 *
 * To help figure out who this is, you have access to an O(1) method called
 * knows(a, b), which returns True if person a knows person b, else False.
 *
 * Given a list of N people and the above operation, find a way to identify
 * the celebrity in O(N) time.
 */

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import java.util.Set;
import java.util.function.BiPredicate;

public final class FindCelebrity {

    private FindCelebrity() {
    }

    /**
     * Identifies the celebrity among the people using only the {@code knows} operation.
     *
     * <p>Each call knows(a, b) rules one of the two out:
     * <ul>
     *   <li>if a knows b, a cannot be the celebrity (a celebrity knows nobody);</li>
     *   <li>if a does not know b, b cannot be the celebrity (everyone knows the celebrity).</li>
     * </ul>
     * So keep a single candidate and compare it with each next person: if the candidate knows them, the
     * candidate is out and the newcomer takes over; otherwise the newcomer is out. After N - 1 questions only
     * one person can still be the celebrity. That person is then CHECKED against everybody else (the
     * elimination only says nobody else can be it, not that this person is), costing at most 2(N - 1) more
     * questions: 3N in total, O(N).
     *
     * <p>Returns the celebrity, or null if there is none (the prompt promises one exists, but with bad data
     * this is the honest answer).
     *
     * <p>Time Complexity: O(N) calls to knows
     * <p>Space Complexity: O(1)
     */
    public static <T> T findCelebrity(List<T> people, BiPredicate<T, T> knows) {
        if (people.isEmpty()) {
            return null;
        }
        T candidate = people.get(0);
        for (int i = 1; i < people.size(); i++) {
            T person = people.get(i);
            if (knows.test(candidate, person)) {
                candidate = person;
            }
        }
        for (T person : people) {
            if (!Objects.equals(person, candidate) && (knows.test(candidate, person) || !knows.test(person, candidate))) {
                return null;
            }
        }
        return candidate;
    }

    /**
     * Independent oracle: test each person against the definition, O(N^2). Returns null if there is none.
     */
    public static <T> T findCelebrityByCheckingEveryone(List<T> people, BiPredicate<T, T> knows) {
        for (T c : people) {
            boolean celebrity = true;
            for (T p : people) {
                if (!(Objects.equals(p, c) || (knows.test(p, c) && !knows.test(c, p)))) {
                    celebrity = false;
                    break;
                }
            }
            if (celebrity) {
                return c;
            }
        }
        return null;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    /** A party of people 0..n-1 with a set of (a knows b) pairs; counts the calls made to knows. */
    private static final class Party {
        final List<Integer> people;
        final Set<Long> acquaintances;
        int calls = 0;

        Party(List<Integer> people, Set<Long> acquaintances) {
            this.people = people;
            this.acquaintances = acquaintances;
        }

        boolean knows(Integer a, Integer b) {
            calls++;
            return acquaintances.contains(pair(a, b));
        }
    }

    private static long pair(int a, int b) {
        return ((long) a << 32) | (b & 0xFFFFFFFFL);
    }

    /**
     * Everyone knows the celebrity (if any), who knows nobody, plus random other acquaintances (only when
     * rng is non-null).
     */
    private static Party makeParty(int n, Integer celebrity, Random rng) {
        List<Integer> people = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            people.add(i);
        }
        Set<Long> acquaintances = new HashSet<>();
        for (int a : people) {
            for (int b : people) {
                if (a != b && rng != null && rng.nextDouble() < 0.5) {
                    acquaintances.add(pair(a, b));
                }
            }
        }
        if (celebrity != null) {
            Set<Long> kept = new HashSet<>();
            for (long entry : acquaintances) {
                if ((int) (entry >> 32) != celebrity) {
                    kept.add(entry);
                }
            }
            acquaintances = kept;
            for (int p : people) {
                if (p != celebrity) {
                    acquaintances.add(pair(p, celebrity));
                }
            }
        }
        return new Party(people, acquaintances);
    }

    public static void main(String[] args) {
        Random rng = new Random(142);

        Party party = makeParty(5, 3, rng);
        check(1, Objects.equals(findCelebrity(party.people, party::knows), 3), "a party of five with celebrity 3");

        check(2, findCelebrity(List.<Integer>of(), (a, b) -> true) == null, "nobody at the party");
        check(3, "solo".equals(findCelebrity(List.of("solo"), (a, b) -> false)), "a single person is vacuously the celebrity");

        party = makeParty(4, null, null);
        check(4, findCelebrity(party.people, party::knows) == null, "nobody knows anybody: no celebrity");

        // everyone knows 2, but 2 also knows 0
        party = new Party(List.of(0, 1, 2), new HashSet<>(List.of(pair(0, 2), pair(1, 2), pair(2, 0))));
        check(5, findCelebrity(party.people, party::knows) == null,
                "someone everyone knows who also knows somebody is not a celebrity");

        int bad = 0;
        String firstBad = "[]";
        int withCelebrity = 0;
        int without = 0;
        for (int round = 0; round < 1500; round++) {
            int n = 1 + rng.nextInt(8);
            int pick = rng.nextInt(n + 1);                            // 0 = no celebrity, otherwise person pick - 1
            Integer celebrity = pick == 0 ? null : pick - 1;
            party = makeParty(n, celebrity, rng);
            Integer result = findCelebrity(party.people, party::knows);
            Party fresh = new Party(party.people, party.acquaintances);
            Integer expected = findCelebrityByCheckingEveryone(fresh.people, fresh::knows);
            if (expected != null) {
                withCelebrity++;
            } else {
                without++;
            }
            if (!Objects.equals(result, expected) || party.calls > 3 * n) {
                if (bad == 0) {
                    firstBad = "(" + n + ", " + celebrity + ")";
                }
                bad++;
            }
        }
        boolean ok = bad == 0 && withCelebrity > 200 && without > 100;
        check(6, ok, "1500 seeded random parties match the O(N^2) definition check, each using at most 3N calls to knows ("
                + withCelebrity + " with a celebrity, " + without + " without) | Bad: " + firstBad);

        int n = 100_000;
        List<Integer> everyone = new ArrayList<>();
        Set<Long> knownPairs = new HashSet<>();
        for (int p = 0; p < n; p++) {
            everyone.add(p);
            if (p != n - 7) {
                knownPairs.add(pair(p, n - 7));
            }
        }
        Party big = new Party(everyone, knownPairs);
        Integer result = findCelebrity(big.people, big::knows);
        check(7, result != null && result == n - 7 && big.calls <= 3 * n,
                n + " people: found with " + big.calls + " calls to knows (3N = " + 3 * n + ")");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
