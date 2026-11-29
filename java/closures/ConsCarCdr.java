/*
 * This problem was asked by Jane Street.
 *
 * cons(a, b) constructs a pair, and car(pair) and cdr(pair) returns the first
 * and last element of that pair. For example, car(cons(3, 4)) returns 3, and
 * cdr(cons(3, 4)) returns 4.
 *
 * Given this implementation of cons (in Java, a pair is an object that takes a selector function f
 * and returns f(a, b)):
 *
 * static <A, B> Pair<A, B> cons(A a, B b) {
 *     return new Pair<>() {
 *         public <R> R apply(BiFunction<? super A, ? super B, ? extends R> f) {
 *             return f.apply(a, b);
 *         }
 *     };
 * }
 *
 * Implement car and cdr.
 */

import java.util.Objects;
import java.util.function.BiFunction;

public final class ConsCarCdr {

    private ConsCarCdr() {
    }

    /**
     * A Church-style pair: it holds no fields of its own, it only knows how to hand its two elements to a
     * selector function. (The method is generic in the selector's result type, so a Java lambda cannot implement
     * this interface directly; {@link #cons} uses an anonymous class instead.)
     */
    public interface Pair<A, B> {
        <R> R apply(BiFunction<? super A, ? super B, ? extends R> selector);
    }

    public static <A, B> Pair<A, B> cons(A a, B b) {
        return new Pair<>() {
            @Override
            public <R> R apply(BiFunction<? super A, ? super B, ? extends R> f) {
                return f.apply(a, b);
            }
        };
    }

    /**
     * A pair is a function that, when called with a selector f, applies f to (a, b). Passing a selector that
     * returns the first argument recovers a.
     *
     * <p>Time Complexity: O(1)
     * <p>Space Complexity: O(1)
     */
    public static <A, B> A car(Pair<A, B> pair) {
        return pair.<A>apply((a, b) -> a);
    }

    /**
     * Same idea as car, but the selector returns the second argument.
     *
     * <p>Time Complexity: O(1)
     * <p>Space Complexity: O(1)
     */
    public static <A, B> B cdr(Pair<A, B> pair) {
        return pair.<B>apply((a, b) -> b);
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static <A, B> void checkPair(int number, Pair<A, B> p, A expectedCar, B expectedCdr) {
        A gotCar = car(p);
        B gotCdr = cdr(p);
        check(number, Objects.equals(gotCar, expectedCar) && Objects.equals(gotCdr, expectedCdr),
                "Expected: car=" + expectedCar + ", cdr=" + expectedCdr + " | Got: car=" + gotCar + ", cdr=" + gotCdr);
    }

    public static void main(String[] args) {
        checkPair(1, cons(3, 4), 3, 4);
        checkPair(2, cons("left", "right"), "left", "right");
        checkPair(3, cons(0, -1), 0, -1);
        checkPair(4, cons(null, 42), null, 42);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
