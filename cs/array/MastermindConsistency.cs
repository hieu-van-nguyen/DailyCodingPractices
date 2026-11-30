/*
 * This problem was asked by Facebook.
 *
 * Mastermind is a two-player game in which the first player attempts to guess the secret code of the second. In this version, the code may be any six-digit number with all distinct digits.
 *
 * Each turn the first player guesses some number, and the second player responds by saying how many digits in this number correctly matched their location in the secret code. For example, if the secret code were 123456, then a guess of 175286 would score two, since 1 and 6 were correctly placed.
 *
 * Write an algorithm which, given a sequence of guesses and their scores, determines whether there exists some secret code that could have produced them.
 *
 * For example, for the following scores you should return True, since they correspond to the secret code 123456:
 *
 * {175286: 2, 293416: 3, 654321: 0}
 * However, it is impossible for any key to result in the following scores, so in this case you should return False:
 *
 * {123456: 4, 345678: 4, 567890: 4}
 */

#nullable enable
using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_array_MastermindConsistency;

/// <summary>Exact port of java.util.Random (48-bit LCG).</summary>
internal sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long seed)
    {
        this.seed = (seed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
    }

    private int Next(int bits)
    {
        seed = (seed * 0x5DEECE66DL + 0xBL) & ((1L << 48) - 1);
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
            while (u - r + m < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }

    /// <summary>Same as Collections.shuffle(list, rnd) for a random-access list.</summary>
    public static void Shuffle<T>(List<T> list, JavaRandom rnd)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = rnd.NextInt(i);
            T tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }
}

/// <summary>
/// Insertion-ordered int -> int map (Java LinkedHashMap&lt;Integer, Integer&gt;): re-putting an existing key
/// replaces the value but keeps the original position. ToString matches Java's {k=v, k=v}.
/// </summary>
public sealed class IntMap : IEnumerable<KeyValuePair<int, int>>
{
    private readonly List<int> keys = new List<int>();
    private readonly Dictionary<int, int> values = new Dictionary<int, int>();

    public int Count
    {
        get { return keys.Count; }
    }

    public void Put(int key, int value)
    {
        if (!values.ContainsKey(key))
        {
            keys.Add(key);
        }
        values[key] = value;
    }

    public IEnumerator<KeyValuePair<int, int>> GetEnumerator()
    {
        foreach (int key in keys)
        {
            yield return new KeyValuePair<int, int>(key, values[key]);
        }
    }

    IEnumerator IEnumerable.GetEnumerator()
    {
        return GetEnumerator();
    }

    public override string ToString()
    {
        return "{" + string.Join(", ", keys.Select(k => k.ToString(CultureInfo.InvariantCulture) + "="
                + values[k].ToString(CultureInfo.InvariantCulture))) + "}";
    }
}

public static class MastermindConsistency
{
    internal const int CodeLength = 6;

    /**
     * Backtracking over the six positions of the secret, left to right, trying each unused digit. For every guess
     * we keep how many of its digits matched so far, and abandon a partial code as soon as it cannot lead to the
     * required score: matches so far &gt; score (already too many), or matches so far + positions left &lt; score
     * (cannot reach the score). A complete code that survives satisfies every score. The search space is at most
     * 10*9*8*7*6*5 = 151200 codes and pruning usually cuts it far lower. The code must be a genuine six-digit
     * number: distinct digits, no leading zero.
     *
     * guesses is a list of {guess, score} pairs (so the same guess may appear twice with
     * different scores); each guess must be a six-digit integer (100000..999999, digits may repeat in a guess)
     * and each score a count from 0 to 6, and each pair must have exactly two entries, otherwise
     * ArgumentException. Returns a consistent code, or null if no code exists.
     *
     * Time Complexity: O(10!/4! * G) worst case, a constant for the fixed code length (G guesses)
     * Space Complexity: O(G)
     */
    public static int? FindCode(List<int[]> guesses)
    {
        int count = guesses.Count;
        int[][] digitsOf = new int[count][];
        int[] scores = new int[count];
        for (int g = 0; g < count; g++)
        {
            int[]? pair = guesses[g];
            if (pair == null || pair.Length != 2)
            {
                throw new ArgumentException("each entry must be a {guess, score} pair");
            }
            int guess = pair[0];
            int score = pair[1];
            if (guess < 100000 || guess > 999999)
            {
                throw new ArgumentException($"guess must be a six-digit integer, got {guess}");
            }
            if (score < 0 || score > CodeLength)
            {
                throw new ArgumentException($"score must be between 0 and {CodeLength}, got {score}");
            }
            string text = guess.ToString(CultureInfo.InvariantCulture);
            digitsOf[g] = new int[CodeLength];
            for (int i = 0; i < CodeLength; i++)
            {
                digitsOf[g][i] = text[i] - '0';
            }
            scores[g] = score;
        }

        int[] matches = new int[count];
        int[] code = new int[CodeLength];
        bool[] used = new bool[10];
        if (!Place(0, digitsOf, scores, matches, code, used))
        {
            return null;
        }
        int value = 0;
        foreach (int digit in code)
        {
            value = value * 10 + digit;
        }
        return value;
    }

