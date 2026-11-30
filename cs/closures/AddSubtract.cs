/*
 * This problem was asked by Squarespace.
 *
 * Write a function, addSubtract, which alternately adds and subtracts curried arguments. Here are some sample operations:
 *
 * addSubtract(7) -> 7
 *
 * addSubtract(1)(2)(3) -> 1 + 2 - 3 -> 0
 *
 * addSubtract(-5)(10)(3)(9) -> -5 + 10 - 3 + 9 -> 11
 *
 * (C# has no callable numbers, so the curried calls are written addSubtract(1).Call(2).Call(3), and the
 * running total is read with Value(). The function is named AddSubtract.Compute because a member may not share
 * its class's name.)
 */

#nullable enable

using System;
using System.Globalization;

namespace Dcp_closures_AddSubtract;

public static class AddSubtract
{
    /// <summary>
    /// The running total together with the sign of the next operation. Python used a callable int subclass; C#
    /// cannot make a number callable, so this small immutable class plays that role: <see cref="Value"/> is the
    /// total and <see cref="Call"/> returns a NEW Running with the number added or subtracted, so curried calls
    /// look like <c>Compute(1).Call(2).Call(3)</c>. Because each call returns a fresh object and nothing is
    /// mutated, a partial result can be reused: <c>f = Compute(1); f.Call(2)</c> and <c>f.Call(5)</c> do not
    /// affect each other.
    ///
    /// Arithmetic overflow throws <see cref="ArithmeticException"/> (OverflowException) instead of silently
    /// wrapping around.
    /// </summary>
    public sealed class Running
    {
        private readonly long total;
        private readonly int nextSign;

        internal Running(long total, int nextSign)
        {
            this.total = total;
            this.nextSign = nextSign;
        }

        /// <summary>The running total after the arguments seen so far.</summary>
        public long Value()
        {
            return total;
        }

        /// <summary>Adds or subtracts the number (alternating, starting with an addition) and returns the new state.</summary>
        public Running Call(long number)
        {
            long delta = nextSign > 0 ? number : checked(-number);
            return new Running(checked(total + delta), -nextSign);
        }

        public override bool Equals(object? o)
        {
            return o is Running other && other.total == total && other.nextSign == nextSign;
        }

        public override int GetHashCode()
        {
            return unchecked(31 * total.GetHashCode() + nextSign);
        }

        public override string ToString()
        {
            return total.ToString(CultureInfo.InvariantCulture);
        }
    }

    /// <summary>
    /// The first argument starts the total, then the following arguments are alternately added and subtracted,
    /// beginning with an addition: the second is added, the third subtracted, the fourth added, and so on (this
    /// is how the prompt's examples work out: 1 + 2 - 3 = 0, -5 + 10 - 3 + 9 = 11). A single argument just gives
    /// itself. Read the total with <c>Value()</c>; continue the chain with <c>Call(next)</c>.
    ///
    /// Time Complexity: O(1) per call (O(k) for k arguments)
    /// Space Complexity: O(1) per call
    /// </summary>
    public static Running Compute(long first)
    {
        return new Running(first, 1);
    }
}

// --- Test Suite ---

public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        unchecked
        {
            seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
            return (int)(seed >>> (48 - bits));
        }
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
        for (int u = r; unchecked(u - (r = u % bound) + m) < 0; u = Next(31))
        {
        }
        return r;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        AddSubtract.Running result = AddSubtract.Compute(7);
        Check(1, result.Value() == 7, "addSubtract(7) -> 7 | Got: " + result);

        result = AddSubtract.Compute(1).Call(2).Call(3);
        Check(2, result.Value() == 0, "addSubtract(1).call(2).call(3) -> 1 + 2 - 3 -> 0 | Got: " + result);

        result = AddSubtract.Compute(-5).Call(10).Call(3).Call(9);
        Check(3, result.Value() == 11, "addSubtract(-5).call(10).call(3).call(9) -> 11 | Got: " + result);

        AddSubtract.Running baseRun = AddSubtract.Compute(1);
        AddSubtract.Running two = baseRun.Call(2);
        AddSubtract.Running five = baseRun.Call(5);
        Check(4, baseRun.Value() == 1 && two.Value() == 3 && five.Value() == 6 && two.Call(10).Value() == -7,
                "partial results are not mutated by later calls (1 + 2 = 3, 1 + 5 = 6, 1 + 2 - 10 = -7) | Got: "
                        + baseRun + ", " + two + ", " + five + ", " + two.Call(10));

        JavaRandom rng = new JavaRandom(166);
        int bad = 0;
        for (int round = 0; round < 500; round++)
        {
            long[] numbers = new long[rng.NextInt(12) + 1];
            for (int i = 0; i < numbers.Length; i++)
            {
                numbers[i] = rng.NextInt(101) - 50;
            }
            long expected = numbers[0];
            for (int i = 1; i < numbers.Length; i++)
            {
                expected += i % 2 == 1 ? numbers[i] : -numbers[i];
            }
            AddSubtract.Running roundChain = AddSubtract.Compute(numbers[0]);
            for (int i = 1; i < numbers.Length; i++)
            {
                roundChain = roundChain.Call(numbers[i]);
            }
            if (roundChain.Value() != expected)
            {
                bad++;
            }
        }
        Check(5, bad == 0, "500 seeded random chains (first, then + - + - ...) match a direct sum | Bad: " + bad);

        AddSubtract.Running chain = AddSubtract.Compute(0);
        long expectedSum = 0;
        for (int i = 1; i <= 2000; i++)
        {
            chain = chain.Call(i);
            expectedSum += i % 2 == 1 ? i : -i;   // 0, then +1 -2 +3 -4 ...
        }
        Check(6, chain.Value() == expectedSum,
                "a chain of 2000 calls (no recursion involved) | Expected: " + expectedSum + ", Got: " + chain);

        Check(7, AddSubtract.Compute(1).Call(2).Call(3).ToString() == "0" && AddSubtract.Compute(4).Call(1).Value() + 1 == 6
                        && AddSubtract.Compute(1).Call(2).Equals(AddSubtract.Compute(1).Call(2)),
                "the result prints as a plain number, supports arithmetic on Value(), and compares by state");

        // Python rejected floats, strings, None and bools with TypeError because its callable int subclass would
        // silently truncate them. C#'s static types already rule those out, so the nearest meaningful check is
        // that overflow is detected rather than silently wrapping.
        int rejected = 0;
        try
        {
            AddSubtract.Compute(long.MaxValue).Call(1);
        }
        catch (ArithmeticException)
        {
            rejected++;
        }
        try
        {
            AddSubtract.Compute(0).Call(long.MinValue).Call(1).Call(long.MinValue);
        }
        catch (ArithmeticException)
        {
            rejected++;
        }
        try
        {
            AddSubtract.Compute(0).Call(1).Call(long.MinValue);
        }
        catch (ArithmeticException)
        {
            rejected++;
        }
        Check(8, rejected == 3, "overflow throws ArithmeticException instead of silently wrapping around");

        return failures > 0 ? 1 : 0;
    }
}
