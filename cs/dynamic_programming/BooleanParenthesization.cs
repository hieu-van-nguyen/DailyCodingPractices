/*
 * This problem was asked by Quantcast.
 *
 * You are presented with an array representing a Boolean expression. The
 * elements are of two kinds:
 *
 * T and F, representing the values True and False.
 * &, |, and ^, representing the bitwise operators for AND, OR, and XOR.
 * Determine the number of ways to group the array elements using parentheses
 * so that the entire expression evaluates to True.
 *
 * For example, suppose the input is ["F", "|", "T", "&", "T"]. In this case,
 * there are two acceptable groupings: (F | T) & T and F | (T & T)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_dynamic_programming_BooleanParenthesization;

/// <summary>Exact port of java.util.Random's 48-bit LCG (only the methods used here).</summary>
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

    public bool NextBoolean()
    {
        return Next(1) != 0;
    }
}

public static class BooleanParenthesization
{
    /// <summary>Validates the token array and returns {operands, operators}.</summary>
    private static string[][] Split(string?[] tokens)
    {
        if (tokens.Length % 2 == 0)
        {
            throw new ArgumentException("expected operands T/F alternating with operators &, |, ^");
        }
        int operandCount = tokens.Length / 2 + 1;
        string[] operands = new string[operandCount];
        string[] operators = new string[operandCount - 1];
        for (int i = 0; i < tokens.Length; i++)
        {
            string? t = tokens[i];
            if (i % 2 == 0)
            {
                if (t != "T" && t != "F")
                {
                    throw new ArgumentException("expected operands T/F alternating with operators &, |, ^");
                }
                operands[i / 2] = t;
            }
            else
            {
                if (t != "&" && t != "|" && t != "^")
                {
                    throw new ArgumentException("expected operands T/F alternating with operators &, |, ^");
                }
                operators[i / 2] = t;
            }
        }
        return new string[][] { operands, operators };
    }

    /// <summary>
    /// Interval DP. For the operands i..j (a contiguous part of the expression) let true[i][j] and false[i][j] be
    /// the number of ways to parenthesise just that part so it evaluates to True / to False. The LAST operator
    /// applied in any grouping of i..j is some operator k splitting it into i..k and k+1..j, each grouped
    /// independently. With (lt, lf) and (rt, rf) the counts of the two halves and
    /// total = (lt + lf) * (rt + rf) the number of combined groupings:
    /// <list type="bullet">
    /// <item><c>&amp;</c> is True when both sides are True: lt * rt</item>
    /// <item><c>|</c> is True unless both are False: total - lf * rf</item>
    /// <item><c>^</c> is True when exactly one side is True: lt * rf + lf * rt</item>
    /// </list>
    /// and the rest of total evaluate to False. A single operand has exactly one way: T counts as (1 true,
    /// 0 false) and F as (0, 1).
    /// <para>tokens is an array like {"F", "|", "T", "&amp;", "T"} of operands and operators alternating,
    /// starting and ending with an operand (otherwise <see cref="ArgumentException"/>; so an empty array is also
    /// an error). Counts can be huge (the number of groupings is a Catalan number), so they are BigInteger.</para>
    /// <para>Time Complexity: O(n^3), n = number of operands</para>
    /// <para>Space Complexity: O(n^2)</para>
    /// </summary>
    public static BigInteger CountTrueGroupings(string?[] tokens)
    {
        string[][] parts = Split(tokens);
        string[] operands = parts[0];
        string[] operators = parts[1];
        int n = operands.Length;
        BigInteger[][] trueWays = new BigInteger[n][];
        BigInteger[][] falseWays = new BigInteger[n][];
        for (int i = 0; i < n; i++)
        {
            trueWays[i] = new BigInteger[n];
            falseWays[i] = new BigInteger[n];
        }
        for (int i = 0; i < n; i++)
        {
            for (int j = 0; j < n; j++)
            {
                trueWays[i][j] = BigInteger.Zero;
                falseWays[i][j] = BigInteger.Zero;
            }
            bool isTrue = operands[i] == "T";
            trueWays[i][i] = isTrue ? BigInteger.One : BigInteger.Zero;
            falseWays[i][i] = isTrue ? BigInteger.Zero : BigInteger.One;
        }

        for (int length = 2; length <= n; length++)
        {
            for (int i = 0; i + length - 1 < n; i++)
            {
                int j = i + length - 1;
                for (int k = i; k < j; k++)
                {
                    BigInteger lt = trueWays[i][k];
                    BigInteger lf = falseWays[i][k];
                    BigInteger rt = trueWays[k + 1][j];
                    BigInteger rf = falseWays[k + 1][j];
                    BigInteger total = (lt + lf) * (rt + rf);
                    string op = operators[k];
                    BigInteger waysTrue;
                    if (op == "&")
                    {
                        waysTrue = lt * rt;
                    }
                    else if (op == "|")
                    {
                        waysTrue = total - lf * rf;
                    }
                    else
                    {
                        waysTrue = lt * rf + lf * rt;
                    }
                    trueWays[i][j] = trueWays[i][j] + waysTrue;
                    falseWays[i][j] = falseWays[i][j] + (total - waysTrue);
                }
            }
        }
        return trueWays[0][n - 1];
    }

    /// <summary>
    /// Independent oracle: literally build every grouping, evaluate it with C#'s own boolean operators, and
    /// return the list of results (one entry per grouping, so its length is a Catalan number).
    /// </summary>
    public static List<bool> ValuesOfAllGroupings(string?[] tokens)
    {
        string[][] parts = Split(tokens);
        string[] operators = parts[1];
        bool[] values = new bool[parts[0].Length];
        for (int i = 0; i < values.Length; i++)
        {
            values[i] = parts[0][i] == "T";
        }
        return Evaluate(values, operators, 0, values.Length - 1);
    }

    private static List<bool> Evaluate(bool[] values, string[] operators, int i, int j)
    {
        List<bool> results = new List<bool>();
        if (i == j)
        {
            results.Add(values[i]);
            return results;
        }
        for (int k = i; k < j; k++)
        {
            List<bool> lefts = Evaluate(values, operators, i, k);
            List<bool> rights = Evaluate(values, operators, k + 1, j);
            foreach (bool left in lefts)
            {
                foreach (bool right in rights)
                {
                    string op = operators[k];
                    results.Add(op == "&" ? (left & right) : op == "|" ? (left | right) : (left ^ right));
                }
            }
        }
        return results;
    }

    internal static long CountTrue(List<bool> values)
    {
        long count = 0;
        foreach (bool v in values)
        {
            if (v)
            {
                count++;
            }
        }
        return count;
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

    private static BigInteger Big(long v)
    {
        return new BigInteger(v);
    }

    private static string FmtTokens(string?[] tokens)
    {
        return "[" + string.Join(", ", tokens.Select(x => x ?? "null")) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        BigInteger result = BooleanParenthesization.CountTrueGroupings(new string[] { "F", "|", "T", "&", "T" });
        Check(1, result == Big(2),
            $"prompt example: (F | T) & T and F | (T & T) | Expected: 2, Got: {result}");

        Check(2, BooleanParenthesization.CountTrueGroupings(new string[] { "T" }) == Big(1)
            && BooleanParenthesization.CountTrueGroupings(new string[] { "F" }) == Big(0),
            "a single operand");

        string[][] testTokens =
        {
            new[] { "T", "&", "F" },
            new[] { "T", "|", "F" },
            new[] { "T", "^", "T" },
            new[] { "T", "^", "F" },
            new[] { "T", "^", "T", "^", "T" },
            new[] { "F", "^", "F", "^", "F" },
            new[] { "T", "|", "T", "|", "T" },
            new[] { "F", "&", "T", "^", "T" },
        };
        long[] testExpected = { 0, 1, 0, 1, 2, 0, 2, 1 };
        int testNumber = 2;
        for (int c = 0; c < testTokens.Length; c++)
        {
            testNumber++;
            BigInteger got = BooleanParenthesization.CountTrueGroupings(testTokens[c]);
            long oracle = BooleanParenthesization.CountTrue(BooleanParenthesization.ValuesOfAllGroupings(testTokens[c]));
            Check(testNumber, got == Big(testExpected[c]) && oracle == testExpected[c],
                $"{string.Join(" ", testTokens[c])} | Expected: {testExpected[c]}, Got: {got}, enumeration: {oracle}");
        }

        testNumber++;
        string?[][] malformed =
        {
            new string?[0], new string?[] { "T", "&" }, new string?[] { "&", "T" }, new string?[] { "T", "T" },
            new string?[] { "T", "+", "F" }, new string?[] { "T", "&", "X" }, new string?[] { "T", "&", "F", "|" },
            new string?[] { null }, new string?[] { "T", null, "F" },
        };
        List<string> accepted = new List<string>();
        foreach (string?[] malformedTokens in malformed)
        {
            try
            {
                BooleanParenthesization.CountTrueGroupings(malformedTokens);
                accepted.Add(FmtTokens(malformedTokens));
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(testNumber, accepted.Count == 0, $"malformed expressions raise ArgumentException | Accepted: [{string.Join(", ", accepted)}]");

        testNumber++;
        JavaRandom rng = new JavaRandom(123);
        int badCount = 0;
        for (int round = 0; round < 600; round++)
        {
            int operandCount = 1 + rng.NextInt(8);
            string[] tokens = new string[2 * operandCount - 1];
            tokens[0] = rng.NextBoolean() ? "T" : "F";
            for (int idx = 1; idx < operandCount; idx++)
            {
                tokens[2 * idx - 1] = "&|^"[rng.NextInt(3)].ToString();
                tokens[2 * idx] = rng.NextBoolean() ? "T" : "F";
            }
            if (BooleanParenthesization.CountTrueGroupings(tokens) != Big(BooleanParenthesization.CountTrue(BooleanParenthesization.ValuesOfAllGroupings(tokens))))
            {
                badCount++;
            }
        }
        Check(testNumber, badCount == 0,
            $"600 seeded random expressions of up to 8 operands match the enumeration of every grouping | Bad: {badCount}");

        testNumber++;
        long catalan5 = 42;                         // C(10, 5) / 6
        string[] sixOperands = { "T", "|", "T", "&", "F", "^", "T", "|", "F", "&", "T" };
        long trueWays = (long)BooleanParenthesization.CountTrueGroupings(sixOperands);
        long allGroupings = BooleanParenthesization.ValuesOfAllGroupings(sixOperands).Count;
        long falseWays = allGroupings - trueWays;
        Check(testNumber, trueWays + falseWays == catalan5 && allGroupings == catalan5,
            $"a 6-operand expression has Catalan(5) = {catalan5} groupings in total, split into {trueWays} true and {falseWays} false");

        testNumber++;
        string[] longExpression = new string[81];
        longExpression[0] = "T";
        for (int idx = 0; idx < 40; idx++)
        {
            longExpression[1 + 2 * idx] = "^";
            longExpression[2 + 2 * idx] = "T";
        }
        BigInteger longCount = BooleanParenthesization.CountTrueGroupings(longExpression);
        Check(testNumber, longCount > BigInteger.Pow(new BigInteger(10), 20),
            $"41 operands: the count is an exact big integer ({longCount})");

        return failures > 0 ? 1 : 0;
    }
}
