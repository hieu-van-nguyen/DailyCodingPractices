/*
 * This problem was asked by Bloomberg.
 *
 * Determine whether there exists a one-to-one character mapping from one
 * string s1 to another s2.
 *
 * For example, given s1 = abc and s2 = bcd, return true since we can map a
 * to b, b to c, and c to d.
 *
 * Given s1 = foo and s2 = bar, return false since the o cannot map to two
 * characters
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;

namespace Dcp_hashing_IsomorphicStrings;

public static class IsomorphicStrings
{
    /// <summary>Like Java's String.codePoints(): UTF-16 pairs are combined, lone surrogates stay as themselves.</summary>
    internal static int[] CodePoints(string text)
    {
        List<int> result = new List<int>();
        for (int i = 0; i < text.Length; i++)
        {
            char c = text[i];
            if (char.IsHighSurrogate(c) && i + 1 < text.Length && char.IsLowSurrogate(text[i + 1]))
            {
                result.Add(char.ConvertToUtf32(c, text[i + 1]));
                i++;
            }
            else
            {
                result.Add(c);
            }
        }
        return result.ToArray();
    }

    /// <summary>
    /// Walk both strings together, recording the forward mapping (s1 char to s2 char) and the reverse mapping
    /// (s2 char to s1 char). Both must stay consistent: a character may never map to two different characters
    /// (foo to bar fails on the second 'o'), and two different characters may never map to the same one (ab to cc
    /// fails, since "one-to-one" also forbids merging). Strings of different lengths can't be mapped position by
    /// position. Characters are Unicode code points.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(k), k = distinct characters
    /// </summary>
    public static bool HasOneToOneMapping(string s1, string s2)
    {
        int[] a = CodePoints(s1);
        int[] b = CodePoints(s2);
        if (a.Length != b.Length)
        {
            return false;
        }

        Dictionary<int, int> forward = new Dictionary<int, int>();
        Dictionary<int, int> backward = new Dictionary<int, int>();
        for (int i = 0; i < a.Length; i++)
        {
            if (forward.TryGetValue(a[i], out int mapped))
            {
                if (mapped != b[i])
                {
                    return false;
                }
            }
            else
            {
                forward[a[i]] = b[i];
            }
            if (backward.TryGetValue(b[i], out int source))
            {
                if (source != a[i])
                {
                    return false;
                }
            }
            else
            {
                backward[b[i]] = a[i];
            }
        }
        return true;
    }
}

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
        return unchecked((int)(seed >>> (48 - bits)));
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
            while (true)
            {
                r = u % bound;
                if (unchecked(u - r + m) >= 0)
                {
                    break;
                }
                u = Next(31);
            }
        }
        return r;
    }
}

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

    private static string B(bool value)
    {
        return value ? "true" : "false";
    }

    /// <summary>Independent oracle: both strings follow the same first-occurrence pattern.</summary>
    private static string Pattern(string s)
    {
        Dictionary<int, int> firstSeen = new Dictionary<int, int>();
        StringBuilder sb = new StringBuilder();
        foreach (int cp in IsomorphicStrings.CodePoints(s))
        {
            if (!firstSeen.TryGetValue(cp, out int id))
            {
                id = firstSeen.Count;
                firstSeen[cp] = id;
            }
            sb.Append(id.ToString(CultureInfo.InvariantCulture)).Append(',');
        }
        return sb.ToString();
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        (string, string, bool)[] testCases =
        {
            ("abc", "bcd", true),
            ("foo", "bar", false),          // 'o' would map to both 'a' and 'r'
            ("egg", "add", true),
            ("ab", "cc", false),            // two characters can't map to one
            ("aa", "bb", true),
            ("", "", true),
            ("abc", "ab", false),           // lengths differ
            ("a", "a", true),               // identity mapping
            ("paper", "title", true),
            ("badc", "baba", false),
            ("ab", "ba", true),             // a swap is still one-to-one
        };

        int number = 0;
        foreach ((string, string, bool) testCase in testCases)
        {
            number++;
            string s1 = testCase.Item1;
            string s2 = testCase.Item2;
            bool expected = testCase.Item3;
            bool result = IsomorphicStrings.HasOneToOneMapping(s1, s2);
            Check(number, result == expected,
                    "s1=\"" + s1 + "\", s2=\"" + s2 + "\" | Expected: " + B(expected) + ", Got: " + B(result));
        }

        // Extra (Java-only) checks: supplementary characters count as one character, and random strings agree with
        // the first-occurrence-pattern oracle.
        number++;
        string smileA = "\uD83D\uDE00";
        string smileB = "\uD83D\uDE01";
        Check(number, IsomorphicStrings.HasOneToOneMapping(smileA + smileB, "ab") && !IsomorphicStrings.HasOneToOneMapping(smileA + smileB, "aa")
                        && !IsomorphicStrings.HasOneToOneMapping(smileA + smileA, "ab") && !IsomorphicStrings.HasOneToOneMapping(smileA, "ab"),
                "emoji count as single characters (they share a high surrogate)");

        number++;
        JavaRandom rng = new JavaRandom(58);
        int bad = 0;
        int trues = 0;
        for (int round = 0; round < 3000; round++)
        {
            int length = rng.NextInt(7);
            StringBuilder x = new StringBuilder();
            StringBuilder y = new StringBuilder();
            for (int i = 0; i < length; i++)
            {
                x.Append((char)('a' + rng.NextInt(3)));
                y.Append((char)('p' + rng.NextInt(3)));
            }
            bool oracle = Pattern(x.ToString()) == Pattern(y.ToString());
            trues += oracle ? 1 : 0;
            if (IsomorphicStrings.HasOneToOneMapping(x.ToString(), y.ToString()) != oracle)
            {
                bad++;
            }
        }
        Check(number, bad == 0 && trues > 100,
                "3000 seeded random string pairs agree with the first-occurrence-pattern oracle (" + trues
                        + " isomorphic) | Mismatches: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