    /// <summary>Convenience overload taking a {guess: score} map, as in the prompt.</summary>
    public static int? FindCode(IEnumerable<KeyValuePair<int, int>> guesses)
    {
        List<int[]> pairs = new List<int[]>();
        foreach (KeyValuePair<int, int> entry in guesses)
        {
            pairs.Add(new int[] { entry.Key, entry.Value });
        }
        return FindCode(pairs);
    }

    private static bool Place(int position, int[][] digitsOf, int[] scores, int[] matches, int[] code,
                              bool[] used)
    {
        if (position == CodeLength)
        {
            for (int g = 0; g < scores.Length; g++)
            {
                if (matches[g] != scores[g])
                {
                    return false;
                }
            }
            return true;
        }
        int leftAfter = CodeLength - position - 1;
        for (int digit = 0; digit < 10; digit++)
        {
            if (used[digit] || (position == 0 && digit == 0))
            {
                continue;
            }
            bool ok = true;
            for (int g = 0; g < scores.Length; g++)
            {
                if (digitsOf[g][position] == digit)
                {
                    matches[g]++;
                }
            }
            for (int g = 0; g < scores.Length; g++)
            {
                if (matches[g] > scores[g] || matches[g] + leftAfter < scores[g])
                {
                    ok = false;
                    break;
                }
            }
            if (ok)
            {
                used[digit] = true;
                code[position] = digit;
                if (Place(position + 1, digitsOf, scores, matches, code, used))
                {
                    return true;
                }
                used[digit] = false;
            }
            for (int g = 0; g < scores.Length; g++)
            {
                if (digitsOf[g][position] == digit)
                {
                    matches[g]--;
                }
            }
        }
        return false;
    }

    /// <summary>True if some secret code could have produced all of the scores.</summary>
    public static bool IsConsistent(List<int[]> guesses)
    {
        return FindCode(guesses) != null;
    }

    /// <summary>True if some secret code could have produced all of the scores (map form).</summary>
    public static bool IsConsistent(IEnumerable<KeyValuePair<int, int>> guesses)
    {
        return FindCode(guesses) != null;
    }

    /**
     * Independent oracle: test every code (arrangements of 6 distinct digits, no leading zero) against every
     * guess.
     */
    public static bool IsConsistentByBruteForce(IEnumerable<KeyValuePair<int, int>> guesses)
    {
        List<int[]> pairs = new List<int[]>();
        foreach (KeyValuePair<int, int> entry in guesses)
        {
            pairs.Add(new int[] { entry.Key, entry.Value });
        }
        return BruteForce(new int[CodeLength], 0, new bool[10], pairs);
    }

    private static bool BruteForce(int[] code, int position, bool[] used, List<int[]> pairs)
    {
        if (position == CodeLength)
        {
            foreach (int[] pair in pairs)
            {
                if (Score(code, pair[0]) != pair[1])
                {
                    return false;
                }
            }
            return true;
        }
        for (int digit = position == 0 ? 1 : 0; digit < 10; digit++)
        {
            if (used[digit])
            {
                continue;
            }
            used[digit] = true;
            code[position] = digit;
            if (BruteForce(code, position + 1, used, pairs))
            {
                return true;
            }
            used[digit] = false;
        }
        return false;
    }

