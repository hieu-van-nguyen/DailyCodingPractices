/*
 * This problem was asked by Twitter.
 *
 * A teacher must divide a class of students into two teams to play dodgeball.
 * Unfortunately, not all the kids get along, and several refuse to be put on
 * the same team as that of their enemies.
 *
 * Given an adjacency list of students and their enemies, write an algorithm
 * that finds a satisfactory pair of teams, or returns False if none exists.
 *
 * For example, given the following enemy graph you should return the teams
 * {0, 1, 4, 5} and {2, 3}.
 *
 * students = {
 *     0: [3],
 *     1: [2],
 *     2: [1, 4],
 *     3: [0, 4, 5],
 *     4: [2, 3],
 *     5: [3]
 * }
 *
 * On the other hand, given the input below, you should return False.
 *
 * students = {
 *     0: [3],
 *     1: [2],
 *     2: [1, 3, 4],
 *     3: [0, 2, 4, 5],
 *     4: [2, 3],
 *     5: [3]
 * }
 *
 * (In C# the students are a Dictionary from each student to the List of their enemies, and "False" is represented
 * by returning null from SplitIntoTeams.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_DodgeballTeams;

/// <summary>Ordinal comparer: strings compare by UTF-16 code units, everything else by its default comparer.</summary>
public sealed class OrdinalComparer<T> : IComparer<T> where T : notnull
{
    public int Compare(T x, T y)
    {
        if (x is string sx && y is string sy)
        {
            return string.CompareOrdinal(sx, sy);
        }
        return Comparer<T>.Default.Compare(x, y);
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG).</summary>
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
        int u = r;
        r = u % bound;
        while (unchecked(u - r + m) < 0)
        {
            u = Next(31);
            r = u % bound;
        }
        return r;
    }
}

public static class DodgeballTeams
{
    /// <summary>The two teams of a valid split.</summary>
    public sealed class Teams<T>
    {
        public ISet<T> TeamA { get; }
        public ISet<T> TeamB { get; }

        public Teams(ISet<T> teamA, ISet<T> teamB)
        {
            TeamA = teamA;
            TeamB = teamB;
        }

        public override bool Equals(object? obj)
        {
            return obj is Teams<T> other && TeamA.SetEquals(other.TeamA) && TeamB.SetEquals(other.TeamB);
        }

        public override int GetHashCode()
        {
            int a = 0;
            foreach (T item in TeamA)
            {
                a += EqualityComparer<T>.Default.GetHashCode(item!);
            }
            int b = 0;
            foreach (T item in TeamB)
            {
                b += EqualityComparer<T>.Default.GetHashCode(item!);
            }
            return a * 31 + b;
        }

        public override string ToString()
        {
            return "([" + string.Join(", ", TeamA) + "], [" + string.Join(", ", TeamB) + "])";
        }
    }

    private static SortedSet<T> EnemySet<T>(SortedDictionary<T, SortedSet<T>> enemies, T student, IComparer<T> cmp)
        where T : notnull
    {
        if (!enemies.TryGetValue(student, out SortedSet<T>? set))
        {
            set = new SortedSet<T>(cmp);
            enemies[student] = set;
        }
        return set;
    }

    /// <summary>
    /// Two teams with no enemies inside a team exist exactly when the enemy graph is bipartite. Colour it with a
    /// breadth-first search: put the first student of each connected group on team A, every enemy of a team-A
    /// student on team B and vice versa; if some enemy turns out to be on the same team already, there is an odd
    /// cycle and no valid split.
    /// <para>Enmity is treated as mutual even if only one side lists the other (a student who appears only inside
    /// someone's list is included). Groups are started from the smallest student first, and the first student of
    /// each group goes to team A, so the result is deterministic; for the prompt's first graph it is
    /// ({0, 1, 4, 5}, {2, 3}). A student listed as their own enemy can never satisfy the condition: null. A
    /// student with no enemies is placed on team A. An empty class gives two empty teams.</para>
    /// <para>Returns the two teams (sorted sets), or null when no split exists.</para>
    /// <para>Time Complexity: O(V + E)</para>
    /// <para>Space Complexity: O(V + E)</para>
    /// </summary>
    public static Teams<T>? SplitIntoTeams<T>(IDictionary<T, List<T>> students) where T : notnull, IComparable<T>
    {
        OrdinalComparer<T> cmp = new OrdinalComparer<T>();
        SortedDictionary<T, SortedSet<T>> enemies = new SortedDictionary<T, SortedSet<T>>(cmp);
        foreach (KeyValuePair<T, List<T>> entry in students)
        {
            T student = entry.Key;
            SortedSet<T> mine = EnemySet(enemies, student, cmp);
            foreach (T enemy in entry.Value)
            {
                SortedSet<T> theirs = EnemySet(enemies, enemy, cmp);
                mine.Add(enemy);
                theirs.Add(student);
            }
        }

        Dictionary<T, int> team = new Dictionary<T, int>();
        foreach (T start in enemies.Keys)
        {
            if (team.ContainsKey(start))
            {
                continue;
            }
            team[start] = 0;
            Queue<T> queue = new Queue<T>();
            queue.Enqueue(start);
            while (queue.Count > 0)
            {
                T current = queue.Dequeue();
                foreach (T enemy in enemies[current])
                {
                    if (!team.TryGetValue(enemy, out int side))
                    {
                        team[enemy] = 1 - team[current];
                        queue.Enqueue(enemy);
                    }
                    else if (side == team[current])
                    {
                        return null;
                    }
                }
            }
        }
        SortedSet<T> teamA = new SortedSet<T>(cmp);
        SortedSet<T> teamB = new SortedSet<T>(cmp);
        foreach (KeyValuePair<T, int> entry in team)
        {
            if (entry.Value == 0)
            {
                teamA.Add(entry.Key);
            }
            else
            {
                teamB.Add(entry.Key);
            }
        }
        return new Teams<T>(teamA, teamB);
    }

    private static SortedSet<T> Everyone<T>(IDictionary<T, List<T>> students) where T : notnull, IComparable<T>
    {
        SortedSet<T> names = new SortedSet<T>(students.Keys, new OrdinalComparer<T>());
        foreach (List<T> listed in students.Values)
        {
            names.UnionWith(listed);
        }
        return names;
    }

    /// <summary>Independent oracle: try every assignment of students to two teams.</summary>
    public static bool TeamsExistByBruteForce<T>(IDictionary<T, List<T>> students) where T : notnull, IComparable<T>
    {
        List<T> names = new List<T>(Everyone(students));
        Dictionary<T, int> index = new Dictionary<T, int>();
        for (int i = 0; i < names.Count; i++)
        {
            index[names[i]] = i;
        }
        List<int[]> pairs = new List<int[]>();
        foreach (KeyValuePair<T, List<T>> entry in students)
        {
            foreach (T enemy in entry.Value)
            {
                pairs.Add(new int[] { index[entry.Key], index[enemy] });
            }
        }
        for (long mask = 0; mask < (1L << names.Count); mask++)
        {
            bool ok = true;
            foreach (int[] pair in pairs)
            {
                if (((mask >> pair[0]) & 1) == ((mask >> pair[1]) & 1))
                {
                    ok = false;
                    break;
                }
            }
            if (ok)
            {
                return true;
            }
        }
        return false;
    }

    /// <summary>True if the teams partition every student and no enemy pair shares a team.</summary>
    public static bool IsValidSplit<T>(IDictionary<T, List<T>> students, Teams<T> teams) where T : notnull, IComparable<T>
    {
        ISet<T> teamA = teams.TeamA;
        ISet<T> teamB = teams.TeamB;
        SortedSet<T> all = Everyone(students);
        foreach (T s in teamA)
        {
            if (teamB.Contains(s))
            {
                return false;
            }
        }
        SortedSet<T> union = new SortedSet<T>(teamA, new OrdinalComparer<T>());
        union.UnionWith(teamB);
        if (!union.SetEquals(all))
        {
            return false;
        }
        foreach (KeyValuePair<T, List<T>> entry in students)
        {
            foreach (T e in entry.Value)
            {
                T s = entry.Key;
                if ((teamA.Contains(s) && teamA.Contains(e)) || (teamB.Contains(s) && teamB.Contains(e)))
                {
                    return false;
                }
            }
        }
        return true;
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

    private static Dictionary<int, List<int>> Graph(int[][] adjacency)
    {
        Dictionary<int, List<int>> g = new Dictionary<int, List<int>>();
        for (int i = 0; i < adjacency.Length; i++)
        {
            g[i] = new List<int>(adjacency[i]);
        }
        return g;
    }

    private static ISet<T> S<T>(params T[] items)
    {
        return new SortedSet<T>(items);
    }

    private static string Str<T>(DodgeballTeams.Teams<T>? teams)
    {
        return teams == null ? "null" : teams.ToString();
    }

    private static string FmtList(List<int> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static string FmtMap(Dictionary<int, List<int>> map)
    {
        return "{" + string.Join(", ", map.Select(kv => kv.Key.ToString(CultureInfo.InvariantCulture) + "=" + FmtList(kv.Value))) + "}";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Dictionary<int, List<int>> students = Graph(new int[][] { new[] { 3 }, new[] { 2 }, new[] { 1, 4 }, new[] { 0, 4, 5 }, new[] { 2, 3 }, new[] { 3 } });
        DodgeballTeams.Teams<int>? result = DodgeballTeams.SplitIntoTeams(students);
        Check(1, new DodgeballTeams.Teams<int>(S(0, 1, 4, 5), S(2, 3)).Equals(result),
                "prompt example | Expected: ({0, 1, 4, 5}, {2, 3}), Got: " + Str(result));

        Dictionary<int, List<int>> impossible = Graph(new int[][] { new[] { 3 }, new[] { 2 }, new[] { 1, 3, 4 }, new[] { 0, 2, 4, 5 }, new[] { 2, 3 }, new[] { 3 } });
        result = DodgeballTeams.SplitIntoTeams(impossible);
        Check(2, result == null, "prompt example with the 2-3-4 triangle | Expected: False, Got: " + Str(result));

        result = DodgeballTeams.SplitIntoTeams(new Dictionary<int, List<int>>());
        Check(3, new DodgeballTeams.Teams<int>(S<int>(), S<int>()).Equals(result), "empty class | Got: " + Str(result));

        result = DodgeballTeams.SplitIntoTeams(Graph(new int[][] { new int[0], new int[0], new int[0] }));
        Check(4, new DodgeballTeams.Teams<int>(S(0, 1, 2), S<int>()).Equals(result),
                "nobody has enemies: all on team A | Got: " + Str(result));

        Dictionary<int, List<int>> oneWay = new Dictionary<int, List<int>>();
        oneWay[0] = new List<int> { 1 };
        result = DodgeballTeams.SplitIntoTeams(oneWay);
        Check(5, new DodgeballTeams.Teams<int>(S(0), S(1)).Equals(result),
                "an enemy listed one way only still separates them | Got: " + Str(result));

        Dictionary<int, List<int>> self = new Dictionary<int, List<int>>();
        self[0] = new List<int> { 0 };
        result = DodgeballTeams.SplitIntoTeams(self);
        Check(6, result == null, "a student who is their own enemy cannot be placed | Got: " + Str(result));

        result = DodgeballTeams.SplitIntoTeams(Graph(new int[][] { new[] { 1 }, new[] { 2 }, new[] { 3 }, new[] { 0 } }));
        Check(7, new DodgeballTeams.Teams<int>(S(0, 2), S(1, 3)).Equals(result), "an even cycle splits | Got: " + Str(result));

        result = DodgeballTeams.SplitIntoTeams(Graph(new int[][] { new[] { 1 }, new[] { 2 }, new[] { 0 } }));
        Check(8, result == null, "an odd cycle cannot | Got: " + Str(result));

        Dictionary<string, List<string>> named = new Dictionary<string, List<string>>();
        named["ann"] = new List<string> { "bob" };
        named["cy"] = new List<string> { "dee" };
        named["dee"] = new List<string> { "eve" };
        DodgeballTeams.Teams<string>? namedResult = DodgeballTeams.SplitIntoTeams(named);
        Check(9, new DodgeballTeams.Teams<string>(S("ann", "cy", "eve"), S("bob", "dee")).Equals(namedResult),
                "two separate groups, string names | Got: " + Str(namedResult));

        JavaRandom rng = new JavaRandom(112);
        List<Dictionary<int, List<int>>> bad = new List<Dictionary<int, List<int>>>();
        int possible = 0;
        int impossibleCount = 0;
        for (int round = 0; round < 1000; round++)
        {
            int n = rng.NextInt(9);
            Dictionary<int, List<int>> data = new Dictionary<int, List<int>>();
            for (int i = 0; i < n; i++)
            {
                List<int> listed = new List<int>();
                int count = rng.NextInt(3);
                for (int k = 0; k < count; k++)
                {
                    listed.Add(rng.NextInt(n));
                }
                data[i] = listed;
            }
            DodgeballTeams.Teams<int>? split = DodgeballTeams.SplitIntoTeams(data);
            bool exists = DodgeballTeams.TeamsExistByBruteForce(data);
            if (exists)
            {
                possible++;
            }
            else
            {
                impossibleCount++;
            }
            if ((split != null) != exists || (split != null && !DodgeballTeams.IsValidSplit(data, split)))
            {
                bad.Add(data);
            }
        }
        bool ok = bad.Count == 0 && possible > 100 && impossibleCount > 100;
        Check(10, ok, "1000 seeded random classes: a split is found exactly when one exists, and it is valid (" + possible
                + " possible, " + impossibleCount + " not) | Bad: " + (bad.Count == 0 ? "[]" : FmtMap(bad[0])));

        return failures > 0 ? 1 : 0;
    }
}
