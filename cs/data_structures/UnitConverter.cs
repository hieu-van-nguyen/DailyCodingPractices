/*
 * This problem was asked by Jane Street.
 *
 * The United States uses the imperial system of weights and measures, which
 * means that there are many different, seemingly arbitrary units to measure
 * distance. There are 12 inches in a foot, 3 feet in a yard, 22 yards in a
 * chain, and so on.
 *
 * Create a data structure that can efficiently convert a certain quantity of
 * one unit to the correct amount of any other unit. You should also allow for
 * additional units to be added to the system.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Numerics;

namespace Dcp_data_structures_UnitConverter;

/// <summary>Stand-in for java.util.NoSuchElementException (tests distinguish it from ArgumentException).</summary>
public class NoSuchElementException : Exception
{
    public NoSuchElementException(string message) : base(message)
    {
    }
}

/// <summary>Exact port of java.util.Random's 48-bit linear congruential generator.</summary>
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
            r = (int)((bound * (long)r) >> 31);
        }
        else
        {
            int u = r;
            while (true)
            {
                r = u % bound;
                if (unchecked(u - r + m) >= 0)
                {
                    break;
                }
                u = Next(31);
            }
        }
        return r;
    }

    /// <summary>Collections.shuffle(list, rnd): for i = size down to 2, swap(i - 1, nextInt(i)).</summary>
    public void Shuffle<T>(List<T> list)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = NextInt(i);
            T temp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = temp;
        }
    }
}

/// <summary>
/// Converts between units that are related by fixed ratios, with units added one relationship at a time:
/// AddRelation("foot", 12, "inch") records that 1 foot = 12 inch.
///
/// Structure: a weighted union-find forest. Every unit points to a parent and stores ratio, the number
/// of PARENT units in one of itself. Units in the same family share a root, and the product of ratios along a
/// unit's path to the root says how many roots equal one of it. A conversion is then just two such products
/// divided: quantity * (from -> root) / (to -> root). Path compression flattens the paths as they are traversed, so
/// repeated conversions are close to O(1) (amortised O(alpha(n)), without having to search a graph for a route
/// each time).
///
/// Everything is kept as exact Fractions, so converting 1 mile to inches and back returns exactly 1,
/// with no floating point drift. Adding a relationship that joins two existing families merges them; one that
/// contradicts what is already known (for example 1 foot = 13 inch) throws ArgumentException, as
/// does a non-positive ratio. An unknown unit throws NoSuchElementException.
/// </summary>
public class UnitConverter
{
    /// <summary>
    /// Exact rational number (BigInteger numerator / positive denominator, always in lowest terms); it plays the
    /// role of Python's fractions.Fraction.
    /// </summary>
    public sealed class Fraction : IComparable<Fraction>, IEquatable<Fraction>
    {
        public static readonly Fraction Zero = new Fraction(BigInteger.Zero, BigInteger.One);
        public static readonly Fraction One = new Fraction(BigInteger.One, BigInteger.One);

        private readonly BigInteger num;
        private readonly BigInteger den;

        private Fraction(BigInteger numerator, BigInteger denominator)
        {
            BigInteger n = numerator;
            BigInteger d = denominator;
            if (d.Sign < 0)
            {
                n = BigInteger.Negate(n);
                d = BigInteger.Negate(d);
            }
            BigInteger g = BigInteger.GreatestCommonDivisor(n, d);
            if (g.Sign != 0 && !g.IsOne)
            {
                n = n / g;
                d = d / g;
            }
            this.num = n;
            this.den = d;
        }

        /// <summary>Builds numerator / denominator; a zero denominator throws ArithmeticException.</summary>
        public static Fraction Of(long numerator, long denominator)
        {
            if (denominator == 0)
            {
                throw new ArithmeticException("zero denominator");
            }
            return new Fraction(new BigInteger(numerator), new BigInteger(denominator));
        }

        public static Fraction Of(long value)
        {
            return new Fraction(new BigInteger(value), BigInteger.One);
        }

        public static Fraction Of(BigInteger value)
        {
            return new Fraction(value, BigInteger.One);
        }

        public Fraction Multiply(Fraction other)
        {
            return new Fraction(num * other.num, den * other.den);
        }

        /// <summary>A zero divisor throws ArithmeticException.</summary>
        public Fraction Divide(Fraction other)
        {
            if (other.num.Sign == 0)
            {
                throw new ArithmeticException("division by zero");
            }
            return new Fraction(num * other.den, den * other.num);
        }

        public int Signum()
        {
            return num.Sign;
        }

        public int CompareTo(Fraction? other)
        {
            if (other is null)
            {
                return 1;
            }
            return (num * other.den).CompareTo(other.num * den);
        }

        public bool Equals(Fraction? other)
        {
            return other is not null && num == other.num && den == other.den;
        }

        public override bool Equals(object? obj)
        {
            return obj is Fraction other && Equals(other);
        }

        public override int GetHashCode()
        {
            return HashCode.Combine(num, den);
        }

        public override string ToString()
        {
            string numText = num.ToString(CultureInfo.InvariantCulture);
            return den.IsOne ? numText : numText + "/" + den.ToString(CultureInfo.InvariantCulture);
        }
    }

    private readonly Dictionary<string, string> parent = new Dictionary<string, string>();
    // how many of the parent unit equal ONE of this unit
    private readonly Dictionary<string, Fraction> ratio = new Dictionary<string, Fraction>();

    public bool Contains(string unit)
    {
        return parent.ContainsKey(unit);
    }

    /// <summary>All known units in sorted order.</summary>
    public List<string> Units()
    {
        return new List<string>(new SortedSet<string>(parent.Keys, StringComparer.Ordinal));
    }

    /// <summary>Adds a unit with no relationships yet (it can only convert to itself until related to another).</summary>
    public void AddUnit(string unit)
    {
        if (!parent.ContainsKey(unit))
        {
            parent[unit] = unit;
            ratio[unit] = Fraction.One;
        }
    }

    /// <summary>Returns the root of the unit's family and flattens the path (iteratively, so very long chains are fine).</summary>
    private string Find(string unit)
    {
        if (!parent.ContainsKey(unit))
        {
            throw new NoSuchElementException("unknown unit '" + unit + "'");
        }
        List<string> path = new List<string>();
        string current = unit;
        while (parent[current] != current)
        {
            path.Add(current);
            current = parent[current];
        }
        string root = current;
        Fraction running = Fraction.One;
        for (int i = path.Count - 1; i >= 0; i--)                  // from the node nearest the root outward
        {
            string node = path[i];
            running = running.Multiply(ratio[node]);
            ratio[node] = running;
            parent[node] = root;
        }
        return root;
    }

    /// <summary>The unit's root and how many roots equal one of that unit.</summary>
    private record RootRatio(string Root, Fraction InRoots);

    private RootRatio ToRoot(string unit)
    {
        string root = Find(unit);
        return new RootRatio(root, unit == root ? Fraction.One : ratio[unit]);
    }

    public void AddRelation(string unit, long amount, string other)
    {
        AddRelation(unit, Fraction.Of(amount), other);
    }

    /// <summary>Records that 1 unit = amount other. Either unit may be new.</summary>
    public void AddRelation(string unit, Fraction amount, string other)
    {
        if (amount.Signum() <= 0)
        {
            throw new ArgumentException("the ratio must be positive");
        }
        AddUnit(unit);
        AddUnit(other);
        RootRatio u = ToRoot(unit);
        RootRatio o = ToRoot(other);
        if (u.Root == o.Root)
        {
            if (!u.InRoots.Equals(amount.Multiply(o.InRoots)))
            {
                throw new ArgumentException("1 " + unit + " = " + amount + " " + other
                        + " contradicts the ratios already known");
            }
            return;
        }
        // Attach unit's root under other's root. One unit root equals (amount * otherInRoots / unitInRoots) other roots.
        parent[u.Root] = o.Root;
        ratio[u.Root] = amount.Multiply(o.InRoots).Divide(u.InRoots);
    }

    public Fraction Convert(long quantity, string fromUnit, string toUnit)
    {
        return Convert(Fraction.Of(quantity), fromUnit, toUnit);
    }

    /// <summary>
    /// quantity of fromUnit expressed in toUnit, as an exact Fraction.
    /// NoSuchElementException if a unit is unknown; ArgumentException if the two units are
    /// not related (for example a length and a weight).
    /// </summary>
    public Fraction Convert(Fraction quantity, string fromUnit, string toUnit)
    {
        RootRatio from = ToRoot(fromUnit);
        RootRatio to = ToRoot(toUnit);
        if (from.Root != to.Root)
        {
            throw new ArgumentException("'" + fromUnit + "' and '" + toUnit + "' are not related");
        }
        return quantity.Multiply(from.InRoots).Divide(to.InRoots);
    }

    /// <summary>The chain of units from the prompt, extended with furlongs and miles.</summary>
    public static UnitConverter ImperialLengths()
    {
        UnitConverter converter = new UnitConverter();
        converter.AddRelation("foot", 12, "inch");
        converter.AddRelation("yard", 3, "foot");
        converter.AddRelation("chain", 22, "yard");
        converter.AddRelation("furlong", 10, "chain");
        converter.AddRelation("mile", 8, "furlong");
        return converter;
    }

    /// <summary>One raw relationship: 1 unit = amount other.</summary>
    public record Relation(string Unit, Fraction Amount, string Other);

    private record Edge(string To, Fraction Factor);

    private record Step(string Unit, Fraction Value);

    /// <summary>
    /// Independent oracle: keep the raw relations as a graph (1 a = r b gives the edge a -> b with factor r and
    /// b -> a with 1/r) and multiply the factors along a path found by depth-first search.
    /// </summary>
    public static Fraction ConvertBySearch(List<Relation> relations, Fraction quantity, string fromUnit, string toUnit)
    {
        Dictionary<string, List<Edge>> graph = new Dictionary<string, List<Edge>>();
        foreach (Relation r in relations)
        {
            List<Edge>? forward;
            if (!graph.TryGetValue(r.Unit, out forward))
            {
                forward = new List<Edge>();
                graph[r.Unit] = forward;
            }
            forward.Add(new Edge(r.Other, r.Amount));
            List<Edge>? backward;
            if (!graph.TryGetValue(r.Other, out backward))
            {
                backward = new List<Edge>();
                graph[r.Other] = backward;
            }
            backward.Add(new Edge(r.Unit, Fraction.One.Divide(r.Amount)));
        }
        Stack<Step> stack = new Stack<Step>();
        stack.Push(new Step(fromUnit, quantity));
        HashSet<string> seen = new HashSet<string>();
        seen.Add(fromUnit);
        while (stack.Count > 0)
        {
            Step step = stack.Pop();
            if (step.Unit == toUnit)
            {
                return step.Value;
            }
            List<Edge>? edges;
            if (graph.TryGetValue(step.Unit, out edges))
            {
                foreach (Edge edge in edges)
                {
                    if (seen.Add(edge.To))
                    {
                        stack.Push(new Step(edge.To, step.Value.Multiply(edge.Factor)));
                    }
                }
            }
        }
        throw new ArgumentException("not related");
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

    private static UnitConverter.Fraction F(long n)
    {
        return UnitConverter.Fraction.Of(n);
    }

    private static UnitConverter.Fraction F(long n, long d)
    {
        return UnitConverter.Fraction.Of(n, d);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        UnitConverter imperial = UnitConverter.ImperialLengths();
        Check(1, imperial.Convert(1, "foot", "inch").Equals(F(12)) && imperial.Convert(1, "yard", "foot").Equals(F(3))
                && imperial.Convert(1, "chain", "yard").Equals(F(22)),
                "the prompt's relationships: 12 in/ft, 3 ft/yd, 22 yd/chain");
        Check(2, imperial.Convert(1, "mile", "inch").Equals(F(63360)) && imperial.Convert(1, "mile", "foot").Equals(F(5280)),
                "chaining: a mile is 5280 feet and 63360 inches");
        Check(3, imperial.Convert(63360, "inch", "mile").Equals(F(1)) && imperial.Convert(5280, "foot", "mile").Equals(F(1)),
                "the reverse direction is exact (no floating point drift)");
        Check(4, imperial.Convert(1, "inch", "chain").Equals(F(1, 792)) && imperial.Convert(3, "yard", "yard").Equals(F(3)),
                "one inch is exactly 1/792 chain, and a unit converts to itself");

        imperial.AddRelation("rod", F(11, 2), "yard");
        imperial.AddRelation("league", 3, "mile");
        Check(5, imperial.Convert(4, "rod", "foot").Equals(F(66)) && imperial.Convert(1, "league", "foot").Equals(F(15840))
                && imperial.Convert(1, "chain", "rod").Equals(F(4)),
                "units can be added later, by relating them to any unit already known (rod = 5.5 yd, league = 3 mi)");

        UnitConverter weights = new UnitConverter();
        weights.AddRelation("pound", 16, "ounce");
        weights.AddRelation("stone", 14, "pound");
        weights.AddRelation("ton", 160, "stone");
        bool ok = weights.Convert(1, "ton", "ounce").Equals(F(35840));
        bool unrelated;
        try
        {
            weights.Convert(1, "pound", "inch");
            unrelated = false;
        }
        catch (NoSuchElementException)
        {
            unrelated = true;
        }
        Check(6, ok && unrelated, "weights work too, and an unknown unit throws NoSuchElementException");

        UnitConverter separate = new UnitConverter();
        separate.AddRelation("foot", 12, "inch");
        separate.AddRelation("pound", 16, "ounce");
        try
        {
            separate.Convert(1, "foot", "ounce");
            unrelated = false;
        }
        catch (ArgumentException)
        {
            unrelated = true;
        }
        separate.AddRelation("hand", 4, "inch");
        ok = separate.Convert(3, "foot", "hand").Equals(F(9)) && unrelated;
        Check(7, ok, "unrelated families throw IllegalArgumentException until a relationship links them (here the "
                + "families stay apart, then a new unit joins one)");

        UnitConverter merge = new UnitConverter();
        merge.AddRelation("b", 2, "a");
        merge.AddRelation("d", 3, "c");
        merge.AddRelation("c", 5, "a");           // joins the two families: 1 c = 5 a, so 1 d = 15 a and 1 b = 2 a
        ok = merge.Convert(1, "d", "b").Equals(F(15, 2)) && merge.Convert(1, "b", "d").Equals(F(2, 15));
        Check(8, ok, "a relationship between two existing families merges them (1 d = 7.5 b)");

        List<Action> badActions = new List<Action>();
        badActions.Add(() => imperial.AddRelation("foot", 13, "inch"));
        badActions.Add(() => imperial.AddRelation("inch", 2, "foot"));
        badActions.Add(() => imperial.AddRelation("yard", 0, "foot"));
        badActions.Add(() => imperial.AddRelation("yard", -3, "foot"));
        badActions.Add(() => imperial.AddRelation("mile", 5000, "foot"));
        List<string> errors = new List<string>();
        foreach (Action action in badActions)
        {
            try
            {
                action();
                errors.Add("accepted");
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        ok = errors.Count == 0 && imperial.Convert(1, "foot", "inch").Equals(F(12))
                && imperial.Convert(1, "mile", "foot").Equals(F(5280));
        Check(9, ok, "contradictory or non-positive relationships throw IllegalArgumentException and leave the "
                + "existing ratios intact");

        JavaRandom rng = new JavaRandom(136);
        List<string> bad = new List<string>();
        for (int round = 0; round < 300; round++)
        {
            int count = 2 + rng.NextInt(8);
            List<string> names = new List<string>();
            Dictionary<string, UnitConverter.Fraction> hiddenSize = new Dictionary<string, UnitConverter.Fraction>();          // each unit's hidden size
            for (int i = 0; i < count; i++)
            {
                names.Add("u" + i);
                hiddenSize["u" + i] = F(1 + rng.NextInt(12), 1 + rng.NextInt(12));
            }
            UnitConverter converter = new UnitConverter();
            List<UnitConverter.Relation> relations = new List<UnitConverter.Relation>();
            List<string> order = new List<string>(names);
            rng.Shuffle(order);
            for (int index = 1; index < order.Count; index++)
            {
                string unit = order[index];
                string other = order[rng.NextInt(index)];
                UnitConverter.Fraction r = hiddenSize[unit].Divide(hiddenSize[other]);
                relations.Add(new UnitConverter.Relation(unit, r, other));
                converter.AddRelation(unit, r, other);
            }
            for (int extra = 0; extra < 5; extra++)               // extra, consistent relationships between known units
            {
                int i = rng.NextInt(count);
                int j = (i + 1 + rng.NextInt(count - 1)) % count;
                string unit = names[i];
                string other = names[j];
                converter.AddRelation(unit, hiddenSize[unit].Divide(hiddenSize[other]), other);
            }
            for (int q = 0; q < 20; q++)
            {
                int i = rng.NextInt(count);
                int j = (i + 1 + rng.NextInt(count - 1)) % count;
                string a = names[i];
                string b = names[j];
                UnitConverter.Fraction quantity = F(1 + rng.NextInt(50), 1 + rng.NextInt(7));
                UnitConverter.Fraction got = converter.Convert(quantity, a, b);
                if (!got.Equals(UnitConverter.ConvertBySearch(relations, quantity, a, b))
                        || !got.Equals(quantity.Multiply(hiddenSize[a]).Divide(hiddenSize[b])))
                {
                    bad.Add(a + "->" + b);
                }
            }
        }
        Check(10, bad.Count == 0, "300 seeded random unit systems (added in random order, with consistent extras): "
                + "every conversion equals both a graph search and the hidden true ratio | Bad: "
                + "[" + string.Join(", ", bad.GetRange(0, Math.Min(2, bad.Count))) + "]");

        UnitConverter chain = new UnitConverter();
        for (int i = 1; i < 20_000; i++)
        {
            chain.AddRelation("u" + i, 2, "u" + (i - 1));
        }
        BigInteger power = BigInteger.Pow(new BigInteger(2), 19999);
        ok = chain.Convert(1, "u19999", "u0").Equals(UnitConverter.Fraction.Of(power))
                && chain.Convert(UnitConverter.Fraction.Of(power), "u0", "u19999").Equals(F(1));
        Check(11, ok, "a chain of 20000 units converts end to end (and the paths get compressed on the way)");

        return failures > 0 ? 1 : 0;
    }
}
