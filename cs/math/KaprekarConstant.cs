/*
 * This problem was asked by Salesforce.
 *
 * The number 6174 is known as Kaprekar's contant, after the mathematician who
 * discovered an associated property: for all four-digit numbers with at least
 * two distinct digits, repeatedly applying a simple procedure eventually
 * results in this value. The procedure is as follows:
 *
 * - For a given input x, create two new numbers that consist of the digits in
 *   x in ascending and descending order.
 * - Subtract the smaller number from the larger number.
 *
 * For example, this algorithm terminates in three steps when starting from
 * 1234:
 *
 * 4321 - 1234 = 3087
 * 8730 - 0378 = 8352
 * 8532 - 2358 = 6174
 *
 * Write a function that returns how many steps this will take for a given
 * input N.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_math_KaprekarConstant;

public static class KaprekarConstant
{
    public const int KAPREKAR_CONSTANT = 6174;

    /// <summary>One round of the procedure on a four-digit number (leading zeros kept, e.g. 378 is 0378).</summary>
    public static int KaprekarStep(int number)
    {
        char[] digits = number.ToString("D4", CultureInfo.InvariantCulture).ToCharArray();
        Array.Sort(digits);
        int ascending = int.Parse(new string(digits), CultureInfo.InvariantCulture);
        char[] reversedDigits = (char[])digits.Clone();
        Array.Reverse(reversedDigits);
        int descending = int.Parse(new string(reversedDigits), CultureInfo.InvariantCulture);
        return descending - ascending;
    }

    /// <summary>
    /// The values visited from <c>number</c> until 6174 is reached, starting with <c>number</c> itself and
    /// ending with 6174. For 1234 this is [1234, 3087, 8352, 6174]. The input is treated as a four-digit number
    /// with leading zeros (so 1 means 0001).
    ///
    /// Throws <see cref="ArgumentException"/> unless 0 &lt;= number &lt;= 9999, or if all four digits are the same
    /// (including 0000): that collapses to 0000 and never reaches 6174.
    /// </summary>
    public static List<int> KaprekarSequence(int number)
    {
        if (number < 0 || number > 9999)
        {
            throw new ArgumentException("number must have at most four digits");
        }
        if (DistinctDigits(number) == 1)
        {
            throw new ArgumentException("number needs at least two distinct digits");
        }
        List<int> sequence = new List<int>();
        sequence.Add(number);
        while (sequence[sequence.Count - 1] != KAPREKAR_CONSTANT)
        {
            sequence.Add(KaprekarStep(sequence[sequence.Count - 1]));
        }
        return sequence;
    }

    /// <summary>
    /// How many applications of the procedure it takes to reach 6174 from <c>number</c> (so 1234 takes 3, and
    /// 6174 itself takes 0). The prompt's guarantee, that every such number gets there, is what makes the loop
    /// finite; in fact it never needs more than 7 steps.
    ///
    /// Time Complexity: O(1): at most 7 steps on four digits
    /// Space Complexity: O(1)
    /// </summary>
    public static int KaprekarSteps(int number)
    {
        return KaprekarSequence(number).Count - 1;
    }

    /// <summary>Independent oracle for one step: pull the digits out with division and rebuild both numbers by arithmetic.</summary>
    public static int KaprekarStepByArithmetic(int number)
    {
        int[] digits = new int[4];
        for (int i = 0; i < 4; i++)
        {
            digits[i] = number % 10;
            number /= 10;
        }
        int[] lowFirst = (int[])digits.Clone();
        Array.Sort(lowFirst);
        int ascending = 0;
        int descending = 0;
        int pow = 1;
        for (int i = 0; i < 4; i++)
        {
            ascending += lowFirst[i] * (1000 / pow);
            descending += lowFirst[i] * pow;
            pow *= 10;
        }
        return descending - ascending;
    }

    internal static int DistinctDigits(int number)
    {
        HashSet<char> set = new HashSet<char>();
        foreach (char c in number.ToString("D4", CultureInfo.InvariantCulture).ToCharArray())
        {
            set.Add(c);
        }
        return set.Count;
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

    private static List<T> Head<T>(List<T> list, int count)
    {
        return list.GetRange(0, Math.Min(count, list.Count));
    }

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static string FmtMap(SortedDictionary<int, int> map)
    {
        return "{" + string.Join(", ", map.Select(kv => kv.Key + "=" + kv.Value)) + "}";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<int> result = KaprekarConstant.KaprekarSequence(1234);
        Check(1, result.SequenceEqual(new List<int> { 1234, 3087, 8352, 6174 }), "prompt trace for 1234 | Got: " + Fmt(result));
        Check(2, KaprekarConstant.KaprekarSteps(1234) == 3, "the prompt: 1234 takes three steps | Got: " + KaprekarConstant.KaprekarSteps(1234));

        Check(3, KaprekarConstant.KaprekarSteps(6174) == 0, "the constant itself needs no steps");
        Check(4, KaprekarConstant.KaprekarStep(3087) == 8352 && KaprekarConstant.KaprekarStep(8352) == 6174 && KaprekarConstant.KaprekarStep(6174) == 6174,
                "single steps from the prompt, and 6174 is a fixed point");

        int steps = KaprekarConstant.KaprekarSteps(1);
        List<int> one = KaprekarConstant.KaprekarSequence(1);
        Check(5, one.GetRange(0, 2).SequenceEqual(new List<int> { 1, 999 }) && steps == one.Count - 1,
                "1 is read as 0001: 1000 - 0001 = 999 | Got: " + Fmt(Head(one, 3)));

        List<int> errors = new List<int>();
        foreach (int num in new int[] { 0, 1111, 2222, 9999, -5, 10000 })
        {
            try
            {
                KaprekarConstant.KaprekarSteps(num);
                errors.Add(num);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(6, errors.Count == 0, "repdigits (never reach 6174) and out-of-range numbers raise "
                + "ArgumentException | Accepted: " + Fmt(errors));

        List<int> valid = new List<int>();
        for (int n = 0; n < 10000; n++)
        {
            if (KaprekarConstant.DistinctDigits(n) > 1)
            {
                valid.Add(n);
            }
        }
        SortedDictionary<int, int> counts = new SortedDictionary<int, int>();
        int longest = 0;
        foreach (int n in valid)
        {
            int s = KaprekarConstant.KaprekarSteps(n);
            counts[n] = s;
            longest = Math.Max(longest, s);
        }
        Check(7, valid.Count == 9990 && longest == 7,
                "all 9990 numbers with two or more distinct digits reach 6174, in at most 7 steps | Longest: " + longest);

        List<int> bad = new List<int>();
        for (int n = 0; n < 10000; n++)
        {
            if (KaprekarConstant.KaprekarStep(n) != KaprekarConstant.KaprekarStepByArithmetic(n))
            {
                bad.Add(n);
            }
        }
        Check(8, bad.Count == 0, "one step equals the arithmetic oracle for every number 0..9999 | Bad: " + Fmt(Head(bad, 3)));

        bad = new List<int>();
        foreach (int n in valid)
        {
            List<int> sequence = KaprekarConstant.KaprekarSequence(n);
            int occurrences = 0;
            foreach (int value in sequence)
            {
                if (value == KaprekarConstant.KAPREKAR_CONSTANT)
                {
                    occurrences++;
                }
            }
            if (sequence[sequence.Count - 1] != KaprekarConstant.KAPREKAR_CONSTANT || occurrences != 1)
            {
                bad.Add(n);
            }
        }
        Check(9, bad.Count == 0, "every trace ends at 6174, reached for the first time at its end | Bad: " + Fmt(Head(bad, 3)));

        SortedDictionary<int, int> histogram = new SortedDictionary<int, int>();
        foreach (int s in counts.Values)
        {
            histogram[s] = histogram.GetValueOrDefault(s) + 1;
        }
        int total = 0;
        foreach (int c in histogram.Values)
        {
            total += c;
        }
        Check(10, total == 9990 && histogram.GetValueOrDefault(0) == 1 && histogram.GetValueOrDefault(7) > 0,
                "step-count histogram over all valid inputs: " + FmtMap(histogram));

        return failures > 0 ? 1 : 0;
    }
}
