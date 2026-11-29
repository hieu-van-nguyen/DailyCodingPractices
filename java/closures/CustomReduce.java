/*
 * This problem was asked by Stripe.
 *
 * reduce (also known as fold) is a function that takes in an array, a
 * combining function, and an initial value and builds up a result by calling
 * the combining function on each element of the array, left to right. For
 * example, we can write sum() in terms of reduce:
 *
 * static int add(int a, int b) {
 *     return a + b;
 * }
 *
 * static int sum(List<Integer> lst) {
 *     return reduce(lst, CustomReduce::add, 0);
 * }
 *
 * This should call add on the initial value with the first element of the
 * array, and then the result of that with the second element of the array,
 * and so on until we reach the end, when we return the sum of the array.
 *
 * Implement your own version of reduce
 */

import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Random;
import java.util.Set;
import java.util.function.BiFunction;
import java.util.function.BinaryOperator;
import java.util.stream.IntStream;

public final class CustomReduce {

    private CustomReduce() {
    }

    /**
     * Folds {@code items} from left to right: result = combine(result, item) for each item, starting from
     * {@code initial}. The argument order is the prompt's: (array, combining function, initial value). The
     * initial value may be null (it is a perfectly good starting value), because "no initial value" is the
     * separate two-argument overload.
     *
     * <p>{@code items} may be any Iterable, including a one-shot one; it is read exactly once.
     *
     * <p>Time Complexity: O(n) calls to combine
     * <p>Space Complexity: O(1) besides the result
     */
    public static <T, R> R reduce(Iterable<? extends T> items, BiFunction<R, ? super T, R> combine, R initial) {
        R result = initial;
        for (T item : items) {
            result = combine.apply(result, item);
        }
        return result;
    }

    /**
     * Version without an initial value: the first item is the starting value and the fold begins with the
     * second (so a single-item input returns that item, untouched, and {@code combine} is never called). An
     * empty input has nothing to return and throws {@link NoSuchElementException} (Python raised TypeError, as
     * functools.reduce does).
     *
     * <p>Time Complexity: O(n) calls to combine
     * <p>Space Complexity: O(1) besides the result
     */
    public static <T> T reduce(Iterable<T> items, BinaryOperator<T> combine) {
        Iterator<T> iterator = items.iterator();
        if (!iterator.hasNext()) {
            throw new NoSuchElementException("reduce() of empty iterable with no initial value");
        }
        T result = iterator.next();
        while (iterator.hasNext()) {
            result = combine.apply(result, iterator.next());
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

    private static int add(int a, int b) {
        return a + b;
    }

    private static int total(List<Integer> lst) {
        return reduce(lst, CustomReduce::add, 0);
    }

    public static void main(String[] args) {
        check(1, total(List.of(1, 2, 3, 4)) == 10 && total(List.of()) == 0,
                "the prompt's sum() in terms of reduce, including the empty list");

        List<String> calls = new ArrayList<>();
        reduce(List.of(1, 2, 3), (Integer a, Integer b) -> {
            calls.add("(" + a + ", " + b + ")");
            return a + b;
        }, 100);
        check(2, calls.equals(List.of("(100, 1)", "(101, 2)", "(103, 3)")),
                "combine is called on the running result and each element, left to right | Got: " + calls);

        check(3, reduce(List.of(1, 2, 3, 4), (a, b) -> a * b) == 24 && reduce(List.of(7), CustomReduce::add) == 7,
                "no initial value: the first element starts the fold, and a single element is returned as is");

        try {
            reduce(List.<Integer>of(), CustomReduce::add);
            check(4, false, "empty with no initial | Expected: NoSuchElementException");
        } catch (NoSuchElementException e) {
            check(4, true, "an empty input with no initial value raises NoSuchElementException");
        }

        check(5, "start".equals(reduce(List.<String>of(), (String a, String b) -> a + b, "start")),
                "an empty input returns the initial value");

        List<Integer> concatenated = reduce(List.of(List.of(1), List.of(2), List.of(3)), (List<Integer> acc, List<Integer> x) -> {
            List<Integer> joined = new ArrayList<>(acc);
            joined.addAll(x);
            return joined;
        }, new ArrayList<Integer>());
        check(6, "abc".equals(reduce(List.of("a", "b", "c"), (String a, String b) -> a + b, ""))
                        && concatenated.equals(List.of(1, 2, 3)),
                "works for strings and lists, in order (concatenation is not commutative)");

        List<Integer> squares = reduce(List.of(1, 2, 3), (List<Integer> acc, Integer x) -> {
            List<Integer> next = new ArrayList<>(acc);
            next.add(x * x);
            return next;
        }, new ArrayList<Integer>());
        check(7, squares.equals(List.of(1, 4, 9)) && reduce(List.of(3, 1, 2), (Integer a, Integer b) -> Math.max(a, b), 0) == 3,
                "an accumulator of a different type than the elements (build a list of squares)");

        Integer noneStart = null;
        Integer sumFromNone = reduce(List.of(1, 2), (Integer acc, Integer x) -> (acc == null ? 0 : acc) + x, noneStart);
        check(8, sumFromNone == 3, "null is a valid initial value (it is not confused with 'no initial value')");

        Iterable<Integer> oneShot = oneShotOf(1, 2, 3, 4);
        check(9, reduce(oneShot, CustomReduce::add, 0) == 10
                        && reduce(IntStream.range(0, 5).boxed().toList(), CustomReduce::add) == 10
                        && reduce(Set.of(5, 6), CustomReduce::add, 0) == 11,
                "one-shot iterables, ranges and sets work (read once)");

        Random rng = new Random(149);
        int bad = 0;
        for (int round = 0; round < 1000; round++) {
            List<Integer> values = new ArrayList<>();
            int size = rng.nextInt(13);
            for (int i = 0; i < size; i++) {
                values.add(rng.nextInt(101) - 50);
            }
            int initial = rng.nextInt(11) - 5;
            // not associative: order matters; the oracle is a plain left-to-right loop
            int oracleWithInitial = initial;
            for (int v : values) {
                oracleWithInitial = oracleWithInitial - v;
            }
            boolean mismatch = reduce(values, (Integer a, Integer b) -> a - b, initial) != oracleWithInitial;
            if (!values.isEmpty()) {
                int oracleNoInitial = values.get(0);
                for (int i = 1; i < values.size(); i++) {
                    oracleNoInitial = oracleNoInitial - values.get(i);
                }
                mismatch |= reduce(values, (a, b) -> a - b) != oracleNoInitial;
            }
            if (mismatch) {
                bad++;
            }
        }
        check(10, bad == 0, "1000 seeded random lists agree with a plain loop using subtraction "
                + "(which exposes any ordering mistake) | Bad: " + bad);

        if (failures > 0) {
            System.exit(1);
        }
    }

    /** An Iterable that can be traversed only once, like a Python generator. */
    private static Iterable<Integer> oneShotOf(Integer... values) {
        Iterator<Integer> iterator = List.of(values).iterator();
        return () -> iterator;
    }
}
