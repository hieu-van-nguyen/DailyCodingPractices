/*
 * This problem was asked by Samsung.
 *
 * A group of houses is connected to the main water plant by means of a set of
 * pipes. A house can either be connected by a set of pipes extending directly
 * to the plant, or indirectly by a pipe to a nearby house which is otherwise
 * connected.
 *
 * For example, here is a possible configuration, where A, B, and C are
 * houses, and arrows represent pipes:
 *
 * A <--> B <--> C <--> plant
 *
 * Each pipe has an associated cost, which the utility company would like to
 * minimize. Given an undirected graph of pipe connections, return the lowest
 * cost configuration of pipes such that each house has access to water.
 *
 * In the following setup, for example, we can remove all but the pipes from
 * plant to A, plant to B, and B to C, for a total cost of 16.
 *
 * pipes = {
 *     'plant': {'A': 1, 'B': 5, 'C': 20},
 *     'A': {'C': 15},
 *     'B': {'C': 10},
 *     'C': {}
 * }
 *
 * (In C# the pipes are a Dictionary<string, Dictionary<string, int>> with the same shape.)
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_MinCostWaterPipes;

/// <summary>One chosen pipe between two places.</summary>
public record Pipe<T>(T A, T B, int Cost)
{
    // Java record toString format: Pipe[a=plant, b=A, cost=1]
    public override string ToString()
    {
        return $"Pipe[a={A}, b={B}, cost={Cost}]";
    }
}

/// <summary>Total cost and the chosen pipes (Python's (total cost, list of (a, b, cost)) tuple).</summary>
public record Result<T>(long Cost, List<Pipe<T>> Chosen);

public static class MinCostWaterPipes
{
    /// <summary>
    /// Every house must be connected, directly or through other houses, to the plant using the cheapest possible set
    /// of pipes: a minimum spanning tree of the pipe graph (a cheapest connected set never contains a cycle, since
    /// any pipe on a cycle could be dropped). Prim's algorithm grows it from the plant: keep a min-heap of pipes
    /// leaving the connected part, and repeatedly add the cheapest pipe that reaches a new house.
    ///
    /// pipes is {place: {other place: cost}}; each pipe is undirected, so it may be listed from either end
    /// or both (if the two listings disagree, the cheaper one is used). Houses that only appear as someone's
    /// neighbour are included. Costs must not be negative. Heap ties are broken by the places' string forms
    /// (Python's repr), which keeps the result deterministic.
    ///
    /// Returns the total cost (a long) and the chosen pipes. Throws ArgumentException if
    /// plant is not in the graph, a cost is negative, or some house cannot be reached from the plant.
    ///
    /// Time Complexity: O(E log V)
    /// Space Complexity: O(V + E)
    /// </summary>
    public static Result<T> MinCostPipes<T>(Dictionary<T, Dictionary<T, int>> pipes, T plant) where T : notnull
    {
        // No entry is ever removed from these dictionaries, so enumeration follows insertion order (Java LinkedHashMap).
        Dictionary<T, Dictionary<T, int>> adjacency = new Dictionary<T, Dictionary<T, int>>();
        foreach (KeyValuePair<T, Dictionary<T, int>> entry in pipes)
        {
            T a = entry.Key;
            if (!adjacency.ContainsKey(a))
            {
                adjacency[a] = new Dictionary<T, int>();
            }
            foreach (KeyValuePair<T, int> pipe in entry.Value)
            {
                T b = pipe.Key;
                int cost = pipe.Value;
                if (cost < 0)
                {
                    throw new ArgumentException("pipe costs must not be negative");
                }
                if (!adjacency.ContainsKey(b))
                {
                    adjacency[b] = new Dictionary<T, int>();
                }
                MergeMin(adjacency[a], b, cost);
                MergeMin(adjacency[b], a, cost);
            }
        }
        if (!adjacency.ContainsKey(plant))
        {
            throw new ArgumentException("'" + plant + "' is not in the pipe graph");
        }

        HashSet<T> connected = new HashSet<T>();
        connected.Add(plant);
        PriorityQueue<Candidate<T>, Candidate<T>> heap = new PriorityQueue<Candidate<T>, Candidate<T>>();
        foreach (KeyValuePair<T, int> first in adjacency[plant])
        {
            Candidate<T> seed = new Candidate<T>(first.Value, plant, first.Key);
            heap.Enqueue(seed, seed);
        }
        List<Pipe<T>> chosen = new List<Pipe<T>>();
        long total = 0;
        while (heap.Count > 0 && connected.Count < adjacency.Count)
        {
            Candidate<T> best = heap.Dequeue();
            if (connected.Contains(best.B))
            {
                continue;
            }
            connected.Add(best.B);
            chosen.Add(new Pipe<T>(best.A, best.B, best.Cost));
            total += best.Cost;
            foreach (KeyValuePair<T, int> next in adjacency[best.B])
            {
                if (!connected.Contains(next.Key))
                {
                    Candidate<T> candidate = new Candidate<T>(next.Value, best.B, next.Key);
                    heap.Enqueue(candidate, candidate);
                }
            }
        }

        if (connected.Count < adjacency.Count)
        {
            SortedSet<string> missing = new SortedSet<string>(StringComparer.Ordinal);
            foreach (T place in adjacency.Keys)
            {
                if (!connected.Contains(place))
                {
                    missing.Add("'" + place + "'");
                }
            }
            throw new ArgumentException("houses [" + string.Join(", ", missing) + "] cannot be reached from the plant");
        }
        return new Result<T>(total, chosen);
    }

    /// <summary>Convenience overload with the default plant name "plant".</summary>
    public static Result<string> MinCostPipes(Dictionary<string, Dictionary<string, int>> pipes)
    {
        return MinCostPipes(pipes, "plant");
    }

    private static void MergeMin<T>(Dictionary<T, int> map, T key, int cost) where T : notnull
    {
        if (map.TryGetValue(key, out int existing))
        {
            map[key] = Math.Min(existing, cost);
        }
        else
        {
            map[key] = cost;
        }
    }

    /// <summary>Heap entry ordered by (cost, repr(a), repr(b)).</summary>
    private sealed class Candidate<T> : IComparable<Candidate<T>>
    {
        public readonly int Cost;
        public readonly T A;
        public readonly T B;
        public readonly string AName;
        public readonly string BName;

        public Candidate(int cost, T a, T b)
        {
            Cost = cost;
            A = a;
            B = b;
            AName = Convert.ToString(a, CultureInfo.InvariantCulture) ?? "null";
            BName = Convert.ToString(b, CultureInfo.InvariantCulture) ?? "null";
        }

        public int CompareTo(Candidate<T>? o)
        {
            if (o == null)
            {
                return 1;
            }
            int c = Cost.CompareTo(o.Cost);
            if (c == 0)
            {
                c = string.CompareOrdinal(AName, o.AName);
            }
            if (c == 0)
            {
                c = string.CompareOrdinal(BName, o.BName);
            }
            return c;
        }
    }

    /// <summary>
    /// Independent oracle: try every subset of pipes and keep the cheapest one that connects everything. Returns null
    /// if no subset connects every place to the plant.
    /// </summary>
    public static long? MinCostPipesBruteForce<T>(Dictionary<T, Dictionary<T, int>> pipes, T plant) where T : notnull
    {
        EqualityComparer<T> eq = EqualityComparer<T>.Default;
        // Undirected pipes keyed by the unordered pair {a, b}, in first-seen order (Java LinkedHashMap of Set keys).
        List<(T A, T B, int Cost)> edgeList = new List<(T A, T B, int Cost)>();
        foreach (KeyValuePair<T, Dictionary<T, int>> entry in pipes)
        {
            foreach (KeyValuePair<T, int> pipe in entry.Value)
            {
                int found = -1;
                for (int j = 0; j < edgeList.Count; j++)
                {
                    (T A, T B, int Cost) known = edgeList[j];
                    if ((eq.Equals(known.A, entry.Key) && eq.Equals(known.B, pipe.Key))
                        || (eq.Equals(known.A, pipe.Key) && eq.Equals(known.B, entry.Key)))
                    {
                        found = j;
                        break;
                    }
                }
                if (found >= 0)
                {
                    (T A, T B, int Cost) known = edgeList[found];
                    edgeList[found] = (known.A, known.B, Math.Min(known.Cost, pipe.Value));
                }
                else
                {
                    edgeList.Add((entry.Key, pipe.Key, pipe.Value));
                }
            }
        }
        HashSet<T> nodes = new HashSet<T>();
        nodes.Add(plant);
        foreach (KeyValuePair<T, Dictionary<T, int>> entry in pipes)
        {
            nodes.Add(entry.Key);
            nodes.UnionWith(entry.Value.Keys);
        }
        long? best = null;
        for (int mask = 0; mask < (1 << edgeList.Count); mask++)
        {
            List<(T A, T B, int Cost)> picked = new List<(T A, T B, int Cost)>();
            long cost = 0;
            for (int i = 0; i < edgeList.Count; i++)
            {
                if (((mask >> i) & 1) == 1)
                {
                    picked.Add(edgeList[i]);
                    cost += edgeList[i].Cost;
                }
            }
            if (best != null && cost >= best)
            {
                continue;
            }
            HashSet<T> reached = new HashSet<T>();
            reached.Add(plant);
            List<T> frontier = new List<T>();
            frontier.Add(plant);
            while (frontier.Count > 0)
            {
                T here = frontier[frontier.Count - 1];
                frontier.RemoveAt(frontier.Count - 1);
                foreach (var key in picked)
                {
                    bool hasHere = eq.Equals(key.A, here) || eq.Equals(key.B, here);
                    if (hasHere)
                    {
                        // the other end of the pipe (a self-loop leads back to here)
                        T there = eq.Equals(key.A, here) ? key.B : key.A;
                        if (reached.Add(there))
                        {
                            frontier.Add(there);
                        }
                    }
                }
            }
            if (reached.IsSupersetOf(nodes))
            {
                best = cost;
            }
        }
        return best;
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

    /// <summary>Builds {place: {other: cost}} from alternating place / cost arguments: Node("A", 2, "C", 3).</summary>
    private static Dictionary<string, int> Node(params object[] pairs)
    {
        Dictionary<string, int> m = new Dictionary<string, int>();
        for (int i = 0; i < pairs.Length; i += 2)
        {
            m[(string)pairs[i]] = (int)pairs[i + 1];
        }
        return m;
    }

    /// <summary>An unordered pair as a canonical (smaller, larger) tuple, so pairs compare structurally.</summary>
    private static (string, string) Key(string a, string b)
    {
        return string.CompareOrdinal(a, b) <= 0 ? (a, b) : (b, a);
    }

    private static HashSet<(string, string)> PairSet(List<Pipe<string>> chosen)
    {
        HashSet<(string, string)> result = new HashSet<(string, string)>();
        foreach (Pipe<string> p in chosen)
        {
            result.Add(Key(p.A, p.B));
        }
        return result;
    }

    /// <summary>Java List.toString() of pipes: [Pipe[a=plant, b=A, cost=1], ...].</summary>
    private static string FmtPipes(List<Pipe<string>> chosen)
    {
        return "[" + string.Join(", ", chosen.Select(x => x.ToString())) + "]";
    }

    /// <summary>Java Map.toString(): {plant={A=1}, A={}}; "null" for null.</summary>
    private static string FmtGraph(Dictionary<string, Dictionary<string, int>>? graph)
    {
        if (graph == null)
        {
            return "null";
        }
        return "{" + string.Join(", ", graph.Select(entry => entry.Key + "={"
                + string.Join(", ", entry.Value.Select(pipe => pipe.Key + "=" + pipe.Value)) + "}")) + "}";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Dictionary<string, Dictionary<string, int>> pipes = new Dictionary<string, Dictionary<string, int>>();
        pipes["plant"] = Node("A", 1, "B", 5, "C", 20);
        pipes["A"] = Node("C", 15);
        pipes["B"] = Node("C", 10);
        pipes["C"] = Node();
        Result<string> r = MinCostWaterPipes.MinCostPipes(pipes);
        Check(1, r.Cost == 16, $"prompt example | Expected: 16, Got: {r.Cost}");
        HashSet<(string, string)> expectedPairs = new HashSet<(string, string)> { Key("plant", "A"), Key("plant", "B"), Key("B", "C") };
        Check(2, PairSet(r.Chosen).SetEquals(expectedPairs),
                $"the pipes kept are plant-A, plant-B and B-C | Got: {FmtPipes(r.Chosen)}");

        Dictionary<string, Dictionary<string, int>> g = new Dictionary<string, Dictionary<string, int>>();
        g["plant"] = Node();
        r = MinCostWaterPipes.MinCostPipes(g);
        Check(3, r.Cost == 0 && r.Chosen.Count == 0, "no houses: nothing to lay");

        g = new Dictionary<string, Dictionary<string, int>>();
        g["plant"] = Node("A", 4);
        Check(4, MinCostWaterPipes.MinCostPipes(g).Cost == 4, $"one house | Got: {MinCostWaterPipes.MinCostPipes(g).Cost}");

        g = new Dictionary<string, Dictionary<string, int>>();
        g["plant"] = Node("A", 3);
        g["B"] = Node("A", 2);
        Check(5, MinCostWaterPipes.MinCostPipes(g).Cost == 5, $"pipes may be listed from the house's side | Got: {MinCostWaterPipes.MinCostPipes(g).Cost}");

        g = new Dictionary<string, Dictionary<string, int>>();
        g["plant"] = Node("A", 3);
        g["A"] = Node("plant", 7);
        Check(6, MinCostWaterPipes.MinCostPipes(g).Cost == 3, "a pipe listed twice with different costs uses the cheaper | Got: "
                + MinCostWaterPipes.MinCostPipes(g).Cost);

        g = new Dictionary<string, Dictionary<string, int>>();
        g["plant"] = Node("A", 0, "B", 0);
        g["A"] = Node("B", 0);
        Check(7, MinCostWaterPipes.MinCostPipes(g).Cost == 0, $"free pipes | Got: {MinCostWaterPipes.MinCostPipes(g).Cost}");

        g = new Dictionary<string, Dictionary<string, int>>();
        g["p"] = Node("A", 1, "B", 1, "C", 1);
        g["A"] = Node("B", 1);
        g["B"] = Node("C", 1);
        r = MinCostWaterPipes.MinCostPipes(g, "p");
        Check(8, r.Cost == 3 && r.Chosen.Count == 3, $"a different plant name, with ties | Got: {r.Cost}");

        List<string> errors = new List<string>();
        Dictionary<string, Dictionary<string, int>> unreachable = new Dictionary<string, Dictionary<string, int>>();
        unreachable["plant"] = Node("A", 1);
        unreachable["B"] = Node("C", 1);
        Dictionary<string, Dictionary<string, int>> noPlant = new Dictionary<string, Dictionary<string, int>>();
        noPlant["A"] = Node("B", 1);
        Dictionary<string, Dictionary<string, int>> negative = new Dictionary<string, Dictionary<string, int>>();
        negative["plant"] = Node("A", -1);
        List<string> errorNames = new List<string> { "house not reachable", "no plant", "negative cost" };
        List<Dictionary<string, Dictionary<string, int>>> errorData = new List<Dictionary<string, Dictionary<string, int>>> { unreachable, noPlant, negative };
        for (int i = 0; i < errorData.Count; i++)
        {
            try
            {
                MinCostWaterPipes.MinCostPipes(errorData[i], "plant");
                errors.Add(errorNames[i]);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(9, errors.Count == 0,
                "unreachable houses, a missing plant and negative costs raise IllegalArgumentException | Accepted: [" + string.Join(", ", errors) + "]");

        JavaRandom rng = new JavaRandom(116);
        int bad = 0;
        int checkedCount = 0;
        Dictionary<string, Dictionary<string, int>>? firstBad = null;
        for (int round = 0; round < 500; round++)
        {
            List<string> names = new List<string>();
            names.Add("plant");
            int houses = rng.NextInt(6);
            for (int i = 0; i < houses; i++)
            {
                names.Add(((char)(65 + i)).ToString());
            }
            Dictionary<string, Dictionary<string, int>> data = new Dictionary<string, Dictionary<string, int>>();
            foreach (string n in names)
            {
                data[n] = new Dictionary<string, int>();
            }
            int pipeCount = rng.NextInt(10);
            for (int k = 0; k < pipeCount; k++)
            {
                if (names.Count > 1)
                {
                    int ai = rng.NextInt(names.Count);
                    int bi = rng.NextInt(names.Count - 1);
                    if (bi >= ai)
                    {
                        bi++;
                    }
                    data[names[ai]][names[bi]] = rng.NextInt(10);
                }
            }
            long? expected = MinCostWaterPipes.MinCostPipesBruteForce(data, "plant");
            long? cost;
            List<Pipe<string>>? chosen = null;
            try
            {
                Result<string> got = MinCostWaterPipes.MinCostPipes(data);
                cost = got.Cost;
                chosen = got.Chosen;
            }
            catch (ArgumentException)
            {
                cost = null;
            }
            if (cost != null)
            {
                checkedCount++;
            }
            bool mismatch = cost != expected;
            if (!mismatch && cost != null)
            {
                long sum = 0;
                foreach (Pipe<string> p in chosen!)
                {
                    sum += p.Cost;
                }
                mismatch = chosen!.Count != names.Count - 1 || sum != cost;
            }
            if (mismatch)
            {
                bad++;
                if (firstBad == null)
                {
                    firstBad = data;
                }
            }
        }
        Check(10, bad == 0 && checkedCount > 100, "500 seeded random networks match trying every subset of pipes, including "
                + "which are disconnected (" + checkedCount + " connected) | Bad: " + FmtGraph(firstBad));

        return failures > 0 ? 1 : 0;
    }
}
