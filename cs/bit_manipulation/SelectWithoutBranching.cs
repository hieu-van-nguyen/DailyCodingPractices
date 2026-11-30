/*
 * This problem was asked by Facebook.
 *
 * Given three 32-bit integers x, y, and b, return x if b is 1 and y if b is
 * 0, using only mathematical or bit operations. You can assume b can only
 * be 1 or 0.
 */

#nullable enable
using System;
using System.Globalization;

namespace Dcp_bit_manipulation_SelectWithoutBranching;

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
}

public static class SelectWithoutBranching
{
    /// <summary>
    /// Returns x if b is 1 and y if b is 0, without any conditional branch.
    ///
    /// Build a mask that is all 1-bits when b == 1 and all 0-bits when b == 0, by negating b (0 -&gt; 0,
    /// 1 -&gt; -1, which is all 1-bits in two's complement). ANDing x with the mask and y with its complement,
    /// then ORing the two together, selects x or y.
    ///
    /// Works for every 32-bit int value (the result is the same 32 bits as the input, so values with the
    /// top bit set come back negative; no extra 32-bit mask is needed because C#'s int already is 32
    /// bits wide). b must be 0 or 1; any other value gives an unspecified mix of the bits of x and y.
    ///
    /// Time Complexity: O(1)
    /// Space Complexity: O(1)
    /// </summary>
    public static int Select(int x, int y, int b)
    {
        int mask = -b;
        return (x & mask) | (y & ~mask);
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

        int[][] cases =
        {
            new int[] {5, 10, 1, 5},
            new int[] {5, 10, 0, 10},
            new int[] {0, 0, 1, 0},
            new int[] {123456789, 987654321, 1, 123456789},
            new int[] {123456789, 987654321, 0, 987654321},
        };

        int number = 0;
        foreach (int[] c in cases)
        {
            number++;
            int result = SelectWithoutBranching.Select(c[0], c[1], c[2]);
            Check(number, result == c[3], $"select(x={c[0]}, y={c[1]}, b={c[2]}) | Expected: {c[3]}, Got: {result}");
        }

        number++;
        int[] edges = { int.MinValue, int.MaxValue, -1, 0, 1, unchecked((int)0xF0F0F0F0) };
        bool ok = true;
        foreach (int ex in edges)
        {
            foreach (int ey in edges)
            {
                ok &= SelectWithoutBranching.Select(ex, ey, 1) == ex && SelectWithoutBranching.Select(ex, ey, 0) == ey;
            }
        }
        Check(number, ok, "extreme and negative 32-bit values (top bit set) are selected unchanged");

        number++;
        JavaRandom rng = new JavaRandom(32);
        int bad = 0;
        for (int round = 0; round < 5000; round++)
        {
            int x = rng.NextInt();
            int y = rng.NextInt();
            int b = rng.NextInt(2);
            if (SelectWithoutBranching.Select(x, y, b) != (b == 1 ? x : y))
            {
                bad++;
            }
        }
        Check(number, bad == 0, "5000 seeded random (x, y, b) triples match the ternary oracle | Mismatches: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
