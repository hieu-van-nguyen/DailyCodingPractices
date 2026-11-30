/*
 * This problem was asked by Palantir.
 *
 * Given a number represented by a list of digits, find the next greater
 * permutation of a number, in terms of lexicographic ordering. If there is
 * not a greater permutation possible, return the permutation with the
 * lowest value/ordering.
 *
 * For example, the list [1,2,3] should return [1,3,2]. The list [1,3,2]
 * should return [2,1,3]. The list [3,2,1] should return [1,2,3].
 *
 * Can you perform the operation without allocating extra memory
 * (disregarding the input memory)?
 *
 * This problem was asked by IBM.
 *
 * Given an integer, find the next permutation of it in absolute order. For
 * example, given 48975, the next permutation would be 49578.
 *
 * (Same algorithm on the integer's digits: `nextPermutationOfInteger`.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_NextPermutation;

public static class NextPermutation
{
    /// <summary>
    /// In place, O(1) extra space:
    /// 1. Scan from the right to find the first index i where digits[i] &lt; digits[i + 1] (the first place the
    /// sequence stops being non-increasing from the right). Everything right of i is currently the highest possible
    /// arrangement for those digits, so if no such i exists, the whole array is the highest permutation -- reverse it
    /// entirely to wrap around to the lowest.
    /// 2. Otherwise, scan from the right again to find the smallest digit right of i that's still greater than
    /// digits[i], swap them in (this is the smallest valid increase at position i).
    /// 3. Reverse everything right of i, turning that suffix (which was non-increasing) into its lowest arrangement
    /// (non-decreasing), giving the smallest possible permutation greater than the input.
    ///
    /// Mutates digits in place and also returns the same array for convenience.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1)
    /// </summary>
    public static int[] Compute(int[] digits)
    {
        int n = digits.Length;
        int i = n - 2;
        while (i >= 0 && digits[i] >= digits[i + 1])
        {
            i--;
        }

        if (i >= 0)
        {
            int j = n - 1;
            while (digits[j] <= digits[i])
            {
                j--;
            }
            int tmp = digits[i];
            digits[i] = digits[j];
            digits[j] = tmp;
        }

        for (int lo = i + 1, hi = n - 1; lo < hi; lo++, hi--)
        {
            int tmp = digits[lo];
            digits[lo] = digits[hi];
            digits[hi] = tmp;
        }
        return digits;
    }

    /// <summary>
    /// The smallest integer greater than n that uses exactly the same digits, or null if n is already the
    /// largest arrangement (for example 321, or a single digit). Unlike the array version this does not wrap around:
    /// the lowest arrangement can start with 0 and so isn't a sensible integer. Negative input throws
    /// ArgumentException. (Python ints are unbounded; here a result that does not fit in a long throws
    /// OverflowException, an ArithmeticException.)
    ///
    /// Time Complexity: O(d), d = number of digits
    /// Space Complexity: O(d)
    /// </summary>
    public static long? NextPermutationOfInteger(long n)
    {
        if (n < 0)
        {
            throw new ArgumentException("n must be non-negative");
        }
        string text = n.ToString(CultureInfo.InvariantCulture);
        int[] digits = new int[text.Length];
        for (int k = 0; k < digits.Length; k++)
        {
            digits[k] = text[k] - '0';
        }
        int i = digits.Length - 2;
        while (i >= 0 && digits[i] >= digits[i + 1])
        {
            i--;
        }
        if (i < 0)
        {
            return null;
        }
        Compute(digits);
        long result = 0;
        foreach (int d in digits)
        {
            // Math.addExact(Math.multiplyExact(result, 10L), d) -> checked arithmetic (throws OverflowException)
            result = checked(result * 10L + d);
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

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static string NullStr(long? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    /// <summary>Oracle helper: collects every permutation of the characters that is a valid integer (no leading zero).</summary>
    private static void Permute(char[] chars, int k, HashSet<long> results)
    {
        if (k == chars.Length)
        {
            if (chars[0] != '0' || chars.Length == 1)
            {
                results.Add(long.Parse(new string(chars), CultureInfo.InvariantCulture));
            }
            return;
        }
        for (int i = k; i < chars.Length; i++)
        {
            char t = chars[k];
            chars[k] = chars[i];
            chars[i] = t;
            Permute(chars, k + 1, results);
            t = chars[k];
            chars[k] = chars[i];
            chars[i] = t;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] { 1, 2, 3 }, new int[] { 1, 3, 2 }, new int[] { 3, 2, 1 }, new int[] { 1, 1, 5 },
            new int[] { 1 }, new int[] { 2, 3, 1 },
        };
        int[][] expected =
        {
            new int[] { 1, 3, 2 }, new int[] { 2, 1, 3 }, new int[] { 1, 2, 3 }, new int[] { 1, 5, 1 },
            new int[] { 1 }, new int[] { 3, 1, 2 },
        };
        for (int i = 0; i < inputs.Length; i++)
        {
            int[] original = inputs[i];
            int[] result = NextPermutation.Compute(original);
            bool mutatedInPlace = ReferenceEquals(result, original);
            Check(i + 1, result.SequenceEqual(expected[i]) && mutatedInPlace,
                $"Expected: {Fmt(expected[i])}, Got: {Fmt(result)}"
                    + $" | In-place: {(mutatedInPlace ? "true" : "false")}");
        }

        int number = inputs.Length;
        long[] integerInputs = { 48975, 123, 132, 321, 7, 1000, 115, 120, 99 };
        long?[] integerExpected = { 49578L, 132L, 213L, null, null, null, 151L, 201L, null };
        for (int i = 0; i < integerInputs.Length; i++)
        {
            number++;
            long? result = NextPermutation.NextPermutationOfInteger(integerInputs[i]);
            Check(number, result == integerExpected[i], $"integer {integerInputs[i]} | Expected: "
                + $"{NullStr(integerExpected[i])}, Got: {NullStr(result)}");
        }

        number++;
        List<int> bad = new List<int>();
        for (int n = 0; n < 2000; n++)
        {
            HashSet<long> perms = new HashSet<long>();
            Permute(n.ToString(CultureInfo.InvariantCulture).ToCharArray(), 0, perms);
            long? oracle = null;
            foreach (long m in perms)
            {
                if (m > n && (oracle == null || m < oracle.Value))
                {
                    oracle = m;
                }
            }
            if (NextPermutation.NextPermutationOfInteger(n) != oracle)
            {
                bad.Add(n);
            }
        }
        Check(number, bad.Count == 0, "every integer 0..1999 matches a brute-force permutation oracle | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(5, bad.Count))));

        number++;
        bool threw = false;
        try
        {
            NextPermutation.NextPermutationOfInteger(-5);
        }
        catch (ArgumentException)
        {
            threw = true;
        }
        Check(number, threw, "negative input raises IllegalArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
