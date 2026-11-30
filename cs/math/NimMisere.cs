/*
 * This problem was asked by Google.
 *
 * The game of Nim is played as follows. Starting with three heaps, each
 * containing a variable number of items, two players take turns removing one
 * or more items from a single pile. The player who eventually is forced to
 * take the last stone loses. For example, if the initial heap sizes are 3, 4,
 * and 5, a game could be played as shown below:
 *
 *   A  |  B  |  C
 * -----------------
 *   3  |  4  |  5
 *   3  |  1  |  3
 *   3  |  1  |  3
 *   0  |  1  |  3
 *   0  |  1  |  0
 *   0  |  0  |  0
 *
 * In other words, to start, the first player takes three items from pile B.
 * The second player responds by removing two stones from pile C. The game
 * continues in this way until player one takes last stone and loses.
 *
 * Given a list of non-zero starting values [a, b, c], and assuming optimal
 * play, determine whether the first player has a forced win.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_math_NimMisere;

public static class NimMisere
{
    /// <summary>
    /// This is the MISERE form of Nim (taking the last stone loses), whose solution is the classic Bouton /
    /// Sprague-Grundy result with one exception:
    /// <list type="bullet">
    /// <item>if some heap has two or more stones, play exactly as in normal Nim: the player to move wins iff the
    /// XOR of the heap sizes is non-zero (move to a position with XOR 0 and, at the end, leave an odd number of
    /// single-stone heaps);</item>
    /// <item>if every heap has at most one stone, the players are forced to alternate taking single stones, so the
    /// player to move wins iff the number of one-stone heaps is EVEN (the opponent is then the one left with the
    /// last stone).</item>
    /// </list>
    /// An all-empty position counts as a win for the player to move, because the previous player just took the
    /// last stone and lost. Works for any number of heaps, not only three; empty heaps are allowed. A negative
    /// heap size throws <see cref="ArgumentException"/> (the Python non-integer checks have no C# counterpart).
    ///
    /// Time Complexity: O(number of heaps)
    /// Space Complexity: O(1)
    /// </summary>
    public static bool FirstPlayerWins(int[] heaps)
    {
        foreach (int h in heaps)
        {
            if (h < 0)
            {
                throw new ArgumentException("heap sizes must be non-negative integers");
            }
        }
        bool allAtMostOne = true;
        long sum = 0;
        foreach (int h in heaps)
        {
            if (h > 1)
            {
                allAtMostOne = false;
            }
            sum += h;
        }
        if (allAtMostOne)
        {
            return sum % 2 == 0;
        }
        int xor = 0;
        foreach (int h in heaps)
        {
            xor ^= h;
        }
        return xor != 0;
    }

    /// <summary>Independent oracle: exhaustive minimax over every position (memoised, order of heaps ignored).</summary>
    public static bool FirstPlayerWinsBySearch(int[] heaps)
    {
        return Wins(SortedKey(heaps), new Dictionary<List<int>, bool>(new ListComparer()));
    }

    private static List<int> SortedKey(int[] heaps)
    {
        int[] copy = (int[])heaps.Clone();
        Array.Sort(copy);
        List<int> key = new List<int>();
        foreach (int h in copy)
        {
            key.Add(h);
        }
        return key;
    }

    private static bool Wins(List<int> state, Dictionary<List<int>, bool> memo)
    {
        if (memo.TryGetValue(state, out bool cached))
        {
            return cached;
        }
        bool result;
        int total = 0;
        foreach (int h in state)
        {
            total += h;
        }
        if (total == 0)
        {
            result = true;                                    // the opponent just took the last stone
        }
        else
        {
            result = false;
            // Java breaks out of both loops on the first winning move; the !result conditions do the same here.
            for (int i = 0; i < state.Count && !result; i++)
            {
                int size = state[i];
                for (int take = 1; take <= size && !result; take++)
                {
                    int[] after = new int[state.Count];
                    for (int j = 0; j < after.Length; j++)
                    {
                        after[j] = state[j];
                    }
                    after[i] = size - take;
                    if (!Wins(SortedKey(after), memo))
                    {
                        result = true;
                    }
                }
            }
        }
        memo[state] = result;
        return result;
    }
}

/// <summary>Structural equality for int lists, so they can be dictionary keys.</summary>
public sealed class ListComparer : IEqualityComparer<List<int>>
{
    public bool Equals(List<int>? x, List<int>? y)
    {
        if (ReferenceEquals(x, y))
        {
            return true;
        }
        if (x is null || y is null)
        {
            return false;
        }
        return x.SequenceEqual(y);
    }

    public int GetHashCode(List<int> obj)
    {
        HashCode hash = new HashCode();
        foreach (int value in obj)
        {
            hash.Add(value);
        }
        return hash.ToHashCode();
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

    private static string B(bool value)
    {
        return value ? "true" : "false";
    }

    private static string Fmt<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items) + "]";
    }

    /// <summary>Calls <c>visit</c> for every heap vector of the given length with entries in [0, maxSize].</summary>
    private static void ForEachPosition(int length, int maxSize, Action<int[]> visit)
    {
        int[] heaps = new int[length];
        while (true)
        {
            visit((int[])heaps.Clone());
            int i = length - 1;
            while (i >= 0 && heaps[i] == maxSize)
            {
                heaps[i] = 0;
                i--;
            }
            if (i < 0)
            {
                return;
            }
            heaps[i]++;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        bool first = NimMisere.FirstPlayerWins(new int[] { 3, 4, 5 });
        Check(1, first, "the prompt's heaps: XOR is 2, so the first player can win | Expected: true, Got: " + B(first));

        (int[] Heaps, bool Expected)[] testCases = new (int[] Heaps, bool Expected)[]
        {
            (new int[] { 1 }, false),               // forced to take the only (last) stone
            (new int[] { 2 }, true),                // take one, leaving the opponent the last stone
            (new int[] { 1, 1 }, true),             // take one; the opponent must take the last
            (new int[] { 1, 1, 1 }, false),
            (new int[] { 2, 2 }, false),            // XOR 0
            (new int[] { 1, 2 }, true),
            (new int[] { 1, 1, 2 }, true),          // XOR is 2 (non-zero): win by taking the whole big heap, leaving 1, 1
            (new int[] { 3, 3 }, false),
            (new int[] { 1, 2, 3 }, false),
            (new int[] { 4, 5, 6 }, true),
            (new int[] { 7 }, true),
            (new int[] { 2, 1, 1 }, true),
        };
        int number = 1;
        foreach (var testCase in testCases)
        {
            number++;
            int[] heaps = testCase.Heaps;
            bool expected = testCase.Expected;
            bool result = NimMisere.FirstPlayerWins(heaps);
            bool oracle = NimMisere.FirstPlayerWinsBySearch(heaps);
            Check(number, result == expected && oracle == expected, "heaps=" + Fmt(heaps)
                    + " | Expected: " + B(expected) + ", Got: " + B(result) + ", search says: " + B(oracle));
        }

        number++;
        List<string> bad = new List<string>();
        for (int count = 1; count < 5; count++)
        {
            ForEachPosition(count, 4, position =>
            {
                if (NimMisere.FirstPlayerWins(position) != NimMisere.FirstPlayerWinsBySearch(position))
                {
                    bad.Add(Fmt(position));
                }
            });
        }
        Check(number, bad.Count == 0, "every position of 1-4 heaps of size 0-4 (the formula equals full minimax) | Bad: "
                + Fmt(bad.GetRange(0, Math.Min(3, bad.Count))));

        number++;
        List<string> bad7 = new List<string>();
        ForEachPosition(7, 2, position7 =>
        {
            if (NimMisere.FirstPlayerWins(position7) != NimMisere.FirstPlayerWinsBySearch(position7))
            {
                bad7.Add(Fmt(position7));
            }
        });
        Check(number, bad7.Count == 0, "every position of 7 heaps of size 0-2, where the single-stone rule matters most"
                + " | Bad: " + Fmt(bad7.GetRange(0, Math.Min(3, bad7.Count))));

        number++;
        List<string> badOrder = new List<string>();
        foreach (int[] h in new int[][] { new int[] { 3, 4, 5 }, new int[] { 1, 2, 3 }, new int[] { 5, 5, 1 }, new int[] { 0, 0, 6 } })
        {
            int[] reversed = new int[h.Length];
            for (int i = 0; i < h.Length; i++)
            {
                reversed[i] = h[h.Length - 1 - i];
            }
            if (NimMisere.FirstPlayerWins(h) != NimMisere.FirstPlayerWins(reversed))
            {
                badOrder.Add(Fmt(h));
            }
        }
        Check(number, badOrder.Count == 0, "the order of the heaps does not matter | Bad: " + Fmt(badOrder));

        // Python checks that negative, fractional and non-numeric sizes raise ValueError; C#'s int[] type rules
        // out the latter two, so only the negative sizes are checked here.
        number++;
        List<string> errors = new List<string>();
        foreach (int[] negativeHeaps in new int[][] { new int[] { -1, 2 }, new int[] { 2, -1 }, new int[] { int.MinValue } })
        {
            try
            {
                NimMisere.FirstPlayerWins(negativeHeaps);
                errors.Add(Fmt(negativeHeaps));
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(number, errors.Count == 0, "negative sizes raise ArgumentException | Accepted: " + Fmt(errors));

        return failures > 0 ? 1 : 0;
    }
}
