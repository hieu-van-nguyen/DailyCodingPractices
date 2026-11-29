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

import java.io.BufferedReader;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.Random;
import java.util.Set;
import java.util.function.Consumer;

public final class ElectionTopCandidates {

    private ElectionTopCandidates() {
    }

    /** One entry of the leaderboard: a candidate and their counted votes. */
    public record Standing<C>(C candidate, int votes) {
    }

    /** A parsed vote line. */
    public record Vote(String voter, String candidate) {
    }

    /** What the stream reports after one vote: the current top candidates and the voter caught cheating, if any. */
    public record Update(List<Standing<String>> top, String fraudulentVoter) {
    }

    /**
     * Tallies votes one at a time and always knows the current leaders.
     *
     * <p>A map records which voters have already voted, and another holds each candidate's votes. A voter's FIRST
     * vote is the one that counts; any later vote from the same voter (for the same candidate or a different one)
     * is ignored and the voter is reported as fraud.
     *
     * <p>The top-k list is kept up to date incrementally instead of re-sorting every candidate after each vote.
     * Counts only ever go UP, and only the candidate who just received a vote changed, so the new leaders are the
     * old leaders plus, possibly, that one candidate. Updating therefore touches at most k + 1 candidates:
     * O(k log k) per vote, independent of how many candidates there are.
     *
     * <p>Ranking: more votes first; equal votes go to the candidate who received their first counted vote
     * earlier in the stream (this needs nothing of the candidate ids except that they can be map keys).
     *
     * <p>Time Complexity: O(k log k) per vote (k = 3 by default), O(1) for a repeat voter
     * <p>Space Complexity: O(voters + candidates)
     */
    public static class VoteCounter<V, C> {
        private final int k;
        private final Map<V, C> votes = new HashMap<>();             // voter -> candidate of the counted vote
        private final Map<C, Integer> counts = new HashMap<>();      // candidate -> votes
        private final Map<C, Integer> order = new HashMap<>();       // candidate -> position of first counted vote
        private final List<C> leaders = new ArrayList<>();           // up to k candidates, best first
        private final List<V> fraud = new ArrayList<>();             // one entry per extra vote

        private final Comparator<C> ranking = Comparator
                .<C>comparingInt(c -> -counts.get(c))
                .thenComparingInt(c -> order.get(c));

        public VoteCounter() {
            this(3);
        }

        public VoteCounter(int k) {
            if (k < 1) {
                throw new IllegalArgumentException("k must be at least 1");
            }
            this.k = k;
        }

        /** Registers one vote. Returns true if it counted, false if it was fraud (and so ignored). */
        public boolean cast(V voter, C candidate) {
            if (votes.containsKey(voter)) {
                fraud.add(voter);
                return false;
            }
            votes.put(voter, candidate);
            if (!counts.containsKey(candidate)) {
                counts.put(candidate, 0);
                order.put(candidate, order.size());
            }
            counts.merge(candidate, 1, Integer::sum);

            if (leaders.contains(candidate)) {
                leaders.sort(ranking);
            } else if (leaders.size() < k) {
                leaders.add(candidate);
                leaders.sort(ranking);
            } else if (ranking.compare(candidate, leaders.get(leaders.size() - 1)) < 0) {
                leaders.set(leaders.size() - 1, candidate);
                leaders.sort(ranking);
            }
            return true;
        }

        /** The current leaders as a list of (candidate, votes), best first. */
        public List<Standing<C>> top() {
            List<Standing<C>> result = new ArrayList<>();
            for (C candidate : leaders) {
                result.add(new Standing<>(candidate, counts.get(candidate)));
            }
            return result;
        }

        /** One entry per extra vote, in the order they were cast. */
        public List<V> fraudEvents() {
            return new ArrayList<>(fraud);
        }

        /** Each voter caught at least once, in the order they were first caught. */
        public List<V> fraudulentVoters() {
            return new ArrayList<>(new LinkedHashSet<>(fraud));
        }
    }

    /** Reads "voter_id,candidate_id" (surrounding spaces ignored). Both ids stay as strings. */
    public static Vote parseVote(String line) {
        String[] parts = line.split(",", -1);
        for (int i = 0; i < parts.length; i++) {
            parts[i] = parts[i].strip();
        }
        if (parts.length != 2 || parts[0].isEmpty() || parts[1].isEmpty()) {
            throw new IllegalArgumentException("malformed vote line: '" + line + "'");
        }
        return new Vote(parts[0], parts[1]);
    }

