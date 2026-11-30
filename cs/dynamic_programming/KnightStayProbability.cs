/*
 * This problem was asked by Two Sigma.
 *
 * A knight is placed on a given square on an 8 x 8 chessboard. It is then
 * moved randomly several times, where each move is a standard knight move. If
 * the knight jumps off the board at any point, however, it is not allowed to
 * jump back on.
 *
 * After k moves, what is the probability that the knight remains on the
 * board?
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Numerics;

namespace Dcp_dynamic_programming_KnightStayProbability;

public static class KnightStayProbability
{
    private static readonly int[][] KnightMoves =
    {
        new int[] { -2, -1 }, new int[] { -2, 1 }, new int[] { -1, -2 }, new int[] { -1, 2 },
        new int[] { 1, -2 }, new int[] { 1, 2 }, new int[] { 2, -1 }, new int[] { 2, 1 },
    };

    /// <summary>
    /// Exact rational number (BigInteger numerator / positive denominator, always in lowest terms); it plays the
    /// role of Python's <c>fractions.Fraction</c>.
    /// </summary>
    public sealed class Fraction : IComparable<Fraction>
    {
        public static readonly Fraction ZERO = new Fraction(BigInteger.Zero, BigInteger.One);
        public static readonly Fraction ONE = new Fraction(BigInteger.One, BigInteger.One);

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

        /// <summary>Builds numerator / denominator; a zero denominator throws <see cref="ArithmeticException"/>.</summary>
        public static Fraction Of(BigInteger numerator, BigInteger denominator)
        {
            if (denominator.Sign == 0)
            {
                throw new ArithmeticException("zero denominator");
            }
            return new Fraction(numerator, denominator);
        }

        public static Fraction Of(long numerator, long denominator)
        {
            return Of(new BigInteger(numerator), new BigInteger(denominator));
        }

        public Fraction Plus(Fraction other)
        {
            return new Fraction(num * other.den + other.num * den, den * other.den);
        }

        public Fraction DividedBy(long divisor)
        {
            if (divisor == 0)
            {
                throw new ArithmeticException("division by zero");
            }
            return new Fraction(num, den * new BigInteger(divisor));
        }

        public bool IsZero()
        {
            return num.Sign == 0;
        }

        public BigInteger Denominator()
        {
            return den;
        }

        public int CompareTo(Fraction? other)
        {
            if (other is null)
            {
                return 1;
            }
            return (num * other.den).CompareTo(other.num * den);
        }

        public override bool Equals(object? o)
        {
            return o is Fraction other && num.Equals(other.num) && den.Equals(other.den);
        }

        public override int GetHashCode()
        {
            return unchecked(31 * num.GetHashCode() + den.GetHashCode());
        }

        public double DoubleValue()
        {
            if (num.Sign == 0)
            {
                return 0.0;
            }
            BigInteger magnitude = BigInteger.Abs(num);
            long extra = 64L + den.GetBitLength() - magnitude.GetBitLength();
            int shift = (int)Math.Max(0L, extra);
            BigInteger quotient = BigInteger.Divide(magnitude << shift, den);
            double value = Math.ScaleB((double)quotient, -shift);
            return num.Sign < 0 ? -value : value;
        }

        public override string ToString()
        {
            return den.Equals(BigInteger.One) ? num.ToString(CultureInfo.InvariantCulture) : $"{num}/{den}";
        }
    }

    /// <summary>Same as <c>Compute(k, row, col, size)</c> for an 8 x 8 board and the corner start (0, 0).</summary>
    public static Fraction Compute(int k)
    {
        return Compute(k, 0, 0, 8);
    }

    /// <summary>Same as <c>Compute(k, row, col, size)</c> for an 8 x 8 board.</summary>
    public static Fraction Compute(int k, int row, int col)
    {
        return Compute(k, row, col, 8);
    }

    /// <summary>
    /// Each move picks one of the 8 knight jumps with probability 1/8 (jumps that leave the board are still
    /// chosen, they just end the knight's time on the board for good, since it may not return). So the
    /// probability of still being on the board after k moves is the probability mass that has never left.
    ///
    /// DP over moves: <c>mass[r][c]</c> is the probability that after j moves the knight is on the board AND
    /// standing on (r, c). One more move sends 1/8 of each square's mass to every jump that lands on the board;
    /// the mass sent off the board is dropped. The answer is the total mass left after k moves. Fractions keep it
    /// exact (the answer is always a multiple of 1/8^k).
    ///
    /// The start is a (row, col) on the size x size board, and k &gt;= 0 (<see cref="ArgumentException"/>
    /// otherwise). With k = 0 the answer is 1.
    ///
    /// Time Complexity: O(k * size^2 * 8)
    /// Space Complexity: O(size^2)
    /// </summary>
    public static Fraction Compute(int k, int row, int col, int size)
    {
        if (k < 0)
        {
            throw new ArgumentException("k must not be negative");
        }
        if (!(0 <= row && row < size && 0 <= col && col < size))
        {
            throw new ArgumentException("the start square must be on the board");
        }

        Fraction[][] mass = Zeros(size);
        mass[row][col] = Fraction.ONE;
        for (int move = 0; move < k; move++)
        {
            Fraction[][] after = Zeros(size);
            for (int r = 0; r < size; r++)
            {
                for (int c = 0; c < size; c++)
                {
                    if (!mass[r][c].IsZero())
                    {
                        Fraction share = mass[r][c].DividedBy(8);
                        foreach (int[] d in KnightMoves)
                        {
                            int nr = r + d[0];
                            int nc = c + d[1];
                            if (0 <= nr && nr < size && 0 <= nc && nc < size)
                            {
                                after[nr][nc] = after[nr][nc].Plus(share);
                            }
                        }
                    }
                }
            }
            mass = after;
        }
        Fraction total = Fraction.ZERO;
        foreach (Fraction[] line in mass)
        {
            foreach (Fraction cell in line)
            {
                total = total.Plus(cell);
            }
        }
        return total;
    }

    private static Fraction[][] Zeros(int size)
    {
        Fraction[][] grid = new Fraction[size][];
        for (int i = 0; i < size; i++)
        {
            grid[i] = new Fraction[size];
            Array.Fill(grid[i], Fraction.ZERO);
        }
        return grid;
    }

    /// <summary>Independent oracle: count the move sequences (out of 8^k) that never leave the board.</summary>
    public static Fraction KnightStayProbabilityByPaths(int k, int row, int col, int size)
    {
        return Fraction.Of(new BigInteger(Count(row, col, k, size)), BigInteger.Pow(new BigInteger(8), k));
    }

    public static Fraction KnightStayProbabilityByPaths(int k, int row, int col)
    {
        return KnightStayProbabilityByPaths(k, row, col, 8);
    }

    private static long Count(int r, int c, int movesLeft, int size)
    {
        if (movesLeft == 0)
        {
            return 1;
        }
        long total = 0;
        foreach (int[] d in KnightMoves)
        {
            int nr = r + d[0];
            int nc = c + d[1];
            if (0 <= nr && nr < size && 0 <= nc && nc < size)
            {
                total += Count(nr, nc, movesLeft - 1, size);
            }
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

    private static string Fmt(List<string> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Check(1, KnightStayProbability.Compute(0, 3, 4).Equals(KnightStayProbability.Fraction.ONE),
            "with no moves the knight is certainly still on the board");
        Check(2, KnightStayProbability.Compute(1, 0, 0).Equals(KnightStayProbability.Fraction.Of(1, 4)),
            "one move from a corner: only 2 of 8 jumps stay on the board");
        Check(3, KnightStayProbability.Compute(1, 3, 3).Equals(KnightStayProbability.Fraction.ONE),
            "one move from a central square: all 8 jumps stay on");
        Check(4, KnightStayProbability.Compute(1, 0, 3).Equals(KnightStayProbability.Fraction.Of(1, 2)),
            "one move from the middle of an edge: 4 of 8 stay | Got: " + KnightStayProbability.Compute(1, 0, 3));

        int[][] starts =
        {
            new int[] { 0, 0 }, new int[] { 0, 3 }, new int[] { 1, 1 },
            new int[] { 3, 3 }, new int[] { 2, 5 }, new int[] { 7, 7 },
        };
        List<string> bad = new List<string>();
        for (int k = 0; k < 6; k++)
        {
            foreach (int[] s in starts)
            {
                if (!KnightStayProbability.Compute(k, s[0], s[1]).Equals(KnightStayProbability.KnightStayProbabilityByPaths(k, s[0], s[1])))
                {
                    bad.Add("(" + k + ", " + s[0] + "," + s[1] + ")");
                }
            }
        }
        Check(5, bad.Count == 0, "k up to 5 from six different squares: equals counting all 8^k move sequences | Bad: " + Fmt(bad));

        KnightStayProbability.Fraction[] values = new KnightStayProbability.Fraction[12];
        for (int k = 0; k < 12; k++)
        {
            values[k] = KnightStayProbability.Compute(k, 0, 0);
        }
        bool nonIncreasing = true;
        for (int i = 0; i + 1 < values.Length; i++)
        {
            nonIncreasing &= values[i].CompareTo(values[i + 1]) >= 0;
        }
        Check(6, nonIncreasing && values[11].CompareTo(values[1]) < 0, "the probability never increases as k grows");

        bool symmetric = KnightStayProbability.Compute(4, 0, 0).Equals(KnightStayProbability.Compute(4, 0, 7))
            && KnightStayProbability.Compute(4, 0, 0).Equals(KnightStayProbability.Compute(4, 7, 0))
            && KnightStayProbability.Compute(4, 0, 0).Equals(KnightStayProbability.Compute(4, 7, 7));
        KnightStayProbability.Fraction mirror = KnightStayProbability.Compute(5, 2, 6);
        bool mirrored = mirror.Equals(KnightStayProbability.Compute(5, 5, 1)) && mirror.Equals(KnightStayProbability.Compute(5, 2, 1))
            && mirror.Equals(KnightStayProbability.Compute(5, 5, 6));
        Check(7, symmetric && mirrored, "the four corners (and mirror-image squares) give identical answers");

        KnightStayProbability.Fraction result = KnightStayProbability.Compute(7, 4, 4);
        bool denominatorOk = (BigInteger.Pow(new BigInteger(8), 7) % result.Denominator()).Sign == 0;
        Check(8, denominatorOk && result.CompareTo(KnightStayProbability.Fraction.ZERO) > 0 && result.CompareTo(KnightStayProbability.Fraction.ONE) < 0,
            "exact result for k = 7: a fraction with denominator dividing 8^7 | Got: " + result);

        double after100 = KnightStayProbability.Compute(100, 3, 3).DoubleValue();
        string after100Text = after100.ToString("0.000e+00", CultureInfo.InvariantCulture);
        Check(9, 0 < after100 && after100 < 1e-6,
            "after 100 moves the knight has almost surely fallen off (" + after100Text + ")");

        bad = new List<string>();
        for (int size = 3; size <= 5; size++)
        {
            int[][] sizeStarts = { new int[] { 0, 0 }, new int[] { 1, 1 }, new int[] { size - 1, 1 } };
            for (int k = 0; k < 5; k++)
            {
                foreach (int[] s in sizeStarts)
                {
                    if (!KnightStayProbability.Compute(k, s[0], s[1], size).Equals(KnightStayProbability.KnightStayProbabilityByPaths(k, s[0], s[1], size)))
                    {
                        bad.Add("(" + size + ", " + k + ", " + s[0] + "," + s[1] + ")");
                    }
                }
            }
        }
        bool ok = bad.Count == 0 && KnightStayProbability.Compute(1, 1, 1, 3).Equals(KnightStayProbability.Fraction.ZERO)
            && KnightStayProbability.Compute(1, 0, 0, 5).Equals(KnightStayProbability.Fraction.Of(1, 4));
        Check(10, ok, "other board sizes (3, 4, 5) match path counting; on a 3 x 3 board no jump from the centre stays on | Bad: " + Fmt(bad));

        int[][] invalid = { new int[] { -1, 0, 0 }, new int[] { 1, 8, 0 }, new int[] { 1, 0, -1 } };
        List<string> errors = new List<string>();
        foreach (int[] a in invalid)
        {
            try
            {
                KnightStayProbability.Compute(a[0], a[1], a[2]);
                errors.Add("(" + a[0] + ", " + a[1] + "," + a[2] + ")");
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(11, errors.Count == 0, "negative k or an off-board start raises ArgumentException | Accepted: " + Fmt(errors));

        return failures > 0 ? 1 : 0;
    }
}
