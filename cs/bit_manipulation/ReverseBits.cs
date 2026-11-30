/*
 * This problem was asked by Facebook.
 *
 * Given a 32-bit integer, return the number with its bits reversed.
 *
 * For example, given the binary number 1111 0000 1111 0000 1111 0000 1111
 * 0000, return 0000 1111 0000 1111 0000 1111 0000 1111
 */

#nullable enable
using System;
using System.Globalization;

namespace Dcp_bit_manipulation_ReverseBits;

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
}

public static class ReverseBits
{
    /// <summary>
    /// Reverses the 32 bits of an unsigned 32-bit value.
    ///
    /// Repeats 32 times: shift the result left to make room, copy n's lowest bit into it, then shift n right to
    /// expose the next bit. The first bit read (n's least significant) ends up as the result's most significant
    /// bit.
    ///
    /// The value is passed and returned as a long holding an unsigned 32-bit value, so that the top bit
    /// does not turn into a sign bit (an int such as 0xF0F0F0F0 is negative). Use
    /// a cast through uint to convert an int. Throws ArgumentException if n
    /// is not in [0, 2^32).
    ///
    /// Time Complexity: O(32) = O(1)
    /// Space Complexity: O(1)
    /// </summary>
    public static long Compute(long n)
    {
        if (n < 0 || n >= (1L << 32))
        {
            throw new ArgumentException("n must be an unsigned 32-bit integer");
        }

        long result = 0;
        for (int i = 0; i < 32; i++)
        {
            result = (result << 1) | (n & 1);
            n >>>= 1;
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

    private static string Bin32(long v)
    {
        string s = Convert.ToString(v, 2);
        return new string('0', Math.Max(0, 32 - s.Length)) + s;
    }

    /// <summary>Integer.toUnsignedLong.</summary>
    private static long ToUnsignedLong(int x)
    {
        return (long)unchecked((uint)x);
    }

    /// <summary>Integer.reverse: swap adjacent bits, then pairs, then nibbles, then reverse the bytes.</summary>
    private static int ReverseInt(int i)
    {
        uint u = unchecked((uint)i);
        u = ((u & 0x55555555u) << 1) | ((u >> 1) & 0x55555555u);
        u = ((u & 0x33333333u) << 2) | ((u >> 2) & 0x33333333u);
        u = ((u & 0x0F0F0F0Fu) << 4) | ((u >> 4) & 0x0F0F0F0Fu);
        u = (u << 24) | ((u & 0xFF00u) << 8) | ((u >> 8) & 0xFF00u) | (u >> 24);
        return unchecked((int)u);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] cases =
        {
            new long[] {0xF0F0F0F0L, 0x0F0F0F0FL},                 // the prompt's example
            new long[] {0x00000000L, 0x00000000L},
            new long[] {0xFFFFFFFFL, 0xFFFFFFFFL},
            new long[] {0x00000001L, 0x80000000L},
            new long[] {0x80000000L, 0x00000001L},
            new long[] {0x00000002L, 0x40000000L},
            new long[] {0b1011L, 0b11010000000000000000000000000000L},  // 1011 -> 1101 followed by 28 zeros
        };

        int number = 0;
        foreach (long[] c in cases)
        {
            number++;
            long result = ReverseBits.Compute(c[0]);
            Check(number, result == c[1], $"n={Bin32(c[0])} | Expected: {Bin32(c[1])}, Got: {Bin32(result)}");
        }

        // Reversing twice must return the original, for a spread of values.
        number++;
        long[] samples = { 0, 1, 12345, 0xDEADBEEFL, 0x12345678L, 0xFFFFFFFEL, (1L << 31) + 1 };
        bool ok = true;
        foreach (long n in samples)
        {
            ok &= ReverseBits.Compute(ReverseBits.Compute(n)) == n;
        }
        Check(number, ok, "reversing twice restores the original");

        // Cross-check against the string-reversal formulation.
        number++;
        ok = true;
        foreach (long n in samples)
        {
            char[] digits = Bin32(n).ToCharArray();
            Array.Reverse(digits);
            ok &= ReverseBits.Compute(n) == Convert.ToInt64(new string(digits), 2);
        }
        Check(number, ok, "matches reversing the 32-character binary string");

        foreach (long badValue in new long[] { -1L, 1L << 32 })
        {
            number++;
            try
            {
                ReverseBits.Compute(badValue);
                Check(number, false, $"n={badValue} | Expected: IllegalArgumentException, Got: no exception");
            }
            catch (ArgumentException)
            {
                Check(number, true, $"n={badValue} raises IllegalArgumentException");
            }
        }

        // Extra Java check: agrees with the JDK's Integer.reverse on the unsigned view of random ints.
        number++;
        JavaRandom rng = new JavaRandom(32);
        int bad = 0;
        for (int round = 0; round < 5000; round++)
        {
            int x = rng.NextInt();
            if (ReverseBits.Compute(ToUnsignedLong(x)) != ToUnsignedLong(ReverseInt(x)))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "5000 seeded random ints match Integer.reverse (via Integer.toUnsignedLong) | Mismatches: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
