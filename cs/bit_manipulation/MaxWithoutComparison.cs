/*
 * This problem was asked by Nvidia.
 *
 * Find the maximum of two numbers without using any if-else statements,
 * branching, or direct comparisons
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Numerics;
using System.Text.RegularExpressions;

namespace Dcp_bit_manipulation_MaxWithoutComparison;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Addend = 0xBL;
    private const long Mask = (1L << 48) - 1;

    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + Addend) & Mask;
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
}

public static class MaxWithoutComparison
{
    /// <summary>Java's BigInteger.bitLength(): bits needed excluding the sign bit.</summary>
    private static int BitLength(BigInteger n)
    {
        return (int)n.GetBitLength();
    }

    /**
     * The sign of the difference selects the answer. With diff = a - b, shifting diff right by 63 (arithmetic
     * shift) leaves only the sign: -1 (all 1-bits) when diff is negative, 0 otherwise. ANDing diff with that mask
     * gives diff when a < b and 0 when a >= b, so a - (diff & mask) is a - (a - b) = b when a < b, and a
     * otherwise. No if, no comparison operator, no branching.
     *
     * Overflow: ints are widened to long before subtracting, so diff is exact for every pair of ints. For
     * arbitrarily large values use the BigInteger overload.
     *
     * Time Complexity: O(1)
     * Space Complexity: O(1)
     */
    public static int MaxOfTwo(int a, int b)
    {
        long diff = (long)a - b;
        long signMask = diff >> 63;        // -1 if diff is negative, else 0
        return (int)(a - (diff & signMask));
    }

    /**
     * The same trick for integers of any size and sign. diff >> BitLength(diff) shifts all the
     * value bits out, leaving only the sign (-1 when diff is negative, 0 otherwise), mirroring Python's
     * diff >> diff.bit_length(). BigInteger has unlimited width, so there is no overflow concern.
     *
     * Time Complexity: O(log |a - b|) bit operations
     * Space Complexity: O(1)
     */
    public static BigInteger MaxOfTwo(BigInteger a, BigInteger b)
    {
        BigInteger diff = a - b;
        BigInteger signMask = diff >> BitLength(diff);        // -1 if diff is negative, else 0
        return a - (diff & signMask);
    }

    /** The mirror image: b + (diff & mask) is a when a < b and b otherwise. */
    public static int MinOfTwo(int a, int b)
    {
        long diff = (long)a - b;
        long signMask = diff >> 63;
        return (int)(b + (diff & signMask));
    }

    public static BigInteger MinOfTwo(BigInteger a, BigInteger b)
    {
        BigInteger diff = a - b;
        BigInteger signMask = diff >> BitLength(diff);
        return b + (diff & signMask);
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

    private static string StripCommentsAndStrings(string code)
    {
        string noBlock = Regex.Replace(code, @"(?s)/\*.*?\*/", " ");
        string noLine = Regex.Replace(noBlock, @"//[^\n]*", " ");
        return Regex.Replace(noLine, @"""(\\.|[^""\\])*""", "\"\"");
    }

    /// <summary>Bodies (text between the braces) of every method whose declaration matches the signature pattern.</summary>
    private static List<string> MethodBodies(string source, Regex signature)
    {
        List<string> bodies = new List<string>();
        foreach (Match matcher in signature.Matches(source))
        {
            int open = source.IndexOf('{', matcher.Index + matcher.Length);
            int depth = 0;
            int i = open;
            for (; i < source.Length; i++)
            {
                char c = source[i];
                if (c == '{')
                {
                    depth++;
                }
                else if (c == '}')
                {
                    depth--;
                    if (depth == 0)
                    {
                        break;
                    }
                }
            }
            bodies.Add(StripCommentsAndStrings(source.Substring(open + 1, i - (open + 1))));
        }
        return bodies;
    }

    private static string SourcePath([System.Runtime.CompilerServices.CallerFilePath] string path = "")
    {
        return path;
    }

    private static string? ReadOwnSource()
    {
        // The compile-time path of this file comes first; the relative locations are fallbacks.
        string[] candidates = new string[]
        {
            SourcePath(),
            "c-sharp/bit_manipulation/MaxWithoutComparison.cs",
            "bit_manipulation/MaxWithoutComparison.cs",
            "MaxWithoutComparison.cs",
        };
        foreach (string candidate in candidates)
        {
            try
            {
                if (candidate.Length > 0 && File.Exists(candidate))
                {
                    return File.ReadAllText(candidate);
                }
            }
            catch (Exception)
            {
                // try the next location
            }
        }
        return null;
    }

    /// <summary>Java List.toString() of the first limit elements (like subList(0, min(limit, size))).</summary>
    private static string Fmt(List<string> items, int limit)
    {
        return "[" + string.Join(", ", items.Take(limit)) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] testCases = new int[][]
        {
            new int[] { 3, 7, 7 },
            new int[] { 7, 3, 7 },
            new int[] { 5, 5, 5 },
            new int[] { 0, 0, 0 },
            new int[] { -1, 1, 1 },
            new int[] { -5, -9, -5 },
            new int[] { -9, -5, -5 },
            new int[] { 0, -1, 0 },
        };

        int number = 0;
        foreach (int[] testCase in testCases)
        {
            number++;
            int result = MaxWithoutComparison.MaxOfTwo(testCase[0], testCase[1]);
            bool same = MaxWithoutComparison.MaxOfTwo(new BigInteger(testCase[0]), new BigInteger(testCase[1]))
                    == new BigInteger(testCase[2]);
            Check(number, result == testCase[2] && same,
                    $"max({testCase[0]}, {testCase[1]}) | Expected: {testCase[2]}, Got: {result}");
        }

        BigInteger thirty = BigInteger.Pow(new BigInteger(10), 30);
        number++;
        BigInteger bigResult = MaxWithoutComparison.MaxOfTwo(thirty, thirty + BigInteger.One);
        Check(number, bigResult == thirty + BigInteger.One,
                $"max(10^30, 10^30 + 1) | Expected: {thirty + BigInteger.One}, Got: {bigResult}");
        number++;
        bigResult = MaxWithoutComparison.MaxOfTwo(BigInteger.Negate(thirty), BigInteger.Negate(thirty) - BigInteger.One);
        Check(number, bigResult == BigInteger.Negate(thirty),
                $"max(-10^30, -10^30 - 1) | Expected: {BigInteger.Negate(thirty)}, Got: {bigResult}");

        number++;
        JavaRandom rng = new JavaRandom(67);
        List<string> bad = new List<string>();
        for (int round = 0; round < 20000; round++)
        {
            int a = rng.NextInt(2_000_001) - 1_000_000;
            int b = rng.NextInt(2_000_001) - 1_000_000;
            BigInteger bigA = new BigInteger(a);
            BigInteger bigB = new BigInteger(b);
            if (MaxWithoutComparison.MaxOfTwo(a, b) != Math.Max(a, b) || MaxWithoutComparison.MinOfTwo(a, b) != Math.Min(a, b)
                    || MaxWithoutComparison.MaxOfTwo(bigA, bigB) != BigInteger.Max(bigA, bigB)
                    || MaxWithoutComparison.MinOfTwo(bigA, bigB) != BigInteger.Min(bigA, bigB))
            {
                bad.Add($"({a}, {b})");
            }
        }
        Check(number, bad.Count == 0, "20000 seeded random pairs agree with the built-in max and min | Bad: "
                + Fmt(bad, 3));

        // Extremes of the int range, where a - b overflows int (the long widening handles it).
        number++;
        int[] extremes = new int[] { int.MinValue, int.MinValue + 1, -1, 0, 1, int.MaxValue - 1, int.MaxValue };
        bool extremesOk = true;
        foreach (int a in extremes)
        {
            foreach (int b in extremes)
            {
                extremesOk &= MaxWithoutComparison.MaxOfTwo(a, b) == Math.Max(a, b) && MaxWithoutComparison.MinOfTwo(a, b) == Math.Min(a, b);
            }
        }
        Check(number, extremesOk, "all pairs of int extremes (a - b overflows an int) agree with Math.max and Math.min");

        number++;
        string? source = ReadOwnSource();
        if (source == null)
        {
            Check(number, false, "the MaxOfTwo bodies have no if, conditional expression, comparison, boolean operator "
                    + "or loop | source file not found from this directory");
        }
        else
        {
            List<string> bodies = MethodBodies(source, new Regex(@"public static \w+ MaxOfTwo\("));
            Regex forbidden = new Regex(@"\b(if|else|while|for|do|switch|case|compareTo|CompareTo|max|min|Max|Min|signum|Sign|abs|Abs)\b"
                    + @"|\?|==|!=|<=|>=|&&|\|\||(?<!<)<(?![<=])|(?<!>)>(?![>=])");
            List<string> found = new List<string>();
            foreach (string body in bodies)
            {
                foreach (Match hit in forbidden.Matches(body))
                {
                    found.Add(hit.Value);
                }
            }
            Check(number, bodies.Count == 2 && found.Count == 0,
                    "the MaxOfTwo bodies (" + bodies.Count + " found) have no if, conditional expression, comparison, "
                            + "boolean operator or loop | Found: " + Fmt(found, found.Count));
        }

        return failures > 0 ? 1 : 0;
    }
}
