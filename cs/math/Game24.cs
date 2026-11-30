/*
 * This problem was asked by Twitter.
 *
 * The 24 game is played as follows. You are given a list of four integers,
 * each between 1 and 9, in a fixed order. By placing the operators +, -, *,
 * and / between the numbers, and grouping them with parentheses, determine
 * whether it is possible to reach the value 24.
 *
 * For example, given the input [5, 2, 7, 8], you should return true, since (5
 * * 2 - 7) * 8 = 24.
 *
 * Write a function that plays the 24 game
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Numerics;

namespace Dcp_math_Game24;

/// <summary>
/// Exact rational number (BigInteger numerator / positive denominator, always in lowest terms), playing the
/// role of Python's fractions.Fraction. It has value-based Equals/GetHashCode so it can be a map key.
/// </summary>
public sealed class Fraction
{
    private readonly BigInteger num;
    private readonly BigInteger den;

    private Fraction(BigInteger numerator, BigInteger denominator)
    {
        if (denominator.Sign == 0)
        {
            throw new ArithmeticException("zero denominator");
        }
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
            n = BigInteger.Divide(n, g);
            d = BigInteger.Divide(d, g);
        }
        this.num = n;
        this.den = d;
    }

    public static Fraction Of(long value)
    {
        return new Fraction(new BigInteger(value), BigInteger.One);
    }

    public Fraction Plus(Fraction o)
    {
        return new Fraction(num * o.den + o.num * den, den * o.den);
    }

    public Fraction Minus(Fraction o)
    {
        return new Fraction(num * o.den - o.num * den, den * o.den);
    }

    public Fraction Times(Fraction o)
    {
        return new Fraction(num * o.num, den * o.den);
    }

    /// <summary>Division; a zero divisor throws ArithmeticException.</summary>
    public Fraction DividedBy(Fraction o)
    {
        return new Fraction(num * o.den, den * o.num);
    }

    public bool IsZero()
    {
        return num.Sign == 0;
    }

    public override bool Equals(object? o)
    {
        return o is Fraction f && num == f.num && den == f.den;
    }

    public override int GetHashCode()
    {
        return unchecked(31 * num.GetHashCode() + den.GetHashCode());
    }

    public override string ToString()
    {
        return den.IsOne
            ? num.ToString(CultureInfo.InvariantCulture)
            : num.ToString(CultureInfo.InvariantCulture) + "/" + den.ToString(CultureInfo.InvariantCulture);
    }
}

public static class Game24
{
    /// <summary>Insertion-ordered map from Fraction to expression text (stands in for Java's LinkedHashMap).</summary>
    private sealed class OrderedMap
    {
        private readonly List<Fraction> keys = new List<Fraction>();
        private readonly Dictionary<Fraction, string> map = new Dictionary<Fraction, string>();

        public void PutIfAbsent(Fraction key, string value)
        {
            if (!map.ContainsKey(key))
            {
                map[key] = value;
                keys.Add(key);
            }
        }

        public string? Get(Fraction key)
        {
            return map.TryGetValue(key, out string? value) ? value : null;
        }

        public List<KeyValuePair<Fraction, string>> Entries()
        {
            List<KeyValuePair<Fraction, string>> entries = new List<KeyValuePair<Fraction, string>>();
            foreach (Fraction key in keys)
            {
                entries.Add(new KeyValuePair<Fraction, string>(key, map[key]));
            }
            return entries;
        }
    }

    /**
     * The numbers keep their order, so every expression is a way of cutting the sequence into a left part and a
     * right part, combining each into a value, and applying one operator to the pair: an interval DP. For each run
     * numbers[i..j] collect the SET of values it can produce; the values of a run are {l op r} for every split k,
     * every l in values(i..k), every r in values(k+1..j), and every operator. All arithmetic uses exact Fractions
     * (so 8 / (3 - 8 / 3) = 24 works with no rounding), and a division by zero is skipped.
     *
     * Works for any length (not just four) and any target. Returns a fully parenthesised string such as
     * '(((5 * 2) - 7) * 8)' for one solution, or null if impossible. The solution found is the one reached first,
     * not necessarily the simplest.
     *
     * Time Complexity: grows quickly with n (Catalan-many groupings); fine for n = 4
     * Space Complexity: O(number of distinct values)
     */
    public static string? Solve24(int[] numbers, int target)
    {
        int n = numbers.Length;
        if (n == 0)
        {
            return null;
        }
        // values[i, j] maps a reachable value to an expression string producing it (insertion-ordered)
        OrderedMap?[,] values = new OrderedMap?[n, n];
        for (int i = 0; i < n; i++)
        {
            OrderedMap single = new OrderedMap();
            single.PutIfAbsent(Fraction.Of(numbers[i]), numbers[i].ToString(CultureInfo.InvariantCulture));
            values[i, i] = single;
        }
        for (int length = 2; length <= n; length++)
        {
            for (int i = 0; i + length <= n; i++)
            {
                int j = i + length - 1;
                OrderedMap found = new OrderedMap();
                for (int k = i; k < j; k++)
                {
                    foreach (KeyValuePair<Fraction, string> left in values[i, k]!.Entries())
                    {
                        foreach (KeyValuePair<Fraction, string> right in values[k + 1, j]!.Entries())
                        {
                            Fraction l = left.Key;
                            Fraction r = right.Key;
                            found.PutIfAbsent(l.Plus(r), "(" + left.Value + " + " + right.Value + ")");
                            found.PutIfAbsent(l.Minus(r), "(" + left.Value + " - " + right.Value + ")");
                            found.PutIfAbsent(l.Times(r), "(" + left.Value + " * " + right.Value + ")");
                            if (!r.IsZero())
                            {
                                found.PutIfAbsent(l.DividedBy(r), "(" + left.Value + " / " + right.Value + ")");
                            }
                        }
                    }
                }
                values[i, j] = found;
            }
        }
        return values[0, n - 1]!.Get(Fraction.Of(target));
    }

    public static string? Solve24(int[] numbers)
    {
        return Solve24(numbers, 24);
    }

    /// <summary>The yes/no answer the prompt asks for.</summary>
    public static bool CanMake24(int[] numbers)
    {
        return Solve24(numbers) != null;
    }

    /// <summary>
    /// Independent oracle: repeatedly replace two ADJACENT values by the result of an operation on them (a
    /// different search from the interval DP), until one value is left.
    /// </summary>
    public static bool CanReachByMerging(List<Fraction> values, Fraction target)
    {
        if (values.Count == 1)
        {
            return values[0].Equals(target);
        }
        for (int i = 0; i < values.Count - 1; i++)
        {
            Fraction a = values[i];
            Fraction b = values[i + 1];
            List<Fraction> results = new List<Fraction> { a.Plus(b), a.Minus(b), a.Times(b) };
            if (!b.IsZero())
            {
                results.Add(a.DividedBy(b));
            }
            foreach (Fraction result in results)
            {
                List<Fraction> merged = new List<Fraction>(values.GetRange(0, i));
                merged.Add(result);
                merged.AddRange(values.GetRange(i + 2, values.Count - (i + 2)));
                if (CanReachByMerging(merged, target))
                {
                    return true;
                }
            }
        }
        return false;
    }

    public static bool CanReachByMerging(List<Fraction> values)
    {
        return CanReachByMerging(values, Fraction.Of(24));
    }

    /// <summary>Evaluates a fully parenthesised expression string as produced above (digits, + - * / and brackets), exactly.</summary>
    public static Fraction Evaluate(string expression)
    {
        string[] tokens = expression.Replace("(", " ( ").Replace(")", " ) ").Trim()
            .Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
        int[] position = { 0 };
        return Parse(tokens, position);
    }

    private static Fraction Parse(string[] tokens, int[] position)
    {
        string token = tokens[position[0]++];
        if (token != "(")
        {
            return Fraction.Of(long.Parse(token, CultureInfo.InvariantCulture));
        }
        Fraction left = Parse(tokens, position);
        string op = tokens[position[0]++];
        Fraction right = Parse(tokens, position);
        position[0]++;                                          // the closing bracket
        switch (op)
        {
            case "+":
                return left.Plus(right);
            case "-":
                return left.Minus(right);
            case "*":
                return left.Times(right);
            default:
                return left.DividedBy(right);
        }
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

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    private static string JavaBool(bool b)
    {
        return b ? "true" : "false";
    }

    private static List<Fraction> Fractions(int[] numbers)
    {
        List<Fraction> result = new List<Fraction>();
        foreach (int x in numbers)
        {
            result.Add(Fraction.Of(x));
        }
        return result;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string? expression = Game24.Solve24(new int[] { 5, 2, 7, 8 });
        Check(1, expression != null && Game24.Evaluate(expression).Equals(Fraction.Of(24)),
            "prompt example [5, 2, 7, 8] | Got: " + (expression ?? "null"));

        int[][] numberLists = new int[][]
        {
            new int[] { 8, 8, 3, 3 }, new int[] { 4, 7, 8, 8 }, new int[] { 1, 1, 1, 1 }, new int[] { 6, 6, 6, 6 },
            new int[] { 1, 2, 3, 4 }, new int[] { 9, 9, 9, 9 },
            new int[] { 3, 3, 8, 8 },                   // 8 / (3 - 8 / 3) needs the order 8, 3, 8, 3: the fixed order matters
            new int[] { 8, 3, 8, 3 },                   // 8 / (3 - 8 / 3) = 24
            new int[] { 1, 5, 5, 5 },                   // (5 - 1/5) * 5 would need 1 in the middle
            new int[] { 5, 1, 5, 5 },
        };
        bool[] expecteds = { false, true, false, true, true, false, false, true, false, true };
        int number = 1;
        for (int i = 0; i < numberLists.Length; i++)
        {
            number++;
            bool result = Game24.CanMake24(numberLists[i]);
            bool oracle = Game24.CanReachByMerging(Fractions(numberLists[i]));
            Check(number, result == expecteds[i] && expecteds[i] == oracle, Fmt(numberLists[i])
                + " | Expected: " + JavaBool(expecteds[i]) + ", Got: " + JavaBool(result)
                + ", adjacent-merge search: " + JavaBool(oracle));
        }

        number++;
        List<string> bad = new List<string>();
        int solvable = 0;
        int[] numbers = new int[4];
        for (int code = 0; code < 6561; code++)
        {
            int c = code;
            for (int p = 3; p >= 0; p--)
            {
                numbers[p] = c % 9 + 1;
                c /= 9;
            }
            string? solution = Game24.Solve24(numbers);
            if (solution != null)
            {
                solvable++;
            }
            if ((solution != null) != Game24.CanReachByMerging(Fractions(numbers)))
            {
                bad.Add(Fmt(numbers));
            }
            else if (solution != null && !Game24.Evaluate(solution).Equals(Fraction.Of(24)))
            {
                bad.Add(Fmt(numbers) + " " + solution);
            }
        }
        Check(number, bad.Count == 0 && 1000 < solvable && solvable < 6561,
            "all 6561 inputs of four digits 1-9: same verdict as the independent search, and every expression "
            + "returned evaluates to 24 (" + solvable + " solvable) | Bad: " + Fmt(bad.GetRange(0, Math.Min(2, bad.Count))));

        number++;
        Check(number, Game24.Solve24(new int[] { 12 }) == null && "24" == Game24.Solve24(new int[] { 24 })
            && Game24.Solve24(new int[0]) == null,
            "one number or none");

        number++;
        Check(number, !Game24.CanMake24(new int[] { 2, 3, 5 }) && Game24.Solve24(new int[] { 2, 3, 5 }, 25) != null,
            "other lengths and targets work (2, 3, 5 cannot give 24 but can give 25)");

        return failures > 0 ? 1 : 0;
    }
}
