/*
 * This problem was asked by Airbnb.
 *
 * We're given a hashmap associating each courseId key with a list of
 * courseIds values, which represents that the prerequisites of courseId
 * are courseIds. Return a sorted ordering of courses such that we can
 * finish all courses.
 *
 * Return null if there is no such ordering.
 *
 * For example, given {'CSC300': ['CSC100', 'CSC200'], 'CSC200': ['CSC100'],
 * 'CSC100': []}, should return ['CSC100', 'CSC200', 'CSC300'].
 *
 * (The prompt's own expected output has a typo -- 'CSCS300' -- corrected
 * to 'CSC300' here to match the actual course id used in the input.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_CourseScheduleOrder;

/// <summary>Thrown for a missing prerequisite / unknown name (Java NoSuchElementException).</summary>
public sealed class NoSuchElementException : Exception
{
    public NoSuchElementException(string message) : base(message)
    {
    }
}

public static class CourseScheduleOrder
{
    /// <summary>
    /// Kahn's algorithm: in-degree here means "number of prerequisites not yet scheduled." Courses with no
    /// remaining prerequisites can be taken first; taking a course lets every course that depended on it move
    /// one step closer to having zero remaining prerequisites. Repeatedly peel off zero-in-degree courses until
    /// none remain. If every course gets scheduled, that order is valid; if some are left over, a cycle exists
    /// and no valid order is possible (null is returned).
    ///
    /// A prerequisite that is not itself a key of the map throws NoSuchElementException (the Python
    /// version raises KeyError). Courses are processed in the map's iteration order, so pass a
    /// Dictionary filled in the wanted order (no removals) for a deterministic result.
    ///
    /// Time Complexity: O(V + E)
    /// Space Complexity: O(V + E)
    /// </summary>
    public static List<TCourse>? FindOrder<TCourse>(Dictionary<TCourse, List<TCourse>> prerequisites)
        where TCourse : notnull
    {
        Dictionary<TCourse, int> inDegree = new Dictionary<TCourse, int>();
        Dictionary<TCourse, List<TCourse>> dependents = new Dictionary<TCourse, List<TCourse>>();
        foreach (KeyValuePair<TCourse, List<TCourse>> entry in prerequisites)
        {
            inDegree[entry.Key] = entry.Value.Count;
            dependents[entry.Key] = new List<TCourse>();
        }
        foreach (KeyValuePair<TCourse, List<TCourse>> entry in prerequisites)
        {
            foreach (TCourse prereq in entry.Value)
            {
                if (!dependents.TryGetValue(prereq, out List<TCourse>? list))
                {
                    throw new NoSuchElementException("unknown prerequisite: " + prereq);
                }
                list.Add(entry.Key);
            }
        }

        Queue<TCourse> queue = new Queue<TCourse>();
        foreach (KeyValuePair<TCourse, List<TCourse>> entry in prerequisites)
        {
            if (inDegree[entry.Key] == 0)
            {
                queue.Enqueue(entry.Key);
            }
        }
        List<TCourse> order = new List<TCourse>();

        while (queue.Count > 0)
        {
            TCourse course = queue.Dequeue();
            order.Add(course);
            foreach (TCourse dependent in dependents[course])
            {
                inDegree[dependent] = inDegree[dependent] - 1;
                int remaining = inDegree[dependent];
                if (remaining == 0)
                {
                    queue.Enqueue(dependent);
                }
            }
        }

        if (order.Count != prerequisites.Count)
        {
            return null;
        }
        return order;
    }

    /// <summary>A valid order just needs every prerequisite to appear before its course.</summary>
    public static bool IsValidOrder<TCourse>(List<TCourse>? order, Dictionary<TCourse, List<TCourse>> prerequisites)
        where TCourse : notnull
    {
        if (order == null)
        {
            return false;
        }
        Dictionary<TCourse, int> position = new Dictionary<TCourse, int>();
        for (int i = 0; i < order.Count; i++)
        {
            position[order[i]] = i;
        }
        foreach (KeyValuePair<TCourse, List<TCourse>> entry in prerequisites)
        {
            foreach (TCourse prereq in entry.Value)
            {
                if (position[prereq] >= position[entry.Key])
                {
                    return false;
                }
            }
        }
        return true;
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

    private static string Fmt<T>(IEnumerable<T>? items)
    {
        if (items == null)
        {
            return "null";
        }
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Dictionary<string, List<string>> prereqs1 = new Dictionary<string, List<string>>();
        prereqs1["CSC300"] = new List<string> { "CSC100", "CSC200" };
        prereqs1["CSC200"] = new List<string> { "CSC100" };
        prereqs1["CSC100"] = new List<string>();
        List<string>? result1 = CourseScheduleOrder.FindOrder(prereqs1);
        Check(1, CourseScheduleOrder.IsValidOrder(result1, prereqs1) && result1!.Count == 3, "Prompt example | Got: " + Fmt(result1));

        Dictionary<string, List<string>> prereqs2 = new Dictionary<string, List<string>>();
        prereqs2["A"] = new List<string> { "B" };
        prereqs2["B"] = new List<string> { "C" };
        prereqs2["C"] = new List<string> { "A" };
        List<string>? result2 = CourseScheduleOrder.FindOrder(prereqs2);
        Check(2, result2 == null, "Cycle detected | Expected: None, Got: " + Fmt(result2));

        Dictionary<string, List<string>> prereqs3 = new Dictionary<string, List<string>>();
        prereqs3["X"] = new List<string>();
        prereqs3["Y"] = new List<string>();
        prereqs3["Z"] = new List<string>();
        List<string>? result3 = CourseScheduleOrder.FindOrder(prereqs3);
        List<string>? sorted3 = result3 == null ? null : new List<string>(result3);
        if (sorted3 != null)
        {
            sorted3.Sort(StringComparer.Ordinal);
        }
        Check(3, CourseScheduleOrder.IsValidOrder(result3, prereqs3) && sorted3 != null && new List<string> { "X", "Y", "Z" }.SequenceEqual(sorted3),
                "No prerequisites | Got: " + Fmt(result3));

        Dictionary<string, List<string>> prereqs4 = new Dictionary<string, List<string>>();
        prereqs4["A"] = new List<string>();
        List<string>? result4 = CourseScheduleOrder.FindOrder(prereqs4);
        Check(4, result4 != null && new List<string> { "A" }.SequenceEqual(result4), "Single course | Expected: [A], Got: " + Fmt(result4));

        List<string>? result5 = CourseScheduleOrder.FindOrder(new Dictionary<string, List<string>>());
        Check(5, result5 != null && result5.Count == 0, "No courses | Expected: [], Got: " + Fmt(result5));

        // Extra Java-side checks.
        Check(6, result1 != null && new List<string> { "CSC100", "CSC200", "CSC300" }.SequenceEqual(result1),
                "Prompt example gives exactly ['CSC100', 'CSC200', 'CSC300'] | Got: " + Fmt(result1));

        bool threw = false;
        try
        {
            Dictionary<string, List<string>> unknown = new Dictionary<string, List<string>>();
            unknown["A"] = new List<string> { "B" };
            CourseScheduleOrder.FindOrder(unknown);
        }
        catch (NoSuchElementException)
        {
            threw = true;
        }
        Check(7, threw, "a prerequisite that is not a key of the map throws NoSuchElementException");

        Dictionary<int, List<int>> chain = new Dictionary<int, List<int>>();
        for (int i = 0; i < 100_000; i++)
        {
            chain[i] = i == 0 ? new List<int>() : new List<int> { i - 1 };
        }
        List<int>? chainOrder = CourseScheduleOrder.FindOrder(chain);
        Check(8, chainOrder != null && CourseScheduleOrder.IsValidOrder(chainOrder, chain) && chainOrder.Count == 100_000,
                "a 100000-course prerequisite chain is ordered without recursion");

        return failures > 0 ? 1 : 0;
    }
}
