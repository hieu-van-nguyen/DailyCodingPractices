/*
 * This problem was asked by Uber.
 *
 * A rule looks like this:
 *
 * A NE B
 *
 * This means this means point A is located northeast of point B.
 *
 * A SW C
 *
 * means that A is southwest of C.
 *
 * Given a list of rules, check if the sum of the rules validate. For
 * example:
 *
 * A N B
 * B NE C
 * C N A
 *
 * does not validate, since A cannot be both north and south of C.
 *
 * A NW B
 * A N B
 *
 * is considered valid.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_graph_DirectionConsistencyCheck;

/// <summary>Thrown for an unknown direction name (Java NoSuchElementException).</summary>
public sealed class NoSuchElementException : Exception
{
    public NoSuchElementException(string message) : base(message)
    {
    }
}

/// <summary>One rule "a direction b": point a lies in the given compass direction (N, S, E, W, NE, NW, SE, SW) of b.</summary>
public record Rule<TPoint>(TPoint A, string Direction, TPoint B)
{
    public override string ToString()
    {
        return "(" + A + ", " + Direction + ", " + B + ")";
    }
}

public static class DirectionConsistencyCheck
{
    /// <summary>(dy, dx) per direction: +1 means "greater than" on that axis, -1 "less than", 0 unconstrained.</summary>
    private static readonly Dictionary<string, int[]> DirectionDeltas = new Dictionary<string, int[]>
    {
        ["N"] = new int[] { 1, 0 },
        ["S"] = new int[] { -1, 0 },
        ["E"] = new int[] { 0, 1 },
        ["W"] = new int[] { 0, -1 },
        ["NE"] = new int[] { 1, 1 },
        ["NW"] = new int[] { 1, -1 },
        ["SE"] = new int[] { -1, 1 },
        ["SW"] = new int[] { -1, -1 },
    };

    private static void AddNode<TPoint>(Dictionary<TPoint, List<TPoint>> graph, TPoint u)
        where TPoint : notnull
    {
        if (!graph.ContainsKey(u))
        {
            graph[u] = new List<TPoint>();
        }
    }

    private static void AddEdge<TPoint>(Dictionary<TPoint, List<TPoint>> graph, TPoint u, TPoint v)
        where TPoint : notnull
    {
        AddNode(graph, u);
        graph[u].Add(v);
        AddNode(graph, v);
    }

    /// <summary>Colour-based depth-first cycle detection, iterative so very long chains cannot overflow the stack.</summary>
    private static bool HasCycle<TPoint>(Dictionary<TPoint, List<TPoint>> graph)
        where TPoint : notnull
    {
        const int White = 0;
        const int Gray = 1;
        const int Black = 2;
        Dictionary<TPoint, int> color = new Dictionary<TPoint, int>();
        foreach (TPoint key in graph.Keys)
        {
            color[key] = White;
        }
        foreach (TPoint root in graph.Keys)
        {
            if (color[root] != White)
            {
                continue;
            }
            Stack<TPoint> nodes = new Stack<TPoint>();
            Stack<int> positions = new Stack<int>();
            color[root] = Gray;
            nodes.Push(root);
            positions.Push(0);
            while (nodes.Count > 0)
            {
                TPoint top = nodes.Peek();
                List<TPoint> adjacent = graph[top];
                int position = positions.Pop();
                if (position < adjacent.Count)
                {
                    positions.Push(position + 1);
                    TPoint neighbor = adjacent[position];
                    int c = color[neighbor];
                    if (c == Gray)
                    {
                        return true;
                    }
                    if (c == White)
                    {
                        color[neighbor] = Gray;
                        nodes.Push(neighbor);
                        positions.Push(0);
                    }
                }
                else
                {
                    color[nodes.Pop()] = Black;
                }
            }
        }
        return false;
    }

    /// <summary>
    /// Each rule "A dir B" implies strict-inequality constraints on A and B's (unknown) coordinates along one or
    /// both axes -- e.g. "N" means A.y greater than B.y, "NE" means both A.y greater than B.y and A.x greater than
    /// B.x. Model each axis as its own directed "greater than" graph (edge u to v means u greater than v on that
    /// axis) and add the implied edge(s) for every rule. The rules are jointly satisfiable (some assignment of
    /// coordinates exists) exactly when neither graph has a cycle -- a cycle would require some point to be
    /// strictly greater than itself. An unknown direction name throws NoSuchElementException (Python: KeyError).
    ///
    /// Time Complexity: O(n + m), where n is the number of points and m the number of rules
    /// Space Complexity: O(n + m)
    /// </summary>
    public static bool RulesAreValid<TPoint>(List<Rule<TPoint>> rules)
        where TPoint : notnull
    {
        Dictionary<TPoint, List<TPoint>> yGraph = new Dictionary<TPoint, List<TPoint>>();
        Dictionary<TPoint, List<TPoint>> xGraph = new Dictionary<TPoint, List<TPoint>>();

        foreach (Rule<TPoint> rule in rules)
        {
            if (!DirectionDeltas.TryGetValue(rule.Direction, out int[]? delta))
            {
                throw new NoSuchElementException("unknown direction: " + rule.Direction);
            }
            TPoint a = rule.A;
            TPoint b = rule.B;
            int dy = delta[0];
            int dx = delta[1];
            if (dy == 1)
            {
                AddEdge(yGraph, a, b);
            }
            else if (dy == -1)
            {
                AddEdge(yGraph, b, a);
            }
            else
            {
                AddNode(yGraph, a);
                AddNode(yGraph, b);
            }

            if (dx == 1)
            {
                AddEdge(xGraph, a, b);
            }
            else if (dx == -1)
            {
                AddEdge(xGraph, b, a);
            }
            else
            {
                AddNode(xGraph, a);
                AddNode(xGraph, b);
            }
        }

        return !HasCycle(yGraph) && !HasCycle(xGraph);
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

    private static Rule<string> R(string a, string direction, string b)
    {
        return new Rule<string>(a, direction, b);
    }

    private static string Bool(bool value)
    {
        return value ? "true" : "false";
    }

    private static string Fmt(List<Rule<string>> rules)
    {
        return "[" + string.Join(", ", rules) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<List<Rule<string>>> ruleSets = new List<List<Rule<string>>>
        {
            new List<Rule<string>> { R("A", "N", "B"), R("B", "NE", "C"), R("C", "N", "A") },
            new List<Rule<string>> { R("A", "NW", "B"), R("A", "N", "B") },
            new List<Rule<string>> { R("A", "N", "B"), R("A", "N", "B") },        // duplicate rule, no contradiction
            new List<Rule<string>> { R("A", "N", "B"), R("B", "N", "A") },        // direct 2-cycle: A>B and B>A on the y-axis
            new List<Rule<string>> { R("A", "E", "B"), R("B", "E", "C") },        // transitive chain, no contradiction
            new List<Rule<string>>(),                                             // no rules at all
        };
        bool[] expected = { false, true, true, false, true, true };
        for (int i = 0; i < ruleSets.Count; i++)
        {
            bool result = DirectionConsistencyCheck.RulesAreValid(ruleSets[i]);
            Check(i + 1, result == expected[i], "rules=" + Fmt(ruleSets[i]) + " | Expected: " + Bool(expected[i]) + ", Got: " + Bool(result));
        }

        // Extra Java-side checks.
        int number = ruleSets.Count;

        number++;
        Check(number, DirectionConsistencyCheck.RulesAreValid(new List<Rule<string>> { R("A", "N", "B"), R("B", "E", "A") })
                        && !DirectionConsistencyCheck.RulesAreValid(new List<Rule<string>> { R("A", "NE", "B"), R("B", "NW", "A") }),
                "the two axes are independent: A N B + B E A is fine, A NE B + B NW A contradicts on the y-axis");

        number++;
        Check(number, !DirectionConsistencyCheck.RulesAreValid(new List<Rule<string>> { R("A", "N", "A") })
                        && !DirectionConsistencyCheck.RulesAreValid(new List<Rule<string>> { R("A", "SW", "B"), R("B", "SW", "A") }),
                "a point north of itself, and mutual southwest rules, are contradictions");

        number++;
        bool threw = false;
        try
        {
            DirectionConsistencyCheck.RulesAreValid(new List<Rule<string>> { R("A", "UP", "B") });
        }
        catch (NoSuchElementException)
        {
            threw = true;
        }
        Check(number, threw, "an unknown direction name throws NoSuchElementException");

        number++;
        List<Rule<int>> chain = new List<Rule<int>>();
        for (int i = 0; i < 100_000; i++)
        {
            chain.Add(new Rule<int>(i, "N", i + 1));
        }
        bool chainValid = DirectionConsistencyCheck.RulesAreValid(chain);
        chain.Add(new Rule<int>(100_000, "N", 0));
        Check(number, chainValid && !DirectionConsistencyCheck.RulesAreValid(chain), "a 100000-rule chain is valid, and closing it into a ring is not (no recursion)");

        return failures > 0 ? 1 : 0;
    }
}
