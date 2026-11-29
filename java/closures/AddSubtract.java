/*
 * This problem was asked by Squarespace.
 *
 * Write a function, addSubtract, which alternately adds and subtracts curried arguments. Here are some sample operations:
 *
 * addSubtract(7) -> 7
 *
 * addSubtract(1)(2)(3) -> 1 + 2 - 3 -> 0
 *
 * addSubtract(-5)(10)(3)(9) -> -5 + 10 - 3 + 9 -> 11
 *
 * (Java has no callable numbers, so the curried calls are written addSubtract(1).call(2).call(3), and the
 * running total is read with value().)
 */

import java.util.Random;

public final class AddSubtract {

    private AddSubtract() {
    }

    /**
     * The running total together with the sign of the next operation. Python used a callable int subclass; Java
     * cannot make a number callable, so this small immutable class plays that role: {@link #value()} is the
     * total and {@link #call(long)} returns a NEW Running with the number added or subtracted, so curried calls
     * look like {@code addSubtract(1).call(2).call(3)}. Because each call returns a fresh object and nothing is
     * mutated, a partial result can be reused: {@code f = addSubtract(1); f.call(2)} and {@code f.call(5)} do not
     * affect each other.
     *
     * <p>Arithmetic overflow throws {@link ArithmeticException} instead of silently wrapping around.
     */
    public static final class Running {
        private final long total;
        private final int nextSign;

        private Running(long total, int nextSign) {
            this.total = total;
            this.nextSign = nextSign;
        }

        /** The running total after the arguments seen so far. */
        public long value() {
            return total;
        }

        /** Adds or subtracts the number (alternating, starting with an addition) and returns the new state. */
        public Running call(long number) {
            long delta = nextSign > 0 ? number : Math.negateExact(number);
            return new Running(Math.addExact(total, delta), -nextSign);
        }

        @Override
        public boolean equals(Object o) {
            return o instanceof Running && ((Running) o).total == total && ((Running) o).nextSign == nextSign;
        }

        @Override
        public int hashCode() {
            return 31 * Long.hashCode(total) + nextSign;
        }

        @Override
        public String toString() {
            return Long.toString(total);
        }
    }

    /**
     * The first argument starts the total, then the following arguments are alternately added and subtracted,
     * beginning with an addition: the second is added, the third subtracted, the fourth added, and so on (this
     * is how the prompt's examples work out: 1 + 2 - 3 = 0, -5 + 10 - 3 + 9 = 11). A single argument just gives
     * itself. Read the total with {@code value()}; continue the chain with {@code call(next)}.
     *
     * <p>Time Complexity: O(1) per call (O(k) for k arguments)
     * <p>Space Complexity: O(1) per call
     */
    public static Running addSubtract(long first) {
        return new Running(first, 1);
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
        Running result = addSubtract(7);
        check(1, result.value() == 7, "addSubtract(7) -> 7 | Got: " + result);

        result = addSubtract(1).call(2).call(3);
        check(2, result.value() == 0, "addSubtract(1).call(2).call(3) -> 1 + 2 - 3 -> 0 | Got: " + result);

        result = addSubtract(-5).call(10).call(3).call(9);
        check(3, result.value() == 11, "addSubtract(-5).call(10).call(3).call(9) -> 11 | Got: " + result);

        Running base = addSubtract(1);
        Running two = base.call(2);
        Running five = base.call(5);
        check(4, base.value() == 1 && two.value() == 3 && five.value() == 6 && two.call(10).value() == -7,
                "partial results are not mutated by later calls (1 + 2 = 3, 1 + 5 = 6, 1 + 2 - 10 = -7) | Got: "
                        + base + ", " + two + ", " + five + ", " + two.call(10));

        Random rng = new Random(166);
        int bad = 0;
        for (int round = 0; round < 500; round++) {
            long[] numbers = new long[rng.nextInt(12) + 1];
            for (int i = 0; i < numbers.length; i++) {
                numbers[i] = rng.nextInt(101) - 50;
            }
            long expected = numbers[0];
            for (int i = 1; i < numbers.length; i++) {
                expected += i % 2 == 1 ? numbers[i] : -numbers[i];
            }
            Running chain = addSubtract(numbers[0]);
            for (int i = 1; i < numbers.length; i++) {
                chain = chain.call(numbers[i]);
            }
            if (chain.value() != expected) {
                bad++;
            }
        }
        check(5, bad == 0, "500 seeded random chains (first, then + - + - ...) match a direct sum | Bad: " + bad);

        Running chain = addSubtract(0);
        long expectedSum = 0;
        for (int i = 1; i <= 2000; i++) {
            chain = chain.call(i);
            expectedSum += i % 2 == 1 ? i : -i;   // 0, then +1 -2 +3 -4 ...
        }
        check(6, chain.value() == expectedSum,
                "a chain of 2000 calls (no recursion involved) | Expected: " + expectedSum + ", Got: " + chain);

        check(7, addSubtract(1).call(2).call(3).toString().equals("0") && addSubtract(4).call(1).value() + 1 == 6
                        && addSubtract(1).call(2).equals(addSubtract(1).call(2)),
                "the result prints as a plain number, supports arithmetic on value(), and compares by state");

        // Python rejected floats, strings, None and bools with TypeError because its callable int subclass would
        // silently truncate them. Java's static types already rule those out, so the nearest meaningful check is
        // that overflow is detected rather than silently wrapping.
        int rejected = 0;
        try {
            addSubtract(Long.MAX_VALUE).call(1);
        } catch (ArithmeticException e) {
            rejected++;
        }
        try {
            addSubtract(0).call(Long.MIN_VALUE).call(1).call(Long.MIN_VALUE);
        } catch (ArithmeticException e) {
            rejected++;
        }
        try {
            addSubtract(0).call(1).call(Long.MIN_VALUE);
        } catch (ArithmeticException e) {
            rejected++;
        }
        check(8, rejected == 3, "overflow throws ArithmeticException instead of silently wrapping around");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
