/*
 * This problem was asked by Apple.
 *
 * Gray code is a binary code where each successive value differ in only
 * one bit, as well as when wrapping around. Gray code is common in
 * hardware so that we don't see temporary spurious values during
 * transitions.
 *
 * Given a number of bits n, generate a possible gray code for it.
 *
 * For example, for n = 2, one gray code would be [00, 01, 11, 10].
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_bit_manipulation_GrayCode;

public static class GrayCode
{
    /**
     * The i-th Gray code is i ^ (i >> 1): flipping the bit that changes between i and i + 1 in the binary
     * counter turns every step into a single-bit change, and the last value (100..0 -> 10..0 pattern) differs
     * from the first (0) in exactly one bit, so it wraps too.
     *
     * Returns the 2^n codes as ints (format them with ToBitStrings(int[], int) for n-bit strings).
     * n = 0 gives [0]. A negative n throws ArgumentException, and so does n above 30 because the
     * 2^n codes would not fit in an array of ints.
     *
     * (Java's grayCode is named Compute here: a member may not share its enclosing type's name.)
     *
     * Time Complexity: O(2^n)
     * Space Complexity: O(2^n)
     */
    public static int[] Compute(int n)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }
        if (n > 30)
        {
            throw new ArgumentException("n must be at most 30");
        }
        int[] codes = new int[1 << n];
        for (int i = 0; i < codes.Length; i++)
        {
            codes[i] = i ^ (i >> 1);
        }
        return codes;
    }

    /** Formats each code as a zero-padded n-bit binary string (the empty string when n = 0). */
    public static string[] ToBitStrings(int[] codes, int n)
    {
        string[] result = new string[codes.Length];
        for (int i = 0; i < codes.Length; i++)
        {
            if (n > 0)
            {
                string bits = Convert.ToString(codes[i], 2);
                result[i] = new string('0', Math.Max(0, n - bits.Length)) + bits;
            }
            else
            {
                result[i] = "";
            }
        }
        return result;
    }

    /** Independent check of the defining properties, including wrap-around. */
    public static bool IsValidGrayCode(int[] codes, int n)
    {
        if (n < 0 || n > 30 || codes.Length != (1 << n))
        {
            return false;
        }
        HashSet<int> distinct = new HashSet<int>();
        foreach (int c in codes)
        {
            distinct.Add(c);
        }
        if (distinct.Count != codes.Length)
        {
            return false;
        }
        foreach (int c in codes)
        {
            if (c < 0 || c >= (1 << n))
            {
                return false;
            }
        }
        for (int i = 0; i < codes.Length; i++)
        {
            int next = codes[(i + 1) % codes.Length];
            int differingBits = BitOperations.PopCount(unchecked((uint)(codes[i] ^ next)));
            if (codes.Length > 1 && differingBits != 1)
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

    /// <summary>Java Arrays.toString for string[].</summary>
    private static string Fmt(string[] values)
    {
        return "[" + string.Join(", ", values) + "]";
    }

    /// <summary>Java Arrays.toString for int[].</summary>
    private static string Fmt(int[] values)
    {
        return "[" + string.Join(", ", values.Select(v => v.ToString(CultureInfo.InvariantCulture))) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] result = GrayCode.ToBitStrings(GrayCode.Compute(2), 2);
        Check(1, result.SequenceEqual(new string[] { "00", "01", "11", "10" }),
                "n=2 matches the prompt | Expected: [00, 01, 11, 10], Got: " + Fmt(result));

        result = GrayCode.ToBitStrings(GrayCode.Compute(3), 3);
        string[] expected = new string[] { "000", "001", "011", "010", "110", "111", "101", "100" };
        Check(2, result.SequenceEqual(expected), "n=3 | Expected: " + Fmt(expected) + ", Got: " + Fmt(result));

        Check(3, GrayCode.Compute(1).SequenceEqual(new int[] { 0, 1 }), "n=1 | Got: " + Fmt(GrayCode.Compute(1)));
        Check(4, GrayCode.Compute(0).SequenceEqual(new int[] { 0 }), "n=0 | Got: " + Fmt(GrayCode.Compute(0)));

        bool ok = true;
        for (int n = 0; n <= 10; n++)
        {
            ok &= GrayCode.IsValidGrayCode(GrayCode.Compute(n), n);
        }
        Check(5, ok, "n=0..10 are valid Gray codes: all distinct, one-bit steps, wraps around");

        // The validator itself must reject a bad sequence (plain binary counting).
        Check(6, !GrayCode.IsValidGrayCode(new int[] { 0, 1, 2, 3 }, 2), "validator rejects plain binary 0,1,2,3");

        bool threw = false;
        try
        {
            GrayCode.Compute(-1);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(7, threw, "n=-1 raises ArgumentException");

        // The codes live in an int[], so n is capped.
        threw = false;
        try
        {
            GrayCode.Compute(31);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(8, threw, "n=31 (more codes than an array of ints can hold) raises ArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