    internal static int Score(int[] code, int guess)
    {
        string text = guess.ToString(CultureInfo.InvariantCulture);
        int matched = 0;
        for (int i = 0; i < CodeLength; i++)
        {
            if (text[i] - '0' == code[i])
            {
                matched++;
            }
        }
        return matched;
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

    private static IntMap Map(params int[] keyValues)
    {
        IntMap result = new IntMap();
        for (int i = 0; i < keyValues.Length; i += 2)
        {
            result.Put(keyValues[i], keyValues[i + 1]);
        }
        return result;
    }

    private static List<int[]> Pairs(params int[] keyValues)
    {
        List<int[]> result = new List<int[]>();
        for (int i = 0; i < keyValues.Length; i += 2)
        {
            result.Add(new int[] { keyValues[i], keyValues[i + 1] });
        }
        return result;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        IntMap first = Map(175286, 2, 293416, 3, 654321, 0);
        int? result = MastermindConsistency.FindCode(first);
        Check(1, MastermindConsistency.IsConsistent(first) && result != null,
                "prompt example 1: consistent (123456 works) | Got: " + (result.HasValue ? result.Value.ToString(CultureInfo.InvariantCulture) : "null"));

        bool checks = result != null;
        if (result != null)
        {
            int[] code = new int[MastermindConsistency.CodeLength];
            string codeText = result.Value.ToString(CultureInfo.InvariantCulture);
            bool[] seen = new bool[10];
            bool distinct = codeText.Length == MastermindConsistency.CodeLength;
            for (int i = 0; distinct && i < MastermindConsistency.CodeLength; i++)
            {
                code[i] = codeText[i] - '0';
                distinct = !seen[code[i]];
                seen[code[i]] = true;
            }
            foreach (KeyValuePair<int, int> entry in first)
            {
                checks = checks && MastermindConsistency.Score(code, entry.Key) == entry.Value;
            }
            checks = checks && distinct;
        }
        Check(2, checks, "the code returned reproduces every score and has six distinct digits | Code: "
                + (result.HasValue ? result.Value.ToString(CultureInfo.InvariantCulture) : "null"));

        IntMap second = Map(123456, 4, 345678, 4, 567890, 4);
        Check(3, !MastermindConsistency.IsConsistent(second) && MastermindConsistency.FindCode(second) == null,
                "prompt example 2: impossible");

        int? perfect = MastermindConsistency.FindCode(Map(123456, 6));
        Check(4, MastermindConsistency.IsConsistent(new Dictionary<int, int>())
                && MastermindConsistency.IsConsistent(Map(123456, 6))
                && perfect != null && perfect == 123456,
                "no guesses, or a perfect score, are consistent");

        Check(5, !MastermindConsistency.IsConsistent(Pairs(123456, 6, 123456, 5))
                && MastermindConsistency.IsConsistent(Pairs(123456, 5)),
                "the same guess with two different scores is rejected, while a lone score of 5 is possible "
                        + "(the sixth digit comes from 0, 7, 8 or 9)");

        Check(6, !MastermindConsistency.IsConsistent(Map(112233, 6)) && MastermindConsistency.IsConsistent(Map(112233, 2)),
                "a guess with repeated digits can never score 6 but can score less");

        int testNumber = 6;
        // Python also rejects a str guess and a float score; those cannot be expressed with int pairs, so they are
        // replaced by a pair of the wrong length.
        List<List<int[]>> malformed = new List<List<int[]>>
        {
            Pairs(12345, 1), Pairs(1234567, 1), Pairs(123456, 7), Pairs(123456, -1), Pairs(-12345, 1),
            new List<int[]> { new int[] { 123456 } }
        };
        List<string> errors = new List<string>();
        foreach (List<int[]> malformedCase in malformed)
        {
            try
            {
                MastermindConsistency.FindCode(malformedCase);
                errors.Add(malformedCase[0].Length > 0 ? malformedCase[0][0].ToString(CultureInfo.InvariantCulture) : "?");
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        testNumber++;
        Check(testNumber, errors.Count == 0, "malformed guesses or scores raise IllegalArgumentException | Accepted: " + Fmt(errors));

        JavaRandom rng = new JavaRandom(165);
        testNumber++;
        List<string> bad = new List<string>();
        for (int round = 0; round < 300; round++)
        {
            int[] secret = new int[MastermindConsistency.CodeLength];
            secret[0] = 1 + rng.NextInt(9);
            List<int> pool = new List<int>();
            for (int d = 0; d < 10; d++)
            {
                if (d != secret[0])
                {
                    pool.Add(d);
                }
            }
            JavaRandom.Shuffle(pool, rng);
            for (int i = 1; i < MastermindConsistency.CodeLength; i++)
            {
                secret[i] = pool[i - 1];
            }
            IntMap guesses = new IntMap();
            int games = 1 + rng.NextInt(5);
            for (int k = 0; k < games; k++)
            {
                int guess = 1 + rng.NextInt(9);
                for (int i = 1; i < MastermindConsistency.CodeLength; i++)
                {
                    guess = guess * 10 + rng.NextInt(10);
                }
                guesses.Put(guess, MastermindConsistency.Score(secret, guess));
            }
            if (!MastermindConsistency.IsConsistent(guesses))
            {
                bad.Add(guesses.ToString());
            }
        }
        Check(testNumber, bad.Count == 0,
                "300 seeded random games generated from a hidden secret are all reported consistent | Bad: "
                        + Fmt(bad.GetRange(0, Math.Min(1, bad.Count))));

        testNumber++;
        bad = new List<string>();
        int inconsistent = 0;
        for (int round = 0; round < 40; round++)
        {
            IntMap guesses = new IntMap();
            int games = 2 + rng.NextInt(3);
            for (int k = 0; k < games; k++)
            {
                guesses.Put(100000 + rng.NextInt(900000), rng.NextInt(6));
            }
            bool expected = MastermindConsistency.IsConsistentByBruteForce(guesses);
            if (!expected)
            {
                inconsistent++;
            }
            if (MastermindConsistency.IsConsistent(guesses) != expected)
            {
                bad.Add(guesses.ToString());
            }
        }
        Check(testNumber, bad.Count == 0, "40 seeded random score sets (so " + inconsistent
                + " are impossible) match the exhaustive check over all codes | Bad: "
                + Fmt(bad.GetRange(0, Math.Min(1, bad.Count))));

        return failures > 0 ? 1 : 0;
    }
}
