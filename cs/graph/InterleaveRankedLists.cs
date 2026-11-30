/*
 * This problem was asked by Spotify.
 *
 * You have access to ranked lists of songs for various users. Each song is
 * represented as an integer, and more preferred songs appear earlier in each
 * list. For example, the list [4, 1, 7] indicates that a user likes song 4 the
 * best, followed by songs 1 and 7.
 *
 * Given a set of these ranked lists, interleave them to create a playlist that
 * satisfies everyone's priorities.
 *
 * For example, suppose your input is {[1, 7, 3], [2, 1, 6, 7, 9], [3, 9, 5]}. In
 * this case a satisfactory playlist could be [2, 1, 6, 7, 3, 9, 5]
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_InterleaveRankedLists;

public static class InterleaveRankedLists
{
    /// <summary>
    /// A playlist satisfies everyone when, for every user, their songs appear in the playlist in the same relative
    /// order as in their list. That is a topological ordering problem: each consecutive pair (a, b) in a list is an
    /// edge a -> b ("a before b"), and consecutive pairs are enough because the order is transitive.
    /// 1. Build the edge set and the in-degrees (duplicate edges from different users are counted once).
    /// 2. Kahn's algorithm: repeatedly emit a song with no unmet predecessor. A min-heap picks the smallest song
    ///    number among the ready ones, so the answer is deterministic and is the lexicographically smallest valid
    ///    playlist. For the prompt example it is exactly [2, 1, 6, 7, 3, 9, 5].
    /// 3. If songs remain when no song is ready, the users disagree in a cycle (one wants a before b, another b
    ///    before a, possibly through other songs): no playlist exists, so ArgumentException.
    /// Every song appears once in the playlist, including songs liked by only one user. A list that repeats a song
    /// cannot be ranked and throws ArgumentException. Songs are integers (they need an ordering for
    /// the tie-break).
    ///
    /// Time Complexity: O(S log S + L) for S distinct songs and L total list length
    /// Space Complexity: O(S + L)
    /// </summary>
    public static List<int> BuildPlaylist(List<List<int>> rankedLists)
    {
        Dictionary<int, HashSet<int>> successors = new Dictionary<int, HashSet<int>>();
        Dictionary<int, int> inDegree = new Dictionary<int, int>();
        foreach (List<int> ranking in rankedLists)
        {
            if (new HashSet<int>(ranking).Count != ranking.Count)
            {
                throw new ArgumentException("a ranked list repeats a song: " + Program.Fmt(ranking));
            }
            foreach (int song in ranking)
            {
                if (!successors.ContainsKey(song))
                {
                    successors[song] = new HashSet<int>();
                }
                if (!inDegree.ContainsKey(song))
                {
                    inDegree[song] = 0;
                }
            }
            for (int i = 0; i + 1 < ranking.Count; i++)
            {
                int earlier = ranking[i];
                int later = ranking[i + 1];
                if (successors[earlier].Add(later))
                {
                    inDegree[later] = inDegree[later] + 1;
                }
            }
        }

        PriorityQueue<int, int> ready = new PriorityQueue<int, int>();
        foreach (KeyValuePair<int, int> entry in inDegree)
        {
            if (entry.Value == 0)
            {
                ready.Enqueue(entry.Key, entry.Key);
            }
        }
        List<int> playlist = new List<int>();
        while (ready.Count > 0)
        {
            int song = ready.Dequeue();
            playlist.Add(song);
            foreach (int later in successors[song])
            {
                inDegree[later] = inDegree[later] - 1;
                if (inDegree[later] == 0)
                {
                    ready.Enqueue(later, later);
                }
            }
        }
        if (playlist.Count != inDegree.Count)
        {
            throw new ArgumentException("the ranked lists contradict each other: no playlist satisfies everyone");
        }
        return playlist;
    }

    /// <summary>True if the playlist holds every song once and keeps each user's songs in their order.</summary>
    public static bool SatisfiesEveryone(List<int> playlist, List<List<int>> rankedLists)
    {
        HashSet<int> songs = new HashSet<int>();
        foreach (List<int> ranking in rankedLists)
        {
            songs.UnionWith(ranking);
        }
        HashSet<int> playlistSet = new HashSet<int>(playlist);
        if (playlist.Count != playlistSet.Count || !playlistSet.SetEquals(songs))
        {
            return false;
        }
        Dictionary<int, int> position = new Dictionary<int, int>();
        for (int i = 0; i < playlist.Count; i++)
        {
            position[playlist[i]] = i;
        }
        foreach (List<int> ranking in rankedLists)
        {
            for (int i = 0; i + 1 < ranking.Count; i++)
            {
                if (position[ranking[i]] >= position[ranking[i + 1]])
                {
                    return false;
                }
            }
        }
        return true;
    }

    /// <summary>Independent oracle: the lexicographically smallest permutation of the songs that satisfies everyone, or null.</summary>
    public static List<int>? BestPlaylistByBruteForce(List<List<int>> rankedLists)
    {
        SortedSet<int> sorted = new SortedSet<int>();
        foreach (List<int> ranking in rankedLists)
        {
            sorted.UnionWith(ranking);
        }
        return Search(new List<int>(sorted), new List<int>(), new bool[sorted.Count], rankedLists);
    }

    /// <summary>Generates permutations in lexicographic order (like itertools.permutations on a sorted list); first valid wins.</summary>
    private static List<int>? Search(List<int> songs, List<int> prefix, bool[] used, List<List<int>> rankedLists)
    {
        if (prefix.Count == songs.Count)
        {
            return SatisfiesEveryone(prefix, rankedLists) ? new List<int>(prefix) : null;
        }
        for (int i = 0; i < songs.Count; i++)
        {
            if (used[i])
            {
                continue;
            }
            used[i] = true;
            prefix.Add(songs[i]);
            List<int>? found = Search(songs, prefix, used, rankedLists);
            prefix.RemoveAt(prefix.Count - 1);
            used[i] = false;
            if (found != null)
            {
                return found;
            }
        }
        return null;
    }
}

// --- Test Suite ---

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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
            return (int)((bound * (long)r) >> 31);
        }
        for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
        {
        }
        return r;
    }

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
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

    /// <summary>Java List.toString(): [1, 2, 3].</summary>
    internal static string Fmt(IEnumerable<int> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    internal static string FmtRanked(IEnumerable<List<int>>? rows)
    {
        if (rows == null)
        {
            return "null";
        }
        return "[" + string.Join(", ", rows.Select(row => Fmt(row))) + "]";
    }

    internal static string FmtNullable(List<int>? xs)
    {
        return xs == null ? "null" : Fmt(xs);
    }

    private static List<List<int>> Lists(params int[][] rows)
    {
        List<List<int>> result = new List<List<int>>();
        foreach (int[] row in rows)
        {
            result.Add(new List<int>(row));
        }
        return result;
    }

    private static List<int> ListOf(params int[] values)
    {
        return new List<int>(values);
    }

    private static bool SameList(List<int>? a, List<int>? b)
    {
        if (a == null || b == null)
        {
            return a == null && b == null;
        }
        return a.SequenceEqual(b);
    }

    private static void Shuffle(List<int> list, JavaRandom rnd)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = rnd.NextInt(i);
            int tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<List<int>> prompt = Lists(new int[] { 1, 7, 3 }, new int[] { 2, 1, 6, 7, 9 }, new int[] { 3, 9, 5 });
        List<int> result = InterleaveRankedLists.BuildPlaylist(prompt);
        Check(1, result.SequenceEqual(ListOf(2, 1, 6, 7, 3, 9, 5)) && InterleaveRankedLists.SatisfiesEveryone(result, prompt),
                $"prompt example | Expected: [2, 1, 6, 7, 3, 9, 5], Got: {Fmt(result)}");

        Check(2, InterleaveRankedLists.SatisfiesEveryone(ListOf(2, 1, 6, 7, 3, 9, 5), prompt)
                        && !InterleaveRankedLists.SatisfiesEveryone(ListOf(1, 2, 6, 7, 3, 9, 5), prompt)
                        && !InterleaveRankedLists.SatisfiesEveryone(ListOf(2, 1, 6, 7, 3, 9), prompt),
                "sanity check of the validator itself (the prompt's playlist is valid; swapping 2 and 1 breaks the second "
                        + "list; dropping 5 loses a song)");

        List<List<List<int>>> inputs = new List<List<List<int>>>();
        List<List<int>> expecteds = new List<List<int>>();
        inputs.Add(Lists());                                                inputs.Add(Lists(new int[] { }));
        expecteds.Add(ListOf());                                            expecteds.Add(ListOf());
        inputs.Add(Lists(new int[] { 4, 1, 7 }));                           expecteds.Add(ListOf(4, 1, 7));
        inputs.Add(Lists(new int[] { 3, 2, 1 }, new int[] { 5, 4 }));       expecteds.Add(ListOf(3, 2, 1, 5, 4));  // independent lists: smallest ready song first
        inputs.Add(Lists(new int[] { 1, 2 }, new int[] { 1, 2 }));          expecteds.Add(ListOf(1, 2));           // identical users
        inputs.Add(Lists(new int[] { 1, 3 }, new int[] { 2, 3 }));          expecteds.Add(ListOf(1, 2, 3));
        inputs.Add(Lists(new int[] { 3, 1 }, new int[] { 3, 2 }));          expecteds.Add(ListOf(3, 1, 2));
        inputs.Add(Lists(new int[] { 9 }, new int[] { 8 }, new int[] { 7 })); expecteds.Add(ListOf(7, 8, 9));
        inputs.Add(Lists(new int[] { 1, 2, 3 }, new int[] { 3, 4 }, new int[] { 2, 4 }));
        expecteds.Add(ListOf(1, 2, 3, 4));
        int testNumber = 2;
        for (int i = 0; i < inputs.Count; i++)
        {
            testNumber++;
            List<int> got = InterleaveRankedLists.BuildPlaylist(inputs[i]);
            List<int>? oracle = InterleaveRankedLists.BestPlaylistByBruteForce(inputs[i]);
            Check(testNumber, got.SequenceEqual(expecteds[i]) && expecteds[i].SequenceEqual(oracle ?? new List<int>()),
                    $"{FmtRanked(inputs[i])} | Expected: {Fmt(expecteds[i])}, Got: {Fmt(got)}");
        }

        List<List<List<int>>> conflicts = new List<List<List<int>>>
        {
            Lists(new int[] { 1, 2 }, new int[] { 2, 1 }),
            Lists(new int[] { 1, 2 }, new int[] { 2, 3 }, new int[] { 3, 1 }),
            Lists(new int[] { 1, 2, 3 }, new int[] { 3, 1 }),
            Lists(new int[] { 1, 1 }),
            Lists(new int[] { 1, 2, 1 })
        };
        testNumber++;
        List<List<List<int>>> accepted = new List<List<List<int>>>();
        foreach (List<List<int>> ranked in conflicts)
        {
            try
            {
                InterleaveRankedLists.BuildPlaylist(ranked);
                accepted.Add(ranked);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        string acceptedText = "[" + string.Join(", ", accepted.Select(a => FmtRanked(a))) + "]";
        Check(testNumber, accepted.Count == 0, "contradicting users (direct, three-way and long cycles) and a list that "
                + "repeats a song raise IllegalArgumentException | Accepted: " + acceptedText);

        testNumber++;
        JavaRandom rng = new JavaRandom(164);
        List<List<int>>? firstBad = null;
        int bad = 0;
        int solved = 0;
        int impossible = 0;
        for (int round = 0; round < 1200; round++)
        {
            List<int> pool = new List<int>();
            for (int s = 1; s < 30; s++)
            {
                pool.Add(s);
            }
            Shuffle(pool, rng);
            List<int> universe = pool.GetRange(0, 1 + rng.NextInt(7));
            List<List<int>> ranked = new List<List<int>>();
            if (rng.NextDouble() < 0.6)
            {
                List<int> hidden = new List<int>(universe);                    // users' tastes are consistent with one hidden order
                Shuffle(hidden, rng);
                int users = 1 + rng.NextInt(4);
                for (int u = 0; u < users; u++)
                {
                    List<int> ranking = new List<int>();
                    foreach (int s in hidden)
                    {
                        if (rng.NextDouble() < 0.6)
                        {
                            ranking.Add(s);
                        }
                    }
                    ranked.Add(ranking);
                }
            }
            else
            {
                int users = 1 + rng.NextInt(4);
                for (int u = 0; u < users; u++)
                {
                    List<int> copy = new List<int>(universe);
                    Shuffle(copy, rng);
                    ranked.Add(copy.GetRange(0, rng.NextInt(universe.Count + 1)));
                }
            }
            List<int>? expected = InterleaveRankedLists.BestPlaylistByBruteForce(ranked);
            List<int>? got;
            try
            {
                got = InterleaveRankedLists.BuildPlaylist(ranked);
            }
            catch (ArgumentException)
            {
                got = null;
            }
            if (!SameList(got, expected))
            {
                bad++;
                if (firstBad == null)
                {
                    firstBad = ranked;
                }
            }
            if (got != null && got.Count > 0)
            {
                solved++;
            }
            if (got == null)
            {
                impossible++;
            }
        }
        Check(testNumber, bad == 0 && solved > 300 && impossible > 100, "1200 seeded random inputs (" + solved
                + " solvable, " + impossible + " contradictory): result and failure both equal the lexicographically "
                + "smallest valid permutation from brute force | Bad: " + FmtRanked(firstBad));

        testNumber++;
        int n = 50_000;
        int[] evens = new int[n / 2];
        int[] odds = new int[n / 2];
        for (int i = 0; i < n / 2; i++)
        {
            evens[i] = 2 * i;
            odds[i] = 2 * i + 1;
        }
        List<List<int>> big = Lists(evens, odds, new int[] { 0, 1 }, new int[] { n - 2, n - 1 });
        List<int> bigResult = InterleaveRankedLists.BuildPlaylist(big);
        Check(testNumber, bigResult.Count == n && InterleaveRankedLists.SatisfiesEveryone(bigResult, big),
                $"{n} songs across four lists in near-linear time, result satisfies everyone");

        return failures > 0 ? 1 : 0;
    }
}
