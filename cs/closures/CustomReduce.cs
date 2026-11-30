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

#nullable enable

using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_closures_CustomReduce;

/// <summary>Stand-in for java.util.NoSuchElementException.</summary>
public class NoSuchElementException : InvalidOperationException
{
    public NoSuchElementException(string message) : base(message)
    {
    }
}

/// <summary>The 48-bit LCG of java.util.Random, so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
        return unchecked((int)(seed >>> (48 - bits)));
    }

    public int NextInt(int bound)
    {
        if (bound <= 0)
        {
            throw new ArgumentException("bound must be positive");
        }
        int r = Next(31);
        int m = bound - 1;
        if ((bound & m) == 0)
        {
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
            {
            }
        }
        return r;
    }

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
    }

    public bool NextBoolean()
    {
        return Next(1) != 0;
    }
}

public static class CustomReduce
{
    /// <summary>
    /// Folds items from left to right: result = combine(result, item) for each item, starting from
    /// initial. The argument order is the prompt's: (array, combining function, initial value). The
    /// initial value may be null (it is a perfectly good starting value), because "no initial value" is the
    /// separate two-argument overload.
    ///
    /// items may be any IEnumerable, including a one-shot one; it is read exactly once.
    ///
    /// Time Complexity: O(n) calls to combine
    /// Space Complexity: O(1) besides the result
    /// </summary>
    public static R Reduce<T, R>(IEnumerable<T> items, Func<R, T, R> combine, R initial)
    {
        R result = initial;
        foreach (T item in items)
        {
            result = combine(result, item);
        }
        return result;
    }

