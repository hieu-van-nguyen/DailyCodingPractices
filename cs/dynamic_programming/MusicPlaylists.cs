/*
 * This problem was asked by Apple.
 *
 * You are going on a road trip, and would like to create a suitable music
 * playlist.
 *
 * The trip will require N songs, though you only have M songs downloaded,
 * where M < N. A valid playlist should select each song at least once, and
 * guarantee a buffer of B songs between repeats.
 *
 * Given N, M, and B, determine the number of valid playlists.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Numerics;

namespace Dcp_dynamic_programming_MusicPlaylists;

public static class MusicPlaylists
{
    /// <summary>
    /// Counts ordered playlists of N slots over M distinct songs such that
    /// every song is used at least once and two plays of the same song always
    /// have at least B other songs between them (so equal songs are at least
    /// B + 1 positions apart).
    /// <para>DP over the slots, tracking j, the number of DISTINCT songs used so far.
    /// Let ways[j] count playlists of the slots filled so far that have used
    /// exactly j distinct songs. The next slot is either</para>
    /// <list type="bullet">
    /// <item><description>a song not used yet: M - j choices (from a state with j used, to
    /// j + 1 used); or</description></item>
    /// <item><description>a repeat: the song must not be among the last B played. Those last
    /// B plays are B distinct songs whenever j &gt; B (anything closer would
    /// already have broken the buffer), so there are j - B eligible songs
    /// (none if j &lt;= B).</description></item>
    /// </list>
    /// <para>After N slots the answer is ways[M]: all M songs used. The counts are
    /// exact <c>BigInteger</c>s (no modulus).</para>
    /// <para>If N &lt; M, a playlist cannot use every song, so there are 0. Negative
    /// arguments raise <c>ArgumentException</c>.</para>
    /// <para>Time Complexity: O(N * M)</para>
    /// <para>Space Complexity: O(M)</para>
    /// </summary>
    public static BigInteger CountPlaylists(int n, int m, int b)
    {
        if (n < 0 || m < 0 || b < 0)
        {
            throw new ArgumentException("N, M and B must not be negative");
        }
        BigInteger[] ways = new BigInteger[m + 1];
        Array.Fill(ways, BigInteger.Zero);
        ways[0] = BigInteger.One;
        for (int slot = 0; slot < n; slot++)
        {
            BigInteger[] next = new BigInteger[m + 1];
            Array.Fill(next, BigInteger.Zero);
            for (int used = 0; used <= m; used++)
            {
                if (ways[used].Sign == 0)
                {
                    continue;
                }
                if (used < m)
                {
                    next[used + 1] = next[used + 1] + ways[used] * new BigInteger(m - used);
                }
                if (used > b)
                {
                    next[used] = next[used] + ways[used] * new BigInteger(used - b);
                }
            }
            ways = next;
        }
        return ways[m];
    }

    /// <summary>Independent oracle: build every sequence of N songs out of M and test the two rules directly.</summary>
    public static long CountPlaylistsByEnumeration(int n, int m, int b)
    {
        int[] playlist = new int[n];
        return Enumerate(playlist, 0, m, b);
    }

    private static long Enumerate(int[] playlist, int position, int m, int b)
    {
        if (position == playlist.Length)
        {
            bool[] seen = new bool[m];
            int distinct = 0;
            foreach (int song in playlist)
            {
                if (!seen[song])
                {
                    seen[song] = true;
                    distinct++;
                }
            }
            if (distinct != m)
            {
                return 0;
            }
            int[] lastSeen = new int[m];
            Array.Fill(lastSeen, -1);
            for (int p = 0; p < playlist.Length; p++)
            {
                int played = playlist[p];
                if (lastSeen[played] >= 0 && p - lastSeen[played] <= b)
                {
                    return 0;
                }
                lastSeen[played] = p;
            }
            return 1;
        }
        long count = 0;
        for (int choice = 0; choice < m; choice++)
        {
            playlist[position] = choice;
            count += Enumerate(playlist, position + 1, m, b);
        }
        return count;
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

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[][] testCases =
        {
            new[] { 3, 3, 1, 6 },                 // no repeats possible: every ordering of the three songs
            new[] { 3, 2, 0, 6 },                 // with no buffer, any sequence that uses both songs
            new[] { 3, 2, 1, 2 },                 // a repeat needs one song between: ABA and BAB
            new[] { 2, 3, 1, 0 },                 // fewer slots than songs: cannot use them all
            new[] { 0, 0, 0, 1 },                 // nothing to play, nothing to choose
            new[] { 4, 2, 1, 2 },                 // ABAB, BABA
            new[] { 4, 2, 2, 0 },                 // a buffer of 2 cannot be kept with only 2 songs
            new[] { 5, 3, 1, 42 },
            new[] { 1, 1, 5, 1 },
        };
        int testNumber = 0;
        foreach (int[] tc in testCases)
        {
            testNumber++;
            BigInteger result = MusicPlaylists.CountPlaylists(tc[0], tc[1], tc[2]);
            long oracle = MusicPlaylists.CountPlaylistsByEnumeration(tc[0], tc[1], tc[2]);
            Check(testNumber, result == new BigInteger(tc[3]) && tc[3] == oracle,
                $"N={tc[0]}, M={tc[1]}, B={tc[2]} | Expected: {tc[3]}, Got: {result}, enumeration: {oracle}");
        }

        testNumber++;
        List<string> bad = new List<string>();
        for (int m = 0; m < 5; m++)
        {
            for (int n = 0; n < 8; n++)
            {
                for (int b = 0; b < 4; b++)
                {
                    if (Math.Pow(m, n) <= 20_000
                        && MusicPlaylists.CountPlaylists(n, m, b) != new BigInteger(MusicPlaylists.CountPlaylistsByEnumeration(n, m, b)))
                    {
                        bad.Add("(" + n + ", " + m + ", " + b + ")");
                    }
                }
            }
        }
        Check(testNumber, bad.Count == 0, "every N < 8, M <= 4, B <= 3 (where M^N <= 20000) matches full enumeration | Bad: "
            + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        testNumber++;
        bool ok = true;
        BigInteger factorial = BigInteger.One;
        for (int m = 0; m < 12; m++)
        {
            if (m > 0)
            {
                factorial = factorial * new BigInteger(m);
            }
            for (int b = 0; b < 14; b++)
            {
                ok &= MusicPlaylists.CountPlaylists(m, m, b) == factorial;
            }
        }
        Check(testNumber, ok, "with N = M (each song exactly once) the answer is M! whatever the buffer");

        testNumber++;
        BigInteger big = MusicPlaylists.CountPlaylists(200, 100, 20);
        Check(testNumber, big.CompareTo(BigInteger.Pow(new BigInteger(10), 300)) > 0 && MusicPlaylists.CountPlaylists(200, 100, 20) == big,
            $"N = 200, M = 100, B = 20 is an exact {big.ToString(CultureInfo.InvariantCulture).Length}-digit integer");

        testNumber++;
        int[][] invalid = { new[] { -1, 2, 1 }, new[] { 3, -2, 1 }, new[] { 3, 2, -1 } };
        List<string> accepted = new List<string>();
        foreach (int[] triple in invalid)
        {
            try
            {
                MusicPlaylists.CountPlaylists(triple[0], triple[1], triple[2]);
                accepted.Add(Fmt(triple));
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(testNumber, accepted.Count == 0, $"negative arguments raise ArgumentException | Accepted: {Fmt(accepted)}");

        return failures > 0 ? 1 : 0;
    }
}
