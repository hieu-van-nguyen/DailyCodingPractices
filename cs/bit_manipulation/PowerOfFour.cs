/*
 * This problem was asked by Indeed.
 *
 * Given a 32-bit positive integer N, determine whether it is a power of four
 * in faster than O(log N) time
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Numerics;
using System.Runtime.CompilerServices;
using System.Text.RegularExpressions;

namespace Dcp_bit_manipulation_PowerOfFour;

public static class PowerOfFour
{
    /// <summary>
    /// Constant-time bit test, no loop and no division:
    /// <list type="number">
    /// <item>n &gt; 0 and (n &amp; (n - 1)) == 0: exactly one bit is set, so n is a power of two (n - 1 turns that
    /// bit off and all lower bits on);</item>
    /// <item>(n &amp; 0x55555555) != 0: powers of four are 4^k = 2^(2k), so the set bit sits at an EVEN
    /// position, and 0x55555555 (binary 0101...01) has ones at exactly the even positions of a 32-bit word.</item>
    /// </list>
    /// Together they mean "a single bit, at an even position".
    ///
    /// Valid for 32-bit positive integers (up to 2^32 - 1, which is why the parameter is a long: the unsigned
    /// 32-bit range does not fit in an int); a larger value throws ArgumentException since the mask
    /// would be too short. Zero and negative numbers are simply not powers of four.
    ///
    /// Time Complexity: O(1)
    /// Space Complexity: O(1)
    /// </summary>
    public static bool IsPowerOfFour(long n)
    {
        if (n >= 1L << 32)
        {
            throw new ArgumentException("n must fit in 32 bits");
        }
        return n > 0 && (n & (n - 1)) == 0 && (n & 0x55555555L) != 0;
    }

    /// <summary>The same idea for integers of any size: one set bit whose position (bitLength - 1) is even.</summary>
    public static bool IsPowerOfFourAnySize(BigInteger n)
    {
        return n.Sign > 0 && (n & (n - BigInteger.One)).Sign == 0 && ((int)n.GetBitLength() - 1) % 2 == 0;
    }

    /// <summary>Independent oracle: the O(log n) loop the prompt wants to beat.</summary>
    public static bool IsPowerOfFourByDivision(long n)
    {
        if (n < 1)
        {
            return false;
        }
        while (n % 4 == 0)
        {
            n /= 4;
        }
        return n == 1;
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

    private static string FmtBool(bool b)
    {
        return b ? "true" : "false";
    }

    private static string FmtList<T>(List<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    private static string StripCommentsAndStrings(string code)
    {
        string noBlock = Regex.Replace(code, @"(?s)/\*.*?\*/", " ");
        string noLine = Regex.Replace(noBlock, @"//[^\n]*", " ");
        return Regex.Replace(noLine, "\"(\\\\.|[^\"\\\\])*\"", "\"\"");
    }

    /// <summary>Bodies (text between the braces) of every method whose declaration matches the signature pattern.</summary>
    private static List<string> MethodBodies(string source, Regex signature)
    {
        List<string> bodies = new List<string>();
        foreach (Match match in signature.Matches(source))
        {
            int open = source.IndexOf('{', match.Index + match.Length);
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

    private static string SourcePath([CallerFilePath] string path = "")
    {
        return path;
    }

    private static string? ReadOwnSource()
    {
        // The compile-time path of this file first, then locations relative to the working directory.
        foreach (string candidate in new string[] { SourcePath(), "c-sharp/bit_manipulation/PowerOfFour.cs", "bit_manipulation/PowerOfFour.cs", "PowerOfFour.cs" })
        {
            try
            {
                if (candidate.Length > 0)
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long fourTo15 = 1L << 30;
        long[] inputs =
        {
            1, 4, 16, 64, 256, fourTo15,
            2, 8, 32, 1L << 31,
            0, -4, 3, 5, 12, 17,
            fourTo15 + 1, (1L << 32) - 1,
        };
        bool[] expected =
        {
            true, true, true, true, true, true,
            false, false, false, false,
            false, false, false, false, false, false,
            false, false,
        };

        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            bool result = PowerOfFour.IsPowerOfFour(inputs[i]);
            Check(number, result == expected[i], $"n={inputs[i]} | Expected: {FmtBool(expected[i])}, Got: {FmtBool(result)}");
        }

        number++;
        List<long> bad = new List<long>();
        for (long n = 0; n < 70000; n++)
        {
            if (PowerOfFour.IsPowerOfFour(n) != PowerOfFour.IsPowerOfFourByDivision(n))
            {
                bad.Add(n);
            }
        }
        Check(number, bad.Count == 0, "0..69999 match the division loop | Bad: " + FmtList(bad.GetRange(0, Math.Min(3, bad.Count))));

        number++;
        bad = new List<long>();
        for (int i = 0; i < 32; i++)
        {
            long p = 1L << i;
            int bitLength = 64 - BitOperations.LeadingZeroCount((ulong)p);
            if (PowerOfFour.IsPowerOfFour(p) != (bitLength % 2 == 1))
            {
                bad.Add(p);
            }
        }
        Check(number, bad.Count == 0,
                "each of the 32 powers of two is a power of four exactly when its exponent is even | Bad: "
                        + FmtList(bad.GetRange(0, Math.Min(3, bad.Count))));

        number++;
        BigInteger fourTo200 = BigInteger.Pow(new BigInteger(4), 200);
        bool ok = PowerOfFour.IsPowerOfFourAnySize(fourTo200) && !PowerOfFour.IsPowerOfFourAnySize(fourTo200 << 1);
        for (long n = 0; n < 5000; n++)
        {
            ok &= PowerOfFour.IsPowerOfFourAnySize(new BigInteger(n)) == PowerOfFour.IsPowerOfFourByDivision(n);
        }
        Check(number, ok, "the any-size variant handles 4^200 and agrees with the loop on 0..4999");

        number++;
        bool threw = false;
        try
        {
            PowerOfFour.IsPowerOfFour(1L << 32);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(number, threw, "a value that does not fit in 32 bits raises IllegalArgumentException");

        number++;
        string? source = ReadOwnSource();
        if (source == null)
        {
            Check(number, false, "the IsPowerOfFour body has no loop and no division or modulo "
                    + "(source file not found from this directory)");
        }
        else
        {
            List<string> bodies = MethodBodies(source, new Regex("public static bool IsPowerOfFour\\(long"));
            Regex forbidden = new Regex("\\b(for|while|do)\\b|/|%");
            List<string> found = new List<string>();
            foreach (string body in bodies)
            {
                foreach (Match match in forbidden.Matches(body))
                {
                    found.Add(match.Value);
                }
            }
            Check(number, bodies.Count == 1 && found.Count == 0,
                    $"the IsPowerOfFour body ({bodies.Count} found) has no loop and no division or modulo "
                            + "(also inside compound assignments) | Found: " + FmtList(found));
        }

        return failures > 0 ? 1 : 0;
    }
}
