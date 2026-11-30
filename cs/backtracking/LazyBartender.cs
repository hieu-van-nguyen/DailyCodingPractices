/*
 * This problem was asked by Amazon.
 *
 * At a popular bar, each customer has a set of favorite drinks, and will
 * happily accept any drink among this set. For example, in the following
 * situation, customer 0 will be satisfied with drinks 0, 1, 3, or 6.
 *
 * preferences = {
 *     0: [0, 1, 3, 6],
 *     1: [1, 4, 7],
 *     2: [2, 4, 7, 5],
 *     3: [3, 2, 5],
 *     4: [5, 8]
 * }
 *
 * A lazy bartender working at this bar is trying to reduce his effort by
 * limiting the drink recipes he must memorize. Given a dictionary input such
 * as the one above, return the fewest number of drinks he must learn in order
 * to satisfy all customers.
 *
 * For the input above, the answer would be 2, as drinks 1 and 5 will satisfy
 * everyone.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_backtracking_LazyBartender;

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

    /// <summary>Collections.shuffle(list, rnd): for i = size down to 2, swap(i - 1, nextInt(i)).</summary>
    public void Shuffle<T>(List<T> list)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = NextInt(i);
            T tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }
}

public static class LazyBartender
{
    /// <summary>
    /// Ordering of drinks (Java: natural Comparable order). Strings compare ordinally (like String.compareTo),
    /// everything else uses IComparable.
    /// </summary>
    private static int CompareDrinks<D>(D x, D y) where D : IComparable<D>
    {
        if ((object?)x is string sx && (object?)y is string sy)
        {
            return string.CompareOrdinal(sx, sy);
        }
        return x.CompareTo(y);
    }

    private static Comparer<D> DrinkComparer<D>() where D : IComparable<D>
    {
        return Comparer<D>.Create(CompareDrinks<D>);
    }

    /// <summary>
    /// Minimum set cover: choose the fewest drinks so every customer likes at least one chosen drink. The problem
    /// is NP-hard in general, so this is an exact branch-and-bound search that is fast on realistic bar sizes.
    ///
    /// - Take the uncovered customer with the FEWEST liked drinks: some drink they like must be chosen, so
    ///   branch over exactly those drinks (a small branching factor). Choosing one covers every customer who
    ///   likes it.
    /// - Prune a branch when it cannot beat the best answer found so far: even if every further drink covered as
    ///   many customers as the best single drink can, the customers still uncovered would need at least
    ///   ceil(uncovered / best single coverage) more drinks.
    /// - The search starts from a greedy cover, which supplies a good bound immediately.
    ///
    /// Returns the chosen drinks as a list sorted by their natural order (one optimal choice; its size is the
    /// answer). With no customers it is the empty list. Throws ArgumentException if some customer
    /// likes no drink at all, since nobody can satisfy them. Customers may be any type with a sensible
    /// ToString (it breaks ties between equally picky customers); drinks must be mutually comparable.
    ///
    /// Time Complexity: exponential in the worst case, O(d^k) for answer size k
    /// Space Complexity: O(customers + drinks)
    /// </summary>
    public static List<D> FewestDrinks<C, D>(IReadOnlyDictionary<C, List<D>> preferences)
        where C : notnull
        where D : notnull, IComparable<D>
    {
        SortedDictionary<D, HashSet<C>> customersOf = new SortedDictionary<D, HashSet<C>>(DrinkComparer<D>());
        foreach (KeyValuePair<C, List<D>> entry in preferences)
        {
            if (entry.Value.Count == 0)
            {
                throw new ArgumentException($"customer {entry.Key} has no favorite drinks");
            }
            foreach (D drink in entry.Value)
            {
                if (!customersOf.TryGetValue(drink, out HashSet<C>? set))
                {
                    set = new HashSet<C>();
                    customersOf[drink] = set;
                }
                set.Add(entry.Key);
            }
        }
        int mostCoverage = 1;
        foreach (HashSet<C> customers in customersOf.Values)
        {
            mostCoverage = Math.Max(mostCoverage, customers.Count);
        }

        Search<C, D> search = new Search<C, D>(preferences, customersOf, mostCoverage);
        search.Best = Greedy(preferences, customersOf);
        search.Run(new HashSet<C>(preferences.Keys), new List<D>());
        List<D> answer = new List<D>(search.Best);
        answer.Sort(DrinkComparer<D>());
        return answer;
    }

    private static List<D> Greedy<C, D>(IReadOnlyDictionary<C, List<D>> preferences,
        SortedDictionary<D, HashSet<C>> customersOf)
        where C : notnull
        where D : notnull, IComparable<D>
    {
        HashSet<C> remaining = new HashSet<C>(preferences.Keys);
        List<D> chosen = new List<D>();
        while (remaining.Count > 0)
        {
            D bestDrink = default!;
            int bestCount = -1;
            foreach (KeyValuePair<D, HashSet<C>> entry in customersOf)   // sorted drinks; first maximum wins
            {
                int count = 0;
                foreach (C customer in entry.Value)
                {
                    if (remaining.Contains(customer))
                    {
                        count++;
                    }
                }
                if (count > bestCount)
                {
                    bestCount = count;
                    bestDrink = entry.Key;
                }
            }
            chosen.Add(bestDrink);
            remaining.ExceptWith(customersOf[bestDrink]);
        }
        return chosen;
    }

    private sealed class Search<C, D>
        where C : notnull
        where D : notnull, IComparable<D>
    {
        private readonly IReadOnlyDictionary<C, List<D>> preferences;
        private readonly SortedDictionary<D, HashSet<C>> customersOf;
        private readonly int mostCoverage;
        public List<D> Best = new List<D>();

        public Search(IReadOnlyDictionary<C, List<D>> preferences, SortedDictionary<D, HashSet<C>> customersOf,
            int mostCoverage)
        {
            this.preferences = preferences;
            this.customersOf = customersOf;
            this.mostCoverage = mostCoverage;
        }

        // Comparator.comparingInt(size of liked drinks).thenComparing(String::valueOf)
        private int ComparePivot(C a, C b)
        {
            int byCount = preferences[a].Count.CompareTo(preferences[b].Count);
            if (byCount != 0)
            {
                return byCount;
            }
            string sa = Convert.ToString(a, CultureInfo.InvariantCulture) ?? "null";
            string sb = Convert.ToString(b, CultureInfo.InvariantCulture) ?? "null";
            return string.CompareOrdinal(sa, sb);
        }

        public void Run(HashSet<C> uncovered, List<D> chosen)
        {
            if (uncovered.Count == 0)
            {
                if (chosen.Count < Best.Count)
                {
                    Best = new List<D>(chosen);
                }
                return;
            }
            int neededMore = (uncovered.Count + mostCoverage - 1) / mostCoverage;
            if (chosen.Count + neededMore >= Best.Count)
            {
                return;
            }
            // Collections.min: first element, replaced only by a strictly smaller one.
            C pivot = default!;
            bool havePivot = false;
            foreach (C candidate in uncovered)
            {
                if (!havePivot || ComparePivot(candidate, pivot) < 0)
                {
                    pivot = candidate;
                    havePivot = true;
                }
            }
            foreach (D drink in new SortedSet<D>(preferences[pivot], DrinkComparer<D>()))
            {
                chosen.Add(drink);
                HashSet<C> stillUncovered = new HashSet<C>(uncovered);
                stillUncovered.ExceptWith(customersOf[drink]);
                Run(stillUncovered, chosen);
                chosen.RemoveAt(chosen.Count - 1);
            }
        }
    }

    /// <summary>Independent oracle: try every group of drinks, smallest size first; returns the size of the first that works.</summary>
    public static int FewestDrinksByCombinations<C, D>(IReadOnlyDictionary<C, List<D>> preferences)
        where C : notnull
        where D : notnull, IComparable<D>
    {
        SortedSet<D> all = new SortedSet<D>(DrinkComparer<D>());
        foreach (List<D> liked in preferences.Values)
        {
            all.UnionWith(liked);
        }
        List<D> drinks = new List<D>(all);
        for (int size = 0; size <= drinks.Count; size++)
        {
            if (AnyGroupWorks(preferences, drinks, size, 0, new HashSet<D>()))
            {
                return size;
            }
        }
        throw new ArgumentException("unsatisfiable");
    }

    private static bool AnyGroupWorks<C, D>(IReadOnlyDictionary<C, List<D>> preferences, List<D> drinks, int size,
        int from, HashSet<D> chosen)
        where C : notnull
        where D : notnull
    {
        if (chosen.Count == size)
        {
            foreach (List<D> liked in preferences.Values)
            {
                bool hit = false;
                foreach (D drink in liked)
                {
                    if (chosen.Contains(drink))
                    {
                        hit = true;
                        break;
                    }
                }
                if (!hit)
                {
                    return false;
                }
            }
            return true;
        }
        for (int i = from; i < drinks.Count; i++)
        {
            chosen.Add(drinks[i]);
            bool works = AnyGroupWorks(preferences, drinks, size, i + 1, chosen);
            chosen.Remove(drinks[i]);
            if (works)
            {
                return true;
            }
        }
        return false;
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

    // Java LinkedHashMap.toString(): {0=[1, 2], 1=[3]}
    private static string FmtMap(Dictionary<int, List<int>> map)
    {
        return "{" + string.Join(", ", map.Select(kv => kv.Key + "=" + Fmt(kv.Value))) + "}";
    }

    private static bool SatisfiesAll<C, D>(IReadOnlyDictionary<C, List<D>> preferences, List<D> chosen)
        where C : notnull
    {
        foreach (List<D> liked in preferences.Values)
        {
            bool hit = false;
            foreach (D drink in liked)
            {
                if (chosen.Contains(drink))
                {
                    hit = true;
                    break;
                }
            }
            if (!hit)
            {
                return false;
            }
        }
        return true;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Dictionary<int, List<int>> preferences = new Dictionary<int, List<int>>();
        preferences[0] = new List<int> { 0, 1, 3, 6 };
        preferences[1] = new List<int> { 1, 4, 7 };
        preferences[2] = new List<int> { 2, 4, 7, 5 };
        preferences[3] = new List<int> { 3, 2, 5 };
        preferences[4] = new List<int> { 5, 8 };
        List<int> result = LazyBartender.FewestDrinks<int, int>(preferences);
        Check(1, result.Count == 2, "prompt example: two drinks suffice | Expected: 2 drinks, Got: " + Fmt(result));

        Check(2, SatisfiesAll<int, int>(preferences, result) && result.SequenceEqual(new List<int> { 1, 5 }),
            "the chosen drinks satisfy everyone (the prompt's pair 1 and 5) | Got: " + Fmt(result));

        Check(3, LazyBartender.FewestDrinks<int, int>(new Dictionary<int, List<int>>()).Count == 0,
            "no customers, no drinks to learn");
        Check(4, LazyBartender.FewestDrinks<int, int>(new Dictionary<int, List<int>>
            {
                [0] = new List<int> { 4 },
                [1] = new List<int> { 4 },
                [2] = new List<int> { 4, 9 }
            }).Count == 1,
            "one drink everyone likes");
        Check(5, LazyBartender.FewestDrinks<int, int>(new Dictionary<int, List<int>>
            {
                [0] = new List<int> { 1 },
                [1] = new List<int> { 2 },
                [2] = new List<int> { 3 }
            }).Count == 3,
            "nobody shares a favorite");

        // Drinks A = {1,2,3,4}, B = {1,3,5}, C = {2,4,6} (customers 1-6). Greedy-by-coverage takes A first and then
        // needs both B and C (3 drinks); the optimum is B + C (2 drinks).
        Dictionary<int, List<string>> tricky = new Dictionary<int, List<string>>
        {
            [1] = new List<string> { "A", "B" },
            [2] = new List<string> { "A", "C" },
            [3] = new List<string> { "A", "B" },
            [4] = new List<string> { "A", "C" },
            [5] = new List<string> { "B" },
            [6] = new List<string> { "C" }
        };
        List<string> trickyResult = LazyBartender.FewestDrinks<int, string>(tricky);
        Check(6, trickyResult.SequenceEqual(new List<string> { "B", "C" })
                && LazyBartender.FewestDrinksByCombinations<int, string>(tricky) == 2,
            "a case where the greedy choice (A first) is not optimal | Got: " + Fmt(trickyResult));

        bool raised = false;
        try
        {
            Dictionary<int, List<int>> hopeless = new Dictionary<int, List<int>>();
            hopeless[0] = new List<int> { 1 };
            hopeless[1] = new List<int>();
            LazyBartender.FewestDrinks<int, int>(hopeless);
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(7, raised, "a customer with no favorite drinks raises IllegalArgumentException");

        List<string> named = LazyBartender.FewestDrinks<string, string>(new Dictionary<string, List<string>>
        {
            ["ann"] = new List<string> { "tea", "milk" },
            ["bob"] = new List<string> { "milk" },
            ["cy"] = new List<string> { "tea" }
        });
        Check(8, named.SequenceEqual(new List<string> { "milk", "tea" }), "string names | Got: " + Fmt(named));

        JavaRandom rng = new JavaRandom(115);
        List<string> bad = new List<string>();
        SortedSet<int> sizes = new SortedSet<int>();
        for (int round = 0; round < 600; round++)
        {
            int drinks = 1 + rng.NextInt(8);
            int customers = rng.NextInt(9);
            Dictionary<int, List<int>> data = new Dictionary<int, List<int>>();
            for (int c = 0; c < customers; c++)
            {
                List<int> pool = new List<int>();
                for (int d = 0; d < drinks; d++)
                {
                    pool.Add(d);
                }
                rng.Shuffle(pool);
                int count = 1 + rng.NextInt(Math.Min(drinks, 4));
                data[c] = new List<int>(pool.GetRange(0, count));
            }
            List<int> chosen = LazyBartender.FewestDrinks<int, int>(data);
            sizes.Add(chosen.Count);
            if (chosen.Count != LazyBartender.FewestDrinksByCombinations<int, int>(data)
                || !SatisfiesAll<int, int>(data, chosen))
            {
                bad.Add(FmtMap(data));
            }
        }
        bool ok = bad.Count == 0 && sizes.Count >= 3;
        Check(9, ok, "600 seeded random bars: the answer is optimal (equals trying every group) and satisfies "
            + "everyone; answer sizes seen: " + Fmt(sizes) + " | Bad: " + Fmt(bad.GetRange(0, Math.Min(1, bad.Count))));

        Dictionary<int, List<int>> bar = new Dictionary<int, List<int>>();
        for (int c = 0; c < 60; c++)
        {
            bar[c] = new List<int> { c % 12, (c * 5 + 3) % 12, (c * 7 + 1) % 12 };
        }
        result = LazyBartender.FewestDrinks<int, int>(bar);
        Check(10, result.Count == LazyBartender.FewestDrinksByCombinations<int, int>(bar)
                && SatisfiesAll<int, int>(bar, result),
            "a 60-customer, 12-drink bar is still solved exactly | Got: " + Fmt(result));

        return failures > 0 ? 1 : 0;
    }
}
