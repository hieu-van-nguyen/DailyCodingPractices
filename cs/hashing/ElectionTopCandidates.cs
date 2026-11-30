/*
 * This problem was asked by Uber.
 *
 * On election day, a voting machine writes data in the form (voter_id,
 * candidate_id) to a text file.
 *
 * Write a program that reads this file as a stream and returns the top 3
 * candidates at any given time.
 *
 * If you find a voter voting more than once, report this as fraud.
 */

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;

namespace Dcp_hashing_ElectionTopCandidates;

/// <summary>Counterpart of java.util.Iterator (hasNext / next facade).</summary>
public interface Iterator<T>
{
    bool HasNext();

    T Next();
}

/// <summary>Counterpart of java.util.NoSuchElementException.</summary>
public class NoSuchElementException : InvalidOperationException
{
    public NoSuchElementException()
    {
    }
}

/// <summary>Adapts an IEnumerator to the HasNext / Next facade (with one element of lookahead).</summary>
public sealed class EnumeratorIterator<T> : Iterator<T>
{
    private readonly IEnumerator<T> source;
    private bool hasPeeked;
    private bool peekedHas;
    private T peeked = default!;

    public EnumeratorIterator(IEnumerator<T> source)
    {
        this.source = source;
    }

    public bool HasNext()
    {
        if (!hasPeeked)
        {
            peekedHas = source.MoveNext();
            hasPeeked = true;
            if (peekedHas)
            {
                peeked = source.Current;
            }
        }
        return peekedHas;
    }

    public T Next()
    {
        if (!HasNext())
        {
            throw new NoSuchElementException();
        }
        hasPeeked = false;
        return peeked;
    }
}

public static class ElectionTopCandidates
{
    /// <summary>One entry of the leaderboard: a candidate and their counted votes.</summary>
    public record Standing<C>(C Candidate, int Votes)
    {
        public override string ToString()
        {
            return $"Standing[candidate={Candidate}, votes={Votes}]";
        }
    }

    /// <summary>A parsed vote line.</summary>
    public record Vote(string Voter, string Candidate);

    /// <summary>What the stream reports after one vote: the current top candidates and the voter caught cheating, if any.</summary>
    public record Update(List<Standing<string>> Top, string? FraudulentVoter);

    /// <summary>
    /// Tallies votes one at a time and always knows the current leaders.
    ///
    /// A map records which voters have already voted, and another holds each candidate's votes. A voter's FIRST
    /// vote is the one that counts; any later vote from the same voter (for the same candidate or a different one)
    /// is ignored and the voter is reported as fraud.
    ///
    /// The top-k list is kept up to date incrementally instead of re-sorting every candidate after each vote.
    /// Counts only ever go UP, and only the candidate who just received a vote changed, so the new leaders are the
    /// old leaders plus, possibly, that one candidate. Updating therefore touches at most k + 1 candidates:
    /// O(k log k) per vote, independent of how many candidates there are.
    ///
    /// Ranking: more votes first; equal votes go to the candidate who received their first counted vote
    /// earlier in the stream (this needs nothing of the candidate ids except that they can be map keys).
    ///
    /// Time Complexity: O(k log k) per vote (k = 3 by default), O(1) for a repeat voter
    /// Space Complexity: O(voters + candidates)
    /// </summary>
    public class VoteCounter<V, C> where V : notnull where C : notnull
    {
        private readonly int k;
        private readonly Dictionary<V, C> votes = new Dictionary<V, C>();          // voter -> candidate of the counted vote
        private readonly Dictionary<C, int> counts = new Dictionary<C, int>();     // candidate -> votes
        private readonly Dictionary<C, int> order = new Dictionary<C, int>();      // candidate -> position of first counted vote
        private readonly List<C> leaders = new List<C>();                          // up to k candidates, best first
        private readonly List<V> fraud = new List<V>();                            // one entry per extra vote

        private readonly Comparison<C> ranking;

        public VoteCounter() : this(3)
        {
        }

        public VoteCounter(int k)
        {
            if (k < 1)
            {
                throw new ArgumentException("k must be at least 1");
            }
            this.k = k;
            ranking = (a, b) =>
            {
                int byVotes = (-counts[a]).CompareTo(-counts[b]);
                return byVotes != 0 ? byVotes : order[a].CompareTo(order[b]);
            };
        }

