/*
 * This problem was asked by Airbnb.
 *
 * You are given an array X of floating-point numbers x1, x2, ... xn. These can
 * be rounded up or down to create a corresponding array Y of integers y1, y2,
 * ... yn.
 *
 * Write an algorithm that finds an appropriate Y array with the following
 * properties:
 *
 * The rounded sums of both arrays should be equal.
 * The absolute pairwise difference between elements is minimized. In other
 * words, |x1- y1| + |x2- y2| + ... + |xn- yn| should be as small as possible.
 * For example, suppose your input is [1.3, 2.3, 4.4]. In this case you cannot
 * do better than [1, 2, 5], which has an absolute difference of |1.3 - 1| +
 * |2.3 - 2| + |4.4 - 5| = 1
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_array_RoundArrayPreserveSum;

public static class RoundArrayPreserveSum
{
    /// <summary>
    /// Exact rational number (BigInteger numerator / positive denominator, always in lowest terms). It plays the
    /// role of Python's <c>fractions.Fraction</c>: all arithmetic in this file is exact, so binary floating
    /// point never causes rounding surprises. A double is converted exactly (its exact binary expansion, taken
    /// from the IEEE-754 bits, the same rational value Java's <c>new BigDecimal(double)</c> holds), and test
    /// fixtures such as 1/3 can be built directly with <c>Of(long, long)</c>.
    /// </summary>
    public sealed class Fraction : IComparable<Fraction>, IEquatable<Fraction>
    {
        public static readonly Fraction Zero = new Fraction(BigInteger.Zero, BigInteger.One);
        public static readonly Fraction Half = new Fraction(BigInteger.One, new BigInteger(2));

        private readonly BigInteger num;
        private readonly BigInteger den;

        private Fraction(BigInteger numerator, BigInteger denominator)
        {
            BigInteger n = numerator;
            BigInteger d = denominator;
            if (d.Sign < 0)
            {
                n = BigInteger.Negate(n);
                d = BigInteger.Negate(d);
            }
            BigInteger g = BigInteger.GreatestCommonDivisor(n, d);
            if (!g.IsZero && !g.IsOne)
            {
                n = BigInteger.Divide(n, g);
                d = BigInteger.Divide(d, g);
            }
            this.num = n;
            this.den = d;
        }

        /// <summary>Builds numerator / denominator; a zero denominator throws <see cref="ArithmeticException"/>.</summary>
        public static Fraction Of(long numerator, long denominator)
        {
            if (denominator == 0)
            {
                throw new ArithmeticException("zero denominator");
            }
            return new Fraction(new BigInteger(numerator), new BigInteger(denominator));
        }

        /// <summary>Exact value of a double; NaN and infinities throw <see cref="ArgumentException"/>.</summary>
        public static Fraction Of(double value)
        {
            if (double.IsNaN(value) || double.IsInfinity(value))
            {
                throw new ArgumentException("values must be finite numbers");
            }
            long bits = BitConverter.DoubleToInt64Bits(value);
            int exponent = (int)((bits >> 52) & 0x7FF);
            long mantissa = bits & ((1L << 52) - 1);
            if (exponent == 0)
            {
                exponent = 1;
            }
            else
            {
                mantissa |= 1L << 52;
            }
            int e = exponent - 1075;
            BigInteger numerator = new BigInteger(mantissa);
            if (bits < 0)
            {
                numerator = BigInteger.Negate(numerator);
            }
            if (e >= 0)
            {
                return new Fraction(numerator << e, BigInteger.One);
            }
            return new Fraction(numerator, BigInteger.One << (-e));
        }

        public Fraction Plus(Fraction other)
        {
            return new Fraction(num * other.den + other.num * den, den * other.den);
        }

        public Fraction Minus(Fraction other)
        {
            return new Fraction(num * other.den - other.num * den, den * other.den);
        }

        public Fraction Abs()
        {
            return new Fraction(BigInteger.Abs(num), den);
        }

        public bool IsInteger()
        {
            return den.IsOne;
        }

        /// <summary>Largest integer not greater than this value.</summary>
        public BigInteger Floor()
        {
            BigInteger m = BigInteger.Remainder(num, den);
            if (m.Sign < 0)
            {
                m += den;
            }
            return BigInteger.Divide(num - m, den);
        }

        /// <summary>Smallest integer not less than this value.</summary>
        public BigInteger Ceil()
        {
            return BigInteger.Negate(new Fraction(BigInteger.Negate(num), den).Floor());
        }

        public int CompareTo(Fraction? other)
        {
            if (other is null)
            {
                return 1;
            }
            return (num * other.den).CompareTo(other.num * den);
        }

        public bool Equals(Fraction? other)
        {
            return other is not null && num.Equals(other.num) && den.Equals(other.den);
        }

        public override bool Equals(object? o)
        {
            return o is Fraction f && Equals(f);
        }

        public override int GetHashCode()
        {
            return unchecked(31 * num.GetHashCode() + den.GetHashCode());
        }

        public double DoubleValue()
        {
            BigInteger remainder;
            BigInteger quotient = BigInteger.DivRem(num, den, out remainder);
            return (double)quotient + (double)remainder / (double)den;
        }

        public override string ToString()
        {
            return IsInteger()
                ? num.ToString(CultureInfo.InvariantCulture)
                : num.ToString(CultureInfo.InvariantCulture) + "/" + den.ToString(CultureInfo.InvariantCulture);
        }
    }

    /// <summary>
    /// Each x is rounded either down to floor(x) or up to ceil(x). The target is sum(Y) = round(sum(X)), halves
    /// rounding up (the usual rounding; <c>Math.Round(x, MidpointRounding.ToEven)</c> would send halves to the
    /// even neighbour).
    /// <para>1. Start with every element rounded DOWN: sum(floors) is at most the target.</para>
    /// <para>2. The shortfall d = target - sum(floors) says how many elements must go UP instead (d is at most the
    /// number of non-integers, because the fractional parts add to less than that count).</para>
    /// <para>3. Rounding x up instead of down changes the error from frac to 1 - frac, a change of (1 - 2 * frac),
    /// which is smallest for the LARGEST fractional parts. So round up the d elements with the biggest
    /// fractional parts. Exchanging any chosen element for an unchosen one with a smaller fraction never lowers
    /// the total error, so this is optimal.</para>
    /// <para>All arithmetic is done with exact <see cref="Fraction"/>s built from the exact value of each double,
    /// so there are no rounding surprises from binary floating point. Ties between equal fractions are broken by
    /// position (earlier first).</para>
    /// <para>Returns the array Y of longs. The input must be finite numbers (<see cref="ArgumentException"/>
    /// otherwise) small enough that their floors fit in a long (<see cref="ArithmeticException"/> otherwise).</para>
    /// <para>Time Complexity: O(n log n)</para>
    /// <para>Space Complexity: O(n)</para>
    /// </summary>
    public static long[] RoundPreservingSum(double[] values)
    {
        return RoundPreservingSum(ToFractions(values));
    }

    /// <summary>Same algorithm for values that are already exact fractions (e.g. 1/3, which no double can hold).</summary>
    public static long[] RoundPreservingSum(Fraction[] exact)
    {
        int n = exact.Length;
        long[] floors = new long[n];
        Fraction[] fractionalParts = new Fraction[n];
        Fraction sum = Fraction.Zero;
        BigInteger floorSum = BigInteger.Zero;
        for (int i = 0; i < n; i++)
        {
            BigInteger floor = exact[i].Floor();
            floors[i] = LongValueExact(floor);
            fractionalParts[i] = exact[i].Minus(Fraction.Of(floors[i], 1));
            sum = sum.Plus(exact[i]);
            floorSum = floorSum + floor;
        }
        BigInteger target = sum.Plus(Fraction.Half).Floor();
        int extra = Math.Min(n, IntValueExact(target - floorSum));

        int[] order = new int[n];
        for (int i = 0; i < n; i++)
        {
            order[i] = i;
        }
        Array.Sort(order, (p, q) =>
        {
            int byFraction = fractionalParts[q].CompareTo(fractionalParts[p]);   // largest fractional part first
            return byFraction != 0 ? byFraction : p.CompareTo(q);                // then earlier position first
        });

        long[] result = (long[])floors.Clone();
        for (int j = 0; j < extra; j++)
        {
            int i = order[j];
            if (!exact[i].IsInteger())
            {
                result[i]++;
            }
        }
        return result;
    }

    /// <summary>Sum of |x - y| over all positions, computed exactly.</summary>
    public static Fraction TotalError(Fraction[] values, long[] rounded)
    {
        Fraction total = Fraction.Zero;
        for (int i = 0; i < values.Length; i++)
        {
            total = total.Plus(values[i].Minus(Fraction.Of(rounded[i], 1)).Abs());
        }
        return total;
    }

    public static Fraction TotalError(double[] values, long[] rounded)
    {
        return TotalError(ToFractions(values), rounded);
    }

    /// <summary>
    /// Independent oracle: try every floor/ceil choice for every element, keep the choices whose sum equals the
    /// rounded sum, and return the smallest total error.
    /// </summary>
    public static Fraction? BestByBruteForce(Fraction[] values)
    {
        Fraction sum = Fraction.Zero;
        foreach (Fraction v in values)
        {
            sum = sum.Plus(v);
        }
        BigInteger target = sum.Plus(Fraction.Half).Floor();
        return BestFrom(values, 0, BigInteger.Zero, Fraction.Zero, target);
    }

    public static Fraction? BestByBruteForce(double[] values)
    {
        return BestByBruteForce(ToFractions(values));
    }

    private static Fraction? BestFrom(Fraction[] values, int index, BigInteger sumSoFar, Fraction errorSoFar,
                                      BigInteger target)
    {
        if (index == values.Length)
        {
            return sumSoFar.Equals(target) ? errorSoFar : null;
        }
        Fraction x = values[index];
        BigInteger down = x.Floor();
        BigInteger up = x.Ceil();
        Fraction? best = BestFrom(values, index + 1, sumSoFar + down,
                errorSoFar.Plus(x.Minus(FromInteger(down)).Abs()), target);
        Fraction? other = BestFrom(values, index + 1, sumSoFar + up,
                errorSoFar.Plus(x.Minus(FromInteger(up)).Abs()), target);
        if (best == null || (other != null && other.CompareTo(best) < 0))
        {
            best = other;
        }
        return best;
    }

    private static Fraction FromInteger(BigInteger value)
    {
        return Fraction.Of(LongValueExact(value), 1);
    }

    private static Fraction[] ToFractions(double[] values)
    {
        Fraction[] result = new Fraction[values.Length];
        for (int i = 0; i < values.Length; i++)
        {
            result[i] = Fraction.Of(values[i]);
        }
        return result;
    }

    private static long LongValueExact(BigInteger value)
    {
        if (value < long.MinValue || value > long.MaxValue)
        {
            throw new ArithmeticException("BigInteger out of long range");
        }
        return (long)value;
    }

    private static int IntValueExact(BigInteger value)
    {
        if (value < int.MinValue || value > int.MaxValue)
        {
            throw new ArithmeticException("BigInteger out of int range");
        }
        return (int)value;
    }
}

/// <summary>Exact port of java.util.Random's 48-bit LCG (only what these tests need).</summary>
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
        return (int)(seed >>> (48 - bits));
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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    private static string JavaDouble(double d)
    {
        string s = d.ToString("R", CultureInfo.InvariantCulture);
        if (s.IndexOf('.') < 0 && s.IndexOf('E') < 0 && !double.IsNaN(d) && !double.IsInfinity(d))
        {
            s += ".0";
        }
        return s;
    }

    private static string FmtDoubles(double[] xs)
    {
        return "[" + string.Join(", ", xs.Select(JavaDouble)) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        double[] prompt = {1.3, 2.3, 4.4};
        long[] promptResult = RoundArrayPreserveSum.RoundPreservingSum(prompt);
        double promptError = RoundArrayPreserveSum.TotalError(prompt, promptResult).DoubleValue();
        Check(1, promptResult.SequenceEqual(new long[] {1, 2, 5}) && Math.Abs(promptError - 1.2) < 1e-9,
                "prompt example: [1, 2, 5], total error 1.2 (the prompt says 1) | Got: " + Fmt(promptResult)
                        + ", error " + promptError.ToString("F4", CultureInfo.InvariantCulture));

        double[][] inputs =
        {
            new double[0],
            new double[] {2.0, 3.0},
            new double[] {0.5, 0.5},                 // sum 1: one of the two halves goes up (earlier first)
            new double[] {1.4, 1.4},                 // sum 2.8 rounds to 3, so one element goes up
            new double[] {-1.5, -1.5},
            new double[] {0.2, 0.2, 0.2},
            new double[] {0.6, 0.6, 0.6},
            new double[] {2.5},
        };
        long[][] expecteds =
        {
            new long[0],
            new long[] {2, 3},
            new long[] {1, 0},
            new long[] {2, 1},
            new long[] {-1, -2},
            new long[] {1, 0, 0},
            new long[] {1, 1, 0},
            new long[] {3},
        };
        int number = 1;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            long[] result = RoundArrayPreserveSum.RoundPreservingSum(inputs[i]);
            Check(number, result.SequenceEqual(expecteds[i]), FmtDoubles(inputs[i]) + " | Expected: "
                    + Fmt(expecteds[i]) + ", Got: " + Fmt(result));
        }

        // The Python test draws exact fractions such as 7/3; no double holds those, so the Fraction overloads are used.
        number++;
        JavaRandom rng = new JavaRandom(159);
        int[] denominators = {1, 2, 3, 4, 10};
        int bad = 0;
        int nontrivial = 0;
        for (int round = 0; round < 1500; round++)
        {
            RoundArrayPreserveSum.Fraction[] values = new RoundArrayPreserveSum.Fraction[rng.NextInt(9)];
            for (int i = 0; i < values.Length; i++)
            {
                values[i] = RoundArrayPreserveSum.Fraction.Of(rng.NextInt(121) - 60, denominators[rng.NextInt(denominators.Length)]);
            }
            long[] result = RoundArrayPreserveSum.RoundPreservingSum(values);
            RoundArrayPreserveSum.Fraction sum = RoundArrayPreserveSum.Fraction.Zero;
            foreach (RoundArrayPreserveSum.Fraction v in values)
            {
                sum = sum.Plus(v);
            }
            BigInteger target = sum.Plus(RoundArrayPreserveSum.Fraction.Half).Floor();
            long resultSum = 0;
            bool differsFromFloors = false;
            bool withinFloorOrCeil = true;
            for (int i = 0; i < values.Length; i++)
            {
                resultSum += result[i];
                differsFromFloors |= result[i] != (long)values[i].Floor();
                withinFloorOrCeil &= (result[i] == (long)values[i].Floor() || result[i] == (long)values[i].Ceil());
            }
            if (differsFromFloors)
            {
                nontrivial++;
            }
            RoundArrayPreserveSum.Fraction? expectedError = values.Length > 0
                    ? RoundArrayPreserveSum.BestByBruteForce(values)
                    : RoundArrayPreserveSum.Fraction.Zero;
            if (!new BigInteger(resultSum).Equals(target)
                    || !RoundArrayPreserveSum.TotalError(values, result).Equals(expectedError)
                    || !withinFloorOrCeil)
            {
                bad++;
            }
        }
        bool ok = bad == 0 && nontrivial > 300;
        Check(number, ok, "1500 seeded random arrays (exact fractions): the sum matches the rounded sum, every element goes "
                + "to its floor or ceiling, and the total error equals the exhaustive minimum (" + nontrivial
                + " needed round-ups) | Bad: " + bad);

        number++;
        double[] big = new double[50_000];
        for (int i = 0; i < big.Length; i++)
        {
            big[i] = (0.37 * i) % 1 + i % 7;
        }
        long[] rounded = RoundArrayPreserveSum.RoundPreservingSum(big);
        RoundArrayPreserveSum.Fraction exactSum = RoundArrayPreserveSum.Fraction.Zero;
        foreach (double v in big)
        {
            exactSum = exactSum.Plus(RoundArrayPreserveSum.Fraction.Of(v));
        }
        long roundedSum = 0;
        foreach (long y in rounded)
        {
            roundedSum += y;
        }
        Check(number, new BigInteger(roundedSum).Equals(exactSum.Plus(RoundArrayPreserveSum.Fraction.Half).Floor()),
                "50000 floats: the rounded sum is preserved");

        return failures > 0 ? 1 : 0;
    }
}
