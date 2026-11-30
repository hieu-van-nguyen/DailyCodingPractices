/*
 * This problem was asked by Cisco.
 *
 * Given an unsigned 8-bit integer, swap its even and odd bits. The 1st and
 * 2nd bit should be swapped, the 3rd and 4th bit should be swapped, and so
 * on.
 *
 * For example, 10101010 should be 01010101. 11100010 should be 11010001.
 *
 * Bonus: Can you do this in one line?
 */

#nullable enable

using System;
using System.Globalization;

namespace Dcp_bit_manipulation_SwapEvenOddBits;

public static class SwapEvenOddBits
{
    /// <summary>
    /// Swaps the even and odd bits of an unsigned 8-bit integer.
    ///
    /// 0xAA (10101010) selects the odd-position bits and 0x55 (01010101) the even-position ones. Shifting the
    /// first group right by one and the second left by one swaps each adjacent pair; OR-ing recombines them.
    /// Masking before shifting keeps the result inside 8 bits. (The body is the one-line bonus solution.)
    ///
    /// The value is passed as an <c>int</c> in 0..255 (no unsigned byte is used here); throws
    /// <see cref="ArgumentException"/> if n is outside that range.
    ///
    /// Time Complexity: O(1)
    /// Space Complexity: O(1)
    /// </summary>
    public static int Compute(int n)
    {
        if (n < 0 || n > 0xFF)
        {
            throw new ArgumentException("n must be an unsigned 8-bit integer (0..255)");
        }
        return ((n & 0xAA) >> 1) | ((n & 0x55) << 1);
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

    private static string Bin8(int v)
    {
        string s = Convert.ToString(v, 2);
        return new string('0', Math.Max(0, 8 - s.Length)) + s;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] cases =
        {
            new int[] {0b10101010, 0b01010101},
            new int[] {0b11100010, 0b11010001},
            new int[] {0b00000000, 0b00000000},
            new int[] {0b11111111, 0b11111111},
            new int[] {0b00000001, 0b00000010},
            new int[] {0b00000010, 0b00000001},
            new int[] {0b01000000, 0b10000000},
            new int[] {0b00001111, 0b00001111},
        };

        int number = 0;
        foreach (int[] c in cases)
        {
            number++;
            int result = SwapEvenOddBits.Compute(c[0]);
            Check(number, result == c[1], "n=" + Bin8(c[0]) + " | Expected: " + Bin8(c[1]) + ", Got: " + Bin8(result));
        }

        foreach (int badInput in new int[] {256, -1})
        {
            number++;
            try
            {
                SwapEvenOddBits.Compute(badInput);
                Check(number, false, "n=" + badInput + " | Expected: ArgumentException, Got: no exception");
            }
            catch (ArgumentException)
            {
                Check(number, true, "n=" + badInput + " raises ArgumentException");
            }
        }

        // Extra check: exhaustive over all 256 inputs against a bit-by-bit swap.
        number++;
        int mismatches = 0;
        for (int n = 0; n < 256; n++)
        {
            int expectedValue = 0;
            for (int pair = 0; pair < 4; pair++)
            {
                int low = (n >> (2 * pair)) & 1;
                int high = (n >> (2 * pair + 1)) & 1;
                expectedValue |= (low << (2 * pair + 1)) | (high << (2 * pair));
            }
            if (SwapEvenOddBits.Compute(n) != expectedValue)
            {
                mismatches++;
            }
        }
        Check(number, mismatches == 0, "all 256 inputs match a pair-by-pair swap | Mismatches: " + mismatches);

        return failures > 0 ? 1 : 0;
    }
}
