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

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;

namespace Dcp_closures_LateBindingClosures;

public static class LateBindingClosures
{
    /// <summary>
    /// Prints 9 ten times, not 0 through 9. Each lambda doesn't capture the *value* of i at the time it
    /// was created -- it captures the *variable* (here a one-element array standing in for Python's loop
    /// variable, mirroring the Java port). Python closures are
    /// late-binding: the variable is looked up at call time, not definition time. By the time any lambda is
    /// actually called, the loop has finished and the variable is stuck at its final value, 9.
    /// </summary>
    public static List<Func<int>> BuggyFunctions()
    {
        List<Func<int>> functions = new List<Func<int>>();
        int[] i = { 0 };   // the single shared variable every closure sees
        for (int n = 0; n < 10; n++)
        {
            i[0] = n;
            functions.Add(() => i[0]);
        }
        return functions;
    }

    /// <summary>
    /// Fix: force early binding by capturing the current value of i in a fresh per-iteration copy (the
    /// equivalent of Python's default-argument trick lambda i=i: i). The copy is a new variable on every
    /// iteration, so each closure keeps its own value.
    ///
    /// Time Complexity: O(1) per call
    /// Space Complexity: O(1) per closure
    /// </summary>
    public static List<Func<int>> FixedFunctions()
    {
        List<Func<int>> functions = new List<Func<int>>();
        for (int i = 0; i < 10; i++)
        {
            int copy = i;
            functions.Add(() => copy);
        }
        return functions;
    }

    /// <summary>
    /// Second prompt. Prints 3, 3, 3 rather than 1, 2, 3: a closure created inside the loop is the same trap as
    /// the one above. Each printer closes over the shared *variable* i, and by the time the functions are called
    /// the loop has ended with i == 3.
    /// </summary>
    public static List<Action> MakeFunctionsBuggy()
    {
        List<Action> flist = new List<Action>();
        int[] i = { 0 };   // shared variable, as in Python's make_functions scope
        foreach (int item in new int[] { 1, 2, 3 })
        {
            i[0] = item;
            flist.Add(() => Console.WriteLine(i[0]));
        }
        return flist;
    }

    /// <summary>Fix 1: bind the current value at definition time with a per-iteration copy (Python: a default argument).</summary>
    public static List<Action> MakeFunctionsFixedDefaultArg()
    {
        List<Action> flist = new List<Action>();
        foreach (int i in new int[] { 1, 2, 3 })
        {
            int copy = i;
            flist.Add(() => Console.WriteLine(copy));
        }
        return flist;
    }

    /// <summary>Fix 2: build each closure in its own method call, so every one gets its own value variable.</summary>
    public static List<Action> MakeFunctionsFixedFactory()
    {
        List<Action> result = new List<Action>();
        foreach (int i in new int[] { 1, 2, 3 })
        {
            result.Add(MakePrinter(i));
        }
        return result;
    }

    private static Action MakePrinter(int value)
    {
        return () => Console.WriteLine(value);
    }

    /// <summary>Fix 3: partial application stores the argument value immediately (Python: functools.partial).</summary>
    public static List<Action> MakeFunctionsFixedPartial()
    {
        List<Action> result = new List<Action>();
        foreach (int i in new int[] { 1, 2, 3 })
        {
            // a lambda, so Console.Out is looked up when the function runs, not captured now
            result.Add(Partial<int>(x => Console.WriteLine(x), i));
        }
        return result;
    }

    private static Action Partial<T>(Action<T> function, T argument)
    {
        return () => function(argument);
    }

    /// <summary>What calling every function in turn writes to stdout, as a list of tokens.</summary>
    internal static List<string> Printed(List<Action> functions)
    {
        TextWriter original = Console.Out;
        StringWriter buffer = new StringWriter();
        Console.SetOut(buffer);
        try
        {
            foreach (Action f in functions)
            {
                f();
            }
        }
        finally
        {
            Console.SetOut(original);
        }
        string text = buffer.ToString().Trim();
        if (text.Length == 0)
        {
            return new List<string>();
        }
        return text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).ToList();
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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<int> buggyResults = new List<int>();
        foreach (Func<int> f in LateBindingClosures.BuggyFunctions())
        {
            buggyResults.Add(f());
        }
        List<int> expectedBuggy = Enumerable.Repeat(9, 10).ToList();
        Check(1, buggyResults.SequenceEqual(expectedBuggy),
                "Buggy version prints all 9s | Expected: " + Fmt(expectedBuggy) + ", Got: " + Fmt(buggyResults));

        List<int> fixedResults = new List<int>();
        foreach (Func<int> f in LateBindingClosures.FixedFunctions())
        {
            fixedResults.Add(f());
        }
        List<int> expectedFixed = new List<int> { 0, 1, 2, 3, 4, 5, 6, 7, 8, 9 };
        Check(2, fixedResults.SequenceEqual(expectedFixed),
                "Fixed version prints 0-9 | Expected: " + Fmt(expectedFixed) + ", Got: " + Fmt(fixedResults));

        List<string> printedBuggy = LateBindingClosures.Printed(LateBindingClosures.MakeFunctionsBuggy());
        Check(3, printedBuggy.SequenceEqual(new List<string> { "3", "3", "3" }),
                "p188 snippet prints 3 3 3, not 1 2 3 | Got: " + Fmt(printedBuggy));

        // insertion-ordered (name, functions) pairs, like the Java LinkedHashMap
        List<KeyValuePair<string, List<Action>>> fixes = new List<KeyValuePair<string, List<Action>>>
        {
            new KeyValuePair<string, List<Action>>("default argument (per-iteration copy)", LateBindingClosures.MakeFunctionsFixedDefaultArg()),
            new KeyValuePair<string, List<Action>>("factory function", LateBindingClosures.MakeFunctionsFixedFactory()),
            new KeyValuePair<string, List<Action>>("partial application", LateBindingClosures.MakeFunctionsFixedPartial()),
        };
        List<string> resultParts = new List<string>();
        bool ok = true;
        foreach (KeyValuePair<string, List<Action>> fix in fixes)
        {
            List<string> output = LateBindingClosures.Printed(fix.Value);
            resultParts.Add(fix.Key + "=" + Fmt(output));
            ok &= output.SequenceEqual(new List<string> { "1", "2", "3" });
        }
        string results = "{" + string.Join(", ", resultParts) + "}";
        Check(4, ok, "all three fixes print 1 2 3 | Got: " + results);

        return failures > 0 ? 1 : 0;
    }
}
