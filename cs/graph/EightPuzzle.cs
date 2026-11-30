/*
 * This problem was asked by Airbnb.
 *
 * An 8-puzzle is a game played on a 3 x 3 board of tiles, with the ninth tile
 * missing. The remaining tiles are labeled 1 through 8 but shuffled randomly.
 * Tiles may slide horizontally or vertically into an empty space, but may not
 * be removed from the board.
 *
 * Design a class to represent the board, and find a series of steps to bring
 * the board to the state [[1, 2, 3], [4, 5, 6], [7, 8, None]].
 *
 * (In C# the board is an int?[][] and null stands for the empty space: [[1, 2, 3], [4, 5, 6], [7, 8, null]].)
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace Dcp_graph_EightPuzzle;

/// <summary>Exact port of java.util.Random (48-bit LCG).</summary>
public sealed class JavaRandom
{
    private long seed;

    public JavaRandom(long initialSeed)
    {
        seed = (initialSeed ^ 0x5DEECE66DL) & ((1L << 48) - 1);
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

    /// <summary>Collections.shuffle(list, rnd).</summary>
    public void Shuffle<T>(IList<T> list)
    {
        for (int i = list.Count; i > 1; i--)
        {
            int j = NextInt(i);
            T tmp = list[i - 1];
            list[i - 1] = list[j];
            list[j] = tmp;
        }
    }
}

/// <summary>
/// A 3 x 3 sliding-tile board, immutable once built. <c>rows</c> is a 3 x 3 array holding the numbers 1-8
/// exactly once and one null for the empty space, the same format as the prompt's goal
/// [[1, 2, 3], [4, 5, 6], [7, 8, null]]. Internally the board is a flat array read row by row, with 0 standing
/// for the empty space.
/// </summary>
public sealed class EightPuzzle
{
    private const int Size = 3;
    private static readonly int[] GoalFlat = { 1, 2, 3, 4, 5, 6, 7, 8, 0 };

    private readonly int[] tiles;

    /// <summary>Builds a board; anything but a 3 x 3 arrangement of 1-8 once each plus one null throws ArgumentException.</summary>
    public EightPuzzle(int?[][] rows)
    {
        bool ok = rows != null && rows.Length == Size;
        int[] flat = new int[Size * Size];
        bool[] seen = new bool[Size * Size];
        for (int r = 0; ok && r < Size; r++)
        {
            if (rows![r] == null || rows[r].Length != Size)
            {
                ok = false;
                break;
            }
            for (int c = 0; c < Size; c++)
            {
                int tile = rows[r][c] ?? 0;
                if (tile < 0 || tile >= Size * Size || seen[tile])
                {
                    ok = false;
                    break;
                }
                seen[tile] = true;
                flat[r * Size + c] = tile;
            }
        }
        if (!ok)
        {
            throw new ArgumentException("the board must be 3 x 3 with the tiles 1-8 once each and one null");
        }
        this.tiles = flat;
    }

    private EightPuzzle(int[] flat, bool trusted)
    {
        this.tiles = flat;
    }

    /// <summary>Internal constructor for an already-valid flat arrangement (0 = empty space).</summary>
    internal static EightPuzzle FromFlat(int[] flat)
    {
        return new EightPuzzle(flat, true);
    }

    /// <summary>The goal board in the input format (a fresh array each call).</summary>
    public static int?[][] Goal()
    {
        return new int?[][]
        {
            new int?[] { 1, 2, 3 },
            new int?[] { 4, 5, 6 },
            new int?[] { 7, 8, null },
        };
    }

    /// <summary>The board in the input format (a new array, null for the empty space).</summary>
    public int?[][] Rows()
    {
        int?[][] result = new int?[Size][];
        for (int r = 0; r < Size; r++)
        {
            result[r] = new int?[Size];
            for (int c = 0; c < Size; c++)
            {
                int tile = tiles[r * Size + c];
                result[r][c] = tile == 0 ? (int?)null : tile;
            }
        }
        return result;
    }

    /// <summary>Java's Arrays.deepToString for the input format, e.g. [[1, 2, 3], [4, 5, 6], [7, null, 8]].</summary>
    public static string DeepStr(int?[][] rows)
    {
        return "[" + string.Join(", ", rows.Select(row =>
            "[" + string.Join(", ", row.Select(v => v.HasValue ? v.Value.ToString(CultureInfo.InvariantCulture) : "null")) + "]")) + "]";
    }

    public override bool Equals(object? other)
    {
        return other is EightPuzzle o && tiles.SequenceEqual(o.tiles);
    }

    public override int GetHashCode()
    {
        int h = 1;
        foreach (int t in tiles)
        {
            h = 31 * h + t;
        }
        return h;
    }

    public override string ToString()
    {
        return "EightPuzzle(" + DeepStr(Rows()) + ")";
    }

    public bool IsGoal()
    {
        return tiles.SequenceEqual(GoalFlat);
    }

    /// <summary>
    /// Sliding a tile sideways never changes the order of the tiles read row by row, and sliding one up or down
    /// moves it past exactly two others, which flips the count of out-of-order pairs (inversions) by an even
    /// amount. So the parity of the inversions never changes, and on a board of odd width the goal (zero
    /// inversions) is reachable exactly when the number of inversions is even. (The empty space is left out of
    /// the count.)
    /// </summary>
    public bool IsSolvable()
    {
        int inversions = 0;
        for (int i = 0; i < tiles.Length; i++)
        {
            for (int j = i + 1; j < tiles.Length; j++)
            {
                if (tiles[i] != 0 && tiles[j] != 0 && tiles[i] > tiles[j])
                {
                    inversions++;
                }
            }
        }
        return inversions % 2 == 0;
    }

    /// <summary>A legal move: the tile that slides into the empty space and the board that results.</summary>
    public sealed record Move(int Tile, EightPuzzle Board);

    /// <summary>The legal moves as (tile, resulting board): each tile next to the empty space may slide into it.</summary>
    public List<Move> Moves()
    {
        int blank = 0;
        while (tiles[blank] != 0)
        {
            blank++;
        }
        int r = blank / Size;
        int c = blank % Size;
        List<Move> result = new List<Move>();
        int[][] steps = { new[] { -1, 0 }, new[] { 1, 0 }, new[] { 0, -1 }, new[] { 0, 1 } };
        foreach (int[] step in steps)
        {
            int nr = r + step[0];
            int nc = c + step[1];
            if (nr >= 0 && nr < Size && nc >= 0 && nc < Size)
            {
                int other = nr * Size + nc;
                int[] next = (int[])tiles.Clone();
                next[blank] = next[other];
                next[other] = 0;
                result.Add(new Move(tiles[other], FromFlat(next)));
            }
        }
        return result;
    }

    /// <summary>Returns the board after sliding <c>tile</c> into the empty space; ArgumentException if it is not next to it.</summary>
    public EightPuzzle Slide(int tile)
    {
        foreach (Move move in Moves())
        {
            if (move.Tile == tile)
            {
                return move.Board;
            }
        }
        throw new ArgumentException("tile " + tile + " cannot move: it is not next to the empty space");
    }

    /// <summary>Applies a series of steps, each the number of the tile to slide, and returns the final board.</summary>
    public EightPuzzle Apply(List<int> steps)
    {
        EightPuzzle board = this;
        foreach (int tile in steps)
        {
            board = board.Slide(tile);
        }
        return board;
    }

    private static int Manhattan(int[] flat)
    {
        int total = 0;
        for (int index = 0; index < flat.Length; index++)
        {
            int tile = flat[index];
            if (tile != 0)
            {
                int goalRow = (tile - 1) / Size;
                int goalCol = (tile - 1) % Size;
                total += Math.Abs(index / Size - goalRow) + Math.Abs(index % Size - goalCol);
            }
        }
        return total;
    }

    /// <summary>Packs a flat board into one int (base 9, 9^9 fits easily) for use as a map key.</summary>
    private static int Encode(int[] flat)
    {
        int key = 0;
        foreach (int tile in flat)
        {
            key = key * 9 + tile;
        }
        return key;
    }

    internal static int[] Decode(int key)
    {
        int[] flat = new int[Size * Size];
        for (int i = flat.Length - 1; i >= 0; i--)
        {
            flat[i] = key % 9;
            key /= 9;
        }
        return flat;
    }

    private sealed record Node(int Priority, int Cost, int Counter, int[] Tiles);

    private sealed record Came(int PreviousKey, int Tile);

    /// <summary>
    /// Finds a SHORTEST series of steps to the goal with A* search. Each step is the number of the tile that
    /// slides into the empty space; the list is empty when the board is already solved, and null if the board
    /// is unsolvable (half of all shuffles are: see IsSolvable).
    /// <para>A* always expands the state with the smallest (steps so far + estimate of the steps left). The
    /// estimate is the sum over tiles of their Manhattan distance to their goal square, which never
    /// overestimates (each step moves one tile by one square), so the first time the goal is taken from the
    /// queue the route is optimal. The hardest boards need 31 steps; the search stays quick because the
    /// estimate prunes the 181440 reachable boards heavily.</para>
    /// <para>Time Complexity: O(b^d) states in the worst case, far fewer in practice</para>
    /// <para>Space Complexity: O(states visited)</para>
    /// </summary>
    public List<int>? Solve()
    {
        if (!IsSolvable())
        {
            return null;
        }
        int counter = 0;
        int startKey = Encode(tiles);
        int goalKey = Encode(GoalFlat);
        Dictionary<int, int> bestCost = new Dictionary<int, int>();
        bestCost[startKey] = 0;
        Dictionary<int, Came> cameFrom = new Dictionary<int, Came>();
        PriorityQueue<Node, (int, int, int)> queue = new PriorityQueue<Node, (int, int, int)>();
        Node first = new Node(Manhattan(tiles), 0, counter, tiles);
        queue.Enqueue(first, (first.Priority, first.Cost, first.Counter));
        while (queue.Count > 0)
        {
            Node node = queue.Dequeue();
            int key = Encode(node.Tiles);
            if (key == goalKey)
            {
                List<int> path = new List<int>();
                int walk = key;
                while (cameFrom.TryGetValue(walk, out Came? came))
                {
                    path.Add(came.Tile);
                    walk = came.PreviousKey;
                }
                path.Reverse();
                return path;
            }
            if (node.Cost > bestCost[key])
            {
                continue;
            }
            foreach (Move move in FromFlat(node.Tiles).Moves())
            {
                int newCost = node.Cost + 1;
                int nextKey = Encode(move.Board.tiles);
                if (!bestCost.TryGetValue(nextKey, out int knownCost))
                {
                    knownCost = int.MaxValue;
                }
                if (newCost < knownCost)
                {
                    bestCost[nextKey] = newCost;
                    cameFrom[nextKey] = new Came(key, move.Tile);
                    counter++;
                    Node queued = new Node(newCost + Manhattan(move.Board.tiles), newCost, counter, move.Board.tiles);
                    queue.Enqueue(queued, (queued.Priority, queued.Cost, queued.Counter));
                }
            }
        }
        return null;
    }

    /// <summary>
    /// Independent oracle: a plain breadth-first search from the goal over every board that can be reached by
    /// sliding. Returns {packed flat tiles: fewest steps} (keys are the base-9 packing used internally; see
    /// KeyOf). Moves are reversible, so this equals the distance TO the goal.
    /// </summary>
    public static Dictionary<int, int> AllDistancesFromGoal()
    {
        Dictionary<int, int> distance = new Dictionary<int, int>();
        distance[Encode(GoalFlat)] = 0;
        Queue<int[]> queue = new Queue<int[]>();
        queue.Enqueue(GoalFlat);
        while (queue.Count > 0)
        {
            int[] current = queue.Dequeue();
            int currentDistance = distance[Encode(current)];
            foreach (Move move in FromFlat(current).Moves())
            {
                int key = Encode(move.Board.tiles);
                if (!distance.ContainsKey(key))
                {
                    distance[key] = currentDistance + 1;
                    queue.Enqueue(move.Board.tiles);
                }
            }
        }
        return distance;
    }

    /// <summary>The key of a board in the map returned by AllDistancesFromGoal.</summary>
    public static int KeyOf(EightPuzzle board)
    {
        return Encode(board.tiles);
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

    private static int?[] R(params int?[] cells)
    {
        return cells;
    }

    private static int?[][] Bd(params int?[][] rows)
    {
        return rows;
    }

    private static bool DeepEq(int?[][] x, int?[][] y)
    {
        if (x.Length != y.Length)
        {
            return false;
        }
        for (int i = 0; i < x.Length; i++)
        {
            if (!x[i].SequenceEqual(y[i]))
            {
                return false;
            }
        }
        return true;
    }

    private static string Fmt<T>(IEnumerable<T>? items)
    {
        return items == null ? "null" : "[" + string.Join(", ", items) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        EightPuzzle goal = new EightPuzzle(EightPuzzle.Goal());
        List<int>? goalSteps = goal.Solve();
        Check(1, goal.IsGoal() && goalSteps != null && goalSteps.Count == 0 && DeepEq(goal.Rows(), EightPuzzle.Goal()),
                "the goal board needs no steps and prints back in the input format");

        EightPuzzle board = new EightPuzzle(Bd(R(1, 2, 3), R(4, 5, 6), R(7, null, 8)));
        List<int>? oneStep = board.Solve();
        Check(2, oneStep != null && oneStep.SequenceEqual(new List<int> { 8 }),
                "one slide away: tile 8 moves right | Got: " + Fmt(oneStep));

        board = new EightPuzzle(Bd(R(1, 2, 3), R(4, 5, 6), R(8, 7, null)));
        List<int>? swappedSteps = board.Solve();
        Check(3, !board.IsSolvable() && swappedSteps == null,
                "swapping two tiles of the goal gives an unsolvable board | Got: " + Fmt(swappedSteps));

        board = new EightPuzzle(Bd(R(1, 2, 3), R(4, null, 6), R(7, 5, 8)));
        List<int>? steps = board.Solve();
        Check(4, steps != null && steps.Count == 2 && board.Apply(steps).IsGoal(), "a two-step board | Got: " + Fmt(steps));

        List<string> errors = new List<string>();
        int?[][][] malformed =
        {
            Bd(R(1, 2, 3), R(4, 5, 6), R(7, 8, 9)),
            Bd(R(1, 2), R(3, null)),
            Bd(R(1, 2, 3), R(4, 5, 6), R(7, 8, 8)),
            Bd(R(1, 2, 3), R(4, 5, 6), R(7, null, null)),
        };
        foreach (int?[][] malformedBoard in malformed)
        {
            try
            {
                _ = new EightPuzzle(malformedBoard);
                errors.Add(EightPuzzle.DeepStr(malformedBoard));
            }
            catch (ArgumentException)
            {
                // rejected as required
            }
        }
        Check(5, errors.Count == 0, "malformed boards raise ArgumentException | Accepted: " + Fmt(errors));

        board = new EightPuzzle(Bd(R(1, 2, 3), R(4, 5, 6), R(7, null, 8)));
        try
        {
            board.Slide(1);
            Check(6, false, "sliding a tile that is not next to the empty space | Expected: ArgumentException");
        }
        catch (ArgumentException)
        {
            Check(6, true, "sliding a tile that is not next to the empty space raises ArgumentException");
        }

        Dictionary<int, int> distance = EightPuzzle.AllDistancesFromGoal();
        int maxDistance = distance.Values.Max();
        Check(7, distance.Count == 181440 && maxDistance == 31,
                "oracle sanity: 181440 = 9!/2 reachable boards, the farthest 31 steps away | Got: " + distance.Count
                        + " boards, max " + maxDistance);

        JavaRandom rng = new JavaRandom(131);
        List<List<int>> badShuffles = new List<List<int>>();
        for (int round = 0; round < 3000; round++)
        {
            List<int> shuffled = new List<int>();
            for (int i = 0; i < 9; i++)
            {
                shuffled.Add(i);
            }
            rng.Shuffle(shuffled);
            int[] flat = new int[9];
            for (int i = 0; i < 9; i++)
            {
                flat[i] = shuffled[i];
            }
            EightPuzzle shuffledBoard = EightPuzzle.FromFlat(flat);
            if (shuffledBoard.IsSolvable() != distance.ContainsKey(EightPuzzle.KeyOf(shuffledBoard)))
            {
                badShuffles.Add(shuffled);
            }
        }
        string badShuffleText = "[" + string.Join(", ", badShuffles.Take(2).Select(entryList => Fmt(entryList))) + "]";
        Check(8, badShuffles.Count == 0, "the inversion-parity rule agrees with true reachability on 3000 random shuffles | Bad: "
                + badShuffleText);

        List<string> badWalks = new List<string>();
        SortedSet<int> lengths = new SortedSet<int>();
        for (int round = 0; round < 40; round++)
        {
            EightPuzzle walker = goal;
            int? previous = null;
            int walkLength = 5 + rng.NextInt(36);
            for (int step = 0; step < walkLength; step++)
            {
                List<EightPuzzle.Move> options = new List<EightPuzzle.Move>();
                foreach (EightPuzzle.Move move in walker.Moves())
                {
                    if (previous == null || move.Tile != previous.Value)
                    {
                        options.Add(move);
                    }
                }
                EightPuzzle.Move chosen = options[rng.NextInt(options.Count)];
                previous = chosen.Tile;
                walker = chosen.Board;
            }
            List<int>? found = walker.Solve();
            if (found == null)
            {
                badWalks.Add(walker.ToString());
                continue;
            }
            lengths.Add(found.Count);
            if (found.Count != distance[EightPuzzle.KeyOf(walker)] || !walker.Apply(found).IsGoal())
            {
                badWalks.Add(walker.ToString());
            }
        }
        Check(9, badWalks.Count == 0 && lengths.Count > 5, "40 boards scrambled by random walks: A* finds a legal series of "
                + "exactly the shortest length (lengths seen: " + Fmt(lengths) + ") | Bad: " + Fmt(badWalks));

        int hardestKey = -1;
        foreach (KeyValuePair<int, int> entry in distance)
        {
            if (entry.Value == 31)
            {
                hardestKey = entry.Key;
                break;
            }
        }
        EightPuzzle hardest = EightPuzzle.FromFlat(EightPuzzle.Decode(hardestKey));
        List<int>? hardSteps = hardest.Solve();
        string hardSize = hardSteps == null ? "null" : hardSteps.Count.ToString(CultureInfo.InvariantCulture);
        Check(10, hardSteps != null && hardSteps.Count == 31 && hardest.Apply(hardSteps).IsGoal(),
                "a hardest-possible board is solved in its true minimum of 31 steps | Got: " + hardSize);

        // Extra checks: value semantics and immutability (replaces Python's __eq__/__hash__/__repr__ checks).
        int?[][] input = Bd(R(1, 2, 3), R(4, 5, 6), R(7, null, 8));
        EightPuzzle a = new EightPuzzle(input);
        input[0][0] = 99;
        int?[][] output = a.Rows();
        output[0][0] = 77;
        EightPuzzle b = new EightPuzzle(Bd(R(1, 2, 3), R(4, 5, 6), R(7, null, 8)));
        Check(11, a.Equals(b) && a.GetHashCode() == b.GetHashCode() && !a.Equals(goal) && !a.Equals("board")
                        && a.Rows()[0][0] == 1 && a.Slide(8).IsGoal() && a.ToString().Contains("[7, null, 8]", StringComparison.Ordinal),
                "boards have value equality and are immutable (the input and Rows() arrays are copies)");

        return failures > 0 ? 1 : 0;
    }
}
