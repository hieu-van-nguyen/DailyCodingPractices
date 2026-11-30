/*
 * This problem was asked by Facebook.
 *
 * Given an unordered list of flights taken by someone, each represented as
 * (origin, destination) pairs, and a starting airport, compute the
 * person's itinerary. If no such itinerary exists, return null. If there
 * are multiple possible itineraries, return the lexicographically smallest
 * one. All flights must be used in the itinerary.
 *
 * For example, given the list of flights
 * [('SFO', 'HKO'), ('YYZ', 'SFO'), ('YUL', 'YYZ'), ('HKO', 'ORD')] and
 * starting airport 'YUL', you should return the list
 * ['YUL', 'YYZ', 'SFO', 'HKO', 'ORD'].
 *
 * Given the list of flights [('SFO', 'COM'), ('COM', 'YYZ')] and starting
 * airport 'COM', you should return null.
 *
 * Given the list of flights
 * [('A', 'B'), ('A', 'C'), ('B', 'C'), ('C', 'A')] and starting airport
 * 'A', you should return the list ['A', 'B', 'C', 'A', 'C'] even though
 * ['A', 'C', 'A', 'B', 'C'] is also a valid itinerary. However, the first
 * one is lexicographically smaller.
 *
 * (C#: each flight is a string[]{origin, destination}.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_ReconstructItinerary;

public static class ReconstructItinerary
{
    /// <summary>
    /// This is an Eulerian-path problem: use every edge (flight) exactly once. Hierholzer's algorithm builds such
    /// a path by repeatedly following unused edges until stuck, then backtracking; a node is appended to the route
    /// only once it has no unused outgoing edges left, which -- after reversing -- produces a valid Eulerian path.
    /// Using a min-heap of destinations per airport (instead of a plain list) makes the algorithm always explore
    /// the lexicographically smallest next hop first, which yields the lexicographically smallest overall route
    /// among all valid Eulerian paths. The walk uses an explicit stack, so very long itineraries do not overflow
    /// the call stack.
    ///
    /// Returns null if no itinerary uses every flight.
    ///
    /// Time Complexity: O(E log E), where E is the number of flights
    /// Space Complexity: O(E)
    /// </summary>
    public static List<string>? FindItinerary(string[][] flights, string start)
    {
        Dictionary<string, PriorityQueue<string, string>> graph = new Dictionary<string, PriorityQueue<string, string>>();
        foreach (string[] flight in flights)
        {
            if (!graph.TryGetValue(flight[0], out PriorityQueue<string, string>? heap))
            {
                heap = new PriorityQueue<string, string>(StringComparer.Ordinal);
                graph[flight[0]] = heap;
            }
            heap.Enqueue(flight[1], flight[1]);
        }

        List<string> route = new List<string>();
        Stack<string> stack = new Stack<string>();
        stack.Push(start);
        while (stack.Count > 0)
        {
            if (graph.TryGetValue(stack.Peek(), out PriorityQueue<string, string>? next) && next.Count > 0)
            {
                stack.Push(next.Dequeue());
            }
            else
            {
                route.Add(stack.Pop());
            }
        }
        route.Reverse();

        if (route.Count != flights.Length + 1)
        {
            return null;
        }
        return route;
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

    private static string[] F(string origin, string destination)
    {
        return new string[] { origin, destination };
    }

    // Java's Arrays.deepToString for a list of flights, e.g. [[SFO, HKO], [YYZ, SFO]].
    private static string DeepToString(string[][] flights)
    {
        return "[" + string.Join(", ", flights.Select(flight => "[" + string.Join(", ", flight) + "]")) + "]";
    }

    // Java's List.toString (null prints as "null").
    private static string Fmt(List<string>? items)
    {
        return items == null ? "null" : "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[][][] flightLists = new string[][][]
        {
            new string[][] { F("SFO", "HKO"), F("YYZ", "SFO"), F("YUL", "YYZ"), F("HKO", "ORD") },
            new string[][] { F("SFO", "COM"), F("COM", "YYZ") },
            new string[][] { F("A", "B"), F("A", "C"), F("B", "C"), F("C", "A") },
            new string[0][],   // no flights at all -- itinerary is just the start
        };
        string[] starts = { "YUL", "COM", "A", "X" };
        List<string>?[] expecteds = new List<string>?[]
        {
            new List<string> { "YUL", "YYZ", "SFO", "HKO", "ORD" },
            null,
            new List<string> { "A", "B", "C", "A", "C" },
            new List<string> { "X" },
        };

        int number = 0;
        for (int i = 0; i < flightLists.Length; i++)
        {
            number++;
            List<string>? result = ReconstructItinerary.FindItinerary(flightLists[i], starts[i]);
            List<string>? expectedItem = expecteds[i];
            bool ok = result == null ? expectedItem == null : (expectedItem != null && result.SequenceEqual(expectedItem));
            Check(number, ok, "flights=" + DeepToString(flightLists[i]) + ", start=" + starts[i]
                + " | Expected: " + Fmt(expectedItem) + ", Got: " + Fmt(result));
        }

        // Extra: a 100000-flight chain (deep for a recursive solution) and a 100000-flight out-and-back route.
        number++;
        string[][] chain = new string[100_000][];
        for (int i = 0; i < chain.Length; i++)
        {
            chain[i] = F("N" + i, "N" + (i + 1));
        }
        List<string>? chainRoute = ReconstructItinerary.FindItinerary(chain, "N0");
        Check(number, chainRoute != null && chainRoute.Count == 100_001 && chainRoute[100_000] == "N100000",
            "a 100000-flight chain is handled without recursion");

        number++;
        List<string>? roundTrip = ReconstructItinerary.FindItinerary(new string[][] { F("A", "B"), F("B", "A") }, "A");
        List<string>? disconnected = ReconstructItinerary.FindItinerary(new string[][] { F("A", "B"), F("C", "D") }, "A");
        Check(number, roundTrip != null && roundTrip.SequenceEqual(new List<string> { "A", "B", "A" })
                && disconnected == null,
            "a round trip works; flights that cannot all be used (disconnected) give null");

        return failures > 0 ? 1 : 0;
    }
}
