/*
 * This problem was asked by Dropbox.
 *
 * What does the below code snippet print out? How can we fix the anonymous
 * functions to behave as we'd expect?
 *
 * functions = []
 * for i in range(10):
 *     functions.append(lambda: i)
 *
 * for f in functions:
 *     print(f())
 *
 * This problem was asked by Google.
 *
 * What will this code print out?
 *
 * def make_functions():
 *     flist = []
 *
 *     for i in [1, 2, 3]:
 *         def print_i():
 *             print(i)
 *         flist.append(print_i)
 *
 *     return flist
 *
 * functions = make_functions()
 * for f in functions:
 *     f()
 *
 * How can we make it print out what we apparently want?
 *
 * (The snippets above are Python. Java refuses to compile a lambda that captures a loop variable that is
 * mutated, so the Python behaviour is reproduced below with a shared mutable holder: buggyFunctions() and
 * makeFunctionsBuggy(). The fixes use a per-iteration copy, a factory method, or a partial application.)
 */

import java.io.ByteArrayOutputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;
import java.util.function.Supplier;

public final class LateBindingClosures {

    private LateBindingClosures() {
    }

    /**
     * Prints 9 ten times, not 0 through 9. Each lambda doesn't capture the *value* of {@code i} at the time it
     * was created -- it captures the *variable* (here a one-element array standing in for Python's loop
     * variable, since Java only allows capturing effectively final variables). Python closures are
     * late-binding: the variable is looked up at call time, not definition time. By the time any lambda is
     * actually called, the loop has finished and the variable is stuck at its final value, 9.
     */
    public static List<Supplier<Integer>> buggyFunctions() {
        List<Supplier<Integer>> functions = new ArrayList<>();
        int[] i = {0};   // the single shared variable every closure sees
        for (int n = 0; n < 10; n++) {
            i[0] = n;
            functions.add(() -> i[0]);
        }
        return functions;
    }

    /**
     * Fix: force early binding by capturing the current value of {@code i} in a fresh per-iteration copy (the
     * equivalent of Python's default-argument trick {@code lambda i=i: i}). The copy is a new variable on every
     * iteration, so each closure keeps its own value.
     *
     * <p>Time Complexity: O(1) per call
     * <p>Space Complexity: O(1) per closure
     */
    public static List<Supplier<Integer>> fixedFunctions() {
        List<Supplier<Integer>> functions = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            final int copy = i;
            functions.add(() -> copy);
        }
        return functions;
    }

    /**
     * Second prompt. Prints 3, 3, 3 rather than 1, 2, 3: a closure created inside the loop is the same trap as
     * the one above. Each printer closes over the shared *variable* i, and by the time the functions are called
     * the loop has ended with i == 3.
     */
    public static List<Runnable> makeFunctionsBuggy() {
        List<Runnable> flist = new ArrayList<>();
        int[] i = {0};   // shared variable, as in Python's make_functions scope
        for (int value : new int[]{1, 2, 3}) {
            i[0] = value;
            flist.add(() -> System.out.println(i[0]));
        }
        return flist;
    }

    /** Fix 1: bind the current value at definition time with a per-iteration copy (Python: a default argument). */
    public static List<Runnable> makeFunctionsFixedDefaultArg() {
        List<Runnable> flist = new ArrayList<>();
        for (int i : new int[]{1, 2, 3}) {
            final int copy = i;
            flist.add(() -> System.out.println(copy));
        }
        return flist;
    }

    /** Fix 2: build each closure in its own method call, so every one gets its own {@code value} variable. */
    public static List<Runnable> makeFunctionsFixedFactory() {
        List<Runnable> result = new ArrayList<>();
        for (int i : new int[]{1, 2, 3}) {
            result.add(makePrinter(i));
        }
        return result;
    }

    private static Runnable makePrinter(int value) {
        return () -> System.out.println(value);
    }

    /** Fix 3: partial application stores the argument value immediately (Python: functools.partial). */
    public static List<Runnable> makeFunctionsFixedPartial() {
        List<Runnable> result = new ArrayList<>();
        for (int i : new int[]{1, 2, 3}) {
            // a lambda, not System.out::println, which would bind the current stream immediately
            result.add(partial(x -> System.out.println(x), i));
        }
        return result;
    }

    private static <T> Runnable partial(Consumer<T> function, T argument) {
        return () -> function.accept(argument);
    }

    /** What calling every function in turn writes to stdout, as a list of tokens. */
    private static List<String> printed(List<Runnable> functions) {
        PrintStream original = System.out;
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        System.setOut(new PrintStream(buffer, true, StandardCharsets.UTF_8));
        try {
            for (Runnable f : functions) {
                f.run();
            }
        } finally {
            System.setOut(original);
        }
        String text = buffer.toString(StandardCharsets.UTF_8).trim();
        return text.isEmpty() ? List.of() : Arrays.asList(text.split("\\s+"));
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
        List<Integer> buggyResults = new ArrayList<>();
        for (Supplier<Integer> f : buggyFunctions()) {
            buggyResults.add(f.get());
        }
        List<Integer> expectedBuggy = Collections.nCopies(10, 9);
        check(1, buggyResults.equals(expectedBuggy),
                "Buggy version prints all 9s | Expected: " + expectedBuggy + ", Got: " + buggyResults);

        List<Integer> fixedResults = new ArrayList<>();
        for (Supplier<Integer> f : fixedFunctions()) {
            fixedResults.add(f.get());
        }
        List<Integer> expectedFixed = List.of(0, 1, 2, 3, 4, 5, 6, 7, 8, 9);
        check(2, fixedResults.equals(expectedFixed),
                "Fixed version prints 0-9 | Expected: " + expectedFixed + ", Got: " + fixedResults);

        List<String> printedBuggy = printed(makeFunctionsBuggy());
        check(3, printedBuggy.equals(List.of("3", "3", "3")),
                "p188 snippet prints 3 3 3, not 1 2 3 | Got: " + printedBuggy);

        Map<String, List<Runnable>> fixes = new LinkedHashMap<>();
        fixes.put("default argument (per-iteration copy)", makeFunctionsFixedDefaultArg());
        fixes.put("factory function", makeFunctionsFixedFactory());
        fixes.put("partial application", makeFunctionsFixedPartial());
        Map<String, List<String>> results = new LinkedHashMap<>();
        boolean ok = true;
        for (Map.Entry<String, List<Runnable>> fix : fixes.entrySet()) {
            List<String> output = printed(fix.getValue());
            results.put(fix.getKey(), output);
            ok &= output.equals(List.of("1", "2", "3"));
        }
        check(4, ok, "all three fixes print 1 2 3 | Got: " + results);

        if (failures > 0) {
            System.exit(1);
        }
    }
}
