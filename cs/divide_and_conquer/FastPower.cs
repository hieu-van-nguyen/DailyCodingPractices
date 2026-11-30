/*
 * This problem was asked by Google.
 *
 * Implement integer exponentiation. That is, implement the pow(x, y)
 * function, where x and y are integers and returns x^y.
 *
 * Do this faster than the naive method of repeated multiplication.
 *
 * For example, pow(2, 10) should return 1024.
 */

#nullable enable

using System;
using System.Globalization;
using System.Numerics;

namespace Dcp_divide_and_conquer_FastPower;

/// <summary>Exact port of java.util.Random's 48-bit LCG (only the methods used here).</summary>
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

public static class FastPower
{
    /// <summary>
    /// Exponentiation by squaring: x^y = (x^(y/2))^2, with an extra factor of x folded in when y is odd. Halving the
    /// exponent each recursive call turns O(y) multiplications into O(log y). Python integers are unbounded, so the
    /// result is a <see cref="BigInteger"/> (exact for any size). A negative exponent is not an integer result; use
    /// <see cref="FastPowDouble"/> for that case (<see cref="ArgumentException"/> here).
    /// <para>Time Complexity: O(log y) multiplications</para>
    /// <para>Space Complexity: O(log y) recursion depth</para>
    /// </summary>
    public static BigInteger FastPow(BigInteger x, long y)
    {
        if (y < 0)
        {
            throw new ArgumentException("negative exponent has no integer result; use FastPowDouble");
        }
        if (y == 0)
        {
            return BigInteger.One;
        }
        BigInteger half = FastPow(x, y / 2);
        if (y % 2 == 0)
        {
            return half * half;
        }
        return half * half * x;
    }

    /// <summary>
    /// Same as FastPow(BigInteger, long) for long arguments, but a negative exponent is handled by computing
    /// the positive-exponent result and inverting it (1 / x^|y|), which gives a double, the only sensible meaning for
    /// integer x and negative integer y. For a non-negative exponent the exact integer is converted to double, so
    /// only values below 2^53 stay exact there (use the BigInteger overload for exact big results). 0 raised to a
    /// negative exponent throws <see cref="ArithmeticException"/> (Python's ZeroDivisionError); a reciprocal too small
    /// for a double becomes 0.0.
    /// <para>Time Complexity: O(log |y|) multiplications</para>
    /// <para>Space Complexity: O(log |y|) recursion depth</para>
    /// </summary>
    public static double FastPowDouble(long x, long y)
    {
        BigInteger bx = new BigInteger(x);
        if (y >= 0)
        {
            return (double)FastPow(bx, y);
        }
        // checked(-y) throws OverflowException (an ArithmeticException) for long.MinValue, like Math.negateExact.
        BigInteger positive = FastPow(bx, checked(-y));
        if (positive.Sign == 0)
        {
            throw new ArithmeticException("0 cannot be raised to a negative power");
        }
        return Reciprocal(positive);
    }

    /// <summary>1 / value as a double (value > 0 or < 0, any size); huge values are scaled so subnormal results survive.</summary>
    private static double Reciprocal(BigInteger value)
    {
        int bits = (int)BigInteger.Abs(value).GetBitLength();
        if (bits <= 1000)
        {
            return 1.0 / (double)value;
        }
        int shift = bits - 100;
        double mantissa = (double)(value >> shift);
        return Math.ScaleB(1.0 / mantissa, -shift);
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] intCases =
        {
            new long[] { 2, 10, 1024 },
            new long[] { 2, 0, 1 },
            new long[] { 5, 1, 5 },
            new long[] { 3, 4, 81 },
            new long[] { -2, 3, -8 },
            new long[] { -2, 2, 4 },
            new long[] { 0, 5, 0 },
        };
        int number = 0;
        for (int idx = 0; idx < intCases.Length; idx++)
        {
            number++;
            if (idx == 4)
            {
                // Python's 5th case is (2, -2) -> 0.25, a float result; keep its position in the numbering.
                double doubleResult = FastPower.FastPowDouble(2, -2);
                Check(number, doubleResult == 0.25, $"fastPow(2, -2) | Expected: 0.25, Got: {doubleResult}");
                number++;
            }
            long caseX = intCases[idx][0];
            long caseY = intCases[idx][1];
            BigInteger bigResult = FastPower.FastPow(new BigInteger(caseX), caseY);
            Check(number, bigResult == new BigInteger(intCases[idx][2]),
                $"fastPow({caseX}, {caseY}) | Expected: {intCases[idx][2]}, Got: {bigResult}");
        }

        number++;
        BigInteger twoTo1000 = FastPower.FastPow(new BigInteger(2), 1000);
        Check(number, twoTo1000 == (BigInteger.One << 1000) && FastPower.FastPow(new BigInteger(-3), 777)
            == BigInteger.Pow(new BigInteger(-3), 777), "huge results are exact (2^1000, (-3)^777), as with Python ints");

        number++;
        bool zeroOk = FastPower.FastPow(BigInteger.Zero, 0) == BigInteger.One;
        bool errors = false;
        try
        {
            FastPower.FastPowDouble(0, -1);
        }
        catch (ArithmeticException)
        {
            errors = true;
        }
        bool negativeIntegerRejected = false;
        try
        {
            FastPower.FastPow(new BigInteger(2), -1);
        }
        catch (ArgumentException)
        {
            negativeIntegerRejected = true;
        }
        Check(number, zeroOk && errors && negativeIntegerRejected,
            "edge cases: 0^0 is 1, 0^-1 throws ArithmeticException, the integer API rejects negative exponents");

        number++;
        JavaRandom rng = new JavaRandom(2468);
        int bad = 0;
        for (int round = 0; round < 2000; round++)
        {
            long x = rng.NextInt(41) - 20;
            long y = rng.NextInt(60);
            if (FastPower.FastPow(new BigInteger(x), y) != BigInteger.Pow(new BigInteger(x), (int)y))
            {
                bad++;
            }
            if (x != 0 && y > 0)
            {
                double reciprocal = FastPower.FastPowDouble(x, -y);
                double expected = 1.0 / (double)BigInteger.Pow(new BigInteger(x), (int)y);
                if (Math.Abs(reciprocal - expected) > Math.Abs(expected) * 1e-12)
                {
                    bad++;
                }
            }
        }
        Check(number, bad == 0, $"2000 seeded random bases/exponents match BigInteger.pow and the reciprocal for negative exponents | Mismatches: {bad}");

        return failures > 0 ? 1 : 0;
    }
}