    /// <summary>
    /// Version without an initial value: the first item is the starting value and the fold begins with the
    /// second (so a single-item input returns that item, untouched, and combine is never called). An
    /// empty input has nothing to return and throws NoSuchElementException (Python raised TypeError, as
    /// functools.reduce does).
    ///
    /// Time Complexity: O(n) calls to combine
    /// Space Complexity: O(1) besides the result
    /// </summary>
    public static T Reduce<T>(IEnumerable<T> items, Func<T, T, T> combine)
    {
        using IEnumerator<T> iterator = items.GetEnumerator();
        if (!iterator.MoveNext())
        {
            throw new NoSuchElementException("reduce() of empty iterable with no initial value");
        }
        T result = iterator.Current;
        while (iterator.MoveNext())
        {
            result = combine(result, iterator.Current);
        }
        return result;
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

    private static int Add(int a, int b)
    {
        return a + b;
    }

    private static int Total(List<int> lst)
    {
        return CustomReduce.Reduce<int, int>(lst, Add, 0);
    }

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    /// <summary>An IEnumerable that can be traversed only once, like a Python generator.</summary>
    private sealed class OneShot<T> : IEnumerable<T>
    {
        private readonly IEnumerator<T> iterator;

        public OneShot(IEnumerator<T> iterator)
        {
            this.iterator = iterator;
        }

        public IEnumerator<T> GetEnumerator()
        {
            return iterator;
        }

        IEnumerator IEnumerable.GetEnumerator()
        {
            return iterator;
        }
    }

    private static IEnumerable<int> OneShotOf(params int[] values)
    {
        IEnumerator<int> iterator = ((IEnumerable<int>)values).GetEnumerator();
        return new OneShot<int>(iterator);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Check(1, Total(new List<int> { 1, 2, 3, 4 }) == 10 && Total(new List<int>()) == 0,
                "the prompt's sum() in terms of reduce, including the empty list");

        List<string> calls = new List<string>();
        CustomReduce.Reduce<int, int>(new List<int> { 1, 2, 3 }, (int a, int b) =>
        {
            calls.Add("(" + a + ", " + b + ")");
            return a + b;
        }, 100);
        Check(2, calls.SequenceEqual(new List<string> { "(100, 1)", "(101, 2)", "(103, 3)" }),
                "combine is called on the running result and each element, left to right | Got: " + Fmt(calls));

        Check(3, CustomReduce.Reduce<int>(new List<int> { 1, 2, 3, 4 }, (a, b) => a * b) == 24
                        && CustomReduce.Reduce<int>(new List<int> { 7 }, Add) == 7,
                "no initial value: the first element starts the fold, and a single element is returned as is");

        try
        {
            CustomReduce.Reduce<int>(new List<int>(), Add);
            Check(4, false, "empty with no initial | Expected: NoSuchElementException");
        }
        catch (NoSuchElementException)
        {
            Check(4, true, "an empty input with no initial value raises NoSuchElementException");
        }

        Check(5, "start" == CustomReduce.Reduce<string, string>(new List<string>(), (a, b) => a + b, "start"),
                "an empty input returns the initial value");

        List<int> concatenated = CustomReduce.Reduce<List<int>, List<int>>(
                new List<List<int>> { new List<int> { 1 }, new List<int> { 2 }, new List<int> { 3 } },
                (acc, x) =>
                {
                    List<int> joined = new List<int>(acc);
                    joined.AddRange(x);
                    return joined;
                }, new List<int>());
        Check(6, "abc" == CustomReduce.Reduce<string, string>(new List<string> { "a", "b", "c" }, (a, b) => a + b, "")
                        && concatenated.SequenceEqual(new List<int> { 1, 2, 3 }),
                "works for strings and lists, in order (concatenation is not commutative)");

        List<int> squares = CustomReduce.Reduce<int, List<int>>(new List<int> { 1, 2, 3 }, (acc, x) =>
        {
            List<int> next = new List<int>(acc);
            next.Add(x * x);
            return next;
        }, new List<int>());
        Check(7, squares.SequenceEqual(new List<int> { 1, 4, 9 })
                        && CustomReduce.Reduce<int, int>(new List<int> { 3, 1, 2 }, (a, b) => Math.Max(a, b), 0) == 3,
                "an accumulator of a different type than the elements (build a list of squares)");

        int? noneStart = null;
        int? sumFromNone = CustomReduce.Reduce<int, int?>(new List<int> { 1, 2 }, (acc, x) => (acc ?? 0) + x, noneStart);
        Check(8, sumFromNone == 3, "null is a valid initial value (it is not confused with 'no initial value')");

        IEnumerable<int> oneShot = OneShotOf(1, 2, 3, 4);
        Check(9, CustomReduce.Reduce<int, int>(oneShot, Add, 0) == 10
                        && CustomReduce.Reduce<int>(Enumerable.Range(0, 5).ToList(), Add) == 10
                        && CustomReduce.Reduce<int, int>(new HashSet<int> { 5, 6 }, Add, 0) == 11,
                "one-shot iterables, ranges and sets work (read once)");

        JavaRandom rng = new JavaRandom(149);
        int bad = 0;
        for (int round = 0; round < 1000; round++)
        {
            List<int> values = new List<int>();
            int size = rng.NextInt(13);
            for (int i = 0; i < size; i++)
            {
                values.Add(rng.NextInt(101) - 50);
            }
            int initial = rng.NextInt(11) - 5;
            // not associative: order matters; the oracle is a plain left-to-right loop
            int oracleWithInitial = initial;
            foreach (int v in values)
            {
                oracleWithInitial = oracleWithInitial - v;
            }
            bool mismatch = CustomReduce.Reduce<int, int>(values, (a, b) => a - b, initial) != oracleWithInitial;
            if (values.Count > 0)
            {
                int oracleNoInitial = values[0];
                for (int i = 1; i < values.Count; i++)
                {
                    oracleNoInitial = oracleNoInitial - values[i];
                }
                mismatch |= CustomReduce.Reduce<int>(values, (a, b) => a - b) != oracleNoInitial;
            }
            if (mismatch)
            {
                bad++;
            }
        }
        Check(10, bad == 0, "1000 seeded random lists agree with a plain loop using subtraction "
                + "(which exposes any ordering mistake) | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
