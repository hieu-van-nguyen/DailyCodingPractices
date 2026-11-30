/*
 * This problem was asked by Two Sigma.
 *
 * Alice wants to join her school's Probability Student Club. Membership
 * dues are computed via one of two simple probabilistic games.
 *
 * The first game: roll a die repeatedly. Stop rolling once you get a five
 * followed by a six. Your number of rolls is the amount you pay, in
 * dollars.
 *
 * The second game: same, except that the stopping condition is a five
 * followed by a five.
 *
 * Which of the two games should Alice elect to play? Does it even matter?
 * Write a program to simulate the two games and calculate their expected
 * value.
 *
 * Answer: it matters. Game 1 (five then six) costs 36 dollars on average;
 * game 2 (five then five) costs 42. Alice should choose the first game.
 * Both patterns occur at the same long-run rate (one position in 36), but
 * "55" can overlap itself (555 contains it twice) so its matches arrive in
 * clumps and the first one takes longer. Concretely, after rolling a 5, a
 * miss in game 1 can still be a 5, which keeps the partial match alive; a
 * miss in game 2 is never a 5, so progress always resets to zero.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Numerics;

namespace Dcp_math_DiceGamesExpectedRolls;

/// <summary>
/// Exact rational number (BigInteger numerator / positive denominator, always in lowest terms), playing the
/// role of Python's fractions.Fraction for the Gaussian elimination below.
/// </summary>
public sealed class Fraction
{
    public static readonly Fraction Zero = new Fraction(BigInteger.Zero, BigInteger.One);
    public static readonly Fraction One = new Fraction(BigInteger.One, BigInteger.One);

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

    public static Fraction Of(long numerator, long denominator)
    {
        return new Fraction(new BigInteger(numerator), new BigInteger(denominator));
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

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeded streams match Java.</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Mask = (1L << 48) - 1;

    private long seed;

    public JavaRandom(long seedValue)
    {
        seed = (seedValue ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + 0xBL) & Mask;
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

    public double NextDouble()
    {
        long high = (long)Next(26) << 27;
        long low = Next(27);
        return (high + low) * (1.0 / (1L << 53));
    }
}

public static class DiceGamesExpectedRolls
{
    /**
     * Closed form for the expected number of rolls until pattern first appears as a consecutive run: the
     * sum of faces^k over every k for which the pattern's first k symbols equal its last k symbols (including
     * k = len(pattern) itself). Self-overlap adds terms, which is exactly why "55" takes longer than "56".
     * The result is a long; an ArithmeticException (OverflowException) is thrown if it would overflow.
     *
     * Time Complexity: O(len(pattern)^2)
     * Space Complexity: O(1)
     */
    public static long ExpectedRollsFormula(int[] pattern, int faces)
    {
        int n = pattern.Length;
        long total = 0;
        long power = 1;
        for (int k = 1; k <= n; k++)
        {
            power = checked(power * (long)faces);
            if (pattern.Take(k).SequenceEqual(pattern.Skip(n - k)))
            {
                total = checked(total + power);
            }
        }
        return total;
    }

    public static long ExpectedRollsFormula(params int[] pattern)
    {
        return ExpectedRollsFormula(pattern, 6);
    }

    /**
     * Independent exact computation, by solving the linear equations of the pattern-matching automaton: state i
     * means "the last i rolls match the first i symbols of the pattern". E[i] = 1 + sum over each face of
     * (1/faces) * E[next state], with E[len(pattern)] = 0. The system is solved with Gaussian elimination in exact
     * fractions. All faces that do not occur in the pattern behave identically and are lumped into one "other"
     * symbol that always resets the state to 0.
     */
    public static Fraction ExpectedRollsExact(int[] pattern, int faces)
    {
        int n = pattern.Length;
        if (n == 0)
        {
            throw new ArgumentException("pattern must not be empty");
        }
        SortedSet<int> distinct = new SortedSet<int>();
        foreach (int symbol in pattern)
        {
            distinct.Add(symbol);
        }
        int otherFaces = faces - distinct.Count;

        // Equations: E[i] - sum_s w[s] * E[next(i, s)] = 1 for i < n; E[n] = 0.
        Fraction[][] matrix = new Fraction[n][];
        for (int row = 0; row < n; row++)
        {
            matrix[row] = new Fraction[n + 1];
            Array.Fill(matrix[row], Fraction.Zero);
        }
        for (int i = 0; i < n; i++)
        {
            matrix[i][i] = matrix[i][i].Plus(Fraction.One);
            foreach (int symbol in distinct)
            {
                int j = NextState(pattern, i, symbol);
                if (j < n)
                {
                    matrix[i][j] = matrix[i][j].Minus(Fraction.Of(1, faces));
                }
            }
            // the "other" symbol always resets to state 0
            matrix[i][0] = matrix[i][0].Minus(Fraction.Of(otherFaces, faces));
            matrix[i][n] = Fraction.One;
        }

        for (int col = 0; col < n; col++)
        {
            int pivot = -1;
            for (int r = col; r < n; r++)
            {
                if (!matrix[r][col].IsZero())
                {
                    pivot = r;
                    break;
                }
            }
            if (pivot < 0)
            {
                throw new ArithmeticException("singular system");
            }
            Fraction[] tmp = matrix[col];
            matrix[col] = matrix[pivot];
            matrix[pivot] = tmp;
            Fraction scale = matrix[col][col];
            for (int c = 0; c <= n; c++)
            {
                matrix[col][c] = matrix[col][c].DividedBy(scale);
            }
            for (int r = 0; r < n; r++)
            {
                if (r != col && !matrix[r][col].IsZero())
                {
                    Fraction factor = matrix[r][col];
                    for (int c = 0; c <= n; c++)
                    {
                        matrix[r][c] = matrix[r][c].Minus(factor.Times(matrix[col][c]));
                    }
                }
            }
        }
        return matrix[0][n];
    }

    public static Fraction ExpectedRollsExact(params int[] pattern)
    {
        return ExpectedRollsExact(pattern, 6);
    }

    /// <summary>Automaton transition: longest prefix of the pattern that is a suffix of (first `state` symbols + symbol).</summary>
    private static int NextState(int[] pattern, int state, int symbol)
    {
        int n = pattern.Length;
        int[] text = new int[state + 1];
        Array.Copy(pattern, text, state + 1);
        text[state] = symbol;
        for (int length = Math.Min(text.Length, n); length >= 1; length--)
        {
            bool matches = true;
            for (int i = 0; i < length && matches; i++)
            {
                matches = text[text.Length - length + i] == pattern[i];
            }
            if (matches)
            {
                return length;
            }
        }
        return 0;
    }

    /// <summary>Plays one game and returns the number of rolls it took.</summary>
    public static int SimulateGame(int[] pattern, JavaRandom rng, int faces)
    {
        int[] recent = new int[pattern.Length];       // the last pattern.Length rolls, oldest first
        int rolls = 0;
        while (true)
        {
            Array.Copy(recent, 1, recent, 0, recent.Length - 1);
            recent[recent.Length - 1] = rng.NextInt(faces) + 1;
            rolls++;
            if (rolls >= pattern.Length && recent.SequenceEqual(pattern))
            {
                return rolls;
            }
        }
    }

    public static double SimulateExpectedRolls(int[] pattern, int trials, JavaRandom rng)
    {
        long total = 0;
        for (int t = 0; t < trials; t++)
        {
            total += SimulateGame(pattern, rng, 6);
        }
        return (double)total / trials;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        int[] game1 = { 5, 6 };
        int[] game2 = { 5, 5 };

        long result1 = DiceGamesExpectedRolls.ExpectedRollsFormula(game1);
        long result2 = DiceGamesExpectedRolls.ExpectedRollsFormula(game2);
        Check(1, result1 == 36, $"game 1 (five then six), formula | Expected: 36, Got: {result1}");
        Check(2, result2 == 42, $"game 2 (five then five), formula | Expected: 42, Got: {result2}");

        Fraction exact1 = DiceGamesExpectedRolls.ExpectedRollsExact(game1);
        Fraction exact2 = DiceGamesExpectedRolls.ExpectedRollsExact(game2);
        Check(3, exact1.Equals(Fraction.Of(36, 1)) && exact2.Equals(Fraction.Of(42, 1)),
            $"exact automaton solve agrees: 36 and 42 | Got: {exact1}, {exact2}");

        int[][] others = new int[][]
        {
            new int[] { 1 }, new int[] { 1, 2 }, new int[] { 1, 1 }, new int[] { 1, 2, 1 },
            new int[] { 3, 3, 3 }, new int[] { 1, 2, 3 }, new int[] { 2, 1, 2, 1 }, new int[] { 4, 4, 5 }
        };
        bool allMatch = true;
        foreach (int[] p in others)
        {
            allMatch &= Fraction.Of(DiceGamesExpectedRolls.ExpectedRollsFormula(p), 1)
                .Equals(DiceGamesExpectedRolls.ExpectedRollsExact(p));
        }
        Check(4, allMatch, "formula equals the exact solver on 8 other patterns, incl. overlapping ones");

        Check(5, result1 < result2, "game 1 is cheaper, so Alice should pick it");

        // Single-symbol check with a known answer: waiting for one specific face takes 6 rolls on average.
        Check(6, DiceGamesExpectedRolls.ExpectedRollsFormula(3) == 6, "one specific face: 6 rolls");

        // Seeded Monte Carlo: deterministic, loose tolerance against the exact answers.
        JavaRandom rng = new JavaRandom(2026);
        double sim1 = DiceGamesExpectedRolls.SimulateExpectedRolls(game1, 30000, rng);
        double sim2 = DiceGamesExpectedRolls.SimulateExpectedRolls(game2, 30000, rng);
        bool simOk = Math.Abs(sim1 - 36) < 1.5 && Math.Abs(sim2 - 42) < 1.5 && sim1 < sim2;
        string simText = sim1.ToString("F2", CultureInfo.InvariantCulture) + ", " + sim2.ToString("F2", CultureInfo.InvariantCulture);
        Check(7, simOk, "seeded simulation (30000 games each) is near 36 and 42 | Got: " + simText);

        return failures > 0 ? 1 : 0;
    }
}
