/*
 * This problem was asked by Yahoo.
 *
 * Write a function that returns the bitwise AND of all integers between M and
 * N, inclusive.
 */

#nullable enable
using System;
using System.Globalization;
using System.Numerics;

namespace Dcp_bit_manipulation_RangeBitwiseAnd;

/// <summary>java.util.Random's exact 48-bit linear congruential generator, so seeded tests see Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Mask = (1L << 48) - 1;

    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + 0xBL) & Mask;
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
            return (int)((bound * (long)r) >> 31);
        }
        for (int u = r; ; u = Next(31))
        {
            r = u % bound;
            if (unchecked(u - r + m) >= 0)
            {
                return r;
            }
        }
    }

    public long NextLong()
    {
        return unchecked(((long)Next(32) << 32) + Next(32));
    }

    public void NextBytes(byte[] bytes)
    {
        for (int i = 0; i < bytes.Length;)
        {
            for (int rnd = NextInt(), n = Math.Min(bytes.Length - i, 4); n-- > 0; rnd >>= 8)
            {
                bytes[i++] = unchecked((byte)rnd);
            }
        }
    }
}

public static class RangeBitwiseAnd
{
    /// <summary>
    /// Returns the bitwise AND of all integers from m to n inclusive.
    ///
    /// Walking from M up to N, every bit position that changes at some point ends up AND-ed with a 0 at some
    /// number in the range, so only the bits that never change survive: the COMMON LEFT PREFIX of M and N in binary
    /// (the lower bits all flip somewhere between them, and the first differing bit position forces everything
    /// below it to be both 0 and 1 within the range). So drop the low bits of both numbers until they are equal,
    /// then put the zeros back.
    ///
    /// Needs 0 &lt;= M &lt;= N (otherwise ArgumentException). Supported range: any non-negative
    /// long; see the BigInteger overload for arbitrarily large integers. Never
    /// loops over the range itself.
    ///
    /// Time Complexity: O(log N)
    /// Space Complexity: O(1)
    /// </summary>
    public static long Compute(long m, long n)
    {
        if (m < 0 || m > n)
        {
            throw new ArgumentException("need 0 <= M <= N");
        }
        int shift = 0;
        while (m != n)
        {
            m >>= 1;
            n >>= 1;
            shift++;
        }
        return m << shift;
    }

    /// <summary>
    /// Same as the long overload for arbitrarily large non-negative integers (the Python version
    /// works on unbounded integers).
    ///
    /// Time Complexity: O(log N)
    /// Space Complexity: O(1) extra big-integer temporaries
    /// </summary>
    public static BigInteger Compute(BigInteger m, BigInteger n)
    {
        if (m.Sign < 0 || m.CompareTo(n) > 0)
        {
            throw new ArgumentException("need 0 <= M <= N");
        }
        int shift = 0;
        while (m != n)
        {
            m >>= 1;
            n >>= 1;
            shift++;
        }
        return m << shift;
    }

    /// <summary>
    /// Independent method: Brian Kernighan's trick n &amp; (n - 1) clears the lowest set bit; clearing the lowest
    /// set bits of N until it is no longer above M leaves exactly the common prefix.
    ///
    /// Supported range: non-negative long.
    /// </summary>
    public static long RangeBitwiseAndKernighan(long m, long n)
    {
        if (m < 0 || m > n)
        {
            throw new ArgumentException("need 0 <= M <= N");
        }
        while (n > m)
        {
            n &= n - 1;
        }
        return n;
    }

