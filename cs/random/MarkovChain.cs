/*
 * This problem was asked by Google.
 *
 * You are given a starting state start, a list of transition probabilities
 * for a Markov chain, and a number of steps numSteps. Run the Markov chain
 * starting from start for numSteps and compute the number of times we
 * visited each state.
 *
 * For example, given the starting state a, number of steps 5000, and the
 * following transition probabilities (each entry is source, target, probability;
 * in C# a list of Transition objects):
 *
 * [
 *   ('a', 'a', 0.9),
 *   ('a', 'b', 0.075),
 *   ('a', 'c', 0.025),
 *   ('b', 'a', 0.15),
 *   ('b', 'b', 0.8),
 *   ('b', 'c', 0.05),
 *   ('c', 'a', 0.25),
 *   ('c', 'b', 0.25),
 *   ('c', 'c', 0.5)
 * ]
 *
 * One instance of running this Markov chain might produce
 * { 'a': 3012, 'b': 1656, 'c': 332 }.
 */

#nullable enable

using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_random_MarkovChain;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
        return (int)(seed >>> (48 - bits));
    }

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
    }
}

/// <summary>Insertion-ordered map from state to visit count (Java's LinkedHashMap with merge(state, 1, Integer::sum)).</summary>
public sealed class LinkedCounts<S> : IEnumerable<KeyValuePair<S, int>> where S : notnull
{
    private readonly List<S> order = new List<S>();
    private readonly Dictionary<S, int> counts = new Dictionary<S, int>();

    public int Count
    {
        get { return order.Count; }
    }

    public bool IsEmpty
    {
        get { return order.Count == 0; }
    }

    public IReadOnlyList<S> Keys
    {
        get { return order; }
    }

    public IEnumerable<int> Values
    {
        get
        {
            foreach (S key in order)
            {
                yield return counts[key];
            }
        }
    }

    public bool TryGetValue(S key, out int count)
    {
        return counts.TryGetValue(key, out count);
    }

    public void Increment(S key)
    {
        int existing;
        if (counts.TryGetValue(key, out existing))
        {
            counts[key] = existing + 1;
        }
        else
        {
            counts[key] = 1;
            order.Add(key);
        }
    }

    public IEnumerator<KeyValuePair<S, int>> GetEnumerator()
    {
        foreach (S key in order)
        {
            yield return new KeyValuePair<S, int>(key, counts[key]);
        }
    }

    IEnumerator IEnumerable.GetEnumerator()
    {
        return GetEnumerator();
    }
}

public static class MarkovChain
{
    /** One edge of the chain: from Source to Target with the given probability. */
    public record Transition<S>(S Source, S Target, double Probability);

    public static readonly List<Transition<char>> ExampleTransitions = new List<Transition<char>>
    {
        new Transition<char>('a', 'a', 0.9), new Transition<char>('a', 'b', 0.075), new Transition<char>('a', 'c', 0.025),
        new Transition<char>('b', 'a', 0.15), new Transition<char>('b', 'b', 0.8), new Transition<char>('b', 'c', 0.05),
        new Transition<char>('c', 'a', 0.25), new Transition<char>('c', 'b', 0.25), new Transition<char>('c', 'c', 0.5),
    };

    /** Cumulative outgoing-probability table of one state. */
    private sealed class Row<S>
    {
        internal readonly List<S> Targets = new List<S>();
        internal readonly List<double> Cumulative = new List<double>();
    }

    /** Uses System.Random.Shared as the source of uniform draws in [0, 1). */
    public static LinkedCounts<S> RunMarkovChain<S>(S start, List<Transition<S>> transitions, int numSteps)
        where S : notnull
    {
        return RunMarkovChain(start, transitions, numSteps, Random.Shared.NextDouble);
    }

    /**
     * Counts visits to each state over numSteps states, in the same sense as the prompt's example (whose
     * counts sum to numSteps): the starting state is the first visit and each of the remaining numSteps - 1
     * transitions adds one more. So the counts always sum to exactly numSteps (numSteps = 0, or a negative
     * number, gives an empty map).
     *
     * Each state's outgoing probabilities are turned into a cumulative table once, and every step is a binary
     * search of one uniform draw in [0, 1) (the same technique as a weighted random choice). uniform is
     * injectable for deterministic tests. The result keeps first-visit order.
     *
     * Throws ArgumentException if some state's outgoing probabilities don't sum to 1, or the
     * walk reaches a state with no outgoing transitions.
     *
     * Time Complexity: O(numSteps * log k), k = outgoing edges per state
     * Space Complexity: O(number of transitions)
     */
    public static LinkedCounts<S> RunMarkovChain<S>(S start, List<Transition<S>> transitions, int numSteps,
                                                    Func<double> uniform)
        where S : notnull
    {
        Dictionary<S, Row<S>> table = new Dictionary<S, Row<S>>();
        foreach (Transition<S> t in transitions)
        {
            Row<S>? found;
            if (!table.TryGetValue(t.Source, out found))
            {
                found = new Row<S>();
                table[t.Source] = found;
            }
            Row<S> row = found;
            row.Targets.Add(t.Target);
            double previous = row.Cumulative.Count == 0 ? 0.0 : row.Cumulative[row.Cumulative.Count - 1];
            row.Cumulative.Add(previous + t.Probability);
        }

        foreach (KeyValuePair<S, Row<S>> entry in table)
        {
            List<double> cumulative = entry.Value.Cumulative;
            if (Math.Abs(cumulative[cumulative.Count - 1] - 1.0) > 1e-9)
            {
                throw new ArgumentException("probabilities leaving " + entry.Key + " must sum to 1");
            }
        }

        LinkedCounts<S> visits = new LinkedCounts<S>();
        S state = start;
        for (int step = 0; step < numSteps; step++)
        {
            visits.Increment(state);
            if (step == numSteps - 1)
            {
                break;
            }
            Row<S>? next;
            if (!table.TryGetValue(state, out next))
            {
                throw new ArgumentException("state " + state + " has no outgoing transitions");
            }
            int index = BisectRight(next.Cumulative, uniform());
            state = next.Targets[Math.Min(index, next.Targets.Count - 1)];
        }
        return visits;
    }