    /**
     * Consumes the vote stream line by line (blank lines are skipped) and yields, after EVERY vote, an
     * {@link Update} (top candidates, fraudulent voter or null), where the voter is set only if that very line was
     * a repeat vote. The result is a lazy iterator over any iterator of lines (the counterpart of the Python
     * generator), so a file is read lazily and never loaded into memory as a whole. A malformed line makes
     * {@code next()} throw {@link IllegalArgumentException}.
     */
    public static Iterator<Update> processStream(Iterator<String> lines, int k) {
        VoteCounter<String, String> counter = new VoteCounter<>(k);
        return new Iterator<>() {
            private Update pending;

            private void advance() {
                while (pending == null && lines.hasNext()) {
                    String line = lines.next();
                    if (line.strip().isEmpty()) {
                        continue;
                    }
                    Vote vote = parseVote(line);
                    boolean counted = counter.cast(vote.voter(), vote.candidate());
                    pending = new Update(counter.top(), counted ? null : vote.voter());
                }
            }

            @Override
            public boolean hasNext() {
                advance();
                return pending != null;
            }

            @Override
            public Update next() {
                advance();
                if (pending == null) {
                    throw new NoSuchElementException();
                }
                Update result = pending;
                pending = null;
                return result;
            }
        };
    }

    public static Iterator<Update> processStream(Iterable<String> lines, int k) {
        return processStream(lines.iterator(), k);
    }

    /**
     * The same, reading the text file at {@code path} as a stream: each line is read, processed and handed to
     * {@code consumer} before the next one is read.
     */
    public static void processFile(Path path, int k, Consumer<Update> consumer) throws IOException {
        try (BufferedReader reader = Files.newBufferedReader(path, StandardCharsets.UTF_8)) {
            VoteCounter<String, String> counter = new VoteCounter<>(k);
            String line;
            while ((line = reader.readLine()) != null) {
                if (line.strip().isEmpty()) {
                    continue;
                }
                Vote vote = parseVote(line);
                boolean counted = counter.cast(vote.voter(), vote.candidate());
                consumer.accept(new Update(counter.top(), counted ? null : vote.voter()));
            }
        }
    }

