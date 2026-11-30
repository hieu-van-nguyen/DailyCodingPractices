/*
 * This problem was asked by Google.
 *
 * PageRank is an algorithm used by Google to rank the importance of different
 * websites. While there have been changes over the years, the central idea is
 * to assign each site a score based on the importance of other pages that
 * link to that page.
 *
 * More mathematically, suppose there are N sites, and each site i has a
 * certain count Ci of outgoing links. Then the score for a particular site Sj
 * is defined as :
 *
 * score(Sj) = (1 - d) / N + d * (score(Sx) / Cx+ score(Sy) / Cy+ ... +
 * score(Sz) / Cz))
 *
 * Here, Sx, Sy, ..., Sz denote the scores of all the other sites that have
 * outgoing links to Sj, and d is a damping factor, usually set to around
 * 0.85, used to model the probability that a user will stop searching.
 *
 * Given a directed graph of links between various websites, write a program
 * that calculates each site's page rank.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_PageRank;

/// <summary>Exact port of java.util.Random's 48-bit LCG (only what the tests need).</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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
}

/// <summary>Formatting helpers that reproduce Java's Double.toString / List.toString text.</summary>
public static class JavaFmt
{
    public static string JavaDouble(double v)
    {
        if (double.IsNaN(v))
        {
            return "NaN";
        }
        if (double.IsPositiveInfinity(v))
        {
            return "Infinity";
        }
        if (double.IsNegativeInfinity(v))
        {
            return "-Infinity";
        }
        if (v == 0)
        {
            return (1 / v < 0) ? "-0.0" : "0.0";
        }
        string r = v.ToString("R", CultureInfo.InvariantCulture);
        bool neg = r[0] == '-';
        if (neg)
        {
            r = r.Substring(1);
        }
        int exp = 0;
        int ePos = r.IndexOf('E');
        if (ePos >= 0)
        {
            exp = int.Parse(r.Substring(ePos + 1), CultureInfo.InvariantCulture);
            r = r.Substring(0, ePos);
        }
        int dot = r.IndexOf('.');
        string digits;
        int pointPos;
        if (dot >= 0)
        {
            digits = r.Substring(0, dot) + r.Substring(dot + 1);
            pointPos = dot;
        }
        else
        {
            digits = r;
            pointPos = r.Length;
        }
        pointPos += exp;
        int lead = 0;
        while (lead < digits.Length - 1 && digits[lead] == '0')
        {
            lead++;
        }
        digits = digits.Substring(lead);
        pointPos -= lead;
        digits = digits.TrimEnd('0');
        if (digits.Length == 0)
        {
            digits = "0";
        }
        int sci = pointPos - 1;
        string body;
        if (sci >= -3 && sci < 7)
        {
            if (pointPos <= 0)
            {
                body = "0." + new string('0', -pointPos) + digits;
            }
            else if (pointPos >= digits.Length)
            {
                body = digits + new string('0', pointPos - digits.Length) + ".0";
            }
            else
            {
                body = digits.Substring(0, pointPos) + "." + digits.Substring(pointPos);
            }
        }
        else
        {
            string fraction = digits.Length > 1 ? digits.Substring(1) : "0";
            body = digits.Substring(0, 1) + "." + fraction + "E" + sci.ToString(CultureInfo.InvariantCulture);
        }
        return neg ? "-" + body : body;
    }

    public static string DoubleList(IEnumerable<double> values)
    {
        return "[" + string.Join(", ", values.Select(v => JavaDouble(v))) + "]";
    }
}

/// <summary>Insertion-ordered map (like java.util.LinkedHashMap, no removals needed).</summary>
public sealed class LinkedMap<K, V> where K : notnull
{
    private readonly List<K> keys = new List<K>();
    private readonly Dictionary<K, V> map = new Dictionary<K, V>();

    public int Count
    {
        get { return keys.Count; }
    }

    public IReadOnlyList<K> Keys
    {
        get { return keys; }
    }

    public void Put(K key, V value)
    {
        if (!map.ContainsKey(key))
        {
            keys.Add(key);
        }
        map[key] = value;
    }

    public V this[K key]
    {
        get { return map[key]; }
    }

    public bool TryGetValue(K key, out V value)
    {
        return map.TryGetValue(key, out value!);
    }

    public override string ToString()
    {
        List<string> parts = new List<string>();
        foreach (K key in keys)
        {
            V value = map[key];
            string text = value is double dv ? JavaFmt.JavaDouble(dv) : (value?.ToString() ?? "null");
            parts.Add(key.ToString() + "=" + text);
        }
        return "{" + string.Join(", ", parts) + "}";
    }
}

public static class PageRank
{
    /// <summary>
    /// Power iteration on the prompt's formula. Start every site at 1 / N and repeatedly recompute
    /// score(j) = (1 - d) / N + d * sum(score(i) / C_i  for each i linking to j)
    /// until no score changes by more than tolerance. For d &lt; 1 the update is a contraction, so it
    /// converges to the unique fixed point.
    ///
    /// links maps a site to the sites it links to. Sites that appear only as targets are included.
    /// Repeated links count once, and a link from a site to itself is ignored (the prompt sums over OTHER sites).
    /// A "dangling" site with no outgoing links would otherwise leak its score away; the standard convention,
    /// used here, is to treat it as linking to every site equally, so scores always add up to 1.
    ///
    /// Returns {site: score} (ordered by the site's string form, like Python's sort by repr). The damping d
    /// must be in [0, 1), otherwise ArgumentException. Defaults: damping 0.85, tolerance 1e-12 and at most
    /// 100000 iterations (Java's overloads are folded into optional parameters).
    ///
    /// Time Complexity: O(iterations * (N + E))
    /// Space Complexity: O(N + E)
    /// </summary>
    public static LinkedMap<T, double> Pagerank<T, TColl>(IDictionary<T, TColl> links, double damping = 0.85,
        double tolerance = 1e-12, int maxIterations = 100_000)
        where T : notnull
        where TColl : IEnumerable<T>
    {
        if (!(0 <= damping && damping < 1))
        {
            throw new ArgumentException("damping must be in [0, 1)");
        }
        List<T> sites = SortedSites(links);
        int n = sites.Count;
        if (n == 0)
        {
            return new LinkedMap<T, double>();
        }
        int[][] outgoing = OutgoingIndices(links, sites);
        double[] scores = new double[n];
        Array.Fill(scores, 1.0 / n);
        for (int iteration = 0; iteration < maxIterations; iteration++)
        {
            double dangling = 0;
            for (int s = 0; s < n; s++)
            {
                if (outgoing[s].Length == 0)
                {
                    dangling += scores[s];
                }
            }
            double baseScore = (1 - damping) / n + damping * dangling / n;
            double[] next = new double[n];
            Array.Fill(next, baseScore);
            for (int s = 0; s < n; s++)
            {
                if (outgoing[s].Length > 0)
                {
                    double share = damping * scores[s] / outgoing[s].Length;
                    foreach (int target in outgoing[s])
                    {
                        next[target] += share;
                    }
                }
            }
            double change = 0;
            for (int s = 0; s < n; s++)
            {
                change = Math.Max(change, Math.Abs(next[s] - scores[s]));
            }
            scores = next;
            if (change < tolerance)
            {
                break;
            }
        }
        return ToMap(sites, scores);
    }

    /// <summary>
    /// Independent oracle: the scores are the solution of the linear system (I - d * M) s = (1 - d) / N * 1, with
    /// M the column-stochastic link matrix (dangling columns uniform). Solved by Gaussian elimination with
    /// partial pivoting, no iteration.
    /// </summary>
    public static LinkedMap<T, double> PagerankByLinearSolve<T, TColl>(IDictionary<T, TColl> links, double damping)
        where T : notnull
        where TColl : IEnumerable<T>
    {
        List<T> sites = SortedSites(links);
        int n = sites.Count;
        int[][] outgoing = OutgoingIndices(links, sites);
        double[][] matrix = new double[n][];
        for (int i = 0; i < n; i++)
        {
            matrix[i] = new double[n];
        }
        for (int column = 0; column < n; column++)
        {
            if (outgoing[column].Length > 0)
            {
                foreach (int target in outgoing[column])
                {
                    matrix[target][column] += 1.0 / outgoing[column].Length;
                }
            }
            else
            {
                for (int row = 0; row < n; row++)
                {
                    matrix[row][column] += 1.0 / n;
                }
            }
        }
        double[][] system = new double[n][];
        for (int r = 0; r < n; r++)
        {
            system[r] = new double[n + 1];
            for (int c = 0; c < n; c++)
            {
                system[r][c] = (r == c ? 1.0 : 0.0) - damping * matrix[r][c];
            }
            system[r][n] = (1 - damping) / n;
        }
        for (int col = 0; col < n; col++)
        {
            int pivot = col;
            for (int r = col + 1; r < n; r++)
            {
                if (Math.Abs(system[r][col]) > Math.Abs(system[pivot][col]))
                {
                    pivot = r;
                }
            }
            double[] swap = system[col];
            system[col] = system[pivot];
            system[pivot] = swap;
            for (int row = 0; row < n; row++)
            {
                if (row != col)
                {
                    double factor = system[row][col] / system[col][col];
                    for (int k = col; k <= n; k++)
                    {
                        system[row][k] -= factor * system[col][k];
                    }
                }
            }
        }
        double[] scores = new double[n];
        for (int i = 0; i < n; i++)
        {
            scores[i] = system[i][n] / system[i][i];
        }
        return ToMap(sites, scores);
    }

    /// <summary>All sites (sources and targets), ordered by string form (ties keep first-seen order).</summary>
    private static List<T> SortedSites<T, TColl>(IDictionary<T, TColl> links)
        where T : notnull
        where TColl : IEnumerable<T>
    {
        List<T> all = new List<T>();
        HashSet<T> seen = new HashSet<T>();
        foreach (T key in links.Keys)
        {
            if (seen.Add(key))
            {
                all.Add(key);
            }
        }
        foreach (TColl targets in links.Values)
        {
            foreach (T target in targets)
            {
                if (seen.Add(target))
                {
                    all.Add(target);
                }
            }
        }
        // OrderBy is a stable sort, like Java's List.sort.
        return all.OrderBy(site => site.ToString() ?? "", StringComparer.Ordinal).ToList();
    }

    /// <summary>For each site index, the distinct other sites (as indices) it links to.</summary>
    private static int[][] OutgoingIndices<T, TColl>(IDictionary<T, TColl> links, List<T> sites)
        where T : notnull
        where TColl : IEnumerable<T>
    {
        Dictionary<T, int> index = new Dictionary<T, int>();
        for (int i = 0; i < sites.Count; i++)
        {
            index[sites[i]] = i;
        }
        int[][] outgoing = new int[sites.Count][];
        for (int i = 0; i < sites.Count; i++)
        {
            List<int> distinct = new List<int>();
            HashSet<int> distinctSeen = new HashSet<int>();
            if (links.TryGetValue(sites[i], out TColl? targets) && targets != null)
            {
                foreach (T target in targets)
                {
                    int targetIndex = index[target];
                    if (i != targetIndex && distinctSeen.Add(targetIndex))
                    {
                        distinct.Add(targetIndex);
                    }
                }
            }
            outgoing[i] = distinct.ToArray();
        }
        return outgoing;
    }

    private static LinkedMap<T, double> ToMap<T>(List<T> sites, double[] scores)
        where T : notnull
    {
        LinkedMap<T, double> result = new LinkedMap<T, double>();
        for (int i = 0; i < sites.Count; i++)
        {
            result.Put(sites[i], scores[i]);
        }
        return result;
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

    private static bool IsClose(double a, double b, double tol)
    {
        return Math.Abs(a - b) <= Math.Max(1e-9 * Math.Max(Math.Abs(a), Math.Abs(b)), tol);
    }

    private static bool Close<T>(LinkedMap<T, double> a, LinkedMap<T, double> b, double tol = 1e-9)
        where T : notnull
    {
        if (!new HashSet<T>(a.Keys).SetEquals(b.Keys))
        {
            return false;
        }
        foreach (T key in a.Keys)
        {
            if (!IsClose(a[key], b[key], tol))
            {
                return false;
            }
        }
        return true;
    }

    private static double Total<T>(LinkedMap<T, double> scores)
        where T : notnull
    {
        double sum = 0;
        foreach (T key in scores.Keys)
        {
            sum += scores[key];
        }
        return sum;
    }

    private static LinkedMap<T, double> MapOf<T>(params (T key, double value)[] entries)
        where T : notnull
    {
        LinkedMap<T, double> map = new LinkedMap<T, double>();
        foreach ((T key, double value) in entries)
        {
            map.Put(key, value);
        }
        return map;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Dictionary<string, List<string>> twoSites = new Dictionary<string, List<string>>();
        twoSites["a"] = new List<string> { "b" };
        twoSites["b"] = new List<string> { "a" };
        LinkedMap<string, double> result = PageRank.Pagerank(twoSites);
        Check(1, Close(result, MapOf(("a", 0.5), ("b", 0.5))),
            "two sites linking to each other share the rank equally | Got: " + result);

        Dictionary<string, List<string>> links = new Dictionary<string, List<string>>();
        links["a"] = new List<string> { "b", "c" };
        links["b"] = new List<string> { "c" };
        links["c"] = new List<string> { "a" };
        result = PageRank.Pagerank(links);
        Check(2, IsClose(Total(result), 1, 1e-9) && result["c"] > result["a"] && result["a"] > result["b"],
            "a 3-site web: scores sum to 1, c (linked from both) first, then a, then b | Got: " + result);

        LinkedMap<string, double> first = result;
        double d = 0.85;
        bool ok = IsClose(first["a"], (1 - d) / 3 + d * first["c"], 1e-9)
            && IsClose(first["b"], (1 - d) / 3 + d * first["a"] / 2, 1e-9)
            && IsClose(first["c"], (1 - d) / 3 + d * (first["a"] / 2 + first["b"]), 1e-9);
        Check(3, ok, "the scores satisfy the prompt's formula exactly for every site");

        Check(4, PageRank.Pagerank(new Dictionary<string, List<string>>()).Count == 0, "no sites");

        Dictionary<string, List<string>> single = new Dictionary<string, List<string>>();
        single["x"] = new List<string>();
        Check(5, Close(PageRank.Pagerank(single), MapOf(("x", 1.0))), "a single site holds all the rank");

        Dictionary<string, List<string>> star = new Dictionary<string, List<string>>();
        star["hub"] = new List<string>();
        star["s1"] = new List<string> { "hub" };
        star["s2"] = new List<string> { "hub" };
        star["s3"] = new List<string> { "hub" };
        result = PageRank.Pagerank(star);
        Check(6, IsClose(Total(result), 1, 1e-9) && result["hub"] > 2 * result["s1"]
                && IsClose(result["s1"], result["s2"], 0),
            "a dangling hub (no outgoing links) keeps the total at 1 | Got: " + result);

        Dictionary<int, List<int>> ring = new Dictionary<int, List<int>>();
        LinkedMap<int, double> uniform = new LinkedMap<int, double>();
        for (int i = 0; i < 6; i++)
        {
            ring[i] = new List<int> { (i + 1) % 6 };
            uniform.Put(i, 1.0 / 6);
        }
        Check(7, Close(PageRank.Pagerank(ring), uniform), "a symmetric ring gives every site 1/6");

        Check(8, Close(PageRank.Pagerank(links, 0), MapOf(("a", 1.0 / 3), ("b", 1.0 / 3), ("c", 1.0 / 3))),
            "with damping 0 every site scores exactly 1/N");

        List<double> errors = new List<double>();
        foreach (double badDamping in new double[] { 1, 1.5, -0.1 })
        {
            try
            {
                PageRank.Pagerank(links, badDamping);
                errors.Add(badDamping);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(9, errors.Count == 0, "damping outside [0, 1) raises ArgumentException | Accepted: " + JavaFmt.DoubleList(errors));

        JavaRandom rng = new JavaRandom(143);
        double[] dampings = { 0.5, 0.85, 0.99 };
        int badRounds = 0;
        for (int round = 0; round < 200; round++)
        {
            int n = 1 + rng.NextInt(8);
            Dictionary<int, List<int>> data = new Dictionary<int, List<int>>();
            for (int i = 0; i < n; i++)
            {
                List<int> targets = new List<int>();
                int count = rng.NextInt(4);
                for (int k = 0; k < count; k++)
                {
                    targets.Add(rng.NextInt(n));
                }
                data[i] = targets;
            }
            double damping = dampings[rng.NextInt(dampings.Length)];
            LinkedMap<int, double> iterated = PageRank.Pagerank(data, damping);
            if (!Close(iterated, PageRank.PagerankByLinearSolve(data, damping), 1e-8) || !IsClose(Total(iterated), 1, 1e-8))
            {
                badRounds++;
            }
        }
        Check(10, badRounds == 0,
            "200 seeded random webs (dangling sites, self-links, repeats) match the direct linear-system solution and sum to 1 | Bad: "
                + badRounds);

        return failures > 0 ? 1 : 0;
    }
}
