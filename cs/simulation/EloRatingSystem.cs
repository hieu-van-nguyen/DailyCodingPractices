/*
 * This problem was asked by Facebook.
 *
 * In chess, the Elo rating system is used to calculate player strengths based
 * on game results.
 *
 * A simplified description of the Elo system is as follows. Every player
 * begins at the same score. For each subsequent game, the loser transfers
 * some points to the winner, where the amount of points transferred depends
 * on how unlikely the win is. For example, a 1200-ranked player should gain
 * much more points for beating a 2000-ranked player than for beating a
 * 1300-ranked player.
 *
 * Implement this system.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;

namespace Dcp_simulation_EloRatingSystem;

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

    public double NextDouble()
    {
        return (((long)Next(26) << 27) + Next(27)) * (1.0 / (1L << 53));
    }
}

/// <summary>
/// The standard Elo model. Two players rated a and b are expected to score
///
/// E(a vs b) = 1 / (1 + 10 ** ((b - a) / 400))
///
/// against each other (1 = win, 0.5 = draw, 0 = loss): equal ratings give 0.5, and a gap of 400 points makes the
/// stronger player about 10 times as likely to win as to lose. After a game, a player's rating changes by
///
/// K * (actual score - expected score)
///
/// so a win moves the winner up by K * (1 - E): LARGE when the win was unlikely (E near 0), SMALL when it was
/// expected (E near 1). The loser gives up exactly the same amount, so the total number of points in the system
/// never changes, which is the "transfer" in the prompt. K (default 32) caps how many points one game can move,
/// and 400 is the conventional scale.
///
/// Every player starts at <c>initialRating</c> (default 1000) the first time they are seen. Ratings are
/// doubles and are not rounded, so no points are created or lost to rounding. Players are identified by name.
///
/// RecordGame: O(1), Leaderboard: O(P log P) for P players.
/// </summary>
public class EloRatingSystem
{
    private readonly double initialRating;
    private readonly double kFactor;
    private readonly double scale;
    private readonly Dictionary<string, double> ratings = new Dictionary<string, double>();
    private readonly Dictionary<string, int> games = new Dictionary<string, int>();

    public EloRatingSystem() : this(1000, 32, 400)
    {
    }

    /// <summary>K factor and scale must be positive (<see cref="ArgumentException"/> otherwise).</summary>
    public EloRatingSystem(double initialRating, double kFactor, double scale)
    {
        if (!(kFactor > 0) || !(scale > 0))
        {
            throw new ArgumentException("k_factor and scale must be positive");
        }
        this.initialRating = initialRating;
        this.kFactor = kFactor;
        this.scale = scale;
    }

    public double Rating(string player)
    {
        ArgumentNullException.ThrowIfNull(player);
        return ratings.GetValueOrDefault(player, initialRating);
    }

    /// <summary>Places a player at a chosen rating (for example to import existing rankings).</summary>
    public void SetRating(string player, double value)
    {
        ArgumentNullException.ThrowIfNull(player);
        ratings[player] = value;
        games.TryAdd(player, 0);
    }

    public int GamesPlayed(string player)
    {
        ArgumentNullException.ThrowIfNull(player);
        return games.GetValueOrDefault(player, 0);
    }

    /// <summary>The expected score of <c>player</c> against <c>opponent</c>, between 0 and 1.</summary>
    public double ExpectedScore(string player, string opponent)
    {
        double difference = Rating(opponent) - Rating(player);
        return 1 / (1 + Math.Pow(10, difference / scale));
    }

    private double Apply(string player, string opponent, double score)
    {
        if (player == opponent)
        {
            throw new ArgumentException("a player cannot play themselves");
        }
        double delta = kFactor * (score - ExpectedScore(player, opponent));
        ratings[player] = Rating(player) + delta;
        ratings[opponent] = Rating(opponent) - delta;
        games[player] = games.GetValueOrDefault(player, 0) + 1;
        games[opponent] = games.GetValueOrDefault(opponent, 0) + 1;
        return delta;
    }

    /// <summary>Records a win. Returns the number of points the loser transferred to the winner.</summary>
    public double RecordGame(string winner, string loser)
    {
        return Apply(winner, loser, 1);
    }

    /// <summary>
    /// Records a draw (each player scores 0.5). Returns the points moved to <c>first</c>, which is negative if
    /// <c>first</c> was the favourite (a draw costs the stronger player).
    /// </summary>
    public double RecordDraw(string first, string second)
    {
        return Apply(first, second, 0.5);
    }

    /// <summary>Players from highest to lowest rating (ties by name, so the order is stable).</summary>
    public List<KeyValuePair<string, double>> Leaderboard()
    {
        List<KeyValuePair<string, double>> entries = new List<KeyValuePair<string, double>>();
        foreach (KeyValuePair<string, double> entry in ratings)
        {
            entries.Add(new KeyValuePair<string, double>(entry.Key, entry.Value));
        }
        entries.Sort((a, b) =>
        {
            int byRating = b.Value.CompareTo(a.Value);
            return byRating != 0 ? byRating : string.CompareOrdinal(a.Key, b.Key);
        });
        return entries;
    }

    public double TotalPoints()
    {
        double total = 0;
        foreach (double value in ratings.Values)
        {
            total += value;
        }
        return total;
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

    private static bool IsClose(double a, double b)
    {
        return Math.Abs(a - b) <= Math.Max(1e-9 * Math.Max(Math.Abs(a), Math.Abs(b)), 0.0);
    }

    /// <summary>Java's Double.toString for the values printed here (integral values keep a trailing ".0").</summary>
    private static string JavaDouble(double value)
    {
        if (double.IsNaN(value))
        {
            return "NaN";
        }
        if (double.IsInfinity(value))
        {
            return value > 0 ? "Infinity" : "-Infinity";
        }
        if (value == Math.Floor(value) && Math.Abs(value) < 1e7)
        {
            return value.ToString("0.0", CultureInfo.InvariantCulture);
        }
        return value.ToString("R", CultureInfo.InvariantCulture);
    }

    private static double GainForUpset(double low, double high)
    {
        EloRatingSystem eloSystem = new EloRatingSystem();
        eloSystem.SetRating("underdog", low);
        eloSystem.SetRating("favourite", high);
        return eloSystem.RecordGame("underdog", "favourite");
    }

    private static bool ThrowsIllegalArgument(Action action)
    {
        try
        {
            action();
            return false;
        }
        catch (ArgumentException)
        {
            return true;
        }
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        double big = GainForUpset(1200, 2000);
        double small = GainForUpset(1200, 1300);
        Check(1, big > small && big > 30 && small < 22,
            $"the prompt's claim: 1200 beating 2000 gains {big:F2} points, beating 1300 only {small:F2}");

        double expectedBig = 32 * (1 - 1 / (1 + Math.Pow(10, (2000 - 1200) / 400.0)));
        Check(2, IsClose(big, expectedBig) && IsClose(big, 31.683168316831683),
            "the 1200-beats-2000 gain equals K * (1 - 1/(1 + 10^2)) = 31.68");

        EloRatingSystem system = new EloRatingSystem();
        double gain = system.RecordGame("ann", "bob");
        Check(3, gain == 16 && system.Rating("ann") == 1016 && system.Rating("bob") == 984,
            "equal ratings: the winner takes K/2 = 16 points from the loser | Got: " + JavaDouble(system.Rating("ann")) + ", "
                + JavaDouble(system.Rating("bob")));

        system = new EloRatingSystem();
        system.SetRating("strong", 1400);
        system.SetRating("weak", 1000);
        double expectedStrong = system.ExpectedScore("strong", "weak");
        bool ok = IsClose(expectedStrong + system.ExpectedScore("weak", "strong"), 1) && IsClose(expectedStrong, 10.0 / 11);
        Check(4, ok,
            $"expected scores of two players sum to 1, and a 400-point favourite is expected to score 10/11 | Got: {expectedStrong:F4}");

        double favouriteGain = system.RecordGame("strong", "weak");
        Check(5, 0 < favouriteGain && favouriteGain < 16 && IsClose(favouriteGain, 32.0 / 11),
            $"the favourite winning gains little (32/11 = 2.91 points) but still something | Got: {favouriteGain:F3}");

        system = new EloRatingSystem();
        system.SetRating("strong", 1400);
        system.SetRating("weak", 1000);
        double moved = system.RecordDraw("strong", "weak");
        ok = moved < 0 && IsClose(system.Rating("strong") + system.Rating("weak"), 2400) && system.Rating("weak") > 1000;
        Check(6, ok, $"a draw takes points from the favourite and gives them to the underdog | Got: {moved:F3}");

        system = new EloRatingSystem(1500, 20, 400);
        system.RecordGame("x", "y");
        Check(7, system.Rating("x") == 1510 && system.Rating("y") == 1490 && system.Rating("new") == 1500,
            "a custom starting rating and K factor are used (and unseen players start at the initial rating)");

        system = new EloRatingSystem();
        JavaRandom rng = new JavaRandom(140);
        List<string> players = new List<string>();
        for (int i = 0; i < 12; i++)
        {
            players.Add("p" + i);
        }
        for (int i = 0; i < 3000; i++)
        {
            int a = rng.NextInt(players.Count);
            int b = rng.NextInt(players.Count - 1);
            if (b >= a)
            {
                b++;
            }
            if (rng.NextDouble() < 0.5)
            {
                system.RecordGame(players[a], players[b]);
            }
            else
            {
                system.RecordDraw(players[a], players[b]);
            }
        }
        ok = Math.Abs(system.TotalPoints() - 1000.0 * players.Count) <= 1e-6;
        double totalPoints = system.TotalPoints();
        Check(8, ok, $"after 3000 random games and draws the total points are unchanged ({totalPoints:F6}): every gain is "
            + "exactly some other player's loss");

        // Strong players should come out on top when results follow true strengths.
        Dictionary<string, int> strength = new Dictionary<string, int>();
        for (int i = 0; i < players.Count; i++)
        {
            strength[players[i]] = 800 + 100 * i;
        }
        system = new EloRatingSystem();
        for (int i = 0; i < 20_000; i++)
        {
            int ai = rng.NextInt(players.Count);
            int bi = rng.NextInt(players.Count - 1);
            if (bi >= ai)
            {
                bi++;
            }
            string playerA = players[ai];
            string playerB = players[bi];
            bool aWins = rng.NextDouble() < 1 / (1 + Math.Pow(10, (strength[playerB] - strength[playerA]) / 400.0));
            if (aWins)
            {
                system.RecordGame(playerA, playerB);
            }
            else
            {
                system.RecordGame(playerB, playerA);
            }
        }
        List<string> order = new List<string>();
        foreach (KeyValuePair<string, double> entry in system.Leaderboard())
        {
            order.Add(entry.Key);
        }
        HashSet<string> top = new HashSet<string>(order.GetRange(0, 3));
        HashSet<string> bottom = new HashSet<string>(order.GetRange(order.Count - 3, 3));
        string topText = "[" + string.Join(", ", order.GetRange(0, 3)) + "]";
        Check(9, top.SetEquals(new string[] { "p11", "p10", "p9" }) && bottom.SetEquals(new string[] { "p0", "p1", "p2" }),
            "20000 games decided by hidden true strengths: the leaderboard puts the three strongest first and the three "
                + "weakest last | Top: " + topText);

        bool allRejected = ThrowsIllegalArgument(() => new EloRatingSystem().RecordGame("a", "a"))
            && ThrowsIllegalArgument(() => new EloRatingSystem().RecordDraw("a", "a"))
            && ThrowsIllegalArgument(() => new EloRatingSystem(1000, 0, 400))
            && ThrowsIllegalArgument(() => new EloRatingSystem(1000, 32, -1));
        Check(10, allRejected, "playing oneself and non-positive K or scale raise IllegalArgumentException");

        system = new EloRatingSystem();
        system.RecordGame("a", "b");
        system.RecordGame("a", "c");
        Check(11, system.GamesPlayed("a") == 2 && system.GamesPlayed("b") == 1 && system.GamesPlayed("zed") == 0,
            "games played are counted per player");

        // Extra (Java): the leaderboard breaks rating ties by name.
        system = new EloRatingSystem();
        system.SetRating("b", 1000);
        system.SetRating("a", 1000);
        system.SetRating("c", 1100);
        List<KeyValuePair<string, double>> board = system.Leaderboard();
        Check(12, board[0].Key == "c" && board[1].Key == "a" && board[2].Key == "b",
            "leaderboard orders by rating, ties by name");

        return failures > 0 ? 1 : 0;
    }
}