    /// <summary>BigInteger variant of the long Kernighan method.</summary>
    public static BigInteger RangeBitwiseAndKernighan(BigInteger m, BigInteger n)
    {
        if (m.Sign < 0 || m.CompareTo(n) > 0)
        {
            throw new ArgumentException("need 0 <= M <= N");
        }
        while (n.CompareTo(m) > 0)
        {
            n = n & (n - BigInteger.One);
        }
        return n;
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

    private static BigInteger Big(long v)
    {
        return new BigInteger(v);
    }

    private static BigInteger Pow2(int e)
    {
        return BigInteger.One << e;
    }

    /// <summary>Equivalent of java.math.BigInteger(numBits, rnd): a uniformly random value in [0, 2^numBits).</summary>
    private static BigInteger RandomBigInteger(int numBits, JavaRandom rnd)
    {
        int numBytes = (numBits + 7) / 8;
        byte[] randomBits = new byte[numBytes];
        if (numBytes > 0)
        {
            rnd.NextBytes(randomBits);
            int excessBits = 8 * numBytes - numBits;
            randomBits[0] = (byte)(randomBits[0] & ((1 << (8 - excessBits)) - 1));
        }
        return new BigInteger(randomBits, true, true);
    }

    private static long Direct(long m, long n)
    {
        long acc = m;
        for (long v = m + 1; v <= n; v++)
        {
            acc &= v;
        }
        return acc;
    }

    private static BigInteger DirectBig(BigInteger m, BigInteger n)
    {
        BigInteger acc = m;
        for (BigInteger v = m + BigInteger.One; v.CompareTo(n) <= 0; v = v + BigInteger.One)
        {
            acc = acc & v;
        }
        return acc;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] ranges =
        {
            new long[] {5, 7}, new long[] {0, 0}, new long[] {5, 5}, new long[] {12, 15}, new long[] {1, 2},
            new long[] {6, 7}, new long[] {26, 30}, new long[] {0, 1000}, new long[] {8, 15}, new long[] {8, 16},
        };
        long[] expected = {4, 0, 5, 12, 0, 6, 24, 0, 8, 0};
        int number = 0;
        for (int i = 0; i < ranges.Length; i++)
        {
            number++;
            long m = ranges[i][0];
            long n = ranges[i][1];
            long result = RangeBitwiseAnd.Compute(m, n);
            Check(number, result == expected[i], $"M={m}, N={n} | Expected: {expected[i]}, Got: {result}");
        }

        number++;
        string? firstBad = null;
        for (long m = 0; m < 130 && firstBad == null; m++)
        {
            for (long n = m; n < 140; n++)
            {
                if (RangeBitwiseAnd.Compute(m, n) != Direct(m, n))
                {
                    firstBad = "(" + m + ", " + n + ")";
                    break;
                }
            }
        }
        Check(number, firstBad == null,
                "every 0 <= M <= N < 140 equals the AND of the whole range computed directly | Bad: " + (firstBad ?? "null"));

        number++;
        JavaRandom rng = new JavaRandom(130);
        int bad = 0;
        for (int round = 0; round < 600; round++)
        {
            BigInteger m = RandomBigInteger(1 + rng.NextInt(80), rng);
            BigInteger n = m + RandomBigInteger(rng.NextInt(81), rng);
            BigInteger result = RangeBitwiseAnd.Compute(m, n);
            bool ok = result == RangeBitwiseAnd.RangeBitwiseAndKernighan(m, n);
            if (ok && (n - m).CompareTo(Big(2000)) <= 0)
            {
                ok = DirectBig(m, n) == result;
            }
            if (!ok)
            {
                bad++;
            }
        }
        Check(number, bad == 0, "600 seeded random ranges with up to 160-bit numbers: the shift method equals Kernighan's, "
                + "and equals the direct AND when the range is short | Bad: " + bad);

        number++;
        bool huge = RangeBitwiseAnd.Compute(Pow2(70) + Big(5), Pow2(70) + Big(9)) == Pow2(70)
                && RangeBitwiseAnd.Compute(Pow2(70) + Big(4), Pow2(70) + Big(5)) == Pow2(70) + Big(4)
                && RangeBitwiseAnd.Compute(Pow2(62) - Big(3), Pow2(62) + Big(9)).Sign == 0
                && RangeBitwiseAnd.Compute(Pow2(100), Pow2(100)) == Pow2(100)
                && RangeBitwiseAnd.Compute(BigInteger.One, BigInteger.Pow(new BigInteger(10), 30)).Sign == 0;
        Check(number, huge, "huge ranges that cannot be looped over: a shared prefix survives, "
                + "a range crossing a power of two gives 0");

        number++;
        long[][] badInputs = { new long[] {5, 3}, new long[] {-1, 4}, new long[] {-5, -2} };
        int accepted = 0;
        foreach (long[] badInput in badInputs)
        {
            try
            {
                RangeBitwiseAnd.Compute(badInput[0], badInput[1]);
                accepted++;
            }
            catch (ArgumentException)
            {
                // expected
            }
            try
            {
                RangeBitwiseAnd.Compute(Big(badInput[0]), Big(badInput[1]));
                accepted++;
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(number, accepted == 0, "M > N and negative inputs raise IllegalArgumentException (long and BigInteger) | Accepted: "
                + accepted);

        number++;
        long top = long.MaxValue;
        Check(number, RangeBitwiseAnd.Compute(top - 3, top) == top - 3 && RangeBitwiseAnd.Compute(top - 4, top) == top - 7
                        && RangeBitwiseAnd.Compute(1L << 62, top) == 1L << 62 && RangeBitwiseAnd.Compute(0L, top) == 0
                        && RangeBitwiseAnd.Compute(top, top) == top,
                "long extremes near Long.MAX_VALUE keep their common prefix without overflow");

        number++;
        bad = 0;
        for (int round = 0; round < 2000; round++)
        {
            long m = rng.NextLong() >>> (1 + rng.NextInt(63));
            long n = m + (rng.NextLong() >>> (1 + rng.NextInt(63)));
            if (n < m)
            {
                n = long.MaxValue;
            }
            long result = RangeBitwiseAnd.Compute(m, n);
            if (result != RangeBitwiseAnd.RangeBitwiseAndKernighan(m, n) || Big(result) != RangeBitwiseAnd.Compute(Big(m), Big(n)))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "2000 seeded random 63-bit ranges: long shift, long Kernighan and BigInteger versions agree | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