    /** First index whose value is strictly greater than x (Python's bisect_right). */
    private static int BisectRight(List<double> sorted, double x)
    {
        int lo = 0;
        int hi = sorted.Count;
        while (lo < hi)
        {
            int mid = (lo + hi) >>> 1;
            if (x < sorted[mid])
            {
                hi = mid;
            }
            else
            {
                lo = mid + 1;
            }
        }
        return lo;
    }
}

public static class Program
{
    // --- Test Suite ---

    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    /// <summary>A supplier replaying the given draws in order (InvalidOperationException once they run out).</summary>
    private static Func<double> Draws(params double[] values)
    {
        int position = 0;
        return () =>
        {
            if (position >= values.Length)
            {
                throw new InvalidOperationException("no more draws");
            }
            return values[position++];
        };
    }

    /// <summary>Formats like Java's Map.toString: {a=1, b=2}.</summary>
    private static string FmtMap(IEnumerable<KeyValuePair<char, int>> map)
    {
        return "{" + string.Join(", ", map.Select(kv => kv.Key + "=" + kv.Value)) + "}";
    }

    /// <summary>Map equality: same size and same count for every key (order ignored).</summary>
    private static bool SameMap(LinkedCounts<char> actual, Dictionary<char, int> expected)
    {
        if (actual.Count != expected.Count)
        {
            return false;
        }
        foreach (KeyValuePair<char, int> kv in expected)
        {
            int got;
            if (!actual.TryGetValue(kv.Key, out got) || got != kv.Value)
            {
                return false;
            }
        }
        return true;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // Hand-traced: from a, 0.95 lands past a's 0.9 edge -> b; from b, 0.0 -> a;
        // from a, 0.99 -> c; from c, 0.5 hits the 0.5 edge exactly -> next bucket c.
        // Visits: a, b, a, c, c.
        LinkedCounts<char> result = MarkovChain.RunMarkovChain('a', MarkovChain.ExampleTransitions, 5, Draws(0.95, 0.0, 0.99, 0.5));
        Dictionary<char, int> expected = new Dictionary<char, int> { { 'a', 2 }, { 'b', 1 }, { 'c', 2 } };
        Check(1, SameMap(result, expected), "deterministic walk a,b,a,c,c | Expected: " + FmtMap(expected) + ", Got: " + FmtMap(result));

        // An absorbing state keeps the walk in place.
        List<MarkovChain.Transition<char>> absorbing = new List<MarkovChain.Transition<char>>
        {
            new MarkovChain.Transition<char>('a', 'b', 1.0),
            new MarkovChain.Transition<char>('b', 'b', 1.0),
        };
        result = MarkovChain.RunMarkovChain('a', absorbing, 5, () => 0.3);
        expected = new Dictionary<char, int> { { 'a', 1 }, { 'b', 4 } };
        Check(2, SameMap(result, expected), "absorbing state | Expected: " + FmtMap(expected) + ", Got: " + FmtMap(result));

        result = MarkovChain.RunMarkovChain('a', MarkovChain.ExampleTransitions, 1);
        Check(3, SameMap(result, new Dictionary<char, int> { { 'a', 1 } }), "one step visits only the start | Got: " + FmtMap(result));
        Check(4, MarkovChain.RunMarkovChain('a', MarkovChain.ExampleTransitions, 0).IsEmpty, "zero steps");

        // Seeded live run: only hard invariants -- counts sum to numSteps and every visited state belongs to the
        // chain. No frequency assertions.
        JavaRandom rng = new JavaRandom(2026);
        result = MarkovChain.RunMarkovChain('a', MarkovChain.ExampleTransitions, 5000, rng.NextDouble);
        int total = 0;
        foreach (int count in result.Values)
        {
            total += count;
        }
        int startCount;
        bool hasStart = result.TryGetValue('a', out startCount);
        bool ok = total == 5000 && new HashSet<char> { 'a', 'b', 'c' }.IsSupersetOf(result.Keys) && hasStart && startCount >= 1;
        Check(5, ok, "seeded 5000-step run: counts sum to 5000, states within the chain | Got: " + FmtMap(result));

        bool raised = false;
        try
        {
            MarkovChain.RunMarkovChain('a', new List<MarkovChain.Transition<char>> { new MarkovChain.Transition<char>('a', 'a', 0.5) }, 3);
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(6, raised, "probabilities don't sum to 1 raises ArgumentException");

        raised = false;
        try
        {
            MarkovChain.RunMarkovChain('a', new List<MarkovChain.Transition<char>> { new MarkovChain.Transition<char>('a', 'z', 1.0) }, 3, () => 0.1);
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(7, raised, "dead-end state raises ArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
