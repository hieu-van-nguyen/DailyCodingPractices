/*
 * This problem was asked by Dropbox.
 *
 * A Boolean formula can be said to be satisfiable if there is a way to assign
 * truth values to each variable such that the entire formula evaluates to
 * true.
 *
 * For example, suppose we have the following formula, where the symbol ¬ is
 * used to denote negation:
 *
 * (¬c OR b) AND (b OR c) AND (¬b OR c) AND (¬c OR ¬a)
 *
 * One way to satisfy this formula would be to let a = False, b = True, and c
 * = True.
 *
 * This type of formula, with AND statements joining tuples containing exactly
 * one OR, is known as 2-CNF.
 *
 * Given a 2-CNF formula, find a way to assign truth values to satisfy it, or
 * return False if this is impossible.
 *
 * (In C#, Solve2Sat returns a Dictionary from variable name to bool, or null when the formula cannot be
 * satisfied.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text.RegularExpressions;

namespace Dcp_graph_TwoSat;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = unchecked((initialSeed ^ 0x5DEECE66DL) & Mask);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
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
            r = unchecked((int)((bound * (long)r) >> 31));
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
}

public static class TwoSat
{
    public const string NotSign = "\u00AC";   // the negation sign used in the prompt
    private static readonly Regex AndPattern = new Regex(@"\bAND\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    private static readonly Regex OrPattern = new Regex(@"\bOR\b", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);
    private static readonly Regex VariablePattern = new Regex(@"\A[A-Za-z_][A-Za-z_0-9]*\z", RegexOptions.CultureInvariant);

    private static readonly List<string> NoNeighbours = new List<string>();

    /// <summary>"a" becomes "~a" and "~a" becomes "a".</summary>
    public static string Negate(string literal)
    {
        return literal.StartsWith("~", StringComparison.Ordinal) ? literal.Substring(1) : "~" + literal;
    }

    private static string StripParentheses(string text)
    {
        int start = 0;
        int end = text.Length;
        while (start < end && (text[start] == '(' || text[start] == ')'))
        {
            start++;
        }
        while (end > start && (text[end - 1] == '(' || text[end - 1] == ')'))
        {
            end--;
        }
        return text.Substring(start, end - start);
    }

    /// <summary>
    /// Reads a formula written like the prompt's: clauses joined by AND, each clause a parenthesised pair joined
    /// by OR, negation written with the not sign, ~ or ! in front of a variable (also the word NOT). Returns a
    /// list of clause arrays of literals, where a literal is a variable name or "~name". Malformed input raises
    /// ArgumentException.
    /// </summary>
    public static List<string[]> ParseFormula(string text)
    {
        List<string[]> clauses = new List<string[]>();
        foreach (string rawChunk in AndPattern.Split(text))
        {
            string chunk = StripParentheses(rawChunk.Trim()).Trim();
            if (chunk.Length == 0)
            {
                throw new ArgumentException("empty clause in '" + text + "'");
            }
            List<string> literals = new List<string>();
            foreach (string rawPart in OrPattern.Split(chunk))
            {
                string part = rawPart.Trim();
                bool negated = false;
                while (true)
                {
                    if (part.Length > 0 && (part.StartsWith(NotSign, StringComparison.Ordinal)
                            || part.StartsWith("~", StringComparison.Ordinal)
                            || part.StartsWith("!", StringComparison.Ordinal)))
                    {
                        negated = !negated;
                        part = part.Substring(1).Trim();
                    }
                    else if (part.ToUpperInvariant().StartsWith("NOT ", StringComparison.Ordinal))
                    {
                        negated = !negated;
                        part = part.Substring(4).Trim();
                    }
                    else
                    {
                        break;
                    }
                }
                if (!VariablePattern.IsMatch(part))
                {
                    throw new ArgumentException("bad variable '" + part + "' in clause '" + chunk + "'");
                }
                literals.Add(negated ? "~" + part : part);
            }
            if (literals.Count != 1 && literals.Count != 2)
            {
                throw new ArgumentException("a 2-CNF clause has one or two literals: '" + chunk + "'");
            }
            clauses.Add(literals.ToArray());
        }
        return clauses;
    }

    private sealed class Frame
    {
        public readonly string Node;
        public readonly List<string> Neighbours;
        public int Position;

        public Frame(string node, List<string> neighbours)
        {
            Node = node;
            Neighbours = neighbours;
            Position = 0;
        }
    }

    private static List<string> NeighboursOf(Dictionary<string, List<string>> graph, string node)
    {
        return graph.TryGetValue(node, out List<string>? list) ? list : NoNeighbours;
    }

    /// <summary>
    /// Iterative Tarjan. Returns a map from node to component number; components are numbered in the order they
    /// are completed, which is a REVERSE topological order of the condensation (a component with no way out is
    /// numbered first).
    /// </summary>
    private static Dictionary<string, int> StronglyConnectedComponents(Dictionary<string, List<string>> graph,
                                                                       List<string> nodes)
    {
        Dictionary<string, int> index = new Dictionary<string, int>();
        Dictionary<string, int> low = new Dictionary<string, int>();
        Dictionary<string, int> component = new Dictionary<string, int>();
        HashSet<string> onStack = new HashSet<string>();
        Stack<string> stack = new Stack<string>();
        int counter = 0;
        int components = 0;
        foreach (string root in nodes)
        {
            if (index.ContainsKey(root))
            {
                continue;
            }
            index[root] = counter;
            low[root] = counter;
            counter++;
            stack.Push(root);
            onStack.Add(root);
            Stack<Frame> work = new Stack<Frame>();
            work.Push(new Frame(root, NeighboursOf(graph, root)));
            while (work.Count > 0)
            {
                Frame frame = work.Peek();
                string node = frame.Node;
                bool descended = false;
                while (frame.Position < frame.Neighbours.Count)
                {
                    string next = frame.Neighbours[frame.Position];
                    frame.Position++;
                    if (!index.ContainsKey(next))
                    {
                        index[next] = counter;
                        low[next] = counter;
                        counter++;
                        stack.Push(next);
                        onStack.Add(next);
                        work.Push(new Frame(next, NeighboursOf(graph, next)));
                        descended = true;
                        break;
                    }
                    if (onStack.Contains(next))
                    {
                        low[node] = Math.Min(low[node], index[next]);
                    }
                }
                if (descended)
                {
                    continue;
                }
                work.Pop();
                if (work.Count > 0)
                {
                    string parent = work.Peek().Node;
                    low[parent] = Math.Min(low[parent], low[node]);
                }
                if (low[node] == index[node])
                {
                    while (true)
                    {
                        string member = stack.Pop();
                        onStack.Remove(member);
                        component[member] = components;
                        if (member == node)
                        {
                            break;
                        }
                    }
                    components++;
                }
            }
        }
        return component;
    }

    private static string VariableName(string literal)
    {
        int i = 0;
        while (i < literal.Length && literal[i] == '~')
        {
            i++;
        }
        return literal.Substring(i);
    }

    private static void AddEdge(Dictionary<string, List<string>> graph, string from, string to)
    {
        if (!graph.TryGetValue(from, out List<string>? list))
        {
            list = new List<string>();
            graph[from] = list;
        }
        list.Add(to);
    }

    /// <summary>
    /// Solves a 2-CNF formula in linear time with the implication graph. A clause (x OR y) says "if x is false
    /// then y must be true" and "if y is false then x must be true": add the edges ~x -> y and ~y -> x. (A
    /// one-literal clause (x) is (x OR x): the single edge ~x -> x.) Following edges, truth is forced forward.
    /// - If some variable x and its negation ~x lie in the SAME strongly connected component, then x implies ~x
    ///   and ~x implies x: no assignment works, so the formula is unsatisfiable (return null).
    /// - Otherwise an assignment exists, and one is read off the components: set x true when its component is
    ///   completed before ~x's in Tarjan's order, i.e. when x lies later in topological order (nearer the sinks).
    ///   Truth then only ever flows from true to true literals, so no clause can be left with both literals
    ///   false.
    ///
    /// clauses is a list of arrays of one or two literals, where a literal is a variable name or
    /// "~name" for its negation (see ParseFormula to read the prompt's text form); other clause sizes
    /// raise ArgumentException. Returns a map {variable to bool} covering every variable in the
    /// formula, or null if it cannot be satisfied.
    ///
    /// Time Complexity: O(V + C) for V variables and C clauses
    /// Space Complexity: O(V + C)
    /// </summary>
    public static Dictionary<string, bool>? Solve2Sat(List<string[]> clauses)
    {
        Dictionary<string, List<string>> graph = new Dictionary<string, List<string>>();
        List<string> variables = new List<string>();
        HashSet<string> seen = new HashSet<string>();
        foreach (string[] clause in clauses)
        {
            if (clause.Length != 1 && clause.Length != 2)
            {
                throw new ArgumentException("a 2-CNF clause has one or two literals");
            }
            string first = clause[0];
            string second = clause[clause.Length - 1];
            foreach (string literal in clause)
            {
                string name = VariableName(literal);
                if (seen.Add(name))
                {
                    variables.Add(name);
                }
            }
            AddEdge(graph, Negate(first), second);
            AddEdge(graph, Negate(second), first);
        }

        List<string> nodes = new List<string>();
        foreach (string name in variables)
        {
            nodes.Add(name);
            nodes.Add("~" + name);
        }
        Dictionary<string, int> component = StronglyConnectedComponents(graph, nodes);
        Dictionary<string, bool> assignment = new Dictionary<string, bool>();
        foreach (string name in variables)
        {
            int positive = component[name];
            int negative = component["~" + name];
            if (positive == negative)
            {
                return null;
            }
            assignment[name] = positive < negative;
        }
        return assignment;
    }

    /// <summary>True if every clause has at least one true literal under assignment.</summary>
    public static bool Satisfies(List<string[]> clauses, Dictionary<string, bool> assignment)
    {
        foreach (string[] clause in clauses)
        {
            bool any = false;
            foreach (string literal in clause)
            {
                bool truth = literal.StartsWith("~", StringComparison.Ordinal) ? !assignment[literal.Substring(1)] : assignment[literal];
                if (truth)
                {
                    any = true;
                    break;
                }
            }
            if (!any)
            {
                return false;
            }
        }
        return true;
    }

    /// <summary>Independent oracle: try every assignment of the variables.</summary>
    public static bool IsSatisfiableByBruteForce(List<string[]> clauses)
    {
        SortedSet<string> sorted = new SortedSet<string>(StringComparer.Ordinal);
        foreach (string[] clause in clauses)
        {
            foreach (string literal in clause)
            {
                sorted.Add(VariableName(literal));
            }
        }
        List<string> names = new List<string>(sorted);
        for (long bits = 0; bits < (1L << names.Count); bits++)
        {
            Dictionary<string, bool> assignment = new Dictionary<string, bool>();
            for (int i = 0; i < names.Count; i++)
            {
                assignment[names[i]] = ((bits >> i) & 1) == 1;
            }
            if (Satisfies(clauses, assignment))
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

    private static bool SameClauses(List<string[]> actual, string[][] expected)
    {
        if (actual.Count != expected.Length)
        {
            return false;
        }
        for (int i = 0; i < expected.Length; i++)
        {
            if (!actual[i].SequenceEqual(expected[i]))
            {
                return false;
            }
        }
        return true;
    }

    // Java Arrays.toString / List.toString: [a, b] and [[a, b], [c]].
    private static string Show(List<string[]> clauses)
    {
        List<string> parts = new List<string>();
        foreach (string[] clause in clauses)
        {
            parts.Add("[" + string.Join(", ", clause) + "]");
        }
        return "[" + string.Join(", ", parts) + "]";
    }

    // Java Boolean text: true / false.
    private static string B(bool value)
    {
        return value ? "true" : "false";
    }

    // Java Map<String, Boolean>.toString(): {a=false, b=true}; "null" for null.
    private static string FmtAssignment(Dictionary<string, bool>? map)
    {
        if (map == null)
        {
            return "null";
        }
        return "{" + string.Join(", ", map.Select(entry => entry.Key + "=" + B(entry.Value))) + "}";
    }

    private static bool IsTrue(Dictionary<string, bool>? map, string key)
    {
        return map != null && map.TryGetValue(key, out bool truth) && truth;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string n = TwoSat.NotSign;
        string formula = "(" + n + "c OR b) AND (b OR c) AND (" + n + "b OR c) AND (" + n + "c OR " + n + "a)";
        List<string[]> clauses = TwoSat.ParseFormula(formula);
        Check(1, SameClauses(clauses, new string[][] { new[] { "~c", "b" }, new[] { "b", "c" }, new[] { "~b", "c" }, new[] { "~c", "~a" } }),
                "the prompt's formula parses into its four clauses | Got: " + Show(clauses));

        Dictionary<string, bool>? result = TwoSat.Solve2Sat(clauses);
        bool promptOk = result != null && result.Count == 3
                && result.TryGetValue("c", out bool cValue) && cValue
                && result.TryGetValue("b", out bool bValue) && bValue
                && result.TryGetValue("a", out bool aValue) && !aValue;
        Check(2, promptOk,
                "prompt example: the only solution is a = False, b = True, c = True | Got: " + FmtAssignment(result));

        string[] texts = new string[]
        {
            "(a OR a) AND (" + n + "a OR " + n + "a)",                                  // x and not x
            "(a OR b) AND (" + n + "a OR b) AND (a OR " + n + "b) AND (" + n + "a OR " + n + "b)",
            "(a OR b)",
            "(" + n + "a OR b) AND (" + n + "b OR c) AND (" + n + "c OR " + n + "a)",
            "(a OR b) AND (" + n + "a OR c) AND (" + n + "b OR c) AND (" + n + "c OR " + n + "a)",
            "(" + n + "x OR y) AND (" + n + "y OR z) AND (" + n + "z OR " + n + "x) AND (x OR x)",
            "(a) AND (" + n + "a OR b) AND (" + n + "b OR c)",
        };
        bool[] satisfiableExpected = new bool[] { false, false, true, true, true, false, true };
        int testNumber = 2;
        for (int i = 0; i < texts.Length; i++)
        {
            testNumber++;
            List<string[]> parsed = TwoSat.ParseFormula(texts[i]);
            Dictionary<string, bool>? solved = TwoSat.Solve2Sat(parsed);
            bool ok = (solved == null) == (!satisfiableExpected[i]) && (solved == null || TwoSat.Satisfies(parsed, solved))
                    && satisfiableExpected[i] == TwoSat.IsSatisfiableByBruteForce(parsed);
            Check(testNumber, ok, texts[i] + " | Satisfiable: " + B(satisfiableExpected[i]) + ", Got: "
                    + (solved == null ? "False" : FmtAssignment(solved)));
        }

        testNumber++;
        Dictionary<string, bool>? empty = TwoSat.Solve2Sat(new List<string[]>());
        Check(testNumber, empty != null && empty.Count == 0,
                "an empty formula is trivially satisfied by the empty assignment");

        testNumber++;
        bool parserOk = SameClauses(TwoSat.ParseFormula("(NOT a OR !b) AND (~c or d)"), new string[][] { new[] { "~a", "~b" }, new[] { "~c", "d" } })
                && SameClauses(TwoSat.ParseFormula("(" + n + n + "a OR b)"), new string[][] { new[] { "a", "b" } });
        Check(testNumber, parserOk, "the parser accepts NOT, !, ~ and the negation sign (case-insensitive OR/AND, double negation)");

        testNumber++;
        List<string> accepted = new List<string>();
        foreach (string badText in new string[] { "", "(a OR b OR c)", "(a OR )", "(a AND)", "(a OR 3b)", "(a b)" })
        {
            try
            {
                TwoSat.ParseFormula(badText);
                accepted.Add(badText);
            }
            catch (ArgumentException)
            {
                // rejected, as required
            }
        }
        Check(testNumber, accepted.Count == 0,
                "malformed formulas (3-literal clause, empty parts, bad names) raise IllegalArgumentException | Accepted: "
                        + "[" + string.Join(", ", accepted) + "]");

        testNumber++;
        JavaRandom rng = new JavaRandom(141);
        int bad = 0;
        int satCount = 0;
        int unsatCount = 0;
        string[] signs = new string[] { "", "~" };
        int[] sizes = new int[] { 1, 2, 2, 2 };
        for (int round = 0; round < 3000; round++)
        {
            int vars = 1 + rng.NextInt(6);
            List<string[]> clauseList = new List<string[]>();
            int count = rng.NextInt(13);
            for (int c = 0; c < count; c++)
            {
                string[] literals = new string[sizes[rng.NextInt(sizes.Length)]];
                for (int k = 0; k < literals.Length; k++)
                {
                    literals[k] = signs[rng.NextInt(2)] + "v" + rng.NextInt(vars);
                }
                clauseList.Add(literals);
            }
            Dictionary<string, bool>? solved = TwoSat.Solve2Sat(clauseList);
            bool expectedSat = TwoSat.IsSatisfiableByBruteForce(clauseList);
            if (expectedSat)
            {
                satCount++;
            }
            else
            {
                unsatCount++;
            }
            if ((solved != null) != expectedSat || (solved != null && !TwoSat.Satisfies(clauseList, solved)))
            {
                bad++;
            }
        }
        Check(testNumber, bad == 0 && satCount > 300 && unsatCount > 300,
                "3000 seeded random 2-CNF formulas: satisfiable exactly when brute force says so, and every assignment "
                        + "returned really satisfies the formula (" + satCount + " satisfiable, " + unsatCount
                        + " not) | Bad: " + bad);

        testNumber++;
        int steps = 50_000;
        List<string[]> chain = new List<string[]>();                                  // x0 -> x1 -> ... -> x50000
        for (int i = 0; i < steps; i++)
        {
            chain.Add(new string[] { "~x" + i, "x" + (i + 1) });
        }
        List<string[]> forced = new List<string[]>(chain);
        forced.Add(new string[] { "x0" });
        Dictionary<string, bool>? forcedResult = TwoSat.Solve2Sat(forced);
        List<string[]> contradictory = new List<string[]>(forced);
        contradictory.Add(new string[] { "~x" + steps });
        Dictionary<string, bool>? contradiction = TwoSat.Solve2Sat(contradictory);
        bool allTrue = forcedResult != null;
        for (int i = 0; allTrue && i <= steps; i++)
        {
            allTrue = IsTrue(forcedResult, "x" + i);
        }
        Check(testNumber, allTrue && contradiction == null,
                "a 50000-step chain of implications (no recursion): x0 forces everything true, and adding 'not x50000' "
                        + "makes it unsatisfiable");

        return failures > 0 ? 1 : 0;
    }
}
