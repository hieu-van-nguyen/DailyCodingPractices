/*
 * This problem was asked by Amazon.
 *
 * Given an array and a number k that's smaller than the length of the
 * array, rotate the array to the right k elements in-place
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_RotateArrayRight;

public static class RotateArrayRight
{
    /// <summary>
    /// Three reversals, entirely in place: reverse the whole array, then reverse the first k elements and the
    /// remaining n - k. For [1, 2, 3, 4, 5] and k = 2: [5, 4, 3, 2, 1] -> [4, 5, 3, 2, 1] -> [4, 5, 1, 2, 3].
    /// <para>The same array object is modified and returned. Though the prompt promises k &lt; n, k is reduced
    /// modulo n (floor modulo, so a negative k rotates left); an empty array is returned unchanged.</para>
    /// <para>Time Complexity: O(n)</para>
    /// <para>Space Complexity: O(1)</para>
    /// </summary>
    public static int[] RotateRight(int[] nums, int k)
    {
        int n = nums.Length;
        if (n == 0)
        {
            return nums;
        }
        int shift = FloorMod(k, n);

        Reverse(nums, 0, n - 1);
        Reverse(nums, 0, shift - 1);
        Reverse(nums, shift, n - 1);
        return nums;
    }

    /// <summary>
    /// Same three-reversal rotation for a generic mutable list (the Python version accepts any list, e.g. of
    /// strings). The same list object is modified and returned.
    /// <para>Time Complexity: O(n)</para>
    /// <para>Space Complexity: O(1)</para>
    /// </summary>
    public static List<T> RotateRight<T>(List<T> nums, int k)
    {
        int n = nums.Count;
        if (n == 0)
        {
            return nums;
        }
        int shift = FloorMod(k, n);

        Reverse(nums, 0, n - 1);
        Reverse(nums, 0, shift - 1);
        Reverse(nums, shift, n - 1);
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

    private static void Reverse(int[] nums, int left, int right)
    {
        int l = left;
        int r = right;
        while (l < r)
        {
            int tmp = nums[l];
            nums[l] = nums[r];
            nums[r] = tmp;
            l++;
            r--;
        }
    }

    private static void Reverse<T>(List<T> nums, int left, int right)
    {
        int l = left;
        int r = right;
        while (l < r)
        {
            T tmp = nums[l];
            nums[l] = nums[r];
            nums[r] = tmp;
            l++;
            r--;
        }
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

    private static string Fmt<T>(IEnumerable<T>? xs)
    {
        return xs == null ? "null" : "[" + string.Join(", ", xs) + "]";
    }

    private static bool ArrEq(int[]? a, int[]? b)
    {
        if (a == null || b == null)
        {
            return a == null && b == null;
        }
        return a.SequenceEqual(b);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] inputs =
        {
            new int[] {1, 2, 3, 4, 5},
            new int[] {1, 2, 3, 4, 5, 6},
            new int[] {1, 2, 3, 4, 5},
            new int[] {1, 2, 3, 4, 5},
            new int[] {1, 2, 3, 4, 5},     // a full turn
            new int[] {1, 2, 3, 4, 5},     // wraps past the length
            new int[] {1, 2, 3, 4, 5},     // negative rotates left
            new int[] {1},
            new int[0],
        };
        int[] ks = {2, 1, 0, 4, 5, 7, -1, 3, 2};
        int[][] expecteds =
        {
            new int[] {4, 5, 1, 2, 3},
            new int[] {6, 1, 2, 3, 4, 5},
            new int[] {1, 2, 3, 4, 5},
            new int[] {2, 3, 4, 5, 1},
            new int[] {1, 2, 3, 4, 5},
            new int[] {4, 5, 1, 2, 3},
            new int[] {2, 3, 4, 5, 1},
            new int[] {1},
            new int[0],
        };

        int number = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            number++;
            int[] nums = inputs[i];
            int[] result = RotateArrayRight.RotateRight(nums, ks[i]);
            bool ok = ArrEq(result, expecteds[i]) && ReferenceEquals(result, nums);
            Check(number, ok, $"k={ks[i]}, expected {Fmt(expecteds[i])} in place | Got: {Fmt(result)}");
        }

        // The Python test rotates a list of strings; the generic List overload covers the same case.
        number++;
        List<string> letters = new List<string> {"a", "b", "c"};
        List<string> rotated = RotateArrayRight.RotateRight(letters, 1);
        Check(number, rotated.SequenceEqual(new List<string> {"c", "a", "b"}) && ReferenceEquals(rotated, letters),
                $"k=1, expected [c, a, b] in place (list of strings) | Got: {Fmt(rotated)}");

        number++;
        JavaRandom rng = new JavaRandom(23);
        int bad = 0;
        for (int round = 0; round < 300; round++)
        {
            int[] nums = new int[1 + rng.NextInt(10)];
            for (int i = 0; i < nums.Length; i++)
            {
                nums[i] = rng.NextInt(10);
            }
            int n = nums.Length;
            int k = rng.NextInt(n);
            int[] expected = new int[n];                                // slicing oracle: nums[n-k:] + nums[:n-k]
            Array.Copy(nums, n - k, expected, 0, k);
            Array.Copy(nums, 0, expected, k, n - k);
            int[] working = (int[])nums.Clone();
            if (!ArrEq(RotateArrayRight.RotateRight(working, k), expected))
            {
                bad++;
            }
        }
        Check(number, bad == 0, $"300 seeded random arrays match the slicing oracle | Bad: {bad}");

        return failures > 0 ? 1 : 0;
    }
}
