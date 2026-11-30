/*
 * This problem was asked by MIT.
 *
 * Blackjack is a two player card game whose rules are as follows:
 *
 * The player and then the dealer are each given two cards.
 * The player can then "hit", or ask for arbitrarily many additional cards,
 * so long as their total does not exceed 21.
 * The dealer must then hit if their total is 16 or lower, otherwise pass.
 * Finally, the two compare totals, and the one with the greatest sum not
 * exceeding 21 is the winner.
 * For this problem, cards values are counted as follows: each card between
 * 2 and 10 counts as their face value, face cards count as 10, and aces
 * count as 1.
 *
 * Given perfect knowledge of the sequence of cards in the deck, implement a
 * blackjack solver that maximizes the player's score (that is, wins minus
 * losses).
 *
 * Rules fixed by this implementation, where the prompt leaves room:
 *   - The deck is an array of card VALUES (1 for an ace, 10 for 10/J/Q/K),
 *     dealt from the front and played through round after round.
 *   - Deal order in a round: two cards to the player, two to the dealer;
 *     then the player's hits come off the top, then the dealer's.
 *   - The player may keep hitting while the total is 21 or less; going over
 *     21 is a bust, a loss that ends the round at once (the dealer draws no
 *     more cards).
 *   - The dealer hits on 16 or less and stands on 17 or more.
 *   - A round is won (+1) by a higher total not over 21, or when the dealer
 *     busts; equal totals are a push (0).
 *   - A round can only be played if the deck holds every card it needs. When
 *     no option for the next round can be completed, the game is over.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_dynamic_programming_BlackjackSolver;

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
}

public static class BlackjackSolver
{
    /// <summary>Best total score and the number of hits to take in each successive round.</summary>
    public sealed record Solution(int Score, List<int> Plan);

    /// <summary>
    /// Plays one round from <paramref name="position"/> with the player taking exactly <paramref name="hits"/> extra
    /// cards. Returns {result, nextPosition} with result in {+1, 0, -1}, or null when the deck cannot supply the
    /// needed cards (including an intermediate bust: the player cannot hit a hand that is already over 21).
    /// </summary>
    public static int[]? PlayRound(int[] deck, int position, int hits)
    {
        if (position + 4 > deck.Length)
        {
            return null;
        }

        int player = deck[position] + deck[position + 1];
        int dealer = deck[position + 2] + deck[position + 3];
        int cursor = position + 4;

        for (int h = 0; h < hits; h++)
        {
            if (player > 21 || cursor >= deck.Length)
            {
                return null;
            }
            player += deck[cursor];
            cursor++;
        }

        if (player > 21)
        {
            return new int[] { -1, cursor };
        }

        while (dealer <= 16)
        {
            if (cursor >= deck.Length)
            {
                return null;
            }
            dealer += deck[cursor];
            cursor++;
        }

        if (dealer > 21 || player > dealer)
        {
            return new int[] { 1, cursor };
        }
        if (player == dealer)
        {
            return new int[] { 0, cursor };
        }
        return new int[] { -1, cursor };
    }

    /// <summary>
    /// Dynamic programming over positions in the deck. best(pos) is the highest wins-minus-losses obtainable from
    /// the cards at pos onward: try every number of hits for this round, add that round's result to the best of
    /// what remains after it, and take the maximum (the smallest hit count wins ties). Positions repeat across
    /// choices, so results are cached. Returns the score and the hits per round.
    /// <para>Time Complexity: O(n^3) worst case (n positions, up to n hit counts each, and each option replays up
    /// to n cards)</para>
    /// <para>Space Complexity: O(n)</para>
    /// </summary>
    public static Solution BestScore(int[] deck)
    {
        int[] cards = (int[])deck.Clone();
        return Solve(cards, 0, new Dictionary<int, Solution>());
    }

    private static Solution Solve(int[] deck, int position, Dictionary<int, Solution> cache)
    {
        if (cache.TryGetValue(position, out Solution? cached))
        {
            return cached;
        }
        Solution? best = null;
        for (int hits = 0; hits < deck.Length; hits++)
        {
            int[]? outcome = PlayRound(deck, position, hits);
            if (outcome == null)
            {
                if (hits > 0 && position + 4 + hits > deck.Length)
                {
                    break;
                }
                continue;
            }
            Solution later = Solve(deck, outcome[1], cache);
            int total = outcome[0] + later.Score;
            if (best == null || total > best.Score)
            {
                List<int> plan = new List<int>();
                plan.Add(hits);
                plan.AddRange(later.Plan);
                best = new Solution(total, plan);
            }
        }
        if (best == null)
        {
            best = new Solution(0, new List<int>());
        }
        cache[position] = best;
        return best;
    }

    /// <summary>
    /// Independent oracle: a card-by-card decision tree (hit or stand) with no caching, written without
    /// <see cref="PlayRound"/>, scoring each finished round directly.
    /// </summary>
    public static int BestScoreBruteForce(int[] deck)
    {
        return Go(deck, 0);
    }

    private static int Go(int[] deck, int pos)
    {
        int n = deck.Length;
        if (pos + 4 > n)
        {
            return 0;
        }
        int?[] best = new int?[1];
        PlayerTurn(deck, pos, pos + 4, deck[pos] + deck[pos + 1], best);
        return best[0] == null ? 0 : best[0]!.Value;
    }

    private static void PlayerTurn(int[] deck, int pos, int cursor, int player, int?[] best)
    {
        // Option 1: stand (the player's total is final).
        int? standValue = DealerTurn(deck, pos, cursor, player);
        if (standValue != null)
        {
            Consider(best, standValue.Value);
        }
        // Option 2: hit, if allowed (total <= 21) and a card is left.
        if (player <= 21 && cursor < deck.Length)
        {
            int newTotal = player + deck[cursor];
            if (newTotal > 21)
            {
                Consider(best, -1 + Go(deck, cursor + 1));          // bust: round over right away
            }
            else
            {
                PlayerTurn(deck, pos, cursor + 1, newTotal, best);
            }
        }
    }

    private static int? DealerTurn(int[] deck, int pos, int cursorStart, int player)
    {
        if (player > 21)
        {
            return null;
        }
        int cursor = cursorStart;
        int dealer = deck[pos + 2] + deck[pos + 3];
        while (dealer <= 16)
        {
            if (cursor >= deck.Length)
            {
                return null;
            }
            dealer += deck[cursor];
            cursor++;
        }
        int outcome;
        if (dealer > 21 || player > dealer)
        {
            outcome = 1;
        }
        else if (player == dealer)
        {
            outcome = 0;
        }
        else
        {
            outcome = -1;
        }
        return outcome + Go(deck, cursor);
    }

    private static void Consider(int?[] best, int value)
    {
        if (best[0] == null || value > best[0])
        {
            best[0] = value;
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

    private static bool IsSolution(BlackjackSolver.Solution s, int score, params int[] plan)
    {
        return s.Score == score && s.Plan.SequenceEqual(plan);
    }

    private static string Show(BlackjackSolver.Solution s)
    {
        return "(" + s.Score + ", [" + string.Join(", ", s.Plan) + "])";
    }

    private static int[] Repeat(int[] cards, int times)
    {
        int[] output = new int[cards.Length * times];
        for (int i = 0; i < output.Length; i++)
        {
            output[i] = cards[i % cards.Length];
        }
        return output;
    }

    private static int[] RandomDeck(JavaRandom rng, int minLength, int maxLength)
    {
        int[] values = { 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10 };
        int[] deck = new int[minLength + rng.NextInt(maxLength - minLength + 1)];
        for (int i = 0; i < deck.Length; i++)
        {
            deck[i] = values[rng.NextInt(values.Length)];
        }
        return deck;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // Player 20, dealer 16 who must hit a 10 and busts.
        BlackjackSolver.Solution s = BlackjackSolver.BestScore(new int[] { 10, 10, 10, 6, 10 });
        Check(1, IsSolution(s, 1, 0), $"the dealer busts | Expected: (1, [0]), Got: {Show(s)}");

        // Player 17 against 20 and no cards left to hit with: a forced loss.
        s = BlackjackSolver.BestScore(new int[] { 10, 7, 10, 10 });
        Check(2, IsSolution(s, -1, 0), $"a forced loss | Expected: (-1, [0]), Got: {Show(s)}");

        s = BlackjackSolver.BestScore(new int[] { 10, 8, 10, 8 });
        Check(3, IsSolution(s, 0, 0), $"equal totals are a push | Expected: (0, [0]), Got: {Show(s)}");

        // Player 10, dealer 17 (stands). Hits 6 then 5 take the player to 21.
        s = BlackjackSolver.BestScore(new int[] { 5, 5, 10, 7, 6, 5 });
        Check(4, IsSolution(s, 1, 2), $"hitting twice turns a loss into a win | Expected: (1, [2]), Got: {Show(s)}");

        s = BlackjackSolver.BestScore(Repeat(new int[] { 10, 10, 10, 6, 10 }, 2));
        Check(5, IsSolution(s, 2, 0, 0), $"two rounds back to back | Expected: (2, [0, 0]), Got: {Show(s)}");

        Check(6, IsSolution(BlackjackSolver.BestScore(new int[0]), 0) && IsSolution(BlackjackSolver.BestScore(new int[] { 10, 10, 10 }), 0),
            "too few cards for a round: score 0, no rounds");

        // Player 10, dealer 20: hitting a 10 makes 20 (a push); hitting 5 more makes 25 (a bust).
        s = BlackjackSolver.BestScore(new int[] { 5, 5, 10, 10, 10, 5 });
        Check(7, IsSolution(s, 0, 1), $"the best available is a push | Expected: (0, [1]), Got: {Show(s)}");

        JavaRandom rng = new JavaRandom(57);
        int bad = 0;
        for (int round = 0; round < 250; round++)
        {
            int[] deck = RandomDeck(rng, 0, 14);
            if (BlackjackSolver.BestScore(deck).Score != BlackjackSolver.BestScoreBruteForce(deck))
            {
                bad++;
            }
        }
        Check(8, bad == 0, $"250 seeded random decks (up to 14 cards) match the card-by-card brute force | Bad: {bad}");

        bad = 0;
        for (int round = 0; round < 100; round++)
        {
            int[] deck = RandomDeck(rng, 5, 14);
            BlackjackSolver.Solution solution = BlackjackSolver.BestScore(deck);
            int position = 0;
            int? total = 0;
            foreach (int hits in solution.Plan)
            {
                int[]? outcome = BlackjackSolver.PlayRound(deck, position, hits);
                if (outcome == null)
                {
                    total = null;
                    break;
                }
                total += outcome[0];
                position = outcome[1];
            }
            if (total == null || total != solution.Score)
            {
                bad++;
            }
        }
        Check(9, bad == 0, $"replaying each returned plan reproduces its score | Bad: {bad}");

        return failures > 0 ? 1 : 0;
    }
}
