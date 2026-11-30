/*
 * This problem was asked by Google.
 *
 * You are given a series of arithmetic equations as a string, such as:
 *
 * ```
 * y = x + 1
 * 5 = x + 3
 * 10 = z + y + 2
 * ```
 *
 * The equations use addition only and are separated by newlines. Return a mapping of all variables to their values. If it's not possible, then return null.
 *
 * In this example, you should return:
 *
 * ```
 * {
 *   x: 2,
 *   y: 3,
 *   z: 5
 * }
 * ```
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;
using System.Text.RegularExpressions;

namespace Dcp_math_SolveAdditionEquations;

/// <summary>The exact java.util.Random 48-bit linear congruential generator.</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & Mask;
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

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
    }
}

/// <summary>
/// Exact rational number (BigInteger numerator / positive denominator, always in lowest terms); it plays the
/// role of Python's fractions.Fraction. A whole value prints as a plain integer ("3"), others as
/// "3/2". (Python returned an int for whole values and a Fraction otherwise; here every value is a Fraction,
/// and IsInteger() tells the two apart.)
/// </summary>
public sealed class Fraction
{
    public static readonly Fraction Zero = new Fraction(BigInteger.Zero, BigInteger.One);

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
        if (g.Sign != 0 && !g.Equals(BigInteger.One))
        {
            n = BigInteger.Divide(n, g);
            d = BigInteger.Divide(d, g);
        }
        this.num = n;
        this.den = d;
    }

    public static Fraction Of(BigInteger value)
    {
        return new Fraction(value, BigInteger.One);
    }

    public static Fraction Of(long value)
    {
        return Of(new BigInteger(value));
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

    public Fraction Minus(Fraction other)
    {
        return new Fraction(num * other.den - other.num * den, den * other.den);
    }

    public Fraction Times(Fraction other)
    {
        return new Fraction(num * other.num, den * other.den);
    }

    public Fraction Divide(Fraction other)
    {
        if (other.num.Sign == 0)
        {
            throw new ArithmeticException("division by zero");
        }
        return new Fraction(num * other.den, den * other.num);
    }

    public bool IsZero()
    {
        return num.Sign == 0;
    }

    public bool IsInteger()
    {
        return den.Equals(BigInteger.One);
    }

    public override bool Equals(object? o)
    {
        return o is Fraction other && num.Equals(other.num) && den.Equals(other.den);
    }

    public override int GetHashCode()
    {
        return unchecked(31 * num.GetHashCode() + den.GetHashCode());
    }

    public override string ToString()
    {
        string numText = num.ToString(CultureInfo.InvariantCulture);
        if (IsInteger())
        {
            return numText;
        }
        return numText + "/" + den.ToString(CultureInfo.InvariantCulture);
    }
}

public static class SolveAdditionEquations
{
    /// <summary>One parsed side of an equation: variable coefficients plus a constant.</summary>
    private record Side(Dictionary<string, long> Coefficients, BigInteger Constant);

    private static bool IsIdentifier(string term)
    {
        if (term.Length == 0 || !(char.IsLetter(term[0]) || term[0] == '_'))
        {
            return false;
        }
        for (int i = 1; i < term.Length; i++)
        {
            if (!(char.IsLetterOrDigit(term[i]) || term[i] == '_'))
            {
                return false;
            }
        }
        return true;
    }

    private static bool IsInteger(string term)
    {
        int start = (term.StartsWith("-", StringComparison.Ordinal) || term.StartsWith("+", StringComparison.Ordinal)) ? 1 : 0;
        if (term.Length == start)
        {
            return false;
        }
        for (int i = start; i < term.Length; i++)
        {
            if (term[i] < '0' || term[i] > '9')
            {
                return false;
            }
        }
        return true;
    }

    /// <summary>Parses 'a + b + 3' into coefficients and a constant.</summary>
    private static Side ParseSide(string side)
    {
        Dictionary<string, long> coefficients = new Dictionary<string, long>();
        BigInteger constant = BigInteger.Zero;
        foreach (string raw in side.Split('+'))
        {
            string term = raw.Trim();
            if (term.Length == 0)
            {
                throw new ArgumentException("empty term");
            }
            if (IsInteger(term))
            {
                string digits = term.StartsWith("+", StringComparison.Ordinal) ? term.Substring(1) : term;
                constant = constant + BigInteger.Parse(digits, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture);
            }
            else if (IsIdentifier(term))
            {
                coefficients[term] = coefficients.GetValueOrDefault(term) + 1L;
            }
            else
            {
                throw new ArgumentException("invalid term '" + term + "'");
            }
        }
        return new Side(coefficients, constant);
    }

    private static List<string> NonBlankLines(string text)
    {
        List<string> lines = new List<string>();
        // Java's \R: CRLF or any single line terminator.
        foreach (string line in Regex.Split(text, "\\r\\n|[\\n\\u000B\\u000C\\r\\u0085\\u2028\\u2029]"))
        {
            if (!string.IsNullOrWhiteSpace(line))
            {
                lines.Add(line);
            }
        }
        return lines;
    }

    /// <summary>
    /// Every line 'left = right' is a linear equation. Moving all variables to the left and constants to the
    /// right gives a row of coefficients and a right-hand side; a variable repeated in a line (x + x) gets
    /// coefficient 2 and one on both sides cancels. The rows are reduced with exact Gaussian elimination over
    /// Fractions (no rounding):
    /// <list type="bullet">
    /// <item>a row 0 = nonzero means the equations contradict each other: null;</item>
    /// <item>after elimination every variable needs its own pivot, otherwise its value is not determined
    /// (x + y = 3 alone): null.</item>
    /// </list>
    /// Otherwise return {variable: value} sorted by name (a SortedDictionary); a value is a Fraction
    /// that prints as an integer when whole (2x = 3 gives 3/2). Blank lines are ignored; a line that is not
    /// 'sum = sum' throws ArgumentException. An input with no equations has no variables and
    /// returns an empty map.
    ///
    /// Time Complexity: O(E * V^2) for E equations and V variables
    /// Space Complexity: O(E * V)
    /// </summary>
    public static IReadOnlyDictionary<string, Fraction>? SolveEquations(string text)
    {
        List<Dictionary<string, long>> rowCoefficients = new List<Dictionary<string, long>>();
        List<BigInteger> rowConstants = new List<BigInteger>();
        SortedSet<string> names = new SortedSet<string>(StringComparer.Ordinal);
        foreach (string line in NonBlankLines(text))
        {
            int equalsSigns = 0;
            for (int i = 0; i < line.Length; i++)
            {
                if (line[i] == '=')
                {
                    equalsSigns++;
                }
            }
            if (equalsSigns != 1)
            {
                throw new ArgumentException("expected exactly one '=' in '" + line + "'");
            }
            int at = line.IndexOf('=');
            Side left = ParseSide(line.Substring(0, at));
            Side right = ParseSide(line.Substring(at + 1));
            Dictionary<string, long> coefficients = new Dictionary<string, long>(left.Coefficients);
            foreach (KeyValuePair<string, long> entry in right.Coefficients)
            {
                coefficients[entry.Key] = coefficients.GetValueOrDefault(entry.Key) + (-entry.Value);
            }
            rowCoefficients.Add(coefficients);
            rowConstants.Add(right.Constant - left.Constant);
            names.UnionWith(left.Coefficients.Keys);
            names.UnionWith(right.Coefficients.Keys);
        }

        List<string> order = new List<string>(names);
        int width = order.Count;
        int rowCount = rowCoefficients.Count;
        Fraction[][] matrix = new Fraction[rowCount][];
        for (int r = 0; r < rowCount; r++)
        {
            matrix[r] = new Fraction[width + 1];
            for (int c = 0; c < width; c++)
            {
                matrix[r][c] = Fraction.Of(rowCoefficients[r].GetValueOrDefault(order[c]));
            }
            matrix[r][width] = Fraction.Of(rowConstants[r]);
        }

        int pivotRow = 0;
        List<int> pivotColumns = new List<int>();
        for (int column = 0; column < width; column++)
        {
            int pivot = -1;
            for (int r = pivotRow; r < rowCount; r++)
            {
                if (!matrix[r][column].IsZero())
                {
                    pivot = r;
                    break;
                }
            }
            if (pivot < 0)
            {
                continue;
            }
            Fraction[] swap = matrix[pivotRow];
            matrix[pivotRow] = matrix[pivot];
            matrix[pivot] = swap;
            Fraction divisor = matrix[pivotRow][column];
            for (int c = 0; c <= width; c++)
            {
                matrix[pivotRow][c] = matrix[pivotRow][c].Divide(divisor);
            }
            for (int r = 0; r < rowCount; r++)
            {
                if (r != pivotRow && !matrix[r][column].IsZero())
                {
                    Fraction factor = matrix[r][column];
                    for (int c = 0; c <= width; c++)
                    {
                        matrix[r][c] = matrix[r][c].Minus(factor.Times(matrix[pivotRow][c]));
                    }
                }
            }
            pivotColumns.Add(column);
            pivotRow++;
        }
        for (int r = pivotRow; r < rowCount; r++)
        {
            if (!matrix[r][width].IsZero())
            {
                return null;                         // 0 = nonzero: contradiction
            }
        }
        if (pivotColumns.Count < width)
        {
            return null;                             // some variable is not determined
        }
        SortedDictionary<string, Fraction> result = new SortedDictionary<string, Fraction>(StringComparer.Ordinal);
        for (int index = 0; index < pivotColumns.Count; index++)
        {
            result[order[pivotColumns[index]]] = matrix[index][width];
        }
        return result;
    }

    /// <summary>
    /// Independent oracle for small systems: try every assignment of integers in [low, high] and return the
    /// mapping if exactly one satisfies every equation, null if none or several do.
    /// </summary>
    public static IReadOnlyDictionary<string, Fraction>? SolveByBruteForce(string text, int low, int high)
    {
        List<Side[]> equations = new List<Side[]>();
        SortedSet<string> names = new SortedSet<string>(StringComparer.Ordinal);
        foreach (string line in NonBlankLines(text))
        {
            int at = line.IndexOf('=');
            Side left = ParseSide(line.Substring(0, at));
            Side right = ParseSide(line.Substring(at + 1));
            equations.Add(new Side[] { left, right });
            names.UnionWith(left.Coefficients.Keys);
            names.UnionWith(right.Coefficients.Keys);
        }
        List<string> order = new List<string>(names);
        int[] values = new int[order.Count];
        Array.Fill(values, low);
        SortedDictionary<string, Fraction>? found = null;
        while (true)
        {
            Dictionary<string, long> assignment = new Dictionary<string, long>();
            for (int i = 0; i < values.Length; i++)
            {
                assignment[order[i]] = (long)values[i];
            }
            bool all = true;
            foreach (Side[] equation in equations)
            {
                if (!Evaluate(equation[0], assignment).Equals(Evaluate(equation[1], assignment)))
                {
                    all = false;
                    break;
                }
            }
            if (all)
            {
                if (found != null)
                {
                    return null;
                }
                found = new SortedDictionary<string, Fraction>(StringComparer.Ordinal);
                for (int i = 0; i < values.Length; i++)
                {
                    found[order[i]] = Fraction.Of((long)values[i]);
                }
            }
            int position = values.Length - 1;           // odometer increment, last variable fastest
            while (position >= 0 && values[position] == high)
            {
                values[position] = low;
                position--;
            }
            if (position < 0)
            {
                return found;
            }
            values[position]++;
        }
    }

    public static IReadOnlyDictionary<string, Fraction>? SolveByBruteForce(string text)
    {
        return SolveByBruteForce(text, -8, 8);
    }

    private static BigInteger Evaluate(Side side, Dictionary<string, long> assignment)
    {
        BigInteger total = side.Constant;
        foreach (KeyValuePair<string, long> entry in side.Coefficients)
        {
            total = total + new BigInteger(entry.Value) * new BigInteger(assignment[entry.Key]);
        }
        return total;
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

    /// <summary>Builds an expected map from alternating name, numerator pairs (whole values).</summary>
    private static SortedDictionary<string, Fraction> Expect(params object[] pairs)
    {
        SortedDictionary<string, Fraction> map = new SortedDictionary<string, Fraction>(StringComparer.Ordinal);
        for (int i = 0; i < pairs.Length; i += 2)
        {
            object value = pairs[i + 1];
            map[(string)pairs[i]] = value is Fraction fraction
                ? fraction
                : Fraction.Of(Convert.ToInt64(value, CultureInfo.InvariantCulture));
        }
        return map;
    }

    /// <summary>Java's Map.equals: same size and every entry equal; null equals only null.</summary>
    private static bool MapEquals(IReadOnlyDictionary<string, Fraction>? a, IReadOnlyDictionary<string, Fraction>? b)
    {
        if (a == null || b == null)
        {
            return a == null && b == null;
        }
        if (a.Count != b.Count)
        {
            return false;
        }
        foreach (KeyValuePair<string, Fraction> entry in a)
        {
            if (!b.TryGetValue(entry.Key, out Fraction? other) || !entry.Value.Equals(other))
            {
                return false;
            }
        }
        return true;
    }

    /// <summary>Java's Map.toString: {x=2, y=3}; null prints as null.</summary>
    private static string Fmt(IReadOnlyDictionary<string, Fraction>? map)
    {
        if (map == null)
        {
            return "null";
        }
        return "{" + string.Join(", ", map.Select(kv => kv.Key + "=" + kv.Value.ToString())) + "}";
    }

    private static string Show(string text)
    {
        return "'" + text.Replace("\n", "\\n", StringComparison.Ordinal) + "'";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string prompt = "y = x + 1\n5 = x + 3\n10 = z + y + 2";
        IReadOnlyDictionary<string, Fraction>? result = SolveAdditionEquations.SolveEquations(prompt);
        Check(1, MapEquals(Expect("x", 2, "y", 3, "z", 5), result), "prompt example | Expected: {x=2, y=3, z=5}, Got: " + Fmt(result));

        string[] texts =
        {
            "x = 4",
            "4 = x",
            "x + x = 6",
            "2 = x + x + x",
            "x + 3 = x + 5",                 // contradiction
            "x = 1\nx = 2",
            "x + y = 3",                     // undetermined
            "x = y + 1\ny = x + 1",
            "x + y = 10\nx = y + 2",
            "a = b + c\nb = 1\nc = 2\n\n",
            "x = x",                         // x never constrained
            "5 = 5",
            "5 = 6",
            "",
            "x + 1 = 1",
        };
        List<IReadOnlyDictionary<string, Fraction>?> expecteds = new List<IReadOnlyDictionary<string, Fraction>?>();
        expecteds.Add(Expect("x", 4));
        expecteds.Add(Expect("x", 4));
        expecteds.Add(Expect("x", 3));
        expecteds.Add(Expect("x", Fraction.Of(2, 3)));
        expecteds.Add(null);
        expecteds.Add(null);
        expecteds.Add(null);
        expecteds.Add(null);
        expecteds.Add(Expect("x", 6, "y", 4));
        expecteds.Add(Expect("a", 3, "b", 1, "c", 2));
        expecteds.Add(null);
        expecteds.Add(Expect());
        expecteds.Add(null);
        expecteds.Add(Expect());
        expecteds.Add(Expect("x", 0));
        int number = 1;
        for (int i = 0; i < texts.Length; i++)
        {
            number++;
            result = SolveAdditionEquations.SolveEquations(texts[i]);
            IReadOnlyDictionary<string, Fraction>? expected = expecteds[i];
            bool ok = expected == null ? result == null : MapEquals(expected, result);
            Check(number, ok, Show(texts[i]) + " | Expected: " + Fmt(expected) + ", Got: " + Fmt(result));
        }

        number++;
        string[] malformed = { "x", "x = ", " = 3", "x == 3", "x = 3 = 4", "x + = 3", "x * 2 = 4", "3x = 6", "x = -", "x y = 3" };
        List<string> accepted = new List<string>();
        foreach (string malformedText in malformed)
        {
            try
            {
                SolveAdditionEquations.SolveEquations(malformedText);
                accepted.Add(malformedText);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(number, accepted.Count == 0, "malformed lines raise ArgumentException | Accepted: [" + string.Join(", ", accepted) + "]");

        number++;
        JavaRandom rng = new JavaRandom(180);
        List<string> bad = new List<string>();
        int solved = 0;
        int unsolved = 0;
        for (int round = 0; round < 300; round++)
        {
            List<string> pool = new List<string> { "a", "b", "c", "d" };
            // Collections.shuffle(pool, rng)
            for (int k = pool.Count; k > 1; k--)
            {
                int j = rng.NextInt(k);
                string tmp = pool[k - 1];
                pool[k - 1] = pool[j];
                pool[j] = tmp;
            }
            List<string> names = pool.GetRange(0, 1 + rng.NextInt(3));
            Dictionary<string, int> hidden = new Dictionary<string, int>();
            foreach (string name in names)
            {
                hidden[name] = rng.NextInt(7);
            }
            List<string> lines = new List<string>();
            int equationCount = 1 + rng.NextInt(4);
            for (int e = 0; e < equationCount; e++)
            {
                int termCount = 1 + rng.NextInt(3);
                List<string> terms = new List<string>();
                int total = 0;
                for (int t = 0; t < termCount; t++)
                {
                    string term = names[rng.NextInt(names.Count)];
                    terms.Add(term);
                    total += hidden[term];
                }
                int extra = rng.NextInt(4);
                string sum = string.Join(" + ", terms);
                lines.Add(rng.NextDouble() < 0.5 ? (total + extra) + " = " + sum + " + " + extra
                        : sum + " + " + extra + " = " + (total + extra));
            }
            string text = string.Join("\n", lines);
            IReadOnlyDictionary<string, Fraction>? ours = SolveAdditionEquations.SolveEquations(text);
            IReadOnlyDictionary<string, Fraction>? theirs = SolveAdditionEquations.SolveByBruteForce(text);
            HashSet<string> mentioned = new HashSet<string>();
            foreach (string name in names)
            {
                if (text.Contains(name, StringComparison.Ordinal))
                {
                    mentioned.Add(name);
                }
            }
            if (ours == null)
            {
                unsolved++;
            }
            else
            {
                solved++;
                SortedDictionary<string, Fraction> truth = new SortedDictionary<string, Fraction>(StringComparer.Ordinal);
                foreach (string name in mentioned)
                {
                    truth[name] = Fraction.Of((long)hidden[name]);
                }
                if (!MapEquals(ours, truth))
                {
                    bad.Add(text);
                }
            }
            if (ours == null ? theirs != null : !MapEquals(ours, theirs))   // unique-in-range search must agree with the exact solver
            {
                bad.Add(text);
            }
        }
        string badText = bad.Count == 0 ? "[]" : Show(bad[0]);
        Check(number, bad.Count == 0 && solved > 30 && unsolved > 30, "300 seeded random systems built from a hidden solution ("
                + solved + " determined, " + unsolved + " not): the exact solver returns the hidden solution (or null) and agrees "
                + "with the unique-solution search over -8..8 | Bad: " + badText);

        return failures > 0 ? 1 : 0;
    }
}
