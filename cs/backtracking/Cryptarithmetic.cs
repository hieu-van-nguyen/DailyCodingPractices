/*
 * This problem was asked by Google.
 *
 * A cryptarithmetic puzzle is a mathematical game where the digits of some
 * numbers are represented by letters. Each letter represents a unique digit.
 *
 * For example, a puzzle of the form:
 *
 *   SEND
 * + MORE
 * --------
 *  MONEY
 *
 * may have the solution:
 *
 * {'S': 9, 'E': 5, 'N': 6, 'D': 7, 'M': 1, 'O', 0, 'R': 8, 'Y': 2}
 *
 * Given a three-word puzzle like the one above, create an algorithm that
 * finds a solution.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;

namespace Dcp_backtracking_Cryptarithmetic;

/// <summary>Small insertion-ordered letter-to-digit map (Java LinkedHashMap&lt;Character, Integer&gt;).</summary>
public sealed class LinkedMap
{
    private readonly List<char> keys = new List<char>();
    private readonly Dictionary<char, int> map = new Dictionary<char, int>();

    public LinkedMap()
    {
    }

    public LinkedMap(LinkedMap other)
    {
        foreach (char key in other.keys)
        {
            keys.Add(key);
            map[key] = other.map[key];
        }
    }

    public int Count
    {
        get { return keys.Count; }
    }

    public void Put(char key, int value)
    {
        if (!map.ContainsKey(key))
        {
            keys.Add(key);
        }
        map[key] = value;
    }

    public void Remove(char key)
    {
        if (map.Remove(key))
        {
            keys.Remove(key);
        }
    }

    public int Get(char key)
    {
        return map[key];
    }

    public IEnumerable<int> Values()
    {
        foreach (char key in keys)
        {
            yield return map[key];
        }
    }

    /// <summary>Map equality (order-independent), like Java Map.equals.</summary>
    public bool SameAs(Dictionary<char, int> other)
    {
        if (other.Count != map.Count)
        {
            return false;
        }
        foreach (KeyValuePair<char, int> entry in other)
        {
            if (!map.TryGetValue(entry.Key, out int value) || value != entry.Value)
            {
                return false;
            }
        }
        return true;
    }

    /// <summary>Java Map.toString format: {S=9, E=5}.</summary>
    public override string ToString()
    {
        return "{" + string.Join(", ", keys.Select(key => key + "=" + map[key].ToString(CultureInfo.InvariantCulture))) + "}";
    }
}

public static class Cryptarithmetic
{
    /// <summary>
    /// Finds digits for the letters so that first + second = result, with different letters getting different
    /// digits and no multi-letter word starting with 0. Returns a map {letter -> digit}, or null if there
    /// is no solution.
    ///
    /// Column-by-column backtracking. Letters are assigned in the order they appear when reading the columns
    /// from the rightmost (units) column leftwards. As soon as every letter of a column and all the columns to its
    /// right are known, that column's sum (plus the carry from the column before) is checked against its result
    /// digit, so wrong choices are cut off after only a few letters instead of after all of them. That is what
    /// makes 8 letters (about 1.8 million digit assignments) quick.
    ///
    /// Words are upper-cased first. If several solutions exist, one is returned. More than 10 distinct letters
    /// can never work (null).
    ///
    /// Time Complexity: exponential in the number of letters, heavily pruned
    /// Space Complexity: O(letters)
    /// </summary>
    public static LinkedMap? SolveCryptarithm(string first, string second, string result)
    {
        string[] words = {first.ToUpperInvariant(), second.ToUpperInvariant(), result.ToUpperInvariant()};
        string a = words[0];
        string b = words[1];
        string c = words[2];
        int width = c.Length;
        if (a.Length > width || b.Length > width)
        {
            return null;                              // the sum cannot be shorter than an addend
        }

        List<char> order = new List<char>();
        for (int column = 0; column < width; column++)
        {
            foreach (string word in words)
            {
                if (column < word.Length)
                {
                    char letter = word[word.Length - 1 - column];
                    if (!order.Contains(letter))
                    {
                        order.Add(letter);
                    }
                }
            }
        }
        if (order.Count > 10)
        {
            return null;
        }

        HashSet<char> firstLetters = new HashSet<char>();
        foreach (string word in words)
        {
            if (word.Length > 1)
            {
                firstLetters.Add(word[0]);
            }
        }

        int[] assignedColumns = new int[order.Count];   // how many columns are fully known after each letter
        HashSet<char> known = new HashSet<char>();
        for (int i = 0; i < order.Count; i++)
        {
            known.Add(order[i]);
            int complete = -1;
            for (int column = 0; column < width; column++)
            {
                bool allKnown = true;
                foreach (string word in words)
                {
                    if (column < word.Length && !known.Contains(word[word.Length - 1 - column]))
                    {
                        allKnown = false;
                    }
                }
                if (allKnown)
                {
                    complete = column;
                }
                else
                {
                    break;
                }
            }
            assignedColumns[i] = complete;
        }

        Solver solver = new Solver(a, b, c, width, order, firstLetters, assignedColumns);
        return solver.Place(0) ? new LinkedMap(solver.Values) : null;
    }

    private sealed class Solver
    {
        private readonly string a;
        private readonly string b;
        private readonly string c;
        private readonly int width;
        private readonly List<char> order;
        private readonly HashSet<char> firstLetters;
        private readonly int[] assignedColumns;
        public readonly LinkedMap Values = new LinkedMap();
        private readonly bool[] used = new bool[10];

        public Solver(string a, string b, string c, int width, List<char> order, HashSet<char> firstLetters,
               int[] assignedColumns)
        {
            this.a = a;
            this.b = b;
            this.c = c;
            this.width = width;
            this.order = order;
            this.firstLetters = firstLetters;
            this.assignedColumns = assignedColumns;
        }

        private int DigitAt(string word, int column)
        {
            return column < word.Length ? Values.Get(word[word.Length - 1 - column]) : 0;
        }

        private bool ColumnsHold(int upto)
        {
            int carry = 0;
            for (int column = 0; column <= upto; column++)
            {
                int total = DigitAt(a, column) + DigitAt(b, column) + carry;
                if (total % 10 != DigitAt(c, column))
                {
                    return false;
                }
                carry = total / 10;
            }
            return upto < width - 1 || carry == 0;
        }

        public bool Place(int index)
        {
            if (index == order.Count)
            {
                return true;
            }
            char letter = order[index];
            for (int digit = 0; digit < 10; digit++)
            {
                if (used[digit] || (digit == 0 && firstLetters.Contains(letter)))
                {
                    continue;
                }
                Values.Put(letter, digit);
                used[digit] = true;
                if ((assignedColumns[index] < 0 || ColumnsHold(assignedColumns[index])) && Place(index + 1))
                {
                    return true;
                }
                used[digit] = false;
                Values.Remove(letter);
            }
            return false;
        }
    }

    /// <summary>Numeric value of a word under the given letter-to-digit map; an empty word throws ArgumentException.</summary>
    public static long Evaluate(string word, LinkedMap values)
    {
        if (word.Length == 0)
        {
            throw new ArgumentException("empty word");
        }
        long value = 0;
        foreach (char ch in word.ToUpperInvariant())
        {
            value = value * 10 + values.Get(ch);
        }
        return value;
    }

    /// <summary>Independent oracle (only for few letters): try every injective assignment of digits.</summary>
    public static LinkedMap? SolveByPermutations(string first, string second, string result)
    {
        string[] words = {first.ToUpperInvariant(), second.ToUpperInvariant(), result.ToUpperInvariant()};
        SortedSet<char> letterSet = new SortedSet<char>();
        foreach (string word in words)
        {
            foreach (char ch in word)
            {
                letterSet.Add(ch);
            }
        }
        if (letterSet.Count > 10)
        {
            return null;
        }
        List<char> letters = new List<char>(letterSet);
        return Permute(words, letters, 0, new LinkedMap(), new bool[10]);
    }

    private static LinkedMap? Permute(string[] words, List<char> letters, int index, LinkedMap values, bool[] used)
    {
        if (index == letters.Count)
        {
            foreach (string w in words)
            {
                if (w.Length > 1 && values.Get(w[0]) == 0)
                {
                    return null;
                }
            }
            if (Evaluate(words[0], values) + Evaluate(words[1], values) == Evaluate(words[2], values))
            {
                return new LinkedMap(values);
            }
            return null;
        }
        for (int digit = 0; digit < 10; digit++)
        {
            if (used[digit])
            {
                continue;
            }
            used[digit] = true;
            values.Put(letters[index], digit);
            LinkedMap? found = Permute(words, letters, index + 1, values, used);
            values.Remove(letters[index]);
            used[digit] = false;
            if (found != null)
            {
                return found;
            }
        }
        return null;
    }

    /// <summary>True when the solution adds up, uses distinct digits and gives no multi-letter word a leading zero.</summary>
    public static bool IsValidSolution(string[] puzzle, LinkedMap? solution)
    {
        if (solution == null)
        {
            return false;
        }
        bool ok = Evaluate(puzzle[0], solution) + Evaluate(puzzle[1], solution) == Evaluate(puzzle[2], solution)
                && new HashSet<int>(solution.Values()).Count == solution.Count;
        foreach (string w in puzzle)
        {
            if (w.Length > 1 && solution.Get(w[0]) == 0)
            {
                ok = false;
            }
        }
        return ok;
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG).</summary>
public sealed class JavaRandom
{
    private const long Multiplier = 0x5DEECE66DL;
    private const long Addend = 0xBL;
    private const long Mask = (1L << 48) - 1;

    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ Multiplier) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * Multiplier + Addend) & Mask;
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

    // Java prints a null map as "null".
    private static string Show(LinkedMap? map)
    {
        return map == null ? "null" : map.ToString();
    }

    private static bool MapEquals(Dictionary<char, int> expected, LinkedMap? actual)
    {
        return actual != null && actual.SameAs(expected);
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        LinkedMap? solution = Cryptarithmetic.SolveCryptarithm("SEND", "MORE", "MONEY");
        Dictionary<char, int> expected = new Dictionary<char, int>
        {
            {'S', 9}, {'E', 5}, {'N', 6}, {'D', 7}, {'M', 1}, {'O', 0}, {'R', 8}, {'Y', 2},
        };
        Check(1, MapEquals(expected, solution), "SEND + MORE = MONEY, the prompt's solution | Got: " + Show(solution));

        string[][] puzzles =
        {
            new string[] {"TWO", "TWO", "FOUR"}, new string[] {"CROSS", "ROADS", "DANGER"}, new string[] {"A", "B", "C"},
        };
        int number = 1;
        foreach (string[] puzzle in puzzles)
        {
            number++;
            solution = Cryptarithmetic.SolveCryptarithm(puzzle[0], puzzle[1], puzzle[2]);
            Check(number, Cryptarithmetic.IsValidSolution(puzzle, solution), puzzle[0] + " + " + puzzle[1] + " = " + puzzle[2]
                    + " has a valid solution | Got: " + Show(solution));
        }

        Check(5, Cryptarithmetic.SolveCryptarithm("AA", "BB", "CCC") == null, "AA + BB = CCC is impossible | Expected: null");
        Check(6, Cryptarithmetic.SolveCryptarithm("ABC", "D", "EF") == null, "the sum is shorter than an addend | Expected: null");
        Check(7, Cryptarithmetic.SolveCryptarithm("ABCDEF", "GHIJKL", "MNOPQRS") == null,
                "13 distinct letters cannot get distinct digits | Expected: null");
        Check(8, Cryptarithmetic.SolveCryptarithm("A", "A", "B") != null, "A + A = B (solutions exist, e.g. 1 + 1 = 2)");

        solution = Cryptarithmetic.SolveCryptarithm("send", "more", "money");
        Check(9, MapEquals(expected, solution), "lower-case input is accepted");

        JavaRandom rng = new JavaRandom(69);
        List<string> bad = new List<string>();
        bool sawSolvable = false;
        bool sawUnsolvable = false;
        for (int round = 0; round < 80; round++)
        {
            string[] words = new string[3];
            for (int w = 0; w < 3; w++)
            {
                StringBuilder sb = new StringBuilder();
                int length = 1 + rng.NextInt(3);
                for (int i = 0; i < length; i++)
                {
                    sb.Append("ABCDE"[rng.NextInt(5)]);
                }
                words[w] = sb.ToString();
            }
            LinkedMap? ours = Cryptarithmetic.SolveCryptarithm(words[0], words[1], words[2]);
            LinkedMap? theirs = Cryptarithmetic.SolveByPermutations(words[0], words[1], words[2]);
            if (theirs != null)
            {
                sawSolvable = true;
            }
            else
            {
                sawUnsolvable = true;
            }
            bool valid = ours == null || Cryptarithmetic.IsValidSolution(words, ours);
            if ((ours == null) != (theirs == null) || !valid)
            {
                bad.Add(string.Join(" ", words));
            }
        }
        bool ok = bad.Count == 0 && sawSolvable && sawUnsolvable;
        Check(10, ok, "80 seeded random puzzles agree with the all-assignments search on solvable vs not, and every "
                + "solution is valid | Bad: " + "[" + string.Join(", ", bad.GetRange(0, Math.Min(2, bad.Count))) + "]");

        return failures > 0 ? 1 : 0;
    }
}
