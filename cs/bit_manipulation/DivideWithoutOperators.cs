/*
 * This problem was asked by ContextLogic.
 *
 * Implement division of two positive integers without using the division,
 * multiplication, or modulus operators. Return the quotient as an integer,
 * ignoring the remainder.
 *
 * This problem was asked by Nextdoor.
 *
 * Implement integer division without using the division operator.
 *
 * Your function should return a tuple of (dividend, remainder) and it should take two numbers, the product and divisor.
 *
 * For example, calling divide(10, 3) should return (3, 1) since the divisor is 3 and the remainder is 1.
 *
 * Bonus: Can you do it in O(log n) time?
 *
 * (The second prompt's "(dividend, remainder)" and "the product" mean (quotient, remainder) and the dividend.
 * divideWithRemainder below solves the second prompt and returns the pair as a two-element array.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_bit_manipulation_DivideWithoutOperators;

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

    public int NextInt()
    {
        return Next(32);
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

    public void NextBytes(byte[] bytes)
    {
        int i = 0;
        while (i < bytes.Length)
        {
            int rnd = NextInt();
            int n = Math.Min(bytes.Length - i, 4);
            while (n-- > 0)
            {
                bytes[i++] = unchecked((byte)rnd);
                rnd >>= 8;
            }
        }
    }
}

public static class DivideWithoutOperators
{
    /// <summary>Java's BigInteger.bitLength(): bits needed excluding the sign bit.</summary>
    private static int BitLength(BigInteger n)
    {
        return (int)n.GetBitLength();
    }

    /**
     * Quotient of two positive integers, without the division, multiplication or modulus operators (and without
     * any BigInteger division method). Positive integers only, per the prompt: divisor == 0 throws
     * DivideByZeroException (an ArithmeticException, matching Java's own division rather than silently returning
     * a sentinel), a negative divisor throws ArgumentException, and a dividend that is zero or negative gives 0.
     *
     * Repeated-subtraction-by-doubling: instead of subtracting the divisor one at a time
     * (O(dividend / divisor)), double the divisor (via a left shift) each round to find the largest multiple that
     * still fits in what is left, subtract that chunk, add the corresponding power of two to the quotient, and
     * repeat on the remainder. Arbitrary sizes are supported through BigInteger.
     *
     * Time Complexity: O(log(dividend) ^ 2) -- O(log dividend) outer rounds, each scanning up to
     * O(log dividend) shifts
     * Space Complexity: O(1)
     */
    public static BigInteger Divide(BigInteger dividend, BigInteger divisor)
    {
        if (divisor.Sign == 0)
        {
            throw new DivideByZeroException("division by zero");
        }
        if (divisor.Sign < 0)
        {
            throw new ArgumentException("divisor must be positive");
        }
        if (dividend.Sign <= 0)
        {
            return BigInteger.Zero;
        }

        BigInteger quotient = BigInteger.Zero;
        BigInteger remaining = dividend;

        while (remaining.CompareTo(divisor) >= 0)
        {
            BigInteger chunk = divisor;
            BigInteger multiple = BigInteger.One;
            while ((chunk << 1).CompareTo(remaining) <= 0)
            {
                chunk = chunk << 1;
                multiple = multiple << 1;
            }
            remaining = remaining - chunk;
            quotient = quotient + multiple;
        }

        return quotient;
    }

    /**
     * Same algorithm on longs (same validation as the BigInteger overload). The doubling step stays in
     * range because the chunk is only doubled while the doubled value is still at most the remaining dividend,
     * which is at most long.MaxValue; the overflow check is written as a subtraction-free comparison on the
     * unsigned shifted value.
     *
     * Time Complexity: O(log(dividend) ^ 2)
     * Space Complexity: O(1)
     */
    public static long Divide(long dividend, long divisor)
    {
        if (divisor == 0)
        {
            throw new DivideByZeroException("division by zero");
        }
        if (divisor < 0)
        {
            throw new ArgumentException("divisor must be positive");
        }
        if (dividend <= 0)
        {
            return 0;
        }

        long quotient = 0;
        long remaining = dividend;

        while (remaining >= divisor)
        {
            long chunk = divisor;
            long multiple = 1;
            // chunk <= remaining <= long.MaxValue, so chunk << 1 fits in 64 unsigned bits: compare unsigned.
            while (unchecked((ulong)(chunk << 1)).CompareTo(unchecked((ulong)remaining)) <= 0 && (chunk << 1) > 0)
            {
                chunk <<= 1;
                multiple <<= 1;
            }
            remaining -= chunk;
            quotient += multiple;
        }

        return quotient;
    }

    /**
     * Returns {quotient, remainder} for non-negative integers without using /, * or %, in O(log n) steps: binary
     * long division. Walk the bits of the dividend from the most significant down; shift the running remainder
     * left, bring in the next bit, and whenever it is at least the divisor subtract it and set that bit of the
     * quotient. That is exactly school long division in base 2, one step per bit. Only shifts, comparisons,
     * additions and subtractions are used.
     *
     * divisor == 0 throws DivideByZeroException (an ArithmeticException); a negative dividend or divisor throws
     * ArgumentException. (Python's extra type checks for float and bool arguments have no C#
     * counterpart: the parameter types already rule them out.)
     *
     * Time Complexity: O(log dividend)
     * Space Complexity: O(1)
     */
    public static BigInteger[] DivideWithRemainder(BigInteger dividend, BigInteger divisor)
    {
        if (dividend.Sign < 0 || divisor.Sign < 0)
        {
            throw new ArgumentException("dividend and divisor must be non-negative integers");
        }
        if (divisor.Sign == 0)
        {
            throw new DivideByZeroException("division by zero");
        }
        BigInteger quotient = BigInteger.Zero;
        BigInteger remainder = BigInteger.Zero;
        for (int bit = BitLength(dividend) - 1; bit >= 0; bit--)
        {
            remainder = remainder << 1;
            if (!(dividend >> bit).IsEven)
            {
                remainder = remainder | BigInteger.One;
            }
            if (remainder.CompareTo(divisor) >= 0)
            {
                remainder = remainder - divisor;
                quotient = quotient | (BigInteger.One << bit);
            }
        }
        return new BigInteger[] { quotient, remainder };
    }

    /**
     * Same algorithm on longs, returning {quotient, remainder}. The running remainder is always below the
     * divisor before the shift, so it stays below 2^64 and is compared unsigned.
     *
     * Time Complexity: O(log dividend)
     * Space Complexity: O(1)
     */
    public static long[] DivideWithRemainder(long dividend, long divisor)
    {
        if (dividend < 0 || divisor < 0)
        {
            throw new ArgumentException("dividend and divisor must be non-negative integers");
        }
        if (divisor == 0)
        {
            throw new DivideByZeroException("division by zero");
        }
        long quotient = 0;
        long remainder = 0;
        for (int bit = 63 - BitOperations.LeadingZeroCount(unchecked((ulong)dividend)); bit >= 0; bit--)
        {
            remainder = (remainder << 1) | ((dividend >>> bit) & 1);
            if (unchecked((ulong)remainder).CompareTo(unchecked((ulong)divisor)) >= 0)
            {
                remainder -= divisor;
                quotient |= 1L << bit;
            }
        }
        return new long[] { quotient, remainder };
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

    private static BigInteger Big(string value)
    {
        return BigInteger.Parse(value, CultureInfo.InvariantCulture);
    }

    private static BigInteger[] Pair(BigInteger a, BigInteger b)
    {
        return new BigInteger[] { a, b };
    }

    /// <summary>Java BigInteger.divideAndRemainder.</summary>
    private static BigInteger[] DivRem(BigInteger a, BigInteger b)
    {
        BigInteger remainder;
        BigInteger quotient = BigInteger.DivRem(a, b, out remainder);
        return new BigInteger[] { quotient, remainder };
    }

    /// <summary>Java Arrays.toString(long[]).</summary>
    private static string Fmt(long[] values)
    {
        return "[" + string.Join(", ", values.Select(v => v.ToString(CultureInfo.InvariantCulture))) + "]";
    }

    /// <summary>Java new BigInteger(numBits, rnd): uniform in [0, 2^numBits), drawn via Random.nextBytes.</summary>
    private static BigInteger RandomBig(int numBits, JavaRandom rnd)
    {
        int numBytes = (numBits + 7) / 8;
        byte[] randomBits = new byte[numBytes];
        if (numBytes > 0)
        {
            rnd.NextBytes(randomBits);
            int excessBits = 8 * numBytes - numBits;
            randomBits[0] &= unchecked((byte)((1 << (8 - excessBits)) - 1));
        }
        return new BigInteger(randomBits, isUnsigned: true, isBigEndian: true);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] testCases = new long[][]
        {
            new long[] { 10, 2, 5 },
            new long[] { 7, 2, 3 },
            new long[] { 1, 1, 1 },
            new long[] { 0, 5, 0 },
            new long[] { 3, 10, 0 },      // dividend < divisor -> 0
            new long[] { 100, 3, 33 },
            new long[] { 1000000, 7, 142857 },
        };

        int number = 0;
        foreach (long[] testCase in testCases)
        {
            number++;
            long result = DivideWithoutOperators.Divide(testCase[0], testCase[1]);
            Check(number, result == testCase[2]
                    && DivideWithoutOperators.Divide(new BigInteger(testCase[0]), new BigInteger(testCase[1])) == new BigInteger(testCase[2]),
                    $"divide({testCase[0]}, {testCase[1]}) | Expected: {testCase[2]}, Got: {result}");
        }

        // Division by zero raises, matching Java's own division semantics.
        number++;
        bool threw = false;
        try
        {
            DivideWithoutOperators.Divide(5L, 0L);
        }
        catch (ArithmeticException)
        {
            threw = true;
        }
        try
        {
            DivideWithoutOperators.Divide(new BigInteger(5), BigInteger.Zero);
            threw = false;
        }
        catch (ArithmeticException)
        {
            // expected for both overloads
        }
        Check(number, threw, "divide(5, 0) raises ArithmeticException");

        // --- second prompt: quotient AND remainder in O(log n) ---
        number++;
        long[] second = DivideWithoutOperators.DivideWithRemainder(10L, 3L);
        Check(number, second.SequenceEqual(new long[] { 3, 1 }), "second prompt: divide(10, 3) -> (3, 1) | Got: " + Fmt(second));

        number++;
        BigInteger twoTo64 = BigInteger.Pow(new BigInteger(2), 64);
        BigInteger thirty = Big("1000000000000000000000000000007");
        BigInteger fifteen = BigInteger.Pow(new BigInteger(10), 15);
        BigInteger ten = new BigInteger(10);
        (BigInteger, BigInteger, BigInteger[])[] cases = new (BigInteger, BigInteger, BigInteger[])[]
        {
            (BigInteger.Zero, new BigInteger(5), Pair(BigInteger.Zero, BigInteger.Zero)),
            (new BigInteger(3), ten, Pair(BigInteger.Zero, new BigInteger(3))),
            (new BigInteger(7), new BigInteger(7), Pair(BigInteger.One, BigInteger.Zero)),
            (BigInteger.One, BigInteger.One, Pair(BigInteger.One, BigInteger.Zero)),
            (new BigInteger(100), BigInteger.One, Pair(new BigInteger(100), BigInteger.Zero)),
            (twoTo64, new BigInteger(3), DivRem(twoTo64, new BigInteger(3))),
            (thirty, fifteen, DivRem(thirty, fifteen)),
        };
        bool ok = true;
        foreach ((BigInteger, BigInteger, BigInteger[]) c in cases)
        {
            ok &= DivideWithoutOperators.DivideWithRemainder(c.Item1, c.Item2).SequenceEqual(c.Item3);
        }
        long[] longCase = DivideWithoutOperators.DivideWithRemainder(long.MaxValue, 1_000_003L);
        ok &= longCase[0] == long.MaxValue / 1_000_003 && longCase[1] == long.MaxValue % 1_000_003;
        Check(number, ok, "zero, dividend below divisor, equal values, huge integers");

        number++;
        int errors = 0;
        try
        {
            DivideWithoutOperators.DivideWithRemainder(5L, 0L);
        }
        catch (ArithmeticException)
        {
            errors++;
        }
        try
        {
            DivideWithoutOperators.DivideWithRemainder(-5L, 2L);
        }
        catch (ArgumentException)
        {
            errors++;
        }
        try
        {
            DivideWithoutOperators.DivideWithRemainder(5L, -2L);
        }
        catch (ArgumentException)
        {
            errors++;
        }
        try
        {
            DivideWithoutOperators.DivideWithRemainder(new BigInteger(-5), new BigInteger(2));
        }
        catch (ArgumentException)
        {
            errors++;
        }
        try
        {
            DivideWithoutOperators.DivideWithRemainder(new BigInteger(5), BigInteger.Zero);
        }
        catch (ArithmeticException)
        {
            errors++;
        }
        Check(number, errors == 5, "zero divisor raises ArithmeticException; negative arguments raise ArgumentException");

        number++;
        JavaRandom rng = new JavaRandom(380);
        List<string> bad = new List<string>();
        for (int round = 0; round < 5000; round++)
        {
            BigInteger a = RandomBig(1 + rng.NextInt(133), rng);
            BigInteger b = RandomBig(1 + rng.NextInt(66), rng) + BigInteger.One;
            BigInteger[] expected = DivRem(a, b);
            if (!DivideWithoutOperators.DivideWithRemainder(a, b).SequenceEqual(expected)
                    || DivideWithoutOperators.Divide(a, b) != expected[0])
            {
                bad.Add($"{a}/{b}");
            }
        }
        Check(number, bad.Count == 0,
                "5000 seeded random pairs up to 40 digits agree with divideAndRemainder and with divide() | Bad: "
                        + "[" + string.Join(", ", bad.Take(1)) + "]");

        return failures > 0 ? 1 : 0;
    }
}
