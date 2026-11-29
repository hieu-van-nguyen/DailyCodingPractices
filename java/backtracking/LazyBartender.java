/*
 * This problem was asked by Amazon.
 *
 * At a popular bar, each customer has a set of favorite drinks, and will
 * happily accept any drink among this set. For example, in the following
 * situation, customer 0 will be satisfied with drinks 0, 1, 3, or 6.
 *
 * preferences = {
 *     0: [0, 1, 3, 6],
 *     1: [1, 4, 7],
 *     2: [2, 4, 7, 5],
 *     3: [3, 2, 5],
 *     4: [5, 8]
 * }
 *
 * A lazy bartender working at this bar is trying to reduce his effort by
 * limiting the drink recipes he must memorize. Given a dictionary input such
 * as the one above, return the fewest number of drinks he must learn in order
 * to satisfy all customers.
 *
 * For the input above, the answer would be 2, as drinks 1 and 5 will satisfy
 * everyone.
 */

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

public final class LazyBartender {

    private LazyBartender() {
    }

    /**
     * Minimum set cover: choose the fewest drinks so every customer likes at least one chosen drink. The problem
     * is NP-hard in general, so this is an exact branch-and-bound search that is fast on realistic bar sizes.
     * <ul>
     * <li>Take the uncovered customer with the FEWEST liked drinks: some drink they like must be chosen, so
     * branch over exactly those drinks (a small branching factor). Choosing one covers every customer who likes
     * it.</li>
     * <li>Prune a branch when it cannot beat the best answer found so far: even if every further drink covered as
     * many customers as the best single drink can, the customers still uncovered would need at least
     * ceil(uncovered / best single coverage) more drinks.</li>
     * <li>The search starts from a greedy cover, which supplies a good bound immediately.</li>
     * </ul>
     *
     * <p>Returns the chosen drinks as a list sorted by their natural order (one optimal choice; its size is the
     * answer). With no customers it is the empty list. Throws {@link IllegalArgumentException} if some customer
     * likes no drink at all, since nobody can satisfy them. Customers may be any type with a sensible
     * {@code toString} (it breaks ties between equally picky customers); drinks must be mutually comparable.
     *
     * <p>Time Complexity: exponential in the worst case, O(d^k) for answer size k
     * <p>Space Complexity: O(customers + drinks)
     */
    public static <C, D extends Comparable<? super D>> List<D> fewestDrinks(
            Map<C, ? extends Collection<D>> preferences) {
        Map<D, Set<C>> customersOf = new TreeMap<>();
        for (Map.Entry<C, ? extends Collection<D>> entry : preferences.entrySet()) {
            if (entry.getValue().isEmpty()) {
                throw new IllegalArgumentException("customer " + entry.getKey() + " has no favorite drinks");
            }
            for (D drink : entry.getValue()) {
                customersOf.computeIfAbsent(drink, k -> new HashSet<>()).add(entry.getKey());
            }
        }
        int mostCoverage = 1;
        for (Set<C> customers : customersOf.values()) {
            mostCoverage = Math.max(mostCoverage, customers.size());
        }

        Search<C, D> search = new Search<>(preferences, customersOf, mostCoverage);
        search.best = greedy(preferences, customersOf);
        search.run(new HashSet<>(preferences.keySet()), new ArrayList<>());
        List<D> answer = new ArrayList<>(search.best);
        Collections.sort(answer);
        return answer;
    }

    private static <C, D extends Comparable<? super D>> List<D> greedy(
            Map<C, ? extends Collection<D>> preferences, Map<D, Set<C>> customersOf) {
        Set<C> remaining = new HashSet<>(preferences.keySet());
        List<D> chosen = new ArrayList<>();
        while (!remaining.isEmpty()) {
            D bestDrink = null;
            int bestCount = -1;
            for (Map.Entry<D, Set<C>> entry : customersOf.entrySet()) {   // sorted drinks; first maximum wins
                int count = 0;
                for (C customer : entry.getValue()) {
                    if (remaining.contains(customer)) {
                        count++;
                    }
                }
                if (count > bestCount) {
                    bestCount = count;
                    bestDrink = entry.getKey();
                }
            }
            chosen.add(bestDrink);
            remaining.removeAll(customersOf.get(bestDrink));
        }
        return chosen;
    }

