/*
 * This problem was asked by Pinterest.
 *
 * The sequence [0, 1, ..., N] has been jumbled, and the only clue you have
 * for its order is an array representing whether each number is larger or
 * smaller than the last. Given this information, reconstruct an array that
 * is consistent with it. For example, given [None, +, +, -, +], you could
 * return [1, 2, 3, 0, 4]
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_array_ReconstructFromComparisons;

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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
            int u = r;
            r = u % bound;
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }

    public bool NextBoolean()
    {
        return Next(1) != 0;
    }
}

public static class ReconstructFromComparisons
{
    /// <summary>
    /// Keep the pool of unused numbers as the range lo..hi. For each position look at the sign of the NEXT comparison:
    /// if the next number must be larger, this position takes the smallest unused number (lo), leaving everything
    /// bigger available; if the next must be smaller, it takes the largest unused number (hi). That keeps the choice
    /// for the next position always possible, and the final position gets the single number left (lo == hi). The
    /// input uses null (Python's None) for the first position (nothing to compare with) and '+' (larger than
    /// the previous) or '-' (smaller) afterwards.
    ///
    /// Any consistent array is accepted by the prompt; this returns one, and not necessarily the prompt's
    /// [1, 2, 3, 0, 4] (for that input it gives [0, 1, 4, 2, 3]). A consistent answer always exists. An empty array,
    /// a non-null first entry, or any later entry other than '+' / '-' (including null) throws
    /// ArgumentException.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n) for the result
    /// </summary>
    public static int[] Reconstruct(char?[]? signs)
    {
        if (signs == null || signs.Length == 0 || signs[0] != null)
        {
            throw new ArgumentException("expected [null, then '+' or '-' for every later position]");
        }
        for (int i = 1; i < signs.Length; i++)
        {
            if (signs[i] == null || (signs[i] != '+' && signs[i] != '-'))
            {
                throw new ArgumentException("expected [null, then '+' or '-' for every later position]");
            }
        }

        int low = 0;
        int high = signs.Length - 1;
        int[] result = new int[signs.Length];
        for (int i = 1; i < signs.Length; i++)
        {
            if (signs[i] == '+')
            {
                result[i - 1] = low;
                low++;
            }
            else
            {
                result[i - 1] = high;
                high--;
            }
        }
        result[signs.Length - 1] = low;           // low == high: the last unused number
        return result;
    }

    /// <summary>Independent check: a permutation of 0..N whose neighbours agree with every sign.</summary>
    public static bool IsConsistent(char?[] signs, int[] arrangement)
    {
        int[] sorted = (int[])arrangement.Clone();
        Array.Sort(sorted);
        if (sorted.Length != signs.Length)
        {
            return false;
        }
        for (int i = 0; i < sorted.Length; i++)
        {
            if (sorted[i] != i)
            {
                return false;
            }
        }
        for (int i = 1; i < signs.Length; i++)
        {
            int a = arrangement[i - 1];
            int b = arrangement[i];
            bool good = signs[i] == '+' ? b > a : b < a;
            if (!good)
            {
                return false;
            }
        }
        return true;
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

    /// <summary>Builds [null, c1, c2, ...] from the characters of rest.</summary>
    private static char?[] Signs(string rest)
    {
        char?[] output = new char?[rest.Length + 1];
        for (int i = 0; i < rest.Length; i++)
        {
            output[i + 1] = rest[i];
        }
        return output;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        char?[] signs = Signs("++-+");
        int[] result = ReconstructFromComparisons.Reconstruct(signs);
        Check(1, ReconstructFromComparisons.IsConsistent(signs, result), "prompt example gives a valid array | Got: " + Fmt(result));
        Check(2, ReconstructFromComparisons.IsConsistent(signs, new int[] { 1, 2, 3, 0, 4 }),
            "the prompt's own answer [1, 2, 3, 0, 4] satisfies the checker");
        Check(3, result.SequenceEqual(new int[] { 0, 1, 4, 2, 3 }),
            "the exact array this method builds | Expected: [0, 1, 4, 2, 3], Got: " + Fmt(result));

        Check(4, ReconstructFromComparisons.Reconstruct(Signs("")).SequenceEqual(new int[] { 0 }), "one element");
        int[] single = ReconstructFromComparisons.Reconstruct(Signs("-"));
        Check(5, single.SequenceEqual(new int[] { 1, 0 }), "a single decrease | Got: " + Fmt(single));
        int[] ups = ReconstructFromComparisons.Reconstruct(Signs("+++"));
        Check(6, ups.SequenceEqual(new int[] { 0, 1, 2, 3 }), "all increases | Got: " + Fmt(ups));
        int[] downs = ReconstructFromComparisons.Reconstruct(Signs("---"));
        Check(7, downs.SequenceEqual(new int[] { 3, 2, 1, 0 }), "all decreases | Got: " + Fmt(downs));

        List<string> errors = new List<string>();
        string[] names = { "empty", "first not null", "bad symbol", "null in the middle" };
        char?[][] badInputs =
        {
            new char?[0],
            new char?[] { '+', '+' },
            new char?[] { null, '+', 'x' },
            new char?[] { null, '+', null },
        };
        for (int i = 0; i < badInputs.Length; i++)
        {
            try
            {
                ReconstructFromComparisons.Reconstruct(badInputs[i]);
                errors.Add(names[i]);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(8, errors.Count == 0, "malformed input raises IllegalArgumentException | Not rejected: " + Fmt(errors));

        JavaRandom rng = new JavaRandom(79);
        List<string> bad = new List<string>();
        for (int round = 0; round < 500; round++)
        {
            StringBuilder rest = new StringBuilder();
            int len = rng.NextInt(13);
            for (int i = 0; i < len; i++)
            {
                rest.Append(rng.NextBoolean() ? '+' : '-');
            }
            char?[] randomSigns = Signs(rest.ToString());
            if (!ReconstructFromComparisons.IsConsistent(randomSigns, ReconstructFromComparisons.Reconstruct(randomSigns)))
            {
                bad.Add(rest.ToString());
            }
        }
        Check(9, bad.Count == 0, "500 seeded random sign lists: the result is a permutation of 0..N that agrees with "
            + "every sign | Bad: " + Fmt(bad.Take(2)));

        return failures > 0 ? 1 : 0;
    }
}
