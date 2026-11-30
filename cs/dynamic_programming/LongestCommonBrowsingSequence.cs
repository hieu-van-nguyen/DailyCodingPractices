/*
 * This problem was asked by Facebook.
 *
 * We have some historical clickstream data gathered from our site anonymously using cookies. The histories contain URLs that users have visited in chronological order.
 *
 * Write a function that takes two users' browsing histories as input and returns the longest contiguous sequence of URLs that appear in both.
 *
 * For example, given the following two users' histories:
 *
 * user1 = ['/home', '/register', '/login', '/user', '/one', '/two']
 * user2 = ['/home', '/red', '/login', '/user', '/one', '/pink']
 * You should return the following:
 *
 * ['/login', '/user', '/one']
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_LongestCommonBrowsingSequence;

public static class LongestCommonBrowsingSequence
{
    /// <summary>
    /// Longest common CONTIGUOUS run (longest common substring, over URLs instead of characters). run[j] is the
    /// length of the common run ending at user1[i] and user2[j]: it extends the run ending at the previous pair
    /// when the two URLs match, and resets to 0 when they differ. The best length and where it ends are tracked,
    /// and the run is read back from user1. Only the previous row is kept. Ties go to the run that appears first
    /// in user1. Returns an empty list when the histories share no URL.
    ///
    /// Time Complexity: O(n * m)
    /// Space Complexity: O(m)
    /// </summary>
    public static List<string> LongestCommonSequence(List<string> user1, List<string> user2)
    {
        int bestLength = 0;
        int bestEnd = 0;
        int[] previous = new int[user2.Count + 1];
        for (int i = 1; i <= user1.Count; i++)
        {
            string url = user1[i - 1];
            int[] current = new int[user2.Count + 1];
            for (int j = 1; j <= user2.Count; j++)
            {
                if (string.Equals(url, user2[j - 1], StringComparison.Ordinal))
                {
                    current[j] = previous[j - 1] + 1;
                    if (current[j] > bestLength)
                    {
                        bestLength = current[j];
                        bestEnd = i;
                    }
                }
            }
            previous = current;
        }
        return new List<string>(user1.GetRange(bestEnd - bestLength, bestLength));
    }

    /// <summary>Independent oracle: the length of the longest user1 slice that occurs as a slice of user2.</summary>
    public static int LongestCommonByBruteForce(List<string> user1, List<string> user2)
    {
        int longest = 0;
        for (int start = 0; start < user1.Count; start++)
        {
            for (int end = start + 1; end <= user1.Count; end++)
            {
                List<string> piece = user1.GetRange(start, end - start);
                if (OccursIn(piece, user2))
                {
                    longest = Math.Max(longest, piece.Count);
                }
            }
        }
        return longest;
    }

    internal static bool OccursIn(List<string> piece, List<string> history)
    {
        for (int k = 0; k + piece.Count <= history.Count; k++)
        {
            if (history.GetRange(k, piece.Count).SequenceEqual(piece))
            {
                return true;
            }
        }
        return false;
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG), limited to what the tests use.</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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
            r = unchecked((int)((bound * (long)r) >> 31));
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

    private static string Fmt(List<string> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static List<string> ListOf(params string[] items)
    {
        return new List<string>(items);
    }

    private static List<List<string>> Case(List<string> first, List<string> second, List<string> expected)
    {
        return new List<List<string>> { first, second, expected };
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<string> user1 = ListOf("/home", "/register", "/login", "/user", "/one", "/two");
        List<string> user2 = ListOf("/home", "/red", "/login", "/user", "/one", "/pink");
        List<string> result = LongestCommonBrowsingSequence.LongestCommonSequence(user1, user2);
        Check(1, result.SequenceEqual(ListOf("/login", "/user", "/one")), "prompt example | Got: " + Fmt(result));

        List<List<List<string>>> testCases = new List<List<List<string>>>
        {
            Case(ListOf(), ListOf(), ListOf()),
            Case(ListOf("a"), ListOf(), ListOf()),
            Case(ListOf("a"), ListOf("b"), ListOf()),
            Case(ListOf("a"), ListOf("a"), ListOf("a")),
            Case(ListOf("a", "b"), ListOf("b", "a"), ListOf("a")),
            Case(ListOf("a", "b", "c"), ListOf("a", "b", "c"), ListOf("a", "b", "c")),
            Case(ListOf("a", "b", "c", "d"), ListOf("b", "c"), ListOf("b", "c")),
            Case(ListOf("a", "x", "b", "c"), ListOf("a", "b", "c"), ListOf("b", "c")),               // a gap breaks contiguity
            Case(ListOf("a", "b", "x", "c", "d"), ListOf("a", "b", "y", "c", "d"), ListOf("a", "b")), // tie: the first run in user1
            Case(ListOf("a", "a", "a"), ListOf("a", "a"), ListOf("a", "a")),
        };
        int testNumber = 1;
        foreach (List<List<string>> testCase in testCases)
        {
            testNumber++;
            List<string> caseFirst = testCase[0];
            List<string> caseSecond = testCase[1];
            List<string> caseExpected = testCase[2];
            result = LongestCommonBrowsingSequence.LongestCommonSequence(caseFirst, caseSecond);
            Check(testNumber, result.SequenceEqual(caseExpected),
                Fmt(caseFirst) + " vs " + Fmt(caseSecond) + " | Expected: " + Fmt(caseExpected) + ", Got: " + Fmt(result));
        }

        testNumber++;
        JavaRandom rng = new JavaRandom(191);
        string alphabet = "abc";
        List<string> bad = new List<string>();
        for (int round = 0; round < 1500; round++)
        {
            List<string> randomFirst = new List<string>();
            for (int i = rng.NextInt(10); i > 0; i--)
            {
                randomFirst.Add(alphabet[rng.NextInt(alphabet.Length)].ToString());
            }
            List<string> randomSecond = new List<string>();
            for (int i = rng.NextInt(10); i > 0; i--)
            {
                randomSecond.Add(alphabet[rng.NextInt(alphabet.Length)].ToString());
            }
            result = LongestCommonBrowsingSequence.LongestCommonSequence(randomFirst, randomSecond);
            bool found = LongestCommonBrowsingSequence.OccursIn(result, randomSecond)
                && LongestCommonBrowsingSequence.OccursIn(result, randomFirst);
            if (result.Count != LongestCommonBrowsingSequence.LongestCommonByBruteForce(randomFirst, randomSecond) || !found)
            {
                bad.Add(Fmt(randomFirst) + " vs " + Fmt(randomSecond));
            }
        }
        string firstBad = bad.Count == 0 ? "[]" : bad[0];
        Check(testNumber, bad.Count == 0, "1500 seeded random histories: the length equals the brute-force maximum "
            + "and the run really occurs in both | Bad: " + firstBad);

        testNumber++;
        List<string> bigFirst = new List<string>();
        List<string> bigSecond = new List<string>();
        for (int i = 0; i < 1500; i++)
        {
            bigFirst.Add("/page" + (i % 50));
            bigSecond.Add("/page" + ((i + 7) % 50));
        }
        result = LongestCommonBrowsingSequence.LongestCommonSequence(bigFirst, bigSecond);
        Check(testNumber, result.Count == 1493,
            "two 1500-click histories in O(n*m) with a single row of memory | Got length " + result.Count);

        return failures > 0 ? 1 : 0;
    }
}
