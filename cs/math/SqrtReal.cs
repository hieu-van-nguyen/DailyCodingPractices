/*
 * Given a real number n, find the square root of n. For example, given
 * n = 9, return 3
 */

#nullable enable

using System;
using System.Globalization;

namespace Dcp_math_SqrtReal;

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

public static class SqrtReal
{
    /**
     * Binary search on the answer. For n >= 1 the root lies in [0, n]; for 0 <= n < 1 the root is
     * larger than n (sqrt(0.25) = 0.5), so the upper bound must be 1, not n. Starting from
     * hi = max(1, n) covers both cases. A fixed iteration count (200 halvings, far more than the ~60 needed to
     * exhaust double precision for moderate n) avoids the infinite loops an epsilon-based stop condition can
     * hit on floats. (For astronomically large n, beyond about 1e60, 200 halvings are no longer enough to
     * reach full precision.)
     *
     * Throws ArgumentException for negative or non-finite input (NaN, infinities).
     *
     * Time Complexity: O(1) -- a fixed number of iterations
     * Space Complexity: O(1)
     */
    public static double Compute(double n)
    {
        if (double.IsNaN(n) || double.IsInfinity(n) || n < 0)
        {
            throw new ArgumentException("n must be a non-negative finite number");
        }
        if (n == 0)
        {
            return 0.0;
        }

        double lo = 0.0;
        double hi = Math.Max(1.0, n);
        for (int i = 0; i < 200; i++)
        {
            double mid = (lo + hi) / 2;
            if (mid * mid > n)
            {
                hi = mid;
            }
            else
            {
                lo = mid;
            }
        }
        return (lo + hi) / 2;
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

    /// <summary>Formats a double like Java's Double.toString (1.0, 1.0E12, 1.0E-8, NaN, Infinity).</summary>
    internal static string JavaDouble(double d)
    {
        if (double.IsNaN(d))
        {
            return "NaN";
        }
        if (double.IsPositiveInfinity(d))
        {
            return "Infinity";
        }
        if (double.IsNegativeInfinity(d))
        {
            return "-Infinity";
        }
        if (d == 0)
        {
            return double.IsNegative(d) ? "-0.0" : "0.0";
        }

        string sign = d < 0 ? "-" : "";
        string r = Math.Abs(d).ToString("R", CultureInfo.InvariantCulture);
        int exp = 0;
        int ePos = r.IndexOf('E');
        if (ePos >= 0)
        {
            exp = int.Parse(r.Substring(ePos + 1), CultureInfo.InvariantCulture);
            r = r.Substring(0, ePos);
        }
        int dot = r.IndexOf('.');
        string digits;
        int pointPos;
        if (dot >= 0)
        {
            digits = r.Substring(0, dot) + r.Substring(dot + 1);
            pointPos = dot;
        }
        else
        {
            digits = r;
            pointPos = r.Length;
        }
        pointPos += exp;
        // value = 0.DIGITS * 10^pointPos; strip leading and trailing zeros of DIGITS
        int lead = 0;
        while (lead < digits.Length - 1 && digits[lead] == '0')
        {
            lead++;
        }
        digits = digits.Substring(lead);
        pointPos -= lead;
        int end = digits.Length;
        while (end > 1 && digits[end - 1] == '0')
        {
            end--;
        }
        digits = digits.Substring(0, end);

        int sciExp = pointPos - 1;
        string body;
        if (sciExp >= -3 && sciExp < 7)
        {
            if (pointPos <= 0)
            {
                body = "0." + new string('0', -pointPos) + digits;
            }
            else if (pointPos >= digits.Length)
            {
                body = digits + new string('0', pointPos - digits.Length) + ".0";
            }
            else
            {
                body = digits.Substring(0, pointPos) + "." + digits.Substring(pointPos);
            }
        }
        else
        {
            string fraction = digits.Length > 1 ? digits.Substring(1) : "0";
            body = digits.Substring(0, 1) + "." + fraction + "E" + sciExp.ToString(CultureInfo.InvariantCulture);
        }
        return sign + body;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        double[][] testCases = new double[][]
        {
            new double[] { 9, 3.0 },
            new double[] { 2, 1.4142135623730951 },
            new double[] { 0.25, 0.5 },             // n < 1: the root is larger than n
            new double[] { 0.01, 0.1 },
            new double[] { 0, 0.0 },
            new double[] { 1, 1.0 },
            new double[] { 1e12, 1e6 },
            new double[] { 1e-8, 1e-4 },
            new double[] { 16.0, 4.0 },
        };

        int number = 0;
        foreach (double[] testCase in testCases)
        {
            number++;
            double result = SqrtReal.Compute(testCase[0]);
            bool ok = Math.Abs(result - testCase[1]) <= 1e-12 * Math.Max(testCase[1], 1e-300);
            Check(number, ok, "sqrtReal(" + JavaDouble(testCase[0]) + ") | Expected: " + JavaDouble(testCase[1]) + ", Got: " + JavaDouble(result));
        }

        foreach (double badInput in new double[] { -4, double.PositiveInfinity })
        {
            number++;
            try
            {
                SqrtReal.Compute(badInput);
                Check(number, false, "sqrtReal(" + JavaDouble(badInput) + ") | Expected: ArgumentException, Got: no exception");
            }
            catch (ArgumentException)
            {
                Check(number, true, "sqrtReal(" + JavaDouble(badInput) + ") raises ArgumentException");
            }
        }

        // Extras: NaN is non-finite too, and the result agrees with Math.Sqrt over a range of inputs.
        number++;
        bool nanRejected = false;
        try
        {
            SqrtReal.Compute(double.NaN);
        }
        catch (ArgumentException)
        {
            nanRejected = true;
        }
        Check(number, nanRejected, "sqrtReal(NaN) raises ArgumentException");

        number++;
        JavaRandom rng = new JavaRandom(7);
        int badCount = 0;
        for (int round = 0; round < 2000; round++)
        {
            double n = Math.Pow(10, rng.NextDouble() * 24 - 12);
            double expected = Math.Sqrt(n);
            if (Math.Abs(SqrtReal.Compute(n) - expected) > 1e-12 * expected)
            {
                badCount++;
            }
        }
        Check(number, badCount == 0, "2000 seeded random inputs between 1e-12 and 1e12 agree with Math.sqrt | Bad: " + badCount);

        return failures > 0 ? 1 : 0;
    }
}
