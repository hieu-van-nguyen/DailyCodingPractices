/*
 * This problem was asked by Flipkart.
 *
 * Snakes and Ladders is a game played on a 10 x 10 board, the goal of which
 * is get from square 1 to square 100. On each turn players will roll a
 * six-sided die and move forward a number of spaces equal to the result. If
 * they land on a square that represents a snake or ladder, they will be
 * transported ahead or behind, respectively, to a new square.
 *
 * Find the smallest number of turns it takes to play snakes and ladders.
 *
 * For convenience, here are the squares representing snakes and ladders,
 * and their outcomes:
 *
 * snakes = {16: 6, 48: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78}
 * ladders = {1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100}
 *
 * Notes on the prompt: "ahead or behind, respectively" is the wrong way
 * round for its own tables (ladders go ahead, snakes go behind); the two
 * tables are simply merged here. Two rules are not stated and are options:
 *   - ladderAtStart: a player begins ON square 1, which has a ladder.
 *     By default that ladder does not apply (a ladder is taken by landing on
 *     its square after a roll), giving 7 turns. With ladderAtStart=true
 *     the player is lifted to 38 before the first roll, giving 6.
 *   - exactFinish: with true (default) a roll that would pass square 100 is
 *     not allowed; with false it simply finishes the game. On this board
 *     both rules give the same answer.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_SnakesAndLadders;

/// <summary>Exact port of java.util.Random (48-bit LCG) so seeds reproduce Java's streams.</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = unchecked((initialSeed ^ 0x5DEECE66DL) & Mask);
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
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
            r = u % bound;
            while (unchecked(u - r + m) < 0)
            {
                u = Next(31);
                r = u % bound;
            }
        }
        return r;
    }

    public bool NextBoolean()
    {
        return Next(1) != 0;
    }
}

public static class SnakesAndLadders
{
    public static readonly Dictionary<int, int> Snakes = new Dictionary<int, int>
    {
        { 16, 6 }, { 48, 26 }, { 49, 11 }, { 56, 53 }, { 62, 19 },
        { 64, 60 }, { 87, 24 }, { 93, 73 }, { 95, 75 }, { 98, 78 }
    };

    public static readonly Dictionary<int, int> Ladders = new Dictionary<int, int>
    {
        { 1, 38 }, { 4, 14 }, { 9, 31 }, { 21, 42 }, { 28, 84 },
        { 36, 44 }, { 51, 67 }, { 71, 91 }, { 80, 100 }
    };

    /// <summary>
    /// The minimum number of turns and one list of die values that achieves it. Both are null when the end is
    /// unreachable.
    /// </summary>
    public record Result(int? Turns, List<int>? Rolls);

    /// <summary>Prompt board, ladder not applied at the start, exact finish.</summary>
    public static Result MinTurns()
    {
        return MinTurns(Snakes, Ladders, 100, false, true);
    }

    public static Result MinTurns(bool ladderAtStart, bool exactFinish)
    {
        return MinTurns(Snakes, Ladders, 100, ladderAtStart, exactFinish);
    }

    private static Dictionary<int, int> Merge(Dictionary<int, int> snakes, Dictionary<int, int> ladders)
    {
        Dictionary<int, int> jumps = new Dictionary<int, int>(snakes);
        foreach (KeyValuePair<int, int> pair in ladders)
        {
            jumps[pair.Key] = pair.Value;   // like Python's {**snakes, **ladders}: a ladder wins on a clash
        }
        return jumps;
    }

    private static int JumpOf(Dictionary<int, int> jumps, int square)
    {
        return jumps.TryGetValue(square, out int destination) ? destination : square;
    }

    /// <summary>
    /// Breadth-first search over squares: every roll of 1..6 from a square is one edge, so the first time the
    /// final square is reached is by the fewest turns. A square hit by a roll is replaced by its snake or ladder
    /// destination (jumps are not chained: a destination is final, which cannot matter here because no
    /// destination is itself a jump).
    ///
    /// Returns the minimum number of turns and one list of die values that achieves it, or a Result of
    /// (null, null) if the end is unreachable (for example, a snake guarding every approach).
    ///
    /// Time Complexity: O(size * 6)
    /// Space Complexity: O(size)
    /// </summary>
    public static Result MinTurns(Dictionary<int, int> snakes, Dictionary<int, int> ladders, int size,
                                  bool ladderAtStart, bool exactFinish)
    {
        Dictionary<int, int> jumps = Merge(snakes, ladders);
        int start = ladderAtStart ? JumpOf(jumps, 1) : 1;

        // came_from: square -> {previous square, roll}; the start maps to null.
        Dictionary<int, int[]?> cameFrom = new Dictionary<int, int[]?>();
        cameFrom[start] = null;
        Queue<int> queue = new Queue<int>();
        queue.Enqueue(start);
        while (queue.Count > 0)
        {
            int square = queue.Dequeue();
            if (square == size)
            {
                List<int> rolls = new List<int>();
                int current = square;
                int[]? step = cameFrom[current];
                while (step != null)
                {
                    current = step[0];
                    rolls.Add(step[1]);
                    step = cameFrom[current];
                }
                rolls.Reverse();
                return new Result(rolls.Count, rolls);
            }
            for (int roll = 1; roll <= 6; roll++)
            {
                int target = square + roll;
                if (target > size)
                {
                    if (exactFinish)
                    {
                        continue;
                    }
                    target = size;
                }
                target = JumpOf(jumps, target);
                if (!cameFrom.ContainsKey(target))
                {
                    cameFrom[target] = new int[] { square, roll };
                    queue.Enqueue(target);
                }
            }
        }
        return new Result(null, null);
    }

    /// <summary>Independent check: play a list of rolls from the start and return the square reached.</summary>
    public static int Replay(List<int> rolls)
    {
        return Replay(rolls, Snakes, Ladders, 100, false, true);
    }

    public static int Replay(List<int> rolls, Dictionary<int, int> snakes, Dictionary<int, int> ladders,
                             int size, bool ladderAtStart, bool exactFinish)
    {
        Dictionary<int, int> jumps = Merge(snakes, ladders);
        int square = ladderAtStart ? JumpOf(jumps, 1) : 1;
        foreach (int roll in rolls)
        {
            int target = square + roll;
            if (target > size)
            {
                if (exactFinish)
                {
                    throw new ArgumentException("overshoot");
                }
                target = size;
            }
            square = JumpOf(jumps, target);
        }
        return square;
    }

    /// <summary>
    /// Independent oracle: Bellman-Ford style. Keep a best-known turn count for every square and repeatedly
    /// relax all moves until nothing improves. Returns null if the end is never reached.
    /// </summary>
    public static int? MinTurnsByRelaxation(Dictionary<int, int> snakes, Dictionary<int, int> ladders, int size,
                                            bool ladderAtStart, bool exactFinish)
    {
        Dictionary<int, int> jumps = Merge(snakes, ladders);
        int start = ladderAtStart ? JumpOf(jumps, 1) : 1;
        Dictionary<int, int> best = new Dictionary<int, int>();
        best[start] = 0;
        bool changed = true;
        while (changed)
        {
            changed = false;
            List<KeyValuePair<int, int>> snapshot = new List<KeyValuePair<int, int>>(best);
            foreach (KeyValuePair<int, int> entry in snapshot)
            {
                int square = entry.Key;
                int turns = entry.Value;
                for (int roll = 1; roll <= 6; roll++)
                {
                    int target = square + roll;
                    if (target > size)
                    {
                        if (exactFinish)
                        {
                            continue;
                        }
                        target = size;
                    }
                    target = JumpOf(jumps, target);
                    int known = best.TryGetValue(target, out int knownValue) ? knownValue : int.MaxValue;
                    if (known > turns + 1)
                    {
                        best[target] = turns + 1;
                        changed = true;
                    }
                }
            }
        }
        return best.TryGetValue(size, out int finalTurns) ? finalTurns : (int?)null;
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

    // Java-style text of a nullable int ("null" when absent).
    private static string N(int? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    // Java-style List.toString(): [1, 2, 3].
    private static string Fmt<T>(IEnumerable<T>? items)
    {
        if (items == null)
        {
            return "null";
        }
        return "[" + string.Join(", ", items.Select(item => item?.ToString() ?? "null")) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        Dictionary<int, int> none = new Dictionary<int, int>();

        SnakesAndLadders.Result baseResult = SnakesAndLadders.MinTurns();
        Check(1, baseResult.Turns == 7,
                "prompt board, player starts on square 1 without taking its ladder | Expected: 7, Got: " + N(baseResult.Turns));

        Check(2, baseResult.Turns == baseResult.Rolls!.Count && SnakesAndLadders.Replay(baseResult.Rolls) == 100,
                "the returned rolls, replayed by independent code, finish on square 100 | Rolls: " + Fmt(baseResult.Rolls));

        SnakesAndLadders.Result lifted = SnakesAndLadders.MinTurns(true, true);
        Check(3, lifted.Turns == 6
                        && SnakesAndLadders.Replay(lifted.Rolls!, SnakesAndLadders.Snakes, SnakesAndLadders.Ladders, 100, true, true) == 100,
                "with the ladder on square 1 applied at the start | Expected: 6, Got: " + N(lifted.Turns));

        SnakesAndLadders.Result free = SnakesAndLadders.MinTurns(false, false);
        Check(4, free.Turns == 7,
                "letting an overshoot finish the game does not change the answer | Got: " + N(free.Turns));

        List<int?> oracle = new List<int?>();
        List<int?> solver = new List<int?>();
        foreach (bool ladderAtStartRule in new bool[] { false, true })
        {
            foreach (bool exactRule in new bool[] { true, false })
            {
                oracle.Add(SnakesAndLadders.MinTurnsByRelaxation(SnakesAndLadders.Snakes, SnakesAndLadders.Ladders, 100, ladderAtStartRule, exactRule));
                solver.Add(SnakesAndLadders.MinTurns(ladderAtStartRule, exactRule).Turns);
            }
        }
        Check(5, oracle.SequenceEqual(solver) && solver.SequenceEqual(new int?[] { 7, 7, 6, 6 }),
                "BFS equals the relaxation oracle under all four rule combinations | Got: " + Fmt(solver) + " vs " + Fmt(oracle));

        SnakesAndLadders.Result empty = SnakesAndLadders.MinTurns(none, none, 100, false, true);
        Check(6, empty.Turns == 17 && SnakesAndLadders.Replay(empty.Rolls!, none, none, 100, false, true) == 100,
                "empty board from square 1: ceil(99 / 6) = 17 turns | Got: " + N(empty.Turns));

        // Every approach to square 10 is a snake back to 1: unreachable.
        Dictionary<int, int> blocked = new Dictionary<int, int>();
        for (int s = 5; s <= 10; s++)
        {
            blocked[s] = 1;
        }
        SnakesAndLadders.Result wall = SnakesAndLadders.MinTurns(blocked, none, 10, false, true);
        Check(7, wall.Turns == null && wall.Rolls == null,
                "a wall of snakes makes the end unreachable | Got: " + N(wall.Turns));

        SnakesAndLadders.Result tiny = SnakesAndLadders.MinTurns(none, new Dictionary<int, int> { { 2, 10 } }, 10, false, true);
        Check(8, tiny.Turns == 1 && tiny.Rolls!.SequenceEqual(new int[] { 1 }),
                "a ladder shortens a tiny board: roll 1 lands on square 2, which lifts to the end | Got: " + N(tiny.Turns)
                        + ", " + Fmt(tiny.Rolls));

        JavaRandom rng = new JavaRandom(48);
        int bad = 0;
        for (int round = 0; round < 200; round++)
        {
            int size = 7 + rng.NextInt(24);
            Dictionary<int, int> jumps = new Dictionary<int, int>();
            int count = rng.NextInt(7);
            for (int k = 0; k < count; k++)
            {
                int a = 2 + rng.NextInt(size - 2);
                int b = 2 + rng.NextInt(size - 3);
                if (b >= a)
                {
                    b++;   // two distinct squares from 2..size-1, like Python's rng.sample
                }
                jumps[a] = b;
            }
            bool startLift = rng.NextBoolean();
            bool exactFinish = rng.NextBoolean();
            SnakesAndLadders.Result r = SnakesAndLadders.MinTurns(jumps, none, size, startLift, exactFinish);
            int? expected = SnakesAndLadders.MinTurnsByRelaxation(jumps, none, size, startLift, exactFinish);
            bool valid = r.Turns == null || SnakesAndLadders.Replay(r.Rolls!, jumps, none, size, startLift, exactFinish) == size;
            if (r.Turns != expected || !valid)
            {
                bad++;
            }
        }
        Check(9, bad == 0, "200 seeded random boards: same minimum as the relaxation oracle and a valid roll list | Bad: " + bad);

        return failures > 0 ? 1 : 0;
    }
}
