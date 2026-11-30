/*
 * This problem was asked by Twitter.
 *
 * A classroom consists of N students, whose friendships can be represented in
 * an adjacency list. For example, the following descibes a situation where 0
 * is friends with 1 and 2, 3 is friends with 6, and so on.
 *
 * {0: [1, 2],
 *  1: [0, 5],
 *  2: [0],
 *  3: [6],
 *  4: [],
 *  5: [1],
 *  6: [3]}
 *
 * Each student can be placed in a friend group, which can be defined as the
 * transitive closure of that student's friendship relations. In other words,
 * this is the smallest set such that no student in the group has any friends
 * outside this group. For the example above, the friend groups would be {0,
 * 1, 2, 5}, {3, 6}, {4}.
 *
 * Given a friendship list such as the one above, determine the number of
 * friend groups in the class.
 *
 * (In C# the adjacency list is a Dictionary from student to a List of friends.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_FriendGroups;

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

public static class FriendGroups
{
    private static HashSet<T> NeighbourSet<T>(SortedDictionary<T, HashSet<T>> neighbours, T student) where T : notnull
    {
        if (!neighbours.TryGetValue(student, out HashSet<T>? set))
        {
            set = new HashSet<T>();
            neighbours[student] = set;
        }
        return set;
    }

    /// <summary>
    /// The groups are the connected components of the friendship graph, found with an iterative depth-first search
    /// from each student not yet placed. Friendship is treated as mutual even if only one side lists it (a student who
    /// appears only inside someone else's list is still a student and is included).
    /// <para>Returns a list of sets, ordered by their smallest member.</para>
    /// <para>Time Complexity: O(V + E)</para>
    /// <para>Space Complexity: O(V + E)</para>
    /// </summary>
    public static List<ISet<T>> Compute<T>(IDictionary<T, List<T>> friendships) where T : notnull, IComparable<T>
    {
        OrdinalComparer<T> cmp = new OrdinalComparer<T>();
        SortedDictionary<T, HashSet<T>> neighbours = new SortedDictionary<T, HashSet<T>>(cmp);
        foreach (KeyValuePair<T, List<T>> entry in friendships)
        {
            T student = entry.Key;
            HashSet<T> mine = NeighbourSet(neighbours, student);
            foreach (T friend in entry.Value)
            {
                HashSet<T> theirs = NeighbourSet(neighbours, friend);
                mine.Add(friend);
                theirs.Add(student);
            }
        }

        List<ISet<T>> groups = new List<ISet<T>>();
        HashSet<T> placed = new HashSet<T>();
        foreach (T start in neighbours.Keys)            // SortedDictionary: sorted order
        {
            if (placed.Contains(start))
            {
                continue;
            }
            SortedSet<T> group = new SortedSet<T>(cmp);
            group.Add(start);
            Stack<T> stack = new Stack<T>();
            stack.Push(start);
            placed.Add(start);
            while (stack.Count > 0)
            {
                foreach (T friend in neighbours[stack.Pop()])
                {
                    if (placed.Add(friend))
                    {
                        group.Add(friend);
                        stack.Push(friend);
                    }
                }
            }
            groups.Add(group);
        }
        return groups;
    }

    /// <summary>The number the prompt asks for.</summary>
    public static int CountFriendGroups<T>(IDictionary<T, List<T>> friendships) where T : notnull, IComparable<T>
    {
        return Compute(friendships).Count;
    }

    /// <summary>Independent oracle: Warshall's transitive closure on a boolean matrix; a group is a set of mutually reachable students.</summary>
    public static List<ISet<T>> FriendGroupsByClosure<T>(IDictionary<T, List<T>> friendships) where T : notnull, IComparable<T>
    {
        OrdinalComparer<T> cmp = new OrdinalComparer<T>();
        SortedSet<T> studentSet = new SortedSet<T>(friendships.Keys, cmp);
        foreach (List<T> friends in friendships.Values)
        {
            studentSet.UnionWith(friends);
        }
        List<T> students = new List<T>(studentSet);
        Dictionary<T, int> index = new Dictionary<T, int>();
        for (int i = 0; i < students.Count; i++)
        {
            index[students[i]] = i;
        }
        int n = students.Count;
        bool[][] reach = new bool[n][];
        for (int i = 0; i < n; i++)
        {
            reach[i] = new bool[n];
            reach[i][i] = true;
        }
        foreach (KeyValuePair<T, List<T>> entry in friendships)
        {
            foreach (T f in entry.Value)
            {
                int s = index[entry.Key];
                int t = index[f];
                reach[s][t] = true;
                reach[t][s] = true;
            }
        }
        for (int k = 0; k < n; k++)
        {
            for (int i = 0; i < n; i++)
            {
                if (reach[i][k])
                {
                    for (int j = 0; j < n; j++)
                    {
                        if (reach[k][j])
                        {
                            reach[i][j] = true;
                        }
                    }
                }
            }
        }
        // Equal groups share their smallest member, so the smallest member identifies a distinct group.
        HashSet<T> seenSmallest = new HashSet<T>();
        List<SortedSet<T>> distinct = new List<SortedSet<T>>();
        for (int i = 0; i < n; i++)
        {
            SortedSet<T> group = new SortedSet<T>(cmp);
            for (int j = 0; j < n; j++)
            {
                if (reach[i][j])
                {
                    group.Add(students[j]);
                }
            }
            if (seenSmallest.Add(group.Min!))
            {
                distinct.Add(group);
            }
        }
        distinct.Sort((x, y) => cmp.Compare(x.Min!, y.Min!));
        List<ISet<T>> groups = new List<ISet<T>>();
        foreach (SortedSet<T> g in distinct)
        {
            groups.Add(g);
        }
        return groups;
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

    private static ISet<T> S<T>(params T[] items)
    {
        return new SortedSet<T>(items);
    }

    private static bool SetListEq<T>(List<ISet<T>> actual, List<ISet<T>> expectedSets)
    {
        if (actual.Count != expectedSets.Count)
        {
            return false;
        }
        for (int i = 0; i < actual.Count; i++)
        {
            if (!actual[i].SetEquals(expectedSets[i]))
            {
                return false;
            }
        }
        return true;
    }

    private static string FmtSets<T>(List<ISet<T>> sets)
    {
        return "[" + string.Join(", ", sets.Select(one => "[" + string.Join(", ", one) + "]")) + "]";
    }

    private static string FmtMap(Dictionary<int, List<int>>? map)
    {
        if (map == null)
        {
            return "null";
        }
        return "{" + string.Join(", ", map.Select(kv => kv.Key.ToString(CultureInfo.InvariantCulture) + "=[" + string.Join(", ", kv.Value) + "]")) + "}";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Dictionary<int, List<int>> classroom = new Dictionary<int, List<int>>();
        classroom[0] = new List<int> { 1, 2 };
        classroom[1] = new List<int> { 0, 5 };
        classroom[2] = new List<int> { 0 };
        classroom[3] = new List<int> { 6 };
        classroom[4] = new List<int>();
        classroom[5] = new List<int> { 1 };
        classroom[6] = new List<int> { 3 };
        List<ISet<int>> result = FriendGroups.Compute(classroom);
        Check(1, SetListEq(result, new List<ISet<int>> { S(0, 1, 2, 5), S(3, 6), S(4) }),
                "prompt example | Expected: [{0, 1, 2, 5}, {3, 6}, {4}], Got: " + FmtSets(result));
        Check(2, FriendGroups.CountFriendGroups(classroom) == 3, "the prompt example has 3 groups");

        Dictionary<int, List<int>> empty = new Dictionary<int, List<int>>();
        Check(3, FriendGroups.Compute(empty).Count == 0 && FriendGroups.CountFriendGroups(empty) == 0, "empty class");

        Dictionary<int, List<int>> alone = new Dictionary<int, List<int>>();
        alone[0] = new List<int>();
        alone[1] = new List<int>();
        alone[2] = new List<int>();
        Check(4, FriendGroups.CountFriendGroups(alone) == 3, "nobody has friends: every student is alone");

        Dictionary<int, List<int>> smallChain = new Dictionary<int, List<int>>();
        smallChain[0] = new List<int> { 1 };
        smallChain[1] = new List<int> { 2 };
        smallChain[2] = new List<int> { 3 };
        smallChain[3] = new List<int> { 4 };
        smallChain[4] = new List<int>();
        Check(5, FriendGroups.CountFriendGroups(smallChain) == 1, "a chain, each friendship listed one way only");

        Dictionary<int, List<int>> onlyFriend = new Dictionary<int, List<int>>();
        onlyFriend[0] = new List<int> { 9 };
        result = FriendGroups.Compute(onlyFriend);
        Check(6, SetListEq(result, new List<ISet<int>> { S(0, 9) }),
                "a student who appears only as someone's friend is included | Got: " + FmtSets(result));

        Dictionary<string, List<string>> names = new Dictionary<string, List<string>>();
        names["a"] = new List<string> { "b" };
        names["b"] = new List<string> { "a" };
        names["c"] = new List<string> { "c" };
        List<ISet<string>> named = FriendGroups.Compute(names);
        Check(7, SetListEq(named, new List<ISet<string>> { S("a", "b"), S("c") }),
                "string names, and a student listed as their own friend | Got: " + FmtSets(named));

        JavaRandom rng = new JavaRandom(102);
        Dictionary<int, List<int>>? firstBad = null;
        int bad = 0;
        for (int round = 0; round < 500; round++)
        {
            int n = rng.NextInt(10);
            Dictionary<int, List<int>> friendships = new Dictionary<int, List<int>>();
            for (int i = 0; i < n; i++)
            {
                List<int> friends = new List<int>();
                int count = rng.NextInt(3);
                for (int k = 0; k < count; k++)
                {
                    friends.Add(rng.NextInt(n));
                }
                friendships[i] = friends;
            }
            if (!SetListEq(FriendGroups.Compute(friendships), FriendGroups.FriendGroupsByClosure(friendships)))
            {
                bad++;
                if (firstBad == null)
                {
                    firstBad = friendships;
                }
            }
        }
        Check(8, bad == 0, "500 seeded random classes match the transitive-closure oracle | Bad: " + FmtMap(firstBad));

        Dictionary<int, List<int>> chain = new Dictionary<int, List<int>>();
        for (int i = 0; i < 50000; i++)
        {
            chain[i] = new List<int> { i + 1 };
        }
        Check(9, FriendGroups.CountFriendGroups(chain) == 1, "a 50000-student chain (no recursion)");

        return failures > 0 ? 1 : 0;
    }
}
