/*
 * This problem was asked by Square.
 *
 * A competitive runner would like to create a route that starts and ends at
 * his house, with the condition that the route goes entirely uphill at first,
 * and then entirely downhill.
 *
 * Given a dictionary of places of the form {location: elevation}, and a
 * dictionary mapping paths between some of these locations to their
 * corresponding distances, find the length of the shortest route satisfying
 * the condition above. Assume the runner's home is location 0.
 *
 * For example, suppose you are given the following input (in C#, a
 * Dictionary<int, int> of elevations and a Dictionary<Segment, long> of paths,
 * where Segment(a, b) is the run from a to b):
 *
 * elevations = {0: 5, 1: 25, 2: 15, 3: 20, 4: 10}
 * paths = {
 *     (0, 1): 10,
 *     (0, 2): 8,
 *     (0, 3): 15,
 *     (1, 3): 12,
 *     (2, 4): 10,
 *     (3, 4): 5,
 *     (3, 0): 17,
 *     (4, 0): 10
 * }
 *
 * In this case, the shortest valid path would be 0 -> 2 -> 4 -> 0, with a
 * distance of 28.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_graph_UphillDownhillRoute;

/// <summary>Raised when a place has no elevation.</summary>
public class NoSuchElementException : Exception
{
    public NoSuchElementException(string message) : base(message)
    {
    }
}

public static class UphillDownhillRoute
{
    /// <summary>A directed path from one place to another: the run from From to To.</summary>
    public record Segment(int From, int To);

    private record Leg(int To, long Length);

    private static long AddExact(long x, long y)
    {
        return checked(x + y);   // OverflowException (an ArithmeticException) on overflow, like Math.addExact
    }

    private static Dictionary<int, long> ShortestDistances(int source, Dictionary<int, List<Leg>> adjacency)
    {
        var distance = new Dictionary<int, long>();
        distance[source] = 0L;
        // Heap entries are (distance, node) pairs ordered by distance, then node.
        var heap = new PriorityQueue<(long, int), (long, int)>();
        heap.Enqueue((0L, source), (0L, source));
        while (heap.Count > 0)
        {
            (long, int) top = heap.Dequeue();
            long d = top.Item1;
            int node = top.Item2;
            if (d > distance[node])
            {
                continue;
            }
            if (!adjacency.TryGetValue(node, out List<Leg>? legs))
            {
                continue;
            }
            foreach (Leg leg in legs)
            {
                long candidate = AddExact(d, leg.Length);
                if (!distance.TryGetValue(leg.To, out long known) || candidate < known)
                {
                    distance[leg.To] = candidate;
                    heap.Enqueue((candidate, leg.To), (candidate, leg.To));
                }
            }
        }
        return distance;
    }

    private static int Elevation(Dictionary<int, int> elevations, int place)
    {
        if (!elevations.TryGetValue(place, out int value))
        {
            throw new NoSuchElementException("no elevation for place " + place);
        }
        return value;
    }

    private static void AddLeg(Dictionary<int, List<Leg>> map, int key, Leg leg)
    {
        if (!map.TryGetValue(key, out List<Leg>? legs))
        {
            legs = new List<Leg>();
            map[key] = legs;
        }
        legs.Add(leg);
    }

    /// <summary>
    /// A route is an uphill climb from home to a turning point t followed by a descent from t back home. The two
    /// halves do not interact, so the best route through t costs
    /// (shortest all-uphill path home to t) + (shortest all-downhill path t to home), and the answer is the
    /// minimum over every turning point t other than home. Each half is a Dijkstra search:
    /// climb: from home, using only paths that go to a strictly higher place;
    /// descent: from home on the REVERSED downhill paths (an edge u to v that loses height becomes v to u),
    /// which gives the distance of every place's descent to home.
    /// Paths are directed, Segment(a, b) meaning the run from a to b, and a path between places at the same
    /// elevation is neither uphill nor downhill, so it is never used. A route needs at least one climbing leg, so
    /// home itself is not a valid turning point. Places may be revisited if that is shorter (the prompt does not
    /// forbid it).
    ///
    /// A negative path length raises ArgumentException; a path endpoint without an elevation
    /// raises NoSuchElementException. Lengths are longs and sums use checked addition
    /// (OverflowException, an ArithmeticException, on overflow).
    ///
    /// Returns the length of the shortest valid route, or null if none exists.
    ///
    /// Time Complexity: O(E log V)
    /// Space Complexity: O(V + E)
    /// </summary>
    public static long? ShortestUphillDownhillRoute(Dictionary<int, int> elevations,
                                                    Dictionary<Segment, long> paths, int home)
    {
        var uphill = new Dictionary<int, List<Leg>>();
        var downhillReversed = new Dictionary<int, List<Leg>>();
        foreach (KeyValuePair<Segment, long> entry in paths)
        {
            int a = entry.Key.From;
            int b = entry.Key.To;
            long length = entry.Value;
            if (length < 0)
            {
                throw new ArgumentException("path lengths must not be negative");
            }
            int elevationB = Elevation(elevations, b);
            int elevationA = Elevation(elevations, a);
            if (elevationB > elevationA)
            {
                AddLeg(uphill, a, new Leg(b, length));
            }
            else if (elevationB < elevationA)
            {
                AddLeg(downhillReversed, b, new Leg(a, length));
            }
        }

        Dictionary<int, long> climb = ShortestDistances(home, uphill);
        Dictionary<int, long> descent = ShortestDistances(home, downhillReversed);
        long? best = null;
        foreach (KeyValuePair<int, long> entry in climb)
        {
            int t = entry.Key;
            if (t != home && descent.TryGetValue(t, out long descentLength))
            {
                long total = AddExact(entry.Value, descentLength);
                if (best == null || total < best.Value)
                {
                    best = total;
                }
            }
        }
        return best;
    }

    /// <summary>Same as the three-argument overload with home = location 0.</summary>
    public static long? ShortestUphillDownhillRoute(Dictionary<int, int> elevations, Dictionary<Segment, long> paths)
    {
        return ShortestUphillDownhillRoute(elevations, paths, 0);
    }

    /// <summary>
    /// Independent oracle: depth-first enumeration of every walk that climbs and then descends, recording each
    /// arrival back home. Elevation strictly changes along every step of a phase, so each walk is finite.
    /// </summary>
    public static long? ShortestUphillDownhillRouteByEnumeration(Dictionary<int, int> elevations,
                                                                 Dictionary<Segment, long> paths, int home)
    {
        var outgoing = new Dictionary<int, List<Leg>>();
        foreach (KeyValuePair<Segment, long> entry in paths)
        {
            AddLeg(outgoing, entry.Key.From, new Leg(entry.Key.To, entry.Value));
        }
        var best = new long?[1];
        Walk(elevations, outgoing, home, home, 0, true, 0, best);
        return best[0];
    }

    public static long? ShortestUphillDownhillRouteByEnumeration(Dictionary<int, int> elevations,
                                                                 Dictionary<Segment, long> paths)
    {
        return ShortestUphillDownhillRouteByEnumeration(elevations, paths, 0);
    }

    private static void Walk(Dictionary<int, int> elevations, Dictionary<int, List<Leg>> outgoing, int home,
                             int place, long travelled, bool climbing, int edges, long?[] best)
    {
        if (!climbing && place == home && edges > 0)
        {
            if (best[0] == null || travelled < best[0]!.Value)
            {
                best[0] = travelled;
            }
            return;
        }
        if (!outgoing.TryGetValue(place, out List<Leg>? legs))
        {
            return;
        }
        foreach (Leg leg in legs)
        {
            int here = Elevation(elevations, place);
            int there = Elevation(elevations, leg.To);
            if (there > here && climbing)
            {
                Walk(elevations, outgoing, home, leg.To, travelled + leg.Length, true, edges + 1, best);
            }
            else if (there < here && edges > 0)
            {
                Walk(elevations, outgoing, home, leg.To, travelled + leg.Length, false, edges + 1, best);
            }
        }
    }
}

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
            return (int)((bound * (long)r) >> 31);
        }
        for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
        {
        }
        return r;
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

    /// <summary>Java-style text of a nullable long: the number or "null".</summary>
    private static string Str(long? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    /// <summary>Elevations of places 0, 1, 2, ... in order.</summary>
    private static Dictionary<int, int> Elev(params int[] values)
    {
        var map = new Dictionary<int, int>();
        for (int i = 0; i < values.Length; i++)
        {
            map[i] = values[i];
        }
        return map;
    }

    /// <summary>Paths from triples {from, to, length}.</summary>
    private static Dictionary<UphillDownhillRoute.Segment, long> Paths(params long[][] triples)
    {
        var map = new Dictionary<UphillDownhillRoute.Segment, long>();
        foreach (long[] t in triples)
        {
            map[new UphillDownhillRoute.Segment((int)t[0], (int)t[1])] = t[2];
        }
        return map;
    }

    private static long[] P(long from, long to, long length)
    {
        return new long[] { from, to, length };
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Dictionary<int, int> elevations = Elev(5, 25, 15, 20, 10);
        Dictionary<UphillDownhillRoute.Segment, long> prompt = Paths(P(0, 1, 10), P(0, 2, 8), P(0, 3, 15),
                P(1, 3, 12), P(2, 4, 10), P(3, 4, 5), P(3, 0, 17), P(4, 0, 10));
        long? result = UphillDownhillRoute.ShortestUphillDownhillRoute(elevations, prompt);
        Check(1, result == 28L, "prompt example: 0 -> 2 -> 4 -> 0 | Expected: 28, Got: " + Str(result));

        result = UphillDownhillRoute.ShortestUphillDownhillRoute(elevations,
                Paths(P(0, 1, 10), P(1, 3, 12), P(3, 0, 17)));
        Check(2, result == 39L,
                "only the route 0 -> 1 -> 3 -> 0 (up, down, down) exists | Expected: 39, Got: " + Str(result));

        result = UphillDownhillRoute.ShortestUphillDownhillRoute(Elev(5, 9), Paths(P(0, 1, 4), P(1, 0, 6)));
        Check(3, result == 10L, "up to one place and straight back | Got: " + Str(result));

        result = UphillDownhillRoute.ShortestUphillDownhillRoute(Elev(5, 9), Paths(P(0, 1, 4)));
        Check(4, result == null, "no way back | Got: " + Str(result));

        result = UphillDownhillRoute.ShortestUphillDownhillRoute(Elev(5, 9), Paths(P(1, 0, 4)));
        Check(5, result == null, "no way up | Got: " + Str(result));

        result = UphillDownhillRoute.ShortestUphillDownhillRoute(Elev(5, 5), Paths(P(0, 1, 1), P(1, 0, 1)));
        Check(6, result == null, "paths between equal elevations are neither up nor down | Got: " + Str(result));

        result = UphillDownhillRoute.ShortestUphillDownhillRoute(Elev(5), Paths());
        Check(7, result == null, "home alone: no route (a route needs a climb) | Got: " + Str(result));

        // Up 0 -> 1 -> 2 (cost 1 + 1), down 2 -> 0 directly (cost 10) = 12; or turn at 1: up 1, down 1 -> 0 (cost 3) = 4.
        result = UphillDownhillRoute.ShortestUphillDownhillRoute(Elev(0, 5, 9),
                Paths(P(0, 1, 1), P(1, 2, 1), P(2, 0, 10), P(1, 0, 3)));
        Check(8, result == 4L, "the best turning point is not the highest place | Got: " + Str(result));

        // The climb and the descent may pass through the same middle place.
        result = UphillDownhillRoute.ShortestUphillDownhillRoute(Elev(0, 5, 9),
                Paths(P(0, 1, 1), P(1, 2, 1), P(2, 1, 1), P(1, 0, 1)));
        Check(9, result == 2L, "up 0 -> 1 and straight back down | Got: " + Str(result));

        bool raised = false;
        try
        {
            UphillDownhillRoute.ShortestUphillDownhillRoute(Elev(1, 2), Paths(P(0, 1, -1)));
        }
        catch (ArgumentException)
        {
            raised = true;
        }
        Check(10, raised, "a negative path length raises IllegalArgumentException");

        var rng = new JavaRandom(114);
        int bad = 0;
        int found = 0;
        int missing = 0;
        for (int round = 0; round < 1500; round++)
        {
            int n = 1 + rng.NextInt(7);
            var elev = new Dictionary<int, int>();
            for (int i = 0; i < n; i++)
            {
                elev[i] = rng.NextInt(7);
            }
            var data = new Dictionary<UphillDownhillRoute.Segment, long>();
            int count = rng.NextInt(15);
            for (int i = 0; i < count; i++)
            {
                int a = rng.NextInt(n);
                int b = rng.NextInt(n);
                if (a != b)
                {
                    data[new UphillDownhillRoute.Segment(a, b)] = (long)(1 + rng.NextInt(9));
                }
            }
            long? fast = UphillDownhillRoute.ShortestUphillDownhillRoute(elev, data);
            if (fast != null)
            {
                found++;
            }
            else
            {
                missing++;
            }
            long? oracle = UphillDownhillRoute.ShortestUphillDownhillRouteByEnumeration(elev, data);
            if (fast != oracle)
            {
                bad++;
            }
        }
        Check(11, bad == 0 && found > 100 && missing > 100,
                "1500 seeded random maps match enumerating every up-then-down walk (" + found + " with a route, "
                        + missing + " without) | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