        /// <summary>Registers one vote. Returns true if it counted, false if it was fraud (and so ignored).</summary>
        public bool Cast(V voter, C candidate)
        {
            if (votes.ContainsKey(voter))
            {
                fraud.Add(voter);
                return false;
            }
            votes[voter] = candidate;
            if (!counts.ContainsKey(candidate))
            {
                counts[candidate] = 0;
                order[candidate] = order.Count;
            }
            counts[candidate] = counts[candidate] + 1;

            if (leaders.Contains(candidate))
            {
                leaders.Sort(ranking);
            }
            else if (leaders.Count < k)
            {
                leaders.Add(candidate);
                leaders.Sort(ranking);
            }
            else if (ranking(candidate, leaders[leaders.Count - 1]) < 0)
            {
                leaders[leaders.Count - 1] = candidate;
                leaders.Sort(ranking);
            }
            return true;
        }

        /// <summary>The current leaders as a list of (candidate, votes), best first.</summary>
        public List<Standing<C>> Top()
        {
            List<Standing<C>> result = new List<Standing<C>>();
            foreach (C candidate in leaders)
            {
                result.Add(new Standing<C>(candidate, counts[candidate]));
            }
            return result;
        }

        /// <summary>One entry per extra vote, in the order they were cast.</summary>
        public List<V> FraudEvents()
        {
            return new List<V>(fraud);
        }

        /// <summary>Each voter caught at least once, in the order they were first caught.</summary>
        public List<V> FraudulentVoters()
        {
            List<V> result = new List<V>();
            HashSet<V> seenVoters = new HashSet<V>();
            foreach (V voter in fraud)
            {
                if (seenVoters.Add(voter))
                {
                    result.Add(voter);
                }
            }
            return result;
        }
    }

    /// <summary>Reads "voter_id,candidate_id" (surrounding spaces ignored). Both ids stay as strings.</summary>
    public static Vote ParseVote(string line)
    {
        string[] parts = line.Split(',');
        for (int i = 0; i < parts.Length; i++)
        {
            parts[i] = parts[i].Trim();
        }
        if (parts.Length != 2 || parts[0].Length == 0 || parts[1].Length == 0)
        {
            throw new ArgumentException("malformed vote line: '" + line + "'");
        }
        return new Vote(parts[0], parts[1]);
    }

    private sealed class StreamIterator : Iterator<Update>
    {
        private readonly Iterator<string> lines;
        private readonly VoteCounter<string, string> counter;
        private Update? pending;

        public StreamIterator(Iterator<string> lines, VoteCounter<string, string> counter)
        {
            this.lines = lines;
            this.counter = counter;
        }

        private void Advance()
        {
            while (pending == null && lines.HasNext())
            {
                string line = lines.Next();
                if (line.Trim().Length == 0)
                {
                    continue;
                }
                Vote vote = ParseVote(line);
                bool counted = counter.Cast(vote.Voter, vote.Candidate);
                pending = new Update(counter.Top(), counted ? null : vote.Voter);
            }
        }

        public bool HasNext()
        {
            Advance();
            return pending != null;
        }

        public Update Next()
        {
            Advance();
            if (pending == null)
            {
                throw new NoSuchElementException();
            }
            Update result = pending;
            pending = null;
            return result;
        }
    }

    /// <summary>
    /// Consumes the vote stream line by line (blank lines are skipped) and yields, after EVERY vote, an
    /// Update (top candidates, fraudulent voter or null), where the voter is set only if that very line was
    /// a repeat vote. The result is a lazy iterator over any iterator of lines (the counterpart of the Python
    /// generator), so a file is read lazily and never loaded into memory as a whole. A malformed line makes
    /// Next() throw ArgumentException.
    /// </summary>
    public static Iterator<Update> ProcessStream(Iterator<string> lines, int k)
    {
        VoteCounter<string, string> counter = new VoteCounter<string, string>(k);
        return new StreamIterator(lines, counter);
    }

    public static Iterator<Update> ProcessStream(IEnumerable<string> lines, int k)
    {
        return ProcessStream(new EnumeratorIterator<string>(lines.GetEnumerator()), k);
    }

    /// <summary>
    /// The same, reading the text file at path as a stream: each line is read, processed and handed to
    /// consumer before the next one is read.
    /// </summary>
    public static void ProcessFile(string path, int k, Action<Update> consumer)
    {
        using (StreamReader reader = new StreamReader(path, new UTF8Encoding(false)))
        {
            VoteCounter<string, string> counter = new VoteCounter<string, string>(k);
            string? line;
            while ((line = reader.ReadLine()) != null)
            {
                if (line.Trim().Length == 0)
                {
                    continue;
                }
                Vote vote = ParseVote(line);
                bool counted = counter.Cast(vote.Voter, vote.Candidate);
                consumer(new Update(counter.Top(), counted ? null : vote.Voter));
            }
        }
    }