    /** Independent oracle: recount a whole prefix of the stream from nothing and sort. */
    public static List<Standing<String>> topFromScratch(List<Vote> votes, int k) {
        Map<String, String> firstVote = new HashMap<>();
        Map<String, Integer> order = new LinkedHashMap<>();
        for (Vote vote : votes) {
            if (!firstVote.containsKey(vote.voter())) {
                firstVote.put(vote.voter(), vote.candidate());
                order.putIfAbsent(vote.candidate(), order.size());
            }
        }
        Map<String, Integer> counts = new HashMap<>();
        for (String candidate : firstVote.values()) {
            counts.merge(candidate, 1, Integer::sum);
        }
        List<String> ranked = new ArrayList<>(counts.keySet());
        ranked.sort(Comparator.<String>comparingInt(c -> -counts.get(c)).thenComparingInt(order::get));
        List<Standing<String>> result = new ArrayList<>();
        for (String candidate : ranked.subList(0, Math.min(k, ranked.size()))) {
            result.add(new Standing<>(candidate, counts.get(candidate)));
        }
        return result;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static Standing<String> s(String candidate, int votes) {
        return new Standing<>(candidate, votes);
    }

    public static void main(String[] args) throws IOException {
        List<String> lines = List.of("1,a", "2,a", "3,b", "4,c", "5,b", "6,a", "7,d", "8,d", "9,d", "10,d");
        List<List<Standing<String>>> snapshots = new ArrayList<>();
        for (Iterator<Update> it = processStream(lines, 3); it.hasNext(); ) {
            snapshots.add(it.next().top());
        }
        boolean ok = snapshots.get(2).equals(List.of(s("a", 2), s("b", 1)))
                && snapshots.get(5).equals(List.of(s("a", 3), s("b", 2), s("c", 1)))
                && snapshots.get(snapshots.size() - 1).equals(List.of(s("d", 4), s("a", 3), s("b", 2)));
        check(1, ok, "the top 3 is correct after every vote, not only at the end | Got: "
                + snapshots.get(snapshots.size() - 1));

        VoteCounter<String, String> counter = new VoteCounter<>();
        counter.cast("v1", "a");
        List<Boolean> results = List.of(counter.cast("v1", "a"), counter.cast("v1", "b"), counter.cast("v2", "b"));
        check(2, results.equals(List.of(false, false, true)) && counter.top().equals(List.of(s("a", 1), s("b", 1))),
                "a repeat vote is ignored, even for a different candidate | Got: " + results + ", " + counter.top());
        check(3, counter.fraudulentVoters().equals(List.of("v1")) && counter.fraudEvents().equals(List.of("v1", "v1")),
                "the voter is reported as fraud (once in the voter list, twice in the event log)");

        List<String> flagged = new ArrayList<>();
        for (Iterator<Update> it = processStream(List.of("1,a", "2,b", "1,c", "3,a", "2,b"), 3); it.hasNext(); ) {
            flagged.add(it.next().fraudulentVoter());
        }
        check(4, flagged.equals(Arrays.asList(null, null, "1", null, "2")),
                "the stream reports fraud on exactly the offending lines | Got: " + flagged);

        counter = new VoteCounter<>();
        String[][] tieVotes = {{"1", "x"}, {"2", "y"}, {"3", "y"}, {"4", "x"}};
        for (String[] vote : tieVotes) {
            counter.cast(vote[0], vote[1]);
        }
        check(5, counter.top().equals(List.of(s("x", 2), s("y", 2))),
                "a tie goes to the candidate who got their first vote earlier | Got: " + counter.top());

        check(6, new VoteCounter<String, String>().top().isEmpty(), "before any vote there are no leaders");

        counter = new VoteCounter<>();
        String[][] allTied = {{"1", "a"}, {"2", "b"}, {"3", "c"}, {"4", "d"}};
        for (String[] vote : allTied) {
            counter.cast(vote[0], vote[1]);
        }
        List<String> leaders = new ArrayList<>();
        for (Standing<String> standing : counter.top()) {
            leaders.add(standing.candidate());
        }
        check(7, leaders.equals(List.of("a", "b", "c")),
                "with all candidates tied, a latecomer does not displace the leaders");

        List<String> errors = new ArrayList<>();
        for (String bad : new String[]{"1", "1,2,3", ",a", "1,"}) {
            try {
                parseVote(bad);
                errors.add(bad);
            } catch (IllegalArgumentException expected) {
                // expected
            }
        }
        check(8, errors.isEmpty(), "malformed lines raise IllegalArgumentException | Accepted: " + errors);

        Random rng = new Random(117);
        List<Vote> votes = new ArrayList<>();
        for (int i = 0; i < 600; i++) {
            votes.add(new Vote(String.valueOf(rng.nextInt(400) + 1), "c" + (rng.nextInt(12) + 1)));
        }
        List<Integer> bad = new ArrayList<>();
        int[] frauds = {0};
        Path folder = Files.createTempDirectory("votes");
        Path path = folder.resolve("votes.txt");
        try {
            StringBuilder text = new StringBuilder();
            for (int i = 0; i < votes.size(); i++) {
                text.append(i > 0 ? "\n" : "").append(votes.get(i).voter()).append(',').append(votes.get(i).candidate());
            }
            text.append("\n\n");
            Files.writeString(path, text.toString());
            int[] index = {0};
            processFile(path, 3, update -> {
                if (update.fraudulentVoter() != null) {
                    frauds[0]++;
                }
                if (!update.top().equals(topFromScratch(votes.subList(0, index[0] + 1), 3))) {
                    bad.add(index[0]);
                }
                index[0]++;
            });
        } finally {
            Files.deleteIfExists(path);
            Files.deleteIfExists(folder);
        }
        Set<String> votersSeen = new HashSet<>();
        for (Vote vote : votes) {
            votersSeen.add(vote.voter());
        }
        ok = bad.isEmpty() && frauds[0] == votes.size() - votersSeen.size() && frauds[0] > 50;
        check(9, ok, "a 600-vote file read as a stream: after every vote the top 3 equals a recount from scratch, and "
                + frauds[0] + " repeat votes are flagged | Bad prefixes: " + bad.subList(0, Math.min(3, bad.size())));

        try {
            new VoteCounter<String, String>(0);
            check(10, false, "k = 0 | Expected: IllegalArgumentException");
        } catch (IllegalArgumentException expected) {
            check(10, true, "k < 1 raises IllegalArgumentException");
        }

        if (failures > 0) {
            System.exit(1);
        }
    }
}