    private static final class Search<C, D extends Comparable<? super D>> {
        private final Map<C, ? extends Collection<D>> preferences;
        private final Map<D, Set<C>> customersOf;
        private final int mostCoverage;
        List<D> best;

        Search(Map<C, ? extends Collection<D>> preferences, Map<D, Set<C>> customersOf, int mostCoverage) {
            this.preferences = preferences;
            this.customersOf = customersOf;
            this.mostCoverage = mostCoverage;
        }

        void run(Set<C> uncovered, List<D> chosen) {
            if (uncovered.isEmpty()) {
                if (chosen.size() < best.size()) {
                    best = new ArrayList<>(chosen);
                }
                return;
            }
            int neededMore = (uncovered.size() + mostCoverage - 1) / mostCoverage;
            if (chosen.size() + neededMore >= best.size()) {
                return;
            }
            C pivot = Collections.min(uncovered, Comparator
                    .<C>comparingInt(c -> preferences.get(c).size())
                    .thenComparing(String::valueOf));
            for (D drink : new TreeSet<>(preferences.get(pivot))) {
                chosen.add(drink);
                Set<C> stillUncovered = new HashSet<>(uncovered);
                stillUncovered.removeAll(customersOf.get(drink));
                run(stillUncovered, chosen);
                chosen.remove(chosen.size() - 1);
            }
        }
    }

    /** Independent oracle: try every group of drinks, smallest size first; returns the size of the first that works. */
    public static <C, D extends Comparable<? super D>> int fewestDrinksByCombinations(
            Map<C, ? extends Collection<D>> preferences) {
        TreeSet<D> all = new TreeSet<>();
        for (Collection<D> liked : preferences.values()) {
            all.addAll(liked);
        }
        List<D> drinks = new ArrayList<>(all);
        for (int size = 0; size <= drinks.size(); size++) {
            if (anyGroupWorks(preferences, drinks, size, 0, new HashSet<>())) {
                return size;
            }
        }
        throw new IllegalArgumentException("unsatisfiable");
    }

