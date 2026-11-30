/*
 * This problem was asked by Facebook.
 *
 * Given a function that generates perfectly random numbers between 1 and k
 * (inclusive), where k is an input, write a function that shuffles a deck
 * of cards represented as an array using only swaps.
 *
 * It should run in O(N) time.
 *
 * Hint: Make sure each one of the 52! permutations of the deck is equally
 * likely.
 */

#nullable enable
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_random_ShuffleDeck;

public static class ShuffleDeck
{
    /// <summary>Returns a perfectly random integer in [1, k], inclusive.</summary>
    public static int RandK(int k)
    {
        return Random.Shared.Next(k) + 1;
    }

    /// <summary>Shuffles the deck in place using the default RandK; returns the same list.</summary>
    public static List<T> Shuffle<T>(List<T> deck)
    {
        return Shuffle(deck, RandK);
    }

    /// <summary>
    /// Fisher-Yates shuffle, in place. Walking from the last index down to 1, pick a uniformly random index in
    /// [0, i] (via randKFn(i + 1), which returns 1..i+1) and swap it into position i. Each of the n!
    /// orderings is reached by exactly one sequence of choices, so every permutation is equally likely.
    ///
    /// Time Complexity: O(n)
    /// Space Complexity: O(1) extra (shuffles in place)
    /// </summary>
    public static List<T> Shuffle<T>(List<T> deck, Func<int, int> randKFn)
    {
        int n = deck.Count;
        for (int i = n - 1; i > 0; i--)
        {
            int j = randKFn(i + 1) - 1;
            (deck[i], deck[j]) = (deck[j], deck[i]);
        }
        return deck;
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

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        // Deterministic trace on deck=[1,2,3,4]:
        //   i=3: randK(4) -> 4 -> j=3 -> swap(3,3) no-op -> [1,2,3,4]
        //   i=2: randK(3) -> 1 -> j=0 -> swap(2,0)        -> [3,2,1,4]
        //   i=1: randK(2) -> 2 -> j=1 -> swap(1,1) no-op  -> [3,2,1,4]
        int[] fixedSequence = { 4, 1, 2 };
        int[] position = { 0 };
        Func<int, int> fakeRandK = k => fixedSequence[position[0]++];
        List<int> deck = new List<int> { 1, 2, 3, 4 };
        List<int> result = ShuffleDeck.Shuffle(deck, fakeRandK);
        List<int> expected = new List<int> { 3, 2, 1, 4 };
        Check(1, result.SequenceEqual(expected), $"Deterministic sequence | Expected: {Fmt(expected)}, Got: {Fmt(result)}");

        // Live-random path: only assert the hard invariant (it's still a permutation of the original deck).
        List<int> original = new List<int>();
        for (int i = 1; i <= 52; i++)
        {
            original.Add(i);
        }
        List<int> shuffled = ShuffleDeck.Shuffle(new List<int>(original));
        List<int> sorted = new List<int>(shuffled);
        sorted.Sort();
        Check(2, sorted.SequenceEqual(original), "52-card shuffle is a permutation of the original deck");

        // Edge cases: empty and single-element decks are no-ops.
        List<int> emptyResult = ShuffleDeck.Shuffle(new List<int>());
        Check(3, emptyResult.Count == 0, $"Empty deck | Expected: [], Got: {Fmt(emptyResult)}");

        List<int> singleResult = ShuffleDeck.Shuffle(new List<int> { 7 });
        Check(4, singleResult.SequenceEqual(new List<int> { 7 }), $"Single-card deck | Expected: [7], Got: {Fmt(singleResult)}");

        return failures > 0 ? 1 : 0;
    }
}
