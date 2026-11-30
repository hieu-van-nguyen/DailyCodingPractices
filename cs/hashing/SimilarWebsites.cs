/*
 * This problem was asked by Quora.
 *
 * You are given a list of (website, user) pairs that represent users visiting
 * websites. Come up with a program that identifies the top k pairs of
 * websites with the greatest similarity.
 *
 * For example, suppose k = 1, and the list of tuples is:
 *
 * [('a', 1), ('a', 3), ('a', 5),
 *  ('b', 2), ('b', 6),
 *  ('c', 1), ('c', 2), ('c', 3), ('c', 4), ('c', 5)
 *  ('d', 4), ('d', 5), ('d', 6), ('d', 7),
 *  ('e', 1), ('e', 3), ('e': 5), ('e', 6)]
 * Then a reasonable similarity metric would most likely conclude that a and e
 * are the most similar, so your program should return [('a', 'e')]
 *
 * (In C# a (website, user) tuple is a Visit and a returned pair of websites is a Pair.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_hashing_SimilarWebsites;

/// <summary>One (website, user) row.</summary>
public sealed record Visit<S, U>(S Site, U User);

/// <summary>A pair of websites, always (smaller name, larger name).</summary>
public sealed record Pair<S>(S First, S Second) : IComparable<Pair<S>> where S : IComparable<S>
{
    public int CompareTo(Pair<S>? other)
    {
        if (other is null)
        {
            return 1;
        }
        int byFirst = SimilarWebsites.CompareValues(First, other.First);
        return byFirst != 0 ? byFirst : SimilarWebsites.CompareValues(Second, other.Second);
    }

    public override string ToString()
    {
        return "('" + First + "', '" + Second + "')";
    }
}

/// <summary>Exact non-negative-denominator fraction in lowest terms (plays the role of Python's Fraction).</summary>
public sealed class Fraction : IComparable<Fraction>
{
    public static readonly Fraction Zero = new Fraction(0, 1);

    private readonly BigInteger num;
    private readonly BigInteger den;

    private Fraction(long numerator, long denominator)
    {
        BigInteger n = new BigInteger(numerator);
        BigInteger d = new BigInteger(denominator);
        BigInteger g = BigInteger.GreatestCommonDivisor(n, d);
        if (g.Sign != 0)
        {
            n = BigInteger.Divide(n, g);
            d = BigInteger.Divide(d, g);
        }
        num = n;
        den = d;
    }

    public static Fraction Of(long numerator, long denominator)
    {
        if (denominator <= 0)
        {
            throw new ArithmeticException("denominator must be positive");
        }
        return new Fraction(numerator, denominator);
    }

    public int CompareTo(Fraction? other)
    {
        if (other is null)
        {
            return 1;
        }
        return (num * other.den).CompareTo(other.num * den);
    }

    public override bool Equals(object? o)
    {
        return o is Fraction f && num == f.num && den == f.den;
    }

    public override int GetHashCode()
    {
        return HashCode.Combine(num, den);
    }

    public override string ToString()
    {
        return den.IsOne ? num.ToString(CultureInfo.InvariantCulture) : num.ToString(CultureInfo.InvariantCulture) + "/" + den.ToString(CultureInfo.InvariantCulture);
    }
}

public static class SimilarWebsites
{
    /// <summary>Ordinal comparison for strings (Java's compareTo), the type's own CompareTo otherwise.</summary>
    public static int CompareValues<T>(T a, T b) where T : IComparable<T>
    {
        if (a is string textA && b is string textB)
        {
            return string.CompareOrdinal(textA, textB);
        }
        return a.CompareTo(b);
    }

    /// <summary>Jaccard similarity of two user sets: |intersection| / |union| (0 for two empty sets), as an exact Fraction.</summary>
    public static Fraction Similarity<U>(HashSet<U> usersA, HashSet<U> usersB)
    {
        HashSet<U> union = new HashSet<U>(usersA);
        union.UnionWith(usersB);
        if (union.Count == 0)
        {
            return Fraction.Zero;
        }
        int intersection = 0;
        foreach (U user in usersA)
        {
            if (usersB.Contains(user))
            {
                intersection++;
            }
        }
        return Fraction.Of(intersection, union.Count);
    }

    /// <summary>
    /// The chosen metric is Jaccard similarity of the websites' sets of users: shared users divided by all users
    /// of either site. It rewards overlap but not sheer size (a huge site that merely contains a small one's
    /// users is not "the same"), and it gives a and e 3/4 in the prompt's example, the top pair, as the prompt
    /// expects. Ratios are exact fractions, so ties are exact, never decided by rounding.
    ///
    /// To avoid comparing every pair of sites, build user to sites and, for each user, count one shared
    /// visit for every pair of sites that user visited. That yields |intersection| for every pair that overlaps
    /// at all, and |union| = |A| + |B| - |intersection|. Pairs with no shared user have similarity 0 and are
    /// only used, in alphabetical order, if fewer than k overlapping pairs exist.
    ///
    /// Ranking: highest similarity first; ties go to the alphabetically smaller pair. Each pair is returned as
    /// (smaller name, larger name). Repeated (website, user) rows count once. k at most 0 returns an empty list, and
    /// k larger than the number of pairs returns all of them. Site names must be comparable.
    ///
    /// (The prompt's sample list has typos: a missing comma after ('c', 5) and ('e': 5) written with a colon.
    /// They are read as ('c', 5), ('e', 5).)
    ///
    /// Time Complexity: O(sum over users of (sites per user)^2 + P log P) for P overlapping pairs
    /// Space Complexity: O(P + visits)
    /// </summary>
    public static List<Pair<S>> TopSimilarWebsites<S, U>(List<Visit<S, U>> visits, int k)
        where S : notnull, IComparable<S>
        where U : notnull
    {
        if (k <= 0)
        {
            return new List<Pair<S>>();
        }

        SortedDictionary<S, HashSet<U>> usersOf = new SortedDictionary<S, HashSet<U>>(Comparer<S>.Create((p, q) => CompareValues(p, q)));
        Dictionary<U, HashSet<S>> sitesOf = new Dictionary<U, HashSet<S>>();
        foreach (Visit<S, U> visit in visits)
        {
            if (!usersOf.TryGetValue(visit.Site, out HashSet<U>? usersSet))
            {
                usersSet = new HashSet<U>();
                usersOf[visit.Site] = usersSet;
            }
            usersSet.Add(visit.User);
            if (!sitesOf.TryGetValue(visit.User, out HashSet<S>? sitesSet))
            {
                sitesSet = new HashSet<S>();
                sitesOf[visit.User] = sitesSet;
            }
            sitesSet.Add(visit.Site);
        }

        Dictionary<Pair<S>, int> shared = new Dictionary<Pair<S>, int>();
        foreach (HashSet<S> siteSet in sitesOf.Values)
        {
            List<S> sites = new List<S>(siteSet);
            sites.Sort((p, q) => CompareValues(p, q));
            for (int i = 0; i < sites.Count; i++)
            {
                for (int j = i + 1; j < sites.Count; j++)
                {
                    Pair<S> key = new Pair<S>(sites[i], sites[j]);
                    shared[key] = shared.GetValueOrDefault(key) + 1;
                }
            }
        }

        List<(Fraction score, Pair<S> pair)> scored = new List<(Fraction score, Pair<S> pair)>();
        foreach (KeyValuePair<Pair<S>, int> entry in shared)
        {
            Pair<S> scoredPair = entry.Key;
            int count = entry.Value;
            int union = usersOf[scoredPair.First].Count + usersOf[scoredPair.Second].Count - count;
            scored.Add((Fraction.Of(count, union), scoredPair));
        }
        scored.Sort((x, y) =>
        {
            int byScore = y.score.CompareTo(x.score);
            return byScore != 0 ? byScore : x.pair.CompareTo(y.pair);
        });
        List<Pair<S>> result = new List<Pair<S>>();
        for (int i = 0; i < scored.Count && i < k; i++)
        {
            result.Add(scored[i].pair);
        }

        if (result.Count < k)                                      // fill with zero-overlap pairs, alphabetically
        {
            List<S> names = new List<S>(usersOf.Keys);             // a sorted dictionary's keys are already sorted
            for (int i = 0; i < names.Count; i++)
            {
                for (int j = i + 1; j < names.Count; j++)
                {
                    Pair<S> fillPair = new Pair<S>(names[i], names[j]);
                    if (!shared.ContainsKey(fillPair))
                    {
                        result.Add(fillPair);
                        if (result.Count == k)
                        {
                            return result;
                        }
                    }
                }
            }
        }
        return result;
    }

    /// <summary>Independent oracle: score every pair of sites with plain set operations and sort.</summary>
    public static List<Pair<S>> TopSimilarWebsitesBruteForce<S, U>(List<Visit<S, U>> visits, int k)
        where S : notnull, IComparable<S>
        where U : notnull
    {
        SortedDictionary<S, HashSet<U>> usersOf = new SortedDictionary<S, HashSet<U>>(Comparer<S>.Create((p, q) => CompareValues(p, q)));
        foreach (Visit<S, U> visit in visits)
        {
            if (!usersOf.TryGetValue(visit.Site, out HashSet<U>? usersSet))
            {
                usersSet = new HashSet<U>();
                usersOf[visit.Site] = usersSet;
            }
            usersSet.Add(visit.User);
        }
        List<S> names = new List<S>(usersOf.Keys);
        List<(Fraction score, Pair<S> pair)> scored = new List<(Fraction score, Pair<S> pair)>();
        for (int i = 0; i < names.Count; i++)
        {
            for (int j = i + 1; j < names.Count; j++)
            {
                scored.Add((Similarity(usersOf[names[i]], usersOf[names[j]]), new Pair<S>(names[i], names[j])));
            }
        }
        scored.Sort((x, y) =>
        {
            int byScore = y.score.CompareTo(x.score);
            return byScore != 0 ? byScore : x.pair.CompareTo(y.pair);
        });
        List<Pair<S>> result = new List<Pair<S>>();
        for (int i = 0; i < scored.Count && i < Math.Max(k, 0); i++)
        {
            result.Add(scored[i].pair);
        }
        return result;
    }
}

/// <summary>Exact java.util.Random 48-bit LCG so seeded tests reproduce Java's streams.</summary>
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
            return (int)((bound * (long)r) >> 31);
        }
        for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
        {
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

    private static Visit<string, int> V(string site, int user)
    {
        return new Visit<string, int>(site, user);
    }

    private static List<Pair<string>> Pairs(params string[] names)
    {
        List<Pair<string>> result = new List<Pair<string>>();
        for (int i = 0; i < names.Length; i += 2)
        {
            result.Add(new Pair<string>(names[i], names[i + 1]));
        }
        return result;
    }

    private static string Fmt<T>(List<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<Visit<string, int>> visits = new List<Visit<string, int>>
        {
            V("a", 1), V("a", 3), V("a", 5),
            V("b", 2), V("b", 6),
            V("c", 1), V("c", 2), V("c", 3), V("c", 4), V("c", 5),
            V("d", 4), V("d", 5), V("d", 6), V("d", 7),
            V("e", 1), V("e", 3), V("e", 5), V("e", 6),
        };

        List<Pair<string>> result = SimilarWebsites.TopSimilarWebsites(visits, 1);
        Check(1, result.SequenceEqual(Pairs("a", "e")), $"prompt example, k = 1 | Expected: [('a', 'e')], Got: {Fmt(result)}");

        result = SimilarWebsites.TopSimilarWebsites(visits, 3);
        Check(2, result.SequenceEqual(Pairs("a", "e", "a", "c", "c", "e")), $"k = 3: a-e (3/4), a-c (3/5), c-e (1/2) | Got: {Fmt(result)}");

        Dictionary<string, HashSet<int>> users = new Dictionary<string, HashSet<int>>();
        foreach (Visit<string, int> visit in visits)
        {
            if (!users.TryGetValue(visit.Site, out HashSet<int>? siteUsers))
            {
                siteUsers = new HashSet<int>();
                users[visit.Site] = siteUsers;
            }
            siteUsers.Add(visit.User);
        }
        List<Fraction> scores = new List<Fraction>
        {
            SimilarWebsites.Similarity(users["a"], users["e"]),
            SimilarWebsites.Similarity(users["a"], users["c"]),
            SimilarWebsites.Similarity(users["c"], users["e"]),
        };
        List<Fraction> expectedScores = new List<Fraction> { Fraction.Of(3, 4), Fraction.Of(3, 5), Fraction.Of(1, 2) };
        Check(3, scores.SequenceEqual(expectedScores),
                $"the Jaccard scores worked out by hand | Got: {Fmt(scores)}");

        result = SimilarWebsites.TopSimilarWebsites(visits, 100);
        Check(4, result.Count == 10 && new HashSet<Pair<string>>(result).Count == 10
                        && result.GetRange(0, 3).SequenceEqual(Pairs("a", "e", "a", "c", "c", "e")),
                $"k above the number of pairs returns all 10, best first | Got: {Fmt(result)}");

        Check(5, SimilarWebsites.TopSimilarWebsites(visits, 0).Count == 0 && SimilarWebsites.TopSimilarWebsites(visits, -2).Count == 0, "k <= 0 gives no pairs");
        Check(6, SimilarWebsites.TopSimilarWebsites(new List<Visit<string, int>>(), 3).Count == 0
                        && SimilarWebsites.TopSimilarWebsites(new List<Visit<string, int>> { V("a", 1) }, 3).Count == 0,
                "fewer than two websites gives no pairs");

        result = SimilarWebsites.TopSimilarWebsites(new List<Visit<string, int>> { V("a", 1), V("b", 1), V("c", 1) }, 3);
        Check(7, result.SequenceEqual(Pairs("a", "b", "a", "c", "b", "c")), $"identical audiences tie: alphabetical order | Got: {Fmt(result)}");

        result = SimilarWebsites.TopSimilarWebsites(new List<Visit<string, int>> { V("x", 1), V("y", 2), V("z", 3) }, 2);
        Check(8, result.SequenceEqual(Pairs("x", "y", "x", "z")), $"no shared users: zero-similarity pairs fill in alphabetically | Got: {Fmt(result)}");

        result = SimilarWebsites.TopSimilarWebsites(new List<Visit<string, int>> { V("a", 1), V("a", 1), V("b", 1), V("b", 1), V("a", 2) }, 1);
        Check(9, result.SequenceEqual(Pairs("a", "b")), "repeated (site, user) rows count once");

        List<Visit<string, int>> bigAudience = new List<Visit<string, int>>();
        for (int u = 0; u < 100; u++)
        {
            bigAudience.Add(V("big", u));
        }
        bigAudience.AddRange(new List<Visit<string, int>> { V("small", 1), V("small", 2), V("twin1", 500), V("twin1", 501), V("twin2", 500), V("twin2", 501) });
        result = SimilarWebsites.TopSimilarWebsites(bigAudience, 1);
        Check(10, result.SequenceEqual(Pairs("twin1", "twin2")),
                $"a small site inside a huge one is less similar than two sites with identical audiences | Got: {Fmt(result)}");

        JavaRandom rng = new JavaRandom(109);
        int bad = 0;
        for (int round = 0; round < 500; round++)
        {
            int siteCount = rng.NextInt(6) + 1;
            int rows = rng.NextInt(21);
            List<Visit<string, int>> data = new List<Visit<string, int>>();
            for (int i = 0; i < rows; i++)
            {
                string site = ((char)('a' + rng.NextInt(siteCount))).ToString();
                int user = rng.NextInt(8) + 1;
                data.Add(V(site, user));
            }
            int k = rng.NextInt(18) - 1;
            if (!SimilarWebsites.TopSimilarWebsites(data, k).SequenceEqual(SimilarWebsites.TopSimilarWebsitesBruteForce(data, k)))
            {
                bad++;
            }
        }
        Check(11, bad == 0, $"500 seeded random visit logs match scoring every pair directly | Bad: {bad}");

        return failures > 0 ? 1 : 0;
    }
}
