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

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_closures_ConsCarCdr;

public static class ConsCarCdr
{
    /// <summary>
    /// A Church-style pair: it holds no fields of its own, it only knows how to hand its two elements to a
    /// selector function. (The method is generic in the selector's result type, so a lambda cannot implement
    /// this interface directly; Cons uses a small private class instead.)
    /// </summary>
    public interface Pair<A, B>
    {
        R Apply<R>(Func<A, B, R> selector);
    }

    private sealed class ConsPair<A, B> : Pair<A, B>
    {
        private readonly A first;
        private readonly B second;

        public ConsPair(A a, B b)
        {
            first = a;
            second = b;
        }

        public R Apply<R>(Func<A, B, R> selector)
        {
            return selector(first, second);
        }
    }

    public static Pair<A, B> Cons<A, B>(A a, B b)
    {
        return new ConsPair<A, B>(a, b);
    }

    /// <summary>
    /// A pair is a function that, when called with a selector f, applies f to (a, b). Passing a selector that
    /// returns the first argument recovers a.
    ///
    /// Time Complexity: O(1)
    /// Space Complexity: O(1)
    /// </summary>
    public static A Car<A, B>(Pair<A, B> pair)
    {
        return pair.Apply<A>((first, second) => first);
    }

    /// <summary>
    /// Same idea as car, but the selector returns the second argument.
    ///
    /// Time Complexity: O(1)
    /// Space Complexity: O(1)
    /// </summary>
    public static B Cdr<A, B>(Pair<A, B> pair)
    {
        return pair.Apply<B>((first, second) => second);
    }
}

// --- Test Suite ---

public static class Program
{
    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    private static string Show<T>(T value)
    {
        return value == null ? "null" : (value.ToString() ?? "null");
    }

    private static void CheckPair<A, B>(int number, ConsCarCdr.Pair<A, B> p, A expectedCar, B expectedCdr)
    {
        A gotCar = ConsCarCdr.Car(p);
        B gotCdr = ConsCarCdr.Cdr(p);
        bool same = EqualityComparer<A>.Default.Equals(gotCar, expectedCar)
                && EqualityComparer<B>.Default.Equals(gotCdr, expectedCdr);
        string description = "Expected: car=" + Show(expectedCar) + ", cdr=" + Show(expectedCdr)
                + " | Got: car=" + Show(gotCar) + ", cdr=" + Show(gotCdr);
        Check(number, same, description);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        CheckPair<int, int>(1, ConsCarCdr.Cons<int, int>(3, 4), 3, 4);
        CheckPair<string, string>(2, ConsCarCdr.Cons<string, string>("left", "right"), "left", "right");
        CheckPair<int, int>(3, ConsCarCdr.Cons<int, int>(0, -1), 0, -1);
        CheckPair<string?, int>(4, ConsCarCdr.Cons<string?, int>(null, 42), null, 42);

        return failures > 0 ? 1 : 0;
    }
}
