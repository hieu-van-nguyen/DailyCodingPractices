/*
 * This problem was asked by Microsoft.
 *
 * You are given an string representing the initial conditions of some
 * dominoes. Each element can take one of three values:
 *
 * L, meaning the domino has just been pushed to the left,
 * R, meaning the domino has just been pushed to the right, or
 * ., meaning the domino is standing still.
 * Determine the orientation of each tile when the dominoes stop falling.
 * Note that if a domino receives a force from the left and right side
 * simultaneously, it will remain upright.
 *
 * For example, given the string .L.R....L, you should return LL.RRRLLL.
 *
 * Given the string ..R...L.L, you should return ..RR.LLLL
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_simulation_Dominoes;

/// <summary>The 48-bit LCG of java.util.Random, so seeds reproduce Java's streams.</summary>
internal sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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
}

public static class Dominoes
{
    /// <summary>
    /// Force-array method, two sweeps, no simulation of time steps.
    /// - Left to right: an 'R' sets a force equal to the board length, which then fades by one per tile; an 'L'
    /// blocks it (force 0). A tile's rightward force is how strongly (how recently) the nearest 'R' on its left
    /// pushes it, if nothing blocks it in between.
    /// - Right to left: the same with 'L' and a leftward (negative) force.
    /// Adding both: a positive total means the nearest push came from the left and is closer than any from the
    /// right, so the tile falls right; a negative total falls left; zero means equal distances (or no push) and the
    /// tile stays upright. A starting 'R' or 'L' keeps its own direction, since the other sweep resets to 0 there.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(n)
    /// </summary>
    public static string FinalDominoes(string dominoes)
    {
        int n = dominoes.Length;
        int[] forces = new int[n];

        int force = 0;
        for (int i = 0; i < n; i++)
        {
            char tile = dominoes[i];
            if (tile == 'R')
            {
                force = n;
            }
            else if (tile == 'L')
            {
                force = 0;
            }
            else
            {
                force = Math.Max(force - 1, 0);
            }
            forces[i] += force;
        }

        force = 0;
        for (int i = n - 1; i >= 0; i--)
        {
            char tile = dominoes[i];
            if (tile == 'L')
            {
                force = n;
            }
            else if (tile == 'R')
            {
                force = 0;
            }
            else
            {
                force = Math.Max(force - 1, 0);
            }
            forces[i] -= force;
        }

        StringBuilder sb = new StringBuilder(n);
        foreach (int f in forces)
        {
            sb.Append(f > 0 ? 'R' : f < 0 ? 'L' : '.');
        }
        return sb.ToString();
    }

    /// <summary>Independent oracle: advance time one step at a time until nothing changes.</summary>
    public static string FinalDominoesBySimulation(string dominoes)
    {
        string current = dominoes;
        while (true)
        {
            char[] next = current.ToCharArray();
            for (int i = 0; i < current.Length; i++)
            {
                if (current[i] != '.')
                {
                    continue;
                }
                bool fromLeft = i > 0 && current[i - 1] == 'R';
                bool fromRight = i + 1 < current.Length && current[i + 1] == 'L';
                if (fromLeft != fromRight)                   // exactly one side pushes; both cancel out
                {
                    next[i] = fromLeft ? 'R' : 'L';
                }
            }
            string nextString = new string(next);
            if (nextString == current)
            {
                return current;
            }
            current = nextString;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        string[][] testCases =
        {
            new string[] { ".L.R....L", "LL.RRRLLL" },
            new string[] { "..R...L.L", "..RR.LLLL" },
            new string[] { "", "" },
            new string[] { "...", "..." },
            new string[] { "R...", "RRRR" },
            new string[] { "...L", "LLLL" },
            new string[] { "R.L", "R.L" },              // equal force from both sides: stays upright
            new string[] { "R..L", "RRLL" },
            new string[] { "RL", "RL" },
            new string[] { "L.R", "L.R" },
            new string[] { "R.R.L", "RRR.L" },
            new string[] { ".R.L.", ".R.L." },
            new string[] { "L...R", "L...R" },
            new string[] { "R.....L", "RRR.LLL" },
        };

        int number = 0;
        foreach (string[] testCase in testCases)
        {
            number++;
            string caseResult = Dominoes.FinalDominoes(testCase[0]);
            Check(number, caseResult == testCase[1], $"'{testCase[0]}' | Expected: '{testCase[1]}', Got: '{caseResult}'");
        }

        number++;
        JavaRandom rng = new JavaRandom(96);
        string choices = ".LR..";
        List<string> bad = new List<string>();
        int upright = 0;
        for (int round = 0; round < 2000; round++)
        {
            StringBuilder sb = new StringBuilder();
            int length = rng.NextInt(15);
            for (int i = 0; i < length; i++)
            {
                sb.Append(choices[rng.NextInt(choices.Length)]);
            }
            string dominoes = sb.ToString();
            string roundResult = Dominoes.FinalDominoes(dominoes);
            if (roundResult.IndexOf('.') >= 0)
            {
                upright++;
            }
            if (roundResult != Dominoes.FinalDominoesBySimulation(dominoes))
            {
                bad.Add(dominoes);
            }
        }
        bool ok = bad.Count == 0 && upright > 100;
        string badText = "[" + string.Join(", ", bad.Take(Math.Min(2, bad.Count))) + "]";
        Check(number, ok, $"2000 seeded random strings match the step-by-step simulation ({upright} keep a tile upright) | Bad: {badText}");

        number++;
        string big = "R" + new string('.', 49999) + "L" + new string('.', 50000) + "R" + new string('.', 49999);
        string bigResult = Dominoes.FinalDominoes(big);
        ok = bigResult.Length == big.Length && bigResult[0] == 'R' && bigResult[50000] == 'L'
            && bigResult[25000] == '.' && bigResult.Substring(1, 24999) == new string('R', 24999)
            && bigResult.Substring(25001, 24999) == new string('L', 24999)
            && bigResult.Substring(50001, 50000) == new string('.', 50000)
            && bigResult.EndsWith(new string('R', 50000), StringComparison.Ordinal);
        Check(number, ok, "a 150000-tile row is handled in linear time (middle tile of the first gap stays upright)");

        return failures > 0 ? 1 : 0;
    }
}
