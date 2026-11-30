/*
 * This problem was asked by Snapchat.
 *
 * Given a string of digits, generate all possible valid IP address
 * combinations.
 *
 * IP addresses must follow the format A.B.C.D, where A, B, C, and D are
 * numbers between 0 and 255. Zero-prefixed numbers, such as 01 and 065, are
 * not allowed, except for 0 itself.
 *
 * For example, given "2542540123", you should return ['254.25.40.123',
 * '254.254.0.123']
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_backtracking_IpAddressCombinations;

/// <summary>Minimal port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        unchecked
        {
            seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
            return (int)(seed >>> (48 - bits));
        }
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
            for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
            {
            }
        }
        return r;
    }
}

public static class IpAddressCombinations
{
    /// <summary>
    /// Backtracking over the four segments. Each segment takes 1 to 3 digits and must be 0..255 without a leading
    /// zero (the single digit "0" is fine). Prune early: the digits left over must fit the segments still to come
    /// (at least 1 and at most 3 digits each). Trying shorter segments first yields the results in the prompt's
    /// order.
    ///
    /// Returns a list of dotted strings; an empty list when none exist (including a string that is too short or
    /// too long, or contains anything other than the ASCII digits 0-9). A null argument throws
    /// ArgumentNullException (Java: NullPointerException).
    ///
    /// Time Complexity: O(1) -- at most 3^4 segment choices
    /// Space Complexity: O(1)
    /// </summary>
    public static List<string> ValidIpAddresses(string digits)
    {
        ArgumentNullException.ThrowIfNull(digits);
        List<string> results = new List<string>();
        if (!IsAllDigits(digits) || digits.Length < 4 || digits.Length > 12)
        {
            return results;
        }
        Place(digits, 0, new List<string>(), results);
        return results;
    }

    private static bool IsAllDigits(string s)
    {
        if (s.Length == 0)
        {
            return false;
        }
        for (int i = 0; i < s.Length; i++)
        {
            char ch = s[i];
            if (ch < '0' || ch > '9')
            {
                return false;
            }
        }
        return true;
    }

    private static bool ValidSegment(string segment)
    {
        return segment.Length == 1
            || (segment[0] != '0' && int.Parse(segment, CultureInfo.InvariantCulture) <= 255);
    }

    private static void Place(string digits, int start, List<string> parts, List<string> results)
    {
        int remainingSegments = 4 - parts.Count;
        int remainingDigits = digits.Length - start;
        if (remainingDigits < remainingSegments || remainingDigits > 3 * remainingSegments)
        {
            return;
        }
        if (remainingSegments == 0)
        {
            results.Add(string.Join(".", parts));
            return;
        }
        for (int length = 1; length <= 3; length++)
        {
            if (start + length > digits.Length)
            {
                break;
            }
            string segment = digits.Substring(start, length);
            if (ValidSegment(segment))
            {
                parts.Add(segment);
                Place(digits, start + length, parts, results);
                parts.RemoveAt(parts.Count - 1);
            }
        }
    }

    /// <summary>Independent oracle: try every way to place three cuts, then validate each piece.</summary>
    public static List<string> ValidIpAddressesBruteForce(string digits)
    {
        List<string> found = new List<string>();
        int n = digits.Length;
        for (int a = 1; a < n; a++)
        {
            for (int b = a + 1; b < n; b++)
            {
                for (int c = b + 1; c < n; c++)
                {
                    string[] parts = new string[]
                    {
                        digits.Substring(0, a), digits.Substring(a, b - a), digits.Substring(b, c - b),
                        digits.Substring(c)
                    };
                    bool ok = true;
                    foreach (string p in parts)
                    {
                        if (p.Length == 0 || p.Length > 3 || !(p == "0" || p[0] != '0')
                            || int.Parse(p, CultureInfo.InvariantCulture) > 255)
                        {
                            ok = false;
                            break;
                        }
                    }
                    if (ok)
                    {
                        found.Add(string.Join(".", parts));
                    }
                }
            }
        }
        return found;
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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    private static List<string> Sorted(List<string> list)
    {
        List<string> copy = new List<string>(list);
        copy.Sort(string.CompareOrdinal);
        return copy;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[] inputs = new string[]
        {
            "2542540123", "0000", "1111", "25525511135", "010010", "999", "1234567890123",
            "256256256256", "", "12a4"
        };
        List<List<string>> expecteds = new List<List<string>>
        {
            new List<string> { "254.25.40.123", "254.254.0.123" },
            new List<string> { "0.0.0.0" },
            new List<string> { "1.1.1.1" },
            new List<string> { "255.255.11.135", "255.255.111.35" },
            new List<string> { "0.10.0.10", "0.100.1.0" },       // no zero-prefixed segments
            new List<string>(),                                    // too short
            new List<string>(),                                    // too long
            new List<string>(),                                    // every segment is above 255
            new List<string>(),
            new List<string>()
        };

        int testNumber = 0;
        for (int i = 0; i < inputs.Length; i++)
        {
            testNumber++;
            List<string> result = IpAddressCombinations.ValidIpAddresses(inputs[i]);
            Check(testNumber, result.SequenceEqual(expecteds[i]),
                "'" + inputs[i] + "' | Expected: " + Fmt(expecteds[i]) + ", Got: " + Fmt(result));
        }

        testNumber++;
        JavaRandom rng = new JavaRandom(37);
        List<string> bad = new List<string>();
        for (int round = 0; round < 600; round++)
        {
            int length = 4 + rng.NextInt(9);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < length; i++)
            {
                sb.Append("0125"[rng.NextInt(4)]);
            }
            string digits = sb.ToString();
            if (!Sorted(IpAddressCombinations.ValidIpAddresses(digits))
                    .SequenceEqual(Sorted(IpAddressCombinations.ValidIpAddressesBruteForce(digits))))
            {
                bad.Add(digits);
            }
        }
        Check(testNumber, bad.Count == 0,
            "600 seeded random digit strings match the cut-placement oracle | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        return failures > 0 ? 1 : 0;
    }
}
