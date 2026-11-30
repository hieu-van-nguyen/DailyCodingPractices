/*
 * This problem was asked by Facebook.
 *
 * Write a function that rotates a list by k elements. For example,
 * [1, 2, 3, 4, 5, 6] rotated by two becomes [3, 4, 5, 6, 1, 2].
 *
 * Try solving this without creating a copy of the list. How many swap or
 * move operations do you need?
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_RotateList;

public static class RotateList
{
    /// <summary>
    /// Three-reversal rotation, entirely in place. To rotate left by k: reverse the first k elements, reverse
    /// the remaining n - k, then reverse the whole array. Each reversal is done with pairwise swaps.
    /// <para>Answer to "how many swaps": floor(k/2) + floor((n-k)/2) + floor(n/2), which never exceeds n. (The
    /// juggling/cycle-leader method needs exactly n element moves, the theoretical minimum since every element
    /// must move, but is trickier to get right.)</para>
    /// <para>k is reduced modulo n (floor modulo), so k &gt; n wraps around and a negative k rotates right.
    /// Returns the number of swaps performed.</para>
    /// <para>Time Complexity: O(n)</para>
    /// <para>Space Complexity: O(1)</para>
    /// </summary>
    public static int RotateLeftCountSwaps(int[] nums, int k)
    {
        int n = nums.Length;
        if (n == 0)
        {
            return 0;
        }
        int shift = FloorMod(k, n);
        if (shift == 0)
        {
            return 0;
        }

        int swaps = 0;
        int[][] ranges =
        {
            new int[] {0, shift - 1},
            new int[] {shift, n - 1},
            new int[] {0, n - 1},
        };
        foreach (int[] range in ranges)
        {
            int lo = range[0];
            int hi = range[1];
            while (lo < hi)
            {
                int tmp = nums[lo];
                nums[lo] = nums[hi];
                nums[hi] = tmp;
                lo++;
                hi--;
                swaps++;
            }
        }
        return swaps;
    }

    /// <summary>Rotates <c>nums</c> left by k in place and returns the same array object.</summary>
    public static int[] RotateLeft(int[] nums, int k)
    {
        RotateLeftCountSwaps(nums, k);
        return nums;
    }

    private static int FloorMod(int a, int b)
    {
        int m = a % b;
        if (m != 0 && ((m < 0) != (b < 0)))
        {
            m += b;
        }
        return m;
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

    private static string Fmt<T>(IEnumerable<T>? xs)
    {
        return xs == null ? "null" : "[" + string.Join(", ", xs) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] {1, 2, 3, 4, 5, 6},
            new int[] {1, 2, 3, 4, 5, 6},
            new int[] {1, 2, 3, 4, 5, 6},      // full turn
            new int[] {1, 2, 3, 4, 5, 6},      // k > n wraps
            new int[0],
            new int[] {7},
            new int[] {1, 2, 3},               // negative k rotates right
        };
        int[] ks = {2, 0, 6, 8, 3, 5, -1};
        int[][] expecteds =
        {
            new int[] {3, 4, 5, 6, 1, 2},
            new int[] {1, 2, 3, 4, 5, 6},
            new int[] {1, 2, 3, 4, 5, 6},
            new int[] {3, 4, 5, 6, 1, 2},
            new int[0],
            new int[] {7},
            new int[] {3, 1, 2},
        };

        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            int[] nums = inputs[i];
            int[] result = RotateList.RotateLeft(nums, ks[i]);
            bool same = ReferenceEquals(result, nums);
            bool ok = result.SequenceEqual(expecteds[i]) && same;
            Check(number, ok, $"rotate_left(k={ks[i]}) | Expected: {Fmt(expecteds[i])}, Got: {Fmt(result)}, same array object: {(same ? "true" : "false")}");
        }

        // Swap counts: n=6,k=2 -> 1 + 2 + 3 = 6;  n=7,k=3 -> 1 + 2 + 3 = 6.
        int[][] swapInputs =
        {
            new int[] {1, 2, 3, 4, 5, 6},
            new int[] {1, 2, 3, 4, 5, 6, 7},
        };
        int[] swapKs = {2, 3};
        int[] expectedSwaps = {6, 6};
        for (int i = 0; i < swapInputs.Length; i++)
        {
            number++;
            int n = swapInputs[i].Length;
            int swaps = RotateList.RotateLeftCountSwaps(swapInputs[i], swapKs[i]);
            Check(number, swaps == expectedSwaps[i], $"swaps for n={n}, k={swapKs[i]} | Expected: {expectedSwaps[i]}, Got: {swaps}");
        }

        return failures > 0 ? 1 : 0;
    }
}
