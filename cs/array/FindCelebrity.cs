/*
 * This problem was asked by Pinterest.
 *
 * At a party, there is a single person who everyone knows, but who does not
 * know anyone in return (the "celebrity").
 *
 * To help figure out who this is, you have access to an O(1) method called
 * knows(a, b), which returns True if person a knows person b, else False.
 *
 * Given a list of N people and the above operation, find a way to identify
 * the celebrity in O(N) time.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_array_FindCelebrity;

public static class FindCelebrity
{
    /// <summary>
    /// Identifies the celebrity among the people using only the knows operation.
    ///
    /// Each call knows(a, b) rules one of the two out:
    ///   - if a knows b, a cannot be the celebrity (a celebrity knows nobody);
    ///   - if a does not know b, b cannot be the celebrity (everyone knows the celebrity).
    /// So keep a single candidate and compare it with each next person: if the candidate knows them, the
    /// candidate is out and the newcomer takes over; otherwise the newcomer is out. After N - 1 questions only
    /// one person can still be the celebrity. That person is then CHECKED against everybody else (the
    /// elimination only says nobody else can be it, not that this person is), costing at most 2(N - 1) more
    /// questions: 3N in total, O(N).
    ///
    /// Returns the celebrity, or null if there is none (the prompt promises one exists, but with bad data
    /// this is the honest answer).
    ///
    /// C# port note: Java returns a nullable T; here TryFindCelebrity is the core (bool + out value), with
    /// Compute (reference types, returns null) and ComputeValue (value types, returns T?) wrappers.
    ///
    /// Time Complexity: O(N) calls to knows
    /// Space Complexity: O(1)
    /// </summary>
    public static bool TryFindCelebrity<T>(List<T> people, Func<T, T, bool> knows, out T celebrity)
    {
        celebrity = default!;
        if (people.Count == 0)
        {
            return false;
        }
        T candidate = people[0];
        for (int i = 1; i < people.Count; i++)
        {
            T person = people[i];
            if (knows(candidate, person))
            {
                candidate = person;
            }
        }
        foreach (T person in people)
        {
            if (!EqualityComparer<T>.Default.Equals(person, candidate) && (knows(candidate, person) || !knows(person, candidate)))
            {
                return false;
            }
        }
        celebrity = candidate;
        return true;
    }

    public static T? Compute<T>(List<T> people, Func<T, T, bool> knows) where T : class
    {
        if (TryFindCelebrity<T>(people, knows, out T found))
        {
            return found;
        }
        return null;
    }

    public static T? ComputeValue<T>(List<T> people, Func<T, T, bool> knows) where T : struct
    {
        if (TryFindCelebrity<T>(people, knows, out T found))
        {
            return found;
        }
        return null;
    }

    /// <summary>
    /// Independent oracle: test each person against the definition, O(N^2). Returns false if there is none.
    /// </summary>
    public static bool TryFindCelebrityByCheckingEveryone<T>(List<T> people, Func<T, T, bool> knows, out T celebrity)
    {
        foreach (T c in people)
        {
            bool isCelebrity = true;
            foreach (T p in people)
            {
                if (!(EqualityComparer<T>.Default.Equals(p, c) || (knows(p, c) && !knows(c, p))))
                {
                    isCelebrity = false;
                    break;
                }
            }
            if (isCelebrity)
            {
                celebrity = c;
                return true;
            }
        }
        celebrity = default!;
        return false;
    }

    public static T? FindCelebrityByCheckingEveryone<T>(List<T> people, Func<T, T, bool> knows) where T : class
    {
        if (TryFindCelebrityByCheckingEveryone<T>(people, knows, out T found))
        {
            return found;
        }
        return null;
    }

    public static T? FindCelebrityByCheckingEveryoneValue<T>(List<T> people, Func<T, T, bool> knows) where T : struct
    {
        if (TryFindCelebrityByCheckingEveryone<T>(people, knows, out T found))
        {
            return found;
        }
        return null;
    }
}

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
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

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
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

    /// <summary>A party of people 0..n-1 with a set of (a knows b) pairs; counts the calls made to knows.</summary>
    private sealed class Party
    {
        public readonly List<int> People;
        public readonly HashSet<long> Acquaintances;
        public int Calls = 0;

        public Party(List<int> people, HashSet<long> acquaintances)
        {
            People = people;
            Acquaintances = acquaintances;
        }

        public bool Knows(int a, int b)
        {
            Calls++;
            return Acquaintances.Contains(Pair(a, b));
        }
    }

    private static long Pair(int a, int b)
    {
        return ((long)a << 32) | (b & 0xFFFFFFFFL);
    }

    /// <summary>
    /// Everyone knows the celebrity (if any), who knows nobody, plus random other acquaintances (only when
    /// rng is non-null).
    /// </summary>
    private static Party MakeParty(int n, int? celebrity, JavaRandom? rng)
    {
        List<int> people = new List<int>();
        for (int i = 0; i < n; i++)
        {
            people.Add(i);
        }
        HashSet<long> acquaintances = new HashSet<long>();
        foreach (int a in people)
        {
            foreach (int b in people)
            {
                if (a != b && rng != null && rng.NextDouble() < 0.5)
                {
                    acquaintances.Add(Pair(a, b));
                }
            }
        }
        if (celebrity != null)
        {
            int celeb = celebrity.Value;
            HashSet<long> kept = new HashSet<long>();
            foreach (long entry in acquaintances)
            {
                if ((int)(entry >> 32) != celeb)
                {
                    kept.Add(entry);
                }
            }
            acquaintances = kept;
            foreach (int p in people)
            {
                if (p != celeb)
                {
                    acquaintances.Add(Pair(p, celeb));
                }
            }
        }
        return new Party(people, acquaintances);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        JavaRandom rng = new JavaRandom(142);

        Party party = MakeParty(5, 3, rng);
        Check(1, FindCelebrity.ComputeValue<int>(party.People, party.Knows) == 3, "a party of five with celebrity 3");

        Check(2, FindCelebrity.ComputeValue<int>(new List<int>(), (a, b) => true) == null, "nobody at the party");
        Check(3, FindCelebrity.Compute<string>(new List<string> { "solo" }, (a, b) => false) == "solo", "a single person is vacuously the celebrity");

        party = MakeParty(4, null, null);
        Check(4, FindCelebrity.ComputeValue<int>(party.People, party.Knows) == null, "nobody knows anybody: no celebrity");

        // everyone knows 2, but 2 also knows 0
        party = new Party(new List<int> { 0, 1, 2 }, new HashSet<long> { Pair(0, 2), Pair(1, 2), Pair(2, 0) });
        Check(5, FindCelebrity.ComputeValue<int>(party.People, party.Knows) == null,
                "someone everyone knows who also knows somebody is not a celebrity");

        int bad = 0;
        string firstBad = "[]";
        int withCelebrity = 0;
        int without = 0;
        for (int round = 0; round < 1500; round++)
        {
            int n = 1 + rng.NextInt(8);
            int pick = rng.NextInt(n + 1);                            // 0 = no celebrity, otherwise person pick - 1
            int? celebrity = pick == 0 ? (int?)null : pick - 1;
            party = MakeParty(n, celebrity, rng);
            int? result = FindCelebrity.ComputeValue<int>(party.People, party.Knows);
            Party fresh = new Party(party.People, party.Acquaintances);
            int? expected = FindCelebrity.FindCelebrityByCheckingEveryoneValue<int>(fresh.People, fresh.Knows);
            if (expected != null)
            {
                withCelebrity++;
            }
            else
            {
                without++;
            }
            if (result != expected || party.Calls > 3 * n)
            {
                if (bad == 0)
                {
                    firstBad = "(" + n + ", " + (celebrity.HasValue ? celebrity.Value.ToString() : "null") + ")";
                }
                bad++;
            }
        }
        bool ok = bad == 0 && withCelebrity > 200 && without > 100;
        Check(6, ok, "1500 seeded random parties match the O(N^2) definition check, each using at most 3N calls to knows ("
                + withCelebrity + " with a celebrity, " + without + " without) | Bad: " + firstBad);

        int bigN = 100_000;
        List<int> everyone = new List<int>();
        HashSet<long> knownPairs = new HashSet<long>();
        for (int p = 0; p < bigN; p++)
        {
            everyone.Add(p);
            if (p != bigN - 7)
            {
                knownPairs.Add(Pair(p, bigN - 7));
            }
        }
        Party big = new Party(everyone, knownPairs);
        int? bigResult = FindCelebrity.ComputeValue<int>(big.People, big.Knows);
        Check(7, bigResult != null && bigResult == bigN - 7 && big.Calls <= 3 * bigN,
                $"{bigN} people: found with {big.Calls} calls to knows (3N = {3 * bigN})");

        return failures > 0 ? 1 : 0;
    }
}
