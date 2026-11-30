/*
 * This problem was asked by Citrix.
 *
 * You are given a circular lock with three wheels, each of which display the
 * numbers 0 through 9 in order. Each of these wheels rotate clockwise and
 * counterclockwise.
 *
 * In addition, the lock has a certain number of "dead ends", meaning that if
 * you turn the wheels to one of these combinations, the lock becomes stuck in
 * that state and cannot be opened.
 *
 * Let us consider a "move" to be a rotation of a single wheel by one digit,
 * in either direction. Given a lock initially set to 000, a target
 * combination, and a list of dead ends, write a function that returns the
 * minimum number of moves required to reach the target state, or None if this
 * is impossible.
 *
 * (In C#, "None" is represented by returning null from MinMoves.)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_CombinationLock;

public static class CombinationLock
{
    private static void CheckCode(string? code)
    {
        bool ok = code != null && code.Length == 3;
        for (int i = 0; ok && i < 3; i++)
        {
            ok = code![i] >= '0' && code[i] <= '9';
        }
        if (!ok)
        {
            throw new ArgumentException("a combination is three digits like '027', got " + (code ?? "null"));
        }
    }

    /// <summary>
    /// The six combinations one move away: each wheel up or down by one, wrapping 9 to 0 and 0 to 9.
    ///
    /// Time Complexity: O(1)
    /// Space Complexity: O(1)
    /// </summary>
    public static List<string> Neighbours(string code)
    {
        List<string> result = new List<string>(6);
        for (int wheel = 0; wheel < 3; wheel++)
        {
            int digit = code[wheel] - '0';
            foreach (int step in new int[] { 1, -1 })
            {
                char turned = (char)('0' + (digit + step + 10) % 10);
                result.Add(code.Substring(0, wheel) + turned.ToString() + code.Substring(wheel + 1));
            }
        }
        return result;
    }

    /// <summary>
    /// Breadth-first search over the 1000 possible combinations: each combination is a node, the six one-wheel
    /// turns are its edges, dead ends are removed from the graph, and the first time the target is reached is
    /// the shortest route (every move costs 1).
    ///
    /// Combinations are strings of three digits, such as "019" (anything else, including null, throws
    /// ArgumentException). If the starting combination 000 is itself a dead end the lock is stuck
    /// immediately, and if the target is a dead end it can never be reached: both give null. A target of "000"
    /// (that is not a dead end) takes 0 moves. Returns null whenever dead ends wall the target off.
    ///
    /// Time Complexity: O(1000 * 6), bounded by the size of the lock
    /// Space Complexity: O(1000)
    /// </summary>
    public static int? MinMoves(string? target, IEnumerable<string?>? deadEnds)
    {
        CheckCode(target);
        if (deadEnds == null)
        {
            throw new ArgumentException("deadEnds must not be null");
        }
        HashSet<string?> dead = new HashSet<string?>(deadEnds);
        foreach (string? code in dead)
        {
            CheckCode(code);
        }
        string start = "000";
        if (dead.Contains(start) || dead.Contains(target))
        {
            return null;
        }

        Dictionary<string, int> distance = new Dictionary<string, int>();
        distance[start] = 0;
        Queue<string> queue = new Queue<string>();
        queue.Enqueue(start);
        while (queue.Count > 0)
        {
            string current = queue.Dequeue();
            if (current == target)
            {
                return distance[current];
            }
            foreach (string next in Neighbours(current))
            {
                if (!dead.Contains(next) && !distance.ContainsKey(next))
                {
                    distance[next] = distance[current] + 1;
                    queue.Enqueue(next);
                }
            }
        }
        return null;
    }

    public static int? MinMoves(string target)
    {
        return MinMoves(target, new List<string>());
    }

    /// <summary>
    /// Independent oracle: no queue. Start with every distance unknown except 000 = 0 and keep improving
    /// distances along allowed edges until nothing changes (Bellman-Ford style).
    /// </summary>
    public static int? MinMovesByRelaxation(string target, IEnumerable<string?> deadEnds)
    {
        HashSet<string?> dead = new HashSet<string?>(deadEnds);
        if (dead.Contains("000") || dead.Contains(target))
        {
            return null;
        }
        int infinity = int.MaxValue;
        List<string> codes = new List<string>();
        Dictionary<string, int> distance = new Dictionary<string, int>();
        for (int i = 0; i < 1000; i++)
        {
            string code = i.ToString("D3", CultureInfo.InvariantCulture);
            if (!dead.Contains(code))
            {
                codes.Add(code);
                distance[code] = infinity;
            }
        }
        distance["000"] = 0;
        bool changed = true;
        while (changed)
        {
            changed = false;
            foreach (string key in codes)
            {
                int here = distance[key];
                if (here == infinity)
                {
                    continue;
                }
                foreach (string next in Neighbours(key))
                {
                    if (distance.TryGetValue(next, out int known) && here + 1 < known)
                    {
                        distance[next] = here + 1;
                        changed = true;
                    }
                }
            }
        }
        int result = distance[target];
        if (result == infinity)
        {
            return null;
        }
        return result;
    }
}

/// <summary>Exact port of java.util.Random (48-bit LCG), so seeded streams match Java.</summary>
internal sealed class JavaRandom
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
}

public sealed record Case(string Target, List<string> Dead, int? Expected);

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

    private static string Fmt(IEnumerable<string?>? items)
    {
        if (items == null)
        {
            return "null";
        }
        return "[" + string.Join(", ", items.Select(x => x ?? "null")) + "]";
    }

    private static string Str(int? value)
    {
        return value.HasValue ? value.Value.ToString(CultureInfo.InvariantCulture) : "null";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<Case> cases = new List<Case>
        {
            new Case("000", new List<string>(), 0),
            new Case("001", new List<string>(), 1),
            new Case("009", new List<string>(), 1),                  // the wheels wrap around: 0 -> 9 is one move
            new Case("202", new List<string>(), 4),
            new Case("555", new List<string>(), 15),
            new Case("019", new List<string>(), 2),                  // 0 + 1 + 1: the 9 is one turn back from 0
            new Case("002", new List<string> { "001" }, 4),          // 000 -> 010 -> 011 -> 012 -> 002 goes around the dead end
            new Case("001", new List<string> { "001" }, null),       // the target itself is a dead end
            new Case("123", new List<string> { "000" }, null),       // stuck from the start
            new Case("001", new List<string> { "010", "100", "900", "090", "009", "001" }, null),
        };
        int number = 0;
        foreach (Case c in cases)
        {
            number++;
            int? result = CombinationLock.MinMoves(c.Target, c.Dead);
            int? oracle = CombinationLock.MinMovesByRelaxation(c.Target, c.Dead);
            Check(number, result == c.Expected && c.Expected == oracle,
                    "target=" + c.Target + ", dead ends=" + Fmt(c.Dead) + " | Expected: " + Str(c.Expected) + ", Got: "
                            + Str(result) + ", relaxation: " + Str(oracle));
        }

        number++;
        List<string> walled = CombinationLock.Neighbours("555");
        Check(number, CombinationLock.MinMoves("555", walled) == null,
                "all six neighbours of the target are dead: it is walled off | Expected: None");

        number++;
        List<string> bad = new List<string>();
        for (int i = 0; i < 1000; i++)
        {
            string t = i.ToString("D3", CultureInfo.InvariantCulture);
            int expectedMoves = 0;
            for (int k = 0; k < 3; k++)
            {
                int d = t[k] - '0';
                expectedMoves += Math.Min(d, 10 - d);
            }
            int? got = CombinationLock.MinMoves(t);
            if (got == null || got.Value != expectedMoves)
            {
                bad.Add(t);
            }
        }
        Check(number, bad.Count == 0, "without dead ends every target takes the sum of the wheel distances (each at most 5)"
                + " | Bad: " + Fmt(bad.Take(Math.Min(3, bad.Count))));

        number++;
        List<string> accepted = new List<string>();
        object?[][] malformed =
        {
            new object?[] { "12", new List<string?>() },
            new object?[] { "abc", new List<string?>() },
            new object?[] { "1234", new List<string?>() },
            new object?[] { "001", new List<string?> { "12" } },
            new object?[] { null, new List<string?>() },
            new object?[] { "001", new List<string?> { null } },
            new object?[] { "00\u0663", new List<string?>() },
        };
        foreach (object?[] badArgs in malformed)
        {
            try
            {
                List<string?> deadList = (List<string?>)badArgs[1]!;
                CombinationLock.MinMoves((string?)badArgs[0], deadList);
                accepted.Add(badArgs[0] == null ? "null" : badArgs[0]!.ToString()!);
            }
            catch (ArgumentException)
            {
                // rejected as required
            }
        }
        Check(number, accepted.Count == 0, "malformed combinations (wrong length, non-digits, null, non-ASCII digit)"
                + " raise IllegalArgumentException | Accepted: " + Fmt(accepted));

        number++;
        JavaRandom rng = new JavaRandom(126);
        List<string> badRandom = new List<string>();
        int unreachable = 0;
        int reachable = 0;
        for (int round = 0; round < 40; round++)
        {
            List<string> deadCodes = new List<string>();
            int count = rng.NextInt(301);
            for (int i = 0; i < count; i++)
            {
                deadCodes.Add(rng.NextInt(1000).ToString("D3", CultureInfo.InvariantCulture));
            }
            string target = rng.NextInt(1000).ToString("D3", CultureInfo.InvariantCulture);
            int? randomResult = CombinationLock.MinMoves(target, deadCodes);
            if (randomResult == null)
            {
                unreachable++;
            }
            else
            {
                reachable++;
            }
            if (randomResult != CombinationLock.MinMovesByRelaxation(target, deadCodes))
            {
                badRandom.Add(target);
            }
        }
        bool ok = badRandom.Count == 0 && reachable > 5 && unreachable > 2;
        Check(number, ok, "40 seeded random locks with up to 300 dead ends match the relaxation oracle (" + reachable
                + " reachable, " + unreachable + " impossible) | Bad: " + Fmt(badRandom));

        return failures > 0 ? 1 : 0;
    }
}