    /// <summary>Independent oracle: recount a whole prefix of the stream from nothing and sort.</summary>
    public static List<Standing<string>> TopFromScratch(List<Vote> votes, int k)
    {
        Dictionary<string, string> firstVote = new Dictionary<string, string>();
        Dictionary<string, int> order = new Dictionary<string, int>();
        foreach (Vote vote in votes)
        {
            if (!firstVote.ContainsKey(vote.Voter))
            {
                firstVote[vote.Voter] = vote.Candidate;
                if (!order.ContainsKey(vote.Candidate))
                {
                    order[vote.Candidate] = order.Count;
                }
            }
        }
        Dictionary<string, int> counts = new Dictionary<string, int>();
        foreach (string candidate in firstVote.Values)
        {
            counts[candidate] = counts.GetValueOrDefault(candidate, 0) + 1;
        }
        List<string> ranked = new List<string>(counts.Keys);
        ranked.Sort((x, y) =>
        {
            int byVotes = (-counts[x]).CompareTo(-counts[y]);
            return byVotes != 0 ? byVotes : order[x].CompareTo(order[y]);
        });
        List<Standing<string>> result = new List<Standing<string>>();
        foreach (string candidate in ranked.GetRange(0, Math.Min(k, ranked.Count)))
        {
            result.Add(new Standing<string>(candidate, counts[candidate]));
        }
        return result;
    }
}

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

    private static ElectionTopCandidates.Standing<string> S(string candidate, int votes)
    {
        return new ElectionTopCandidates.Standing<string>(candidate, votes);
    }

    private static List<ElectionTopCandidates.Standing<string>> L(params ElectionTopCandidates.Standing<string>[] items)
    {
        return new List<ElectionTopCandidates.Standing<string>>(items);
    }

    private static string FmtList<T>(IEnumerable<T> items)
    {
        return "[" + string.Join(", ", items.Select(x => x == null ? "null" : (x is bool flag ? (flag ? "true" : "false") : x.ToString()))) + "]";
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        List<string> lines = new List<string> { "1,a", "2,a", "3,b", "4,c", "5,b", "6,a", "7,d", "8,d", "9,d", "10,d" };
        List<List<ElectionTopCandidates.Standing<string>>> snapshots = new List<List<ElectionTopCandidates.Standing<string>>>();
        for (Iterator<ElectionTopCandidates.Update> it1 = ElectionTopCandidates.ProcessStream(lines, 3); it1.HasNext(); )
        {
            snapshots.Add(it1.Next().Top);
        }
        bool ok1 = snapshots[2].SequenceEqual(L(S("a", 2), S("b", 1)))
                && snapshots[5].SequenceEqual(L(S("a", 3), S("b", 2), S("c", 1)))
                && snapshots[snapshots.Count - 1].SequenceEqual(L(S("d", 4), S("a", 3), S("b", 2)));
        Check(1, ok1, "the top 3 is correct after every vote, not only at the end | Got: "
                + FmtList(snapshots[snapshots.Count - 1]));

        ElectionTopCandidates.VoteCounter<string, string> counter = new ElectionTopCandidates.VoteCounter<string, string>();
        counter.Cast("v1", "a");
        List<bool> results = new List<bool> { counter.Cast("v1", "a"), counter.Cast("v1", "b"), counter.Cast("v2", "b") };
        Check(2, results.SequenceEqual(new List<bool> { false, false, true }) && counter.Top().SequenceEqual(L(S("a", 1), S("b", 1))),
                "a repeat vote is ignored, even for a different candidate | Got: " + FmtList(results) + ", " + FmtList(counter.Top()));
        Check(3, counter.FraudulentVoters().SequenceEqual(new List<string> { "v1" })
                && counter.FraudEvents().SequenceEqual(new List<string> { "v1", "v1" }),
                "the voter is reported as fraud (once in the voter list, twice in the event log)");

        List<string?> flagged = new List<string?>();
        for (Iterator<ElectionTopCandidates.Update> it2 = ElectionTopCandidates.ProcessStream(new List<string> { "1,a", "2,b", "1,c", "3,a", "2,b" }, 3); it2.HasNext(); )
        {
            flagged.Add(it2.Next().FraudulentVoter);
        }
        Check(4, flagged.SequenceEqual(new List<string?> { null, null, "1", null, "2" }),
                "the stream reports fraud on exactly the offending lines | Got: " + FmtList(flagged));

        counter = new ElectionTopCandidates.VoteCounter<string, string>();
        string[][] tieVotes = { new[] { "1", "x" }, new[] { "2", "y" }, new[] { "3", "y" }, new[] { "4", "x" } };
        foreach (string[] tieVote in tieVotes)
        {
            counter.Cast(tieVote[0], tieVote[1]);
        }
        Check(5, counter.Top().SequenceEqual(L(S("x", 2), S("y", 2))),
                "a tie goes to the candidate who got their first vote earlier | Got: " + FmtList(counter.Top()));

        Check(6, new ElectionTopCandidates.VoteCounter<string, string>().Top().Count == 0, "before any vote there are no leaders");

        counter = new ElectionTopCandidates.VoteCounter<string, string>();
        string[][] allTied = { new[] { "1", "a" }, new[] { "2", "b" }, new[] { "3", "c" }, new[] { "4", "d" } };
        foreach (string[] tiedVote in allTied)
        {
            counter.Cast(tiedVote[0], tiedVote[1]);
        }
        List<string> leaders = new List<string>();
        foreach (ElectionTopCandidates.Standing<string> standing in counter.Top())
        {
            leaders.Add(standing.Candidate);
        }
        Check(7, leaders.SequenceEqual(new List<string> { "a", "b", "c" }),
                "with all candidates tied, a latecomer does not displace the leaders");

        List<string> errors = new List<string>();
        foreach (string badLine in new string[] { "1", "1,2,3", ",a", "1," })
        {
            try
            {
                ElectionTopCandidates.ParseVote(badLine);
                errors.Add(badLine);
            }
            catch (ArgumentException)
            {
                // expected
            }
        }
        Check(8, errors.Count == 0, "malformed lines raise IllegalArgumentException | Accepted: " + FmtList(errors));

        JavaRandom rng = new JavaRandom(117);
        List<ElectionTopCandidates.Vote> votes = new List<ElectionTopCandidates.Vote>();
        for (int i = 0; i < 600; i++)
        {
            string voterId = (rng.NextInt(400) + 1).ToString(CultureInfo.InvariantCulture);
            string candidateId = "c" + (rng.NextInt(12) + 1).ToString(CultureInfo.InvariantCulture);
            votes.Add(new ElectionTopCandidates.Vote(voterId, candidateId));
        }
        List<int> badPrefixes = new List<int>();
        int frauds = 0;
        string folder = Path.Combine(Path.GetTempPath(), "votes_" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(folder);
        string path = Path.Combine(folder, "votes.txt");
        try
        {
            StringBuilder text = new StringBuilder();
            for (int i = 0; i < votes.Count; i++)
            {
                text.Append(i > 0 ? "\n" : "").Append(votes[i].Voter).Append(',').Append(votes[i].Candidate);
            }
            text.Append("\n\n");
            File.WriteAllText(path, text.ToString());
            int index = 0;
            ElectionTopCandidates.ProcessFile(path, 3, update =>
            {
                if (update.FraudulentVoter != null)
                {
                    frauds++;
                }
                if (!update.Top.SequenceEqual(ElectionTopCandidates.TopFromScratch(votes.GetRange(0, index + 1), 3)))
                {
                    badPrefixes.Add(index);
                }
                index++;
            });
        }
        finally
        {
            File.Delete(path);
            Directory.Delete(folder);
        }
        HashSet<string> votersSeen = new HashSet<string>();
        foreach (ElectionTopCandidates.Vote castVote in votes)
        {
            votersSeen.Add(castVote.Voter);
        }
        bool ok9 = badPrefixes.Count == 0 && frauds == votes.Count - votersSeen.Count && frauds > 50;
        Check(9, ok9, "a 600-vote file read as a stream: after every vote the top 3 equals a recount from scratch, and "
                + frauds + " repeat votes are flagged | Bad prefixes: " + FmtList(badPrefixes.GetRange(0, Math.Min(3, badPrefixes.Count))));

        try
        {
            new ElectionTopCandidates.VoteCounter<string, string>(0);
            Check(10, false, "k = 0 | Expected: IllegalArgumentException");
        }
        catch (ArgumentException)
        {
            Check(10, true, "k < 1 raises IllegalArgumentException");
        }

        return failures > 0 ? 1 : 0;
    }
}
