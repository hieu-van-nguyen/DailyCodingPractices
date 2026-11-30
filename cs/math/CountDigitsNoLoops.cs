/*
 * This problem was asked by Amazon.
 *
 * Write a function that takes a natural number as input and returns the number of digits the input has.
 *
 * Constraint: don't use any loops.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Numerics;
using System.Runtime.CompilerServices;
using System.Text;
using System.Text.RegularExpressions;

namespace Dcp_math_CountDigitsNoLoops;

public static class CountDigitsNoLoops
{
    // SOLUTION-BEGIN (the loop-free scan in the test suite looks at the source between the two markers)

    private static readonly BigInteger Ten = new BigInteger(10);

    /// <summary>
    /// The decimal representation of n is a string, and its length is the answer: n.ToString().Length.
    /// No loop appears in the source, and 0 correctly has one digit. Natural numbers only (a negative or null
    /// input throws ArgumentException). The input is a BigInteger because Python's ints
    /// are unbounded; unlike CPython 3.11+, .NET has no limit on the size of a number converted to text, so the
    /// arithmetic version below is not needed as a fallback and is provided as an alternative.
    ///
    /// Time Complexity: O(d^2) for d digits in BigInteger's conversion to text (O(d) for ordinary sizes)
    /// Space Complexity: O(d)
    /// </summary>
    public static int CountDigits(BigInteger? n)
    {
        BigInteger v = CheckNatural(n);
        return v.ToString(CultureInfo.InvariantCulture).Length;
    }

    /// <summary>
    /// The arithmetic route: a positive n has floor(log10(n)) + 1 digits. A floating-point log10 can be off by one
    /// right at a power of ten for very large numbers, so the estimate d is verified with exact integer comparisons
    /// against 10^(d-1) &lt;= n &lt; 10^d and corrected by one step each way (no loop: the error is never more than one).
    /// n = 0 is handled separately because log10(0) is undefined. BigInteger has no log10, so log10 is taken of the
    /// top 60 bits and the dropped bits are added back as shift * log10(2) (this also works for numbers far
    /// beyond the range of a double).
    ///
    /// Time Complexity: O(1) arithmetic operations on d-digit integers (big powers cost more)
    /// Space Complexity: O(1)
    /// </summary>
    public static int CountDigitsLog(BigInteger? n)
    {
        BigInteger v = CheckNatural(n);
        if (v.IsZero)
        {
            return 1;
        }
        int shift = Math.Max(0, (int)v.GetBitLength() - 60);
        double log10 = Math.Log10((double)(v >> shift)) + shift * Math.Log10(2);
        int d = (int)log10 + 1;
        d -= BigInteger.Pow(Ten, d - 1).CompareTo(v) > 0 ? 1 : 0;      // estimate too high by one
        d += BigInteger.Pow(Ten, d).CompareTo(v) <= 0 ? 1 : 0;         // estimate too low by one
        return d;
    }

    /// <summary>The same count by recursion (still no loop): every division by ten drops one digit.</summary>
    public static int CountDigitsRecursive(BigInteger? n)
    {
        BigInteger v = CheckNatural(n);
        return v.CompareTo(Ten) < 0 ? 1 : 1 + CountDigitsRecursive(BigInteger.Divide(v, Ten));
    }

    private static BigInteger CheckNatural(BigInteger? n)
    {
        if (n == null || n.Value.Sign < 0)
        {
            throw new ArgumentException("n must be a natural number (0 or a positive integer)");
        }
        return n.Value;
    }

    // SOLUTION-END
}

/// <summary>Exact port of java.util.Random (48-bit LCG).</summary>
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

    public int NextInt()
    {
        return Next(32);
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

    public void NextBytes(byte[] bytes)
    {
        int i = 0;
        while (i < bytes.Length)
        {
            int rnd = NextInt();
            int n = Math.Min(bytes.Length - i, 4);
            while (n-- > 0)
            {
                bytes[i++] = unchecked((byte)rnd);
                rnd >>= 8;
            }
        }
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

    private static string Fmt<T>(IEnumerable<T> xs)
    {
        return "[" + string.Join(", ", xs) + "]";
    }

    private static BigInteger Big(long value)
    {
        return new BigInteger(value);
    }

    private static BigInteger Pow10(int exponent)
    {
        return BigInteger.Pow(new BigInteger(10), exponent);
    }

    /// <summary>Same as java.math.BigInteger(numBits, Random): uniform in [0, 2^numBits), drawn via nextBytes.</summary>
    private static BigInteger RandomBig(int numBits, JavaRandom rnd)
    {
        int numBytes = (numBits + 7) / 8;
        byte[] randomBits = new byte[numBytes];
        if (numBytes > 0)
        {
            rnd.NextBytes(randomBits);
            int excessBits = 8 * numBytes - numBits;
            randomBits[0] &= (byte)((1 << (8 - excessBits)) - 1);
        }
        return new BigInteger(randomBits, isUnsigned: true, isBigEndian: true);
    }

    /// <summary>Removes block and line comments and string literals so only code remains.</summary>
    private static string StripCommentsAndStrings(string source)
    {
        string noBlock = Regex.Replace(source, @"(?s)/\*.*?\*/", " ");
        string noLine = Regex.Replace(noBlock, @"//[^\n]*", " ");
        return Regex.Replace(noLine, @"""(\\.|[^""\\])*""", "\"\"");
    }

    private static string SourcePath([CallerFilePath] string path = "")
    {
        return path;
    }

    private static string? FindSource()
    {
        string[] candidates =
        {
            SourcePath(),
            Path.Combine(Directory.GetCurrentDirectory(), "c-sharp", "math", "CountDigitsNoLoops.cs"),
            Path.Combine(Directory.GetCurrentDirectory(), "math", "CountDigitsNoLoops.cs"),
            Path.Combine(Directory.GetCurrentDirectory(), "CountDigitsNoLoops.cs"),
        };
        foreach (string candidate in candidates)
        {
            if (candidate.Length > 0 && File.Exists(candidate))
            {
                return candidate;
            }
        }
        return null;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        long[][] testCases =
        {
            new long[] {0, 1}, new long[] {1, 1}, new long[] {9, 1}, new long[] {10, 2}, new long[] {99, 2},
            new long[] {100, 3}, new long[] {12345, 5}, new long[] {999999, 6},
            new long[] {1_000_000_000_000_000_000L, 19}, new long[] {999_999_999_999_999_999L, 18},
        };
        int number = 0;
        foreach (long[] testCase in testCases)
        {
            number++;
            BigInteger n = Big(testCase[0]);
            int[] results = {CountDigitsNoLoops.CountDigits(n), CountDigitsNoLoops.CountDigitsLog(n), CountDigitsNoLoops.CountDigitsRecursive(n)};
            int expected = (int)testCase[1];
            Check(number, results[0] == expected && results[1] == expected && results[2] == expected,
                $"n={n} | Expected: {expected}, Got: {Fmt(results)}");
        }

        number++;
        // The Python test inspects the AST; here the source text of the solution methods is scanned instead.
        string? path = FindSource();
        if (path == null)
        {
            Check(number, false, "the solution methods contain no for/foreach/while/do loops or LINQ (source file CountDigitsNoLoops.cs not found, so the scan could not run)");
        }
        else
        {
            try
            {
                string source = File.ReadAllText(path);
                int begin = source.IndexOf("// SOLUTION-" + "BEGIN", StringComparison.Ordinal);
                int end = source.IndexOf("// SOLUTION-" + "END", StringComparison.Ordinal);
                string code = StripCommentsAndStrings(source.Substring(begin, end - begin));
                bool loopFree = !Regex.IsMatch(code, @"\b(for|foreach|while|do)\b|\.ForEach\(|\.Aggregate\(|\.Range\(");
                Check(number, loopFree,
                    "the solution methods contain no for/foreach/while/do loops or LINQ (checked on the source)");
            }
            catch (Exception e)
            {
                Check(number, false, "the solution methods contain no loops (source scan failed: " + e + ")");
            }
        }

        number++;
        List<BigInteger> bad = new List<BigInteger>();
        for (int exponent = 0; exponent < 400; exponent++)
        {
            foreach (BigInteger n in new BigInteger[] {Pow10(exponent) - BigInteger.One, Pow10(exponent),
                Pow10(exponent) + BigInteger.One})
            {
                if (CountDigitsNoLoops.CountDigitsLog(n) != n.ToString(CultureInfo.InvariantCulture).Length)
                {
                    bad.Add(n);
                }
            }
        }
        Check(number, bad.Count == 0, "the log10 version is exact on, just below and just above every power of ten up to 10^399"
            + $" | Bad: {bad.Count}");

        number++;
        JavaRandom rng = new JavaRandom(181);
        int mismatches = 0;
        for (int round = 0; round < 3000; round++)
        {
            BigInteger bound = Pow10(rng.NextInt(60) + 1) + BigInteger.One;
            BigInteger n = RandomBig((int)bound.GetBitLength() + 8, rng) % bound;
            int digits = 0;
            BigInteger m = n;
            while (true)
            {                       // the test itself may loop: this is the independent count
                digits++;
                m = BigInteger.Divide(m, new BigInteger(10));
                if (m.IsZero)
                {
                    break;
                }
            }
            if (!(CountDigitsNoLoops.CountDigits(n) == digits && CountDigitsNoLoops.CountDigitsLog(n) == digits))
            {
                mismatches++;
            }
        }
        Check(number, mismatches == 0, $"3000 seeded random numbers up to 60 digits agree with a counting loop | Bad: {mismatches}");

        number++;
        BigInteger[] huge = {Pow10(5000), Pow10(5000) - BigInteger.One, Pow10(20000) + BigInteger.One};
        int[] expectedDigits = {5001, 5000, 20001};
        bool ok = true;
        StringBuilder got = new StringBuilder();
        for (int i = 0; i < huge.Length; i++)
        {
            int a = CountDigitsNoLoops.CountDigits(huge[i]);
            int b = CountDigitsNoLoops.CountDigitsLog(huge[i]);
            ok &= a == expectedDigits[i] && b == expectedDigits[i];
            got.Append('(').Append(a).Append(", ").Append(b).Append(") ");
        }
        Check(number, ok, "huge numbers still work (10^5000, 10^5000 - 1, 10^20000 + 1) | Got: " + got.ToString().Trim());

        number++;
        List<string> accepted = new List<string>();
        BigInteger?[] badInputs = {Big(-1), null, Big(long.MinValue), BigInteger.Negate(Pow10(50))};
        string[] names = {"countDigits", "countDigitsLog", "countDigitsRecursive"};
        foreach (BigInteger? badInput in badInputs)
        {
            for (int f = 0; f < names.Length; f++)
            {
                try
                {
                    int ignored = f == 0 ? CountDigitsNoLoops.CountDigits(badInput)
                        : f == 1 ? CountDigitsNoLoops.CountDigitsLog(badInput) : CountDigitsNoLoops.CountDigitsRecursive(badInput);
                    accepted.Add($"{names[f]}({badInput}) -> {ignored}");
                }
                catch (ArgumentException)
                {
                    // the expected outcome
                }
            }
        }
        Check(number, accepted.Count == 0, "negative and null input raise ArgumentException (the type checks of the Python "
            + "test have no C# equivalent) | Accepted: " + Fmt(accepted));

        return failures > 0 ? 1 : 0;
    }
}
