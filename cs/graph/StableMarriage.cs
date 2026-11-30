/*
 * This problem was asked by Amazon.
 *
 * The stable marriage problem is defined as follows:
 *
 * Suppose you have N men and N women, and each person has ranked their
 * prospective opposite-sex partners in order of preference.
 *
 * For example, if N = 3, the input could be something like this (in C#, a
 * Dictionary from each person's name to the List of names they rank, best first):
 *
 * guyPreferences = {
 *     "andrew":  ["caroline", "abigail", "betty"],
 *     "bill":    ["caroline", "betty", "abigail"],
 *     "chester": ["betty", "caroline", "abigail"],
 * }
 *
 * galPreferences = {
 *     "abigail":  ["andrew", "bill", "chester"],
 *     "betty":    ["bill", "andrew", "chester"],
 *     "caroline": ["bill", "chester", "andrew"]
 * }
 *
 * Write an algorithm that pairs the men and women together in such a way that
 * no two people of opposite sex would both rather be with each other than
 * with their current partners.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_StableMarriage;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = unchecked((initialSeed ^ 0x5DEECE66DL) & Mask);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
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

    /// <summary>Collections.shuffle(list, rnd).</summary>
    public void Shuffle<T>(List<T> list)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = NextInt(i);
            T temp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = temp;
        }
    }
}

public static class StableMarriage
{
    /// <summary>A (man, woman) pair.</summary>
    public record Pair<M, W>(M Man, W Woman);

    private static void Validate<M, W>(Dictionary<M, List<W>> guyPreferences, Dictionary<W, List<M>> galPreferences)
        where M : notnull
        where W : notnull
    {
        Dictionary<M, List<W>>.KeyCollection guys = guyPreferences.Keys;
        Dictionary<W, List<M>>.KeyCollection gals = galPreferences.Keys;
        if (guys.Count != gals.Count)
        {
            throw new ArgumentException("there must be as many men as women");
        }
        foreach (List<W> prefs in guyPreferences.Values)
        {
            if (prefs.Count != gals.Count || !new HashSet<W>(prefs).SetEquals(gals))
            {
                throw new ArgumentException("each man must rank every woman exactly once");
            }
        }
        foreach (List<M> prefs in galPreferences.Values)
        {
            if (prefs.Count != guys.Count || !new HashSet<M>(prefs).SetEquals(guys))
            {
                throw new ArgumentException("each woman must rank every man exactly once");
            }
        }
    }

    /// <summary>
    /// The Gale-Shapley algorithm. Every free man proposes to the woman he likes best among those he has not yet
    /// proposed to. A woman who is free accepts; one who is engaged keeps whichever of her current partner and the
    /// new proposer she ranks higher and releases the other, who becomes free and proposes to his next choice.
    /// Women only ever trade up, men only ever work down their lists, and nobody proposes to the same woman twice,
    /// so it ends after at most N^2 proposals with everyone paired.
    ///
    /// The result is stable: a man m and woman w who prefer each other to their partners cannot exist, because
    /// m must have proposed to w before reaching his partner, and w would only have turned him down (or later
    /// dropped him) for someone she likes better than m. It is also the best stable outcome for the proposing
    /// side: every man gets the best partner he could have in ANY stable matching (and every woman the worst she
    /// could).
    ///
    /// Both preference maps must be complete: N men, N women, and each list a ranking of the whole other side
    /// (ArgumentException otherwise). Free men are processed in the iteration order of the map (no entry is ever
    /// removed from the dictionaries used here, so enumeration is insertion order).
    ///
    /// Returns a map {man to woman}.
    ///
    /// Time Complexity: O(N^2)
    /// Space Complexity: O(N^2) for the rank tables
    /// </summary>
    public static Dictionary<M, W> StableMatching<M, W>(Dictionary<M, List<W>> guyPreferences, Dictionary<W, List<M>> galPreferences)
        where M : notnull
        where W : notnull
    {
        Validate(guyPreferences, galPreferences);
        Dictionary<W, Dictionary<M, int>> rank = new Dictionary<W, Dictionary<M, int>>();
        foreach (KeyValuePair<W, List<M>> entry in galPreferences)
        {
            Dictionary<M, int> positions = new Dictionary<M, int>();
            List<M> prefs = entry.Value;
            for (int position = 0; position < prefs.Count; position++)
            {
                positions[prefs[position]] = position;
            }
            rank[entry.Key] = positions;
        }
        Dictionary<M, int> nextProposal = new Dictionary<M, int>();
        foreach (M guy in guyPreferences.Keys)
        {
            nextProposal[guy] = 0;
        }
        Dictionary<W, M> fiance = new Dictionary<W, M>();                       // woman -> man she is engaged to
        Queue<M> free = new Queue<M>(guyPreferences.Keys);
        while (free.Count > 0)
        {
            M guy = free.Dequeue();
            int next = nextProposal[guy];
            W gal = guyPreferences[guy][next];
            nextProposal[guy] = next + 1;
            if (!fiance.ContainsKey(gal))
            {
                fiance[gal] = guy;
            }
            else if (rank[gal][guy] < rank[gal][fiance[gal]])
            {
                free.Enqueue(fiance[gal]);
                fiance[gal] = guy;
            }
            else
            {
                free.Enqueue(guy);
            }
        }
        Dictionary<M, W> result = new Dictionary<M, W>();
        foreach (KeyValuePair<W, M> entry in fiance)
        {
            result[entry.Value] = entry.Key;
        }
        return result;
    }

    /// <summary>
    /// Every (man, woman) pair who are NOT matched but each prefer the other to their own partner. A matching is
    /// stable exactly when there are none. A man missing from the matching raises InvalidOperationException
    /// (Java: NoSuchElementException).
    /// </summary>
    public static List<Pair<M, W>> BlockingPairs<M, W>(Dictionary<M, W> matching, Dictionary<M, List<W>> guyPreferences,
                                                       Dictionary<W, List<M>> galPreferences)
        where M : notnull
        where W : notnull
    {
        Dictionary<W, M> partnerOfGal = new Dictionary<W, M>();
        foreach (KeyValuePair<M, W> entry in matching)
        {
            partnerOfGal[entry.Value] = entry.Key;
        }
        List<Pair<M, W>> pairs = new List<Pair<M, W>>();
        foreach (KeyValuePair<M, List<W>> entry in guyPreferences)
        {
            M guy = entry.Key;
            List<W> prefs = entry.Value;
            if (!matching.TryGetValue(guy, out W? partner) || partner == null)
            {
                throw new InvalidOperationException("no partner for " + guy);
            }
            foreach (W gal in prefs.GetRange(0, prefs.IndexOf(partner)))      // women he likes better than his partner
            {
                List<M> herPrefs = galPreferences[gal];
                int herPartnerRank = partnerOfGal.TryGetValue(gal, out M? holder) ? herPrefs.IndexOf(holder) : -1;
                if (herPrefs.IndexOf(guy) < herPartnerRank)
                {
                    pairs.Add(new Pair<M, W>(guy, gal));
                }
            }
        }
        return pairs;
    }

    /// <summary>Independent oracle: try every one-to-one assignment (small N only) and keep those with no blocking pair.</summary>
    public static List<Dictionary<M, W>> AllStableMatchings<M, W>(Dictionary<M, List<W>> guyPreferences,
                                                                  Dictionary<W, List<M>> galPreferences)
        where M : notnull
        where W : notnull
    {
        List<M> guys = new List<M>(guyPreferences.Keys);
        List<W> gals = new List<W>(galPreferences.Keys);
        List<Dictionary<M, W>> result = new List<Dictionary<M, W>>();
        Permute(guys, gals, new List<W>(), new bool[gals.Count], guyPreferences, galPreferences, result);
        return result;
    }

    private static void Permute<M, W>(List<M> guys, List<W> gals, List<W> order, bool[] used,
                                      Dictionary<M, List<W>> guyPreferences, Dictionary<W, List<M>> galPreferences,
                                      List<Dictionary<M, W>> result)
        where M : notnull
        where W : notnull
    {
        if (order.Count == gals.Count)
        {
            Dictionary<M, W> matching = new Dictionary<M, W>();
            for (int i = 0; i < guys.Count; i++)
            {
                matching[guys[i]] = order[i];
            }
            if (BlockingPairs(matching, guyPreferences, galPreferences).Count == 0)
            {
                result.Add(matching);
            }
            return;
        }
        for (int i = 0; i < gals.Count; i++)
        {
            if (!used[i])
            {
                used[i] = true;
                order.Add(gals[i]);
                Permute(guys, gals, order, used, guyPreferences, galPreferences, result);
                order.RemoveAt(order.Count - 1);
                used[i] = false;
            }
        }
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

    /// <summary>Builds a preference map from rows of the form {name, best, ..., worst}.</summary>
    private static Dictionary<string, List<string>> Prefs(params string[][] rows)
    {
        Dictionary<string, List<string>> map = new Dictionary<string, List<string>>();
        foreach (string[] row in rows)
        {
            map[row[0]] = new List<string>(row.Skip(1));
        }
        return map;
    }

    /// <summary>Groups rows into one string[][] (used to build the bad-case table).</summary>
    private static string[][] Rows(params string[][] rows)
    {
        return rows;
    }

    private static Dictionary<B, A> Invert<A, B>(Dictionary<A, B> map)
        where A : notnull
        where B : notnull
    {
        Dictionary<B, A> inverse = new Dictionary<B, A>();
        foreach (KeyValuePair<A, B> entry in map)
        {
            inverse[entry.Value] = entry.Key;
        }
        return inverse;
    }

    // Java Map.equals: same keys mapped to equal values (order-insensitive).
    private static bool MapEquals<K, V>(Dictionary<K, V> left, Dictionary<K, V> right)
        where K : notnull
    {
        if (left.Count != right.Count)
        {
            return false;
        }
        foreach (KeyValuePair<K, V> entry in left)
        {
            if (!right.TryGetValue(entry.Key, out V? other) || !EqualityComparer<V>.Default.Equals(entry.Value, other))
            {
                return false;
            }
        }
        return true;
    }

    // Java Map.toString(): {a=1, b=2}.
    private static string FmtMap<K, V>(Dictionary<K, V> map)
        where K : notnull
    {
        return "{" + string.Join(", ", map.Select(entry => entry.Key + "=" + entry.Value)) + "}";
    }

    private static int FloorMod(int a, int b)
    {
        return ((a % b) + b) % b;
    }

    private static Dictionary<string, List<string>> RandomPreferences(List<string> owners, List<string> others, JavaRandom rng)
    {
        Dictionary<string, List<string>> map = new Dictionary<string, List<string>>();
        foreach (string owner in owners)
        {
            List<string> shuffled = new List<string>(others);
            rng.Shuffle(shuffled);
            map[owner] = shuffled;
        }
        return map;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Dictionary<string, List<string>> guys = Prefs(
                new string[] { "andrew", "caroline", "abigail", "betty" },
                new string[] { "bill", "caroline", "betty", "abigail" },
                new string[] { "chester", "betty", "caroline", "abigail" });
        Dictionary<string, List<string>> gals = Prefs(
                new string[] { "abigail", "andrew", "bill", "chester" },
                new string[] { "betty", "bill", "andrew", "chester" },
                new string[] { "caroline", "bill", "chester", "andrew" });

        Dictionary<string, string> result = StableMarriage.StableMatching(guys, gals);
        Dictionary<string, string> expected = new Dictionary<string, string>();
        expected["andrew"] = "abigail";
        expected["bill"] = "caroline";
        expected["chester"] = "betty";
        Check(1, MapEquals(result, expected),
                "prompt example (Caroline prefers Bill to Andrew, so Andrew falls back to Abigail) | Expected: "
                        + FmtMap(expected) + ", Got: " + FmtMap(result));

        List<Dictionary<string, string>> stable = StableMarriage.AllStableMatchings(guys, gals);
        Check(2, StableMarriage.BlockingPairs(result, guys, gals).Count == 0 && stable.Any(candidate => MapEquals(candidate, result)),
                "no pair prefers each other to their partners, and exhaustive search agrees it is stable ("
                        + stable.Count + " stable matching(s) exist)");

        // A classic instance with two stable matchings: each side's favourites differ.
        Dictionary<string, List<string>> guys2 = Prefs(new string[] { "a", "x", "y" }, new string[] { "b", "y", "x" });
        Dictionary<string, List<string>> gals2 = Prefs(new string[] { "x", "b", "a" }, new string[] { "y", "a", "b" });
        Dictionary<string, string> menFirst = StableMarriage.StableMatching(guys2, gals2);
        Dictionary<string, string> womenFirst = Invert(StableMarriage.StableMatching(gals2, guys2));
        Dictionary<string, string> expectedMen = new Dictionary<string, string> { { "a", "x" }, { "b", "y" } };
        Dictionary<string, string> expectedWomen = new Dictionary<string, string> { { "a", "y" }, { "b", "x" } };
        Check(3, MapEquals(menFirst, expectedMen) && MapEquals(womenFirst, expectedWomen)
                        && StableMarriage.AllStableMatchings(guys2, gals2).Count == 2,
                "with two stable matchings the proposing side gets its favourites (swap the roles to favour the women)"
                        + " | Men propose: " + FmtMap(menFirst) + ", women propose: " + FmtMap(womenFirst));

        Check(4, StableMarriage.StableMatching(new Dictionary<string, List<string>>(),
                new Dictionary<string, List<string>>()).Count == 0, "nobody to pair");
        Check(5, MapEquals(
                StableMarriage.StableMatching(Prefs(new string[] { "a", "x" }), Prefs(new string[] { "x", "a" })),
                new Dictionary<string, string> { { "a", "x" } }), "a single couple");

        string[][][][] badCases = new string[][][][]
        {
            new string[][][] { Rows(new string[] { "a", "x", "y" }, new string[] { "b", "x", "y" }), Rows(new string[] { "x", "a", "b" }) },                                  // unequal sizes
            new string[][][] { Rows(new string[] { "a", "x" }), Rows(new string[] { "x", "a" }, new string[] { "y", "a" }) },
            new string[][][] { Rows(new string[] { "a", "x" }, new string[] { "b", "x", "y" }), Rows(new string[] { "x", "a", "b" }, new string[] { "y", "a", "b" }) },                      // a man ranks only one woman
            new string[][][] { Rows(new string[] { "a", "x", "x" }, new string[] { "b", "y", "x" }), Rows(new string[] { "x", "a", "b" }, new string[] { "y", "a", "b" }) },                 // a repeated name
            new string[][][] { Rows(new string[] { "a", "x", "z" }, new string[] { "b", "y", "x" }), Rows(new string[] { "x", "a", "b" }, new string[] { "y", "a", "b" }) },                 // an unknown woman
            new string[][][] { Rows(new string[] { "a", "x", "y" }, new string[] { "b", "y", "x" }), Rows(new string[] { "x", "a", "a" }, new string[] { "y", "a", "b" }) },
        };
        int accepted = 0;
        foreach (string[][][] badCase in badCases)
        {
            try
            {
                StableMarriage.StableMatching(Prefs(badCase[0]), Prefs(badCase[1]));
                accepted++;
            }
            catch (ArgumentException)
            {
                // rejected, as required
            }
        }
        Check(6, accepted == 0,
                "incomplete, mismatched or inconsistent preference lists raise IllegalArgumentException | Accepted: "
                        + accepted);

        JavaRandom rng = new JavaRandom(140);
        int bad = 0;
        int multiple = 0;
        for (int round = 0; round < 400; round++)
        {
            int n = 1 + rng.NextInt(6);
            List<string> men = new List<string>();
            List<string> women = new List<string>();
            for (int i = 0; i < n; i++)
            {
                men.Add("m" + i);
                women.Add("w" + i);
            }
            Dictionary<string, List<string>> g = RandomPreferences(men, women, rng);
            Dictionary<string, List<string>> w = RandomPreferences(women, men, rng);
            Dictionary<string, string> matching = StableMarriage.StableMatching(g, w);
            List<Dictionary<string, string>> every = StableMarriage.AllStableMatchings(g, w);
            if (every.Count > 1)
            {
                multiple++;
            }
            Dictionary<string, string> womanToMan = Invert(matching);
            bool manOptimal = true;
            bool womanPessimal = true;
            foreach (Dictionary<string, string> other in every)
            {
                Dictionary<string, string> otherWomanToMan = Invert(other);
                foreach (string m in men)
                {
                    manOptimal &= g[m].IndexOf(matching[m]) <= g[m].IndexOf(other[m]);
                }
                foreach (string x in women)
                {
                    womanPessimal &= w[x].IndexOf(womanToMan[x]) >= w[x].IndexOf(otherWomanToMan[x]);
                }
            }
            if (!new HashSet<string>(matching.Keys).SetEquals(men) || !new HashSet<string>(matching.Values).SetEquals(women)
                    || StableMarriage.BlockingPairs(matching, g, w).Count != 0 || !every.Any(candidate => MapEquals(candidate, matching)) || !manOptimal
                    || !womanPessimal)
            {
                bad++;
            }
        }
        Check(7, bad == 0 && multiple > 30,
                "400 seeded random markets (N up to 6): a complete matching, no blocking pair, in the exhaustive list, "
                        + "best possible for every man and worst for every woman (" + multiple
                        + " markets have several stable matchings) | Bad: " + bad);

        int bigN = 300;
        List<string> bigMen = new List<string>();
        List<string> bigWomen = new List<string>();
        for (int i = 0; i < bigN; i++)
        {
            bigMen.Add("m" + i);
            bigWomen.Add("w" + i);
        }
        Dictionary<string, List<string>> bigG = RandomPreferences(bigMen, bigWomen, rng);
        Dictionary<string, List<string>> bigW = RandomPreferences(bigWomen, bigMen, rng);
        Dictionary<string, string> big = StableMarriage.StableMatching(bigG, bigW);
        Check(8, big.Count == bigN && StableMarriage.BlockingPairs(big, bigG, bigW).Count == 0,
                "300 men and 300 women: a stable matching of everyone in O(N^2)");

        Dictionary<string, List<string>> worstG = new Dictionary<string, List<string>>();
        Dictionary<string, List<string>> worstW = new Dictionary<string, List<string>>();
        for (int i = 0; i < bigN; i++)
        {
            List<string> guyList = new List<string>();
            List<string> galList = new List<string>();
            for (int j = 0; j < bigN; j++)
            {
                guyList.Add("w" + ((i + j) % bigN));
                galList.Add("m" + FloorMod(i - j, bigN));
            }
            worstG["m" + i] = guyList;
            worstW["w" + i] = galList;
        }
        Dictionary<string, string> cyclic = StableMarriage.StableMatching(worstG, worstW);
        Check(9, cyclic.Count == bigN && StableMarriage.BlockingPairs(cyclic, worstG, worstW).Count == 0,
                "cyclic preferences (many proposals needed) are still resolved and stable");

        return failures > 0 ? 1 : 0;
    }
}