    private static <C, D> boolean anyGroupWorks(Map<C, ? extends Collection<D>> preferences, List<D> drinks, int size,
                                                int from, Set<D> chosen) {
        if (chosen.size() == size) {
            for (Collection<D> liked : preferences.values()) {
                boolean hit = false;
                for (D drink : liked) {
                    if (chosen.contains(drink)) {
                        hit = true;
                        break;
                    }
                }
                if (!hit) {
                    return false;
                }
            }
            return true;
        }
        for (int i = from; i < drinks.size(); i++) {
            chosen.add(drinks.get(i));
            boolean works = anyGroupWorks(preferences, drinks, size, i + 1, chosen);
            chosen.remove(drinks.get(i));
            if (works) {
                return true;
            }
        }
        return false;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static <C, D> boolean satisfiesAll(Map<C, ? extends Collection<D>> preferences, List<D> chosen) {
        for (Collection<D> liked : preferences.values()) {
            boolean hit = false;
            for (D drink : liked) {
                if (chosen.contains(drink)) {
                    hit = true;
                    break;
                }
            }
            if (!hit) {
                return false;
            }
        }
        return true;
    }

    public static void main(String[] args) {
        Map<Integer, List<Integer>> preferences = new LinkedHashMap<>();
        preferences.put(0, List.of(0, 1, 3, 6));
        preferences.put(1, List.of(1, 4, 7));
        preferences.put(2, List.of(2, 4, 7, 5));
        preferences.put(3, List.of(3, 2, 5));
        preferences.put(4, List.of(5, 8));
        List<Integer> result = fewestDrinks(preferences);
        check(1, result.size() == 2, "prompt example: two drinks suffice | Expected: 2 drinks, Got: " + result);

        check(2, satisfiesAll(preferences, result) && result.equals(List.of(1, 5)),
                "the chosen drinks satisfy everyone (the prompt's pair 1 and 5) | Got: " + result);

        check(3, fewestDrinks(Map.<Integer, List<Integer>>of()).isEmpty(), "no customers, no drinks to learn");
        check(4, fewestDrinks(Map.of(0, List.of(4), 1, List.of(4), 2, List.of(4, 9))).size() == 1,
                "one drink everyone likes");
        check(5, fewestDrinks(Map.of(0, List.of(1), 1, List.of(2), 2, List.of(3))).size() == 3,
                "nobody shares a favorite");

        // Drinks A = {1,2,3,4}, B = {1,3,5}, C = {2,4,6} (customers 1-6). Greedy-by-coverage takes A first and then
        // needs both B and C (3 drinks); the optimum is B + C (2 drinks).
        Map<Integer, List<String>> tricky = Map.of(1, List.of("A", "B"), 2, List.of("A", "C"), 3, List.of("A", "B"),
                4, List.of("A", "C"), 5, List.of("B"), 6, List.of("C"));
        List<String> trickyResult = fewestDrinks(tricky);
        check(6, trickyResult.equals(List.of("B", "C")) && fewestDrinksByCombinations(tricky) == 2,
                "a case where the greedy choice (A first) is not optimal | Got: " + trickyResult);

        boolean raised = false;
        try {
            Map<Integer, List<Integer>> hopeless = new LinkedHashMap<>();
            hopeless.put(0, List.of(1));
            hopeless.put(1, List.of());
            fewestDrinks(hopeless);
        } catch (IllegalArgumentException e) {
            raised = true;
        }
        check(7, raised, "a customer with no favorite drinks raises IllegalArgumentException");

        List<String> named = fewestDrinks(Map.of("ann", List.of("tea", "milk"), "bob", List.of("milk"),
                "cy", List.of("tea")));
        check(8, named.equals(List.of("milk", "tea")), "string names | Got: " + named);

        Random rng = new Random(115);
        List<String> bad = new ArrayList<>();
        Set<Integer> sizes = new TreeSet<>();
        for (int round = 0; round < 600; round++) {
            int drinks = 1 + rng.nextInt(8);
            int customers = rng.nextInt(9);
            Map<Integer, List<Integer>> data = new LinkedHashMap<>();
            for (int c = 0; c < customers; c++) {
                List<Integer> pool = new ArrayList<>();
                for (int d = 0; d < drinks; d++) {
                    pool.add(d);
                }
                Collections.shuffle(pool, rng);
                int count = 1 + rng.nextInt(Math.min(drinks, 4));
                data.put(c, new ArrayList<>(pool.subList(0, count)));
            }
            List<Integer> chosen = fewestDrinks(data);
            sizes.add(chosen.size());
            if (chosen.size() != fewestDrinksByCombinations(data) || !satisfiesAll(data, chosen)) {
                bad.add(data.toString());
            }
        }
        boolean ok = bad.isEmpty() && sizes.size() >= 3;
        check(9, ok, "600 seeded random bars: the answer is optimal (equals trying every group) and satisfies "
                + "everyone; answer sizes seen: " + sizes + " | Bad: " + bad.subList(0, Math.min(1, bad.size())));

        Map<Integer, List<Integer>> bar = new LinkedHashMap<>();
        for (int c = 0; c < 60; c++) {
            bar.put(c, List.of(c % 12, (c * 5 + 3) % 12, (c * 7 + 1) % 12));
        }
        result = fewestDrinks(bar);
        check(10, result.size() == fewestDrinksByCombinations(bar) && satisfiesAll(bar, result),
                "a 60-customer, 12-drink bar is still solved exactly | Got: " + result);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
