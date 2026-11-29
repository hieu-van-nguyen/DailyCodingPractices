"""
This problem was asked by Uber.

On election day, a voting machine writes data in the form (voter_id,
candidate_id) to a text file.

Write a program that reads this file as a stream and returns the top 3
candidates at any given time.

If you find a voter voting more than once, report this as fraud.
"""


class VoteCounter:
    """
    Tallies votes one at a time and always knows the current leaders.

    A dictionary records which voters have already voted, and a Counter
    holds each candidate's votes. A voter's FIRST vote is the one that
    counts; any later vote from the same voter (for the same candidate or
    a different one) is ignored and the voter is reported as fraud.

    The top-k list is kept up to date incrementally instead of re-sorting
    every candidate after each vote. Counts only ever go UP, and only the
    candidate who just received a vote changed, so the new leaders are the
    old leaders plus, possibly, that one candidate. Updating therefore
    touches at most k + 1 candidates: O(k log k) per vote, independent of
    how many candidates there are.

    Ranking: more votes first; equal votes go to the candidate who received
    their first counted vote earlier in the stream (this needs nothing of
    the candidate ids except that they can be dictionary keys).

    Time Complexity: O(k log k) per vote (k = 3 here), O(1) for a repeat voter
    Space Complexity: O(voters + candidates)
    """

    def __init__(self, k=3):
        if k < 1:
            raise ValueError("k must be at least 1")
        self.k = k
        self._votes = {}                    # voter -> candidate of the counted vote
        self._counts = {}                   # candidate -> votes
        self._order = {}                    # candidate -> position of their first counted vote
        self._leaders = []                  # up to k candidates, best first
        self.fraud = []                     # voters caught voting again, one entry per extra vote

    def _key(self, candidate):
        return (-self._counts[candidate], self._order[candidate])

    def cast(self, voter, candidate):
        """Registers one vote. Returns True if it counted, False if it was fraud (and so ignored)."""
        if voter in self._votes:
            self.fraud.append(voter)
            return False
        self._votes[voter] = candidate
        if candidate not in self._counts:
            self._counts[candidate] = 0
            self._order[candidate] = len(self._order)
        self._counts[candidate] += 1

        if candidate in self._leaders:
            self._leaders.sort(key=self._key)
        elif len(self._leaders) < self.k:
            self._leaders.append(candidate)
            self._leaders.sort(key=self._key)
        elif self._key(candidate) < self._key(self._leaders[-1]):
            self._leaders[-1] = candidate
            self._leaders.sort(key=self._key)
        return True

    def top(self):
        """The current leaders as [(candidate, votes), ...], best first."""
        return [(candidate, self._counts[candidate]) for candidate in self._leaders]

    @property
    def fraudulent_voters(self):
        """Each voter caught at least once, in the order they were first caught."""
        return list(dict.fromkeys(self.fraud))


def parse_vote(line):
    """Reads 'voter_id,candidate_id' (surrounding spaces ignored). Both ids stay as strings."""
    parts = [part.strip() for part in line.split(",")]
    if len(parts) != 2 or not all(parts):
        raise ValueError(f"malformed vote line: {line!r}")
    return parts[0], parts[1]


def process_stream(lines, k=3):
    """
    Consumes the vote stream line by line (blank lines are skipped) and
    yields, after EVERY vote, a tuple (top candidates, fraudulent voter or
    None), where the voter is set only if that very line was a repeat vote.
    Because it is a generator over any iterable of lines, a file object
    is read lazily and never loaded into memory as a whole.
    """
    counter = VoteCounter(k)
    for line in lines:
        if not line.strip():
            continue
        voter, candidate = parse_vote(line)
        counted = counter.cast(voter, candidate)
        yield counter.top(), (None if counted else voter)


def process_file(path, k=3):
    """The same, reading the text file at `path` as a stream."""
    with open(path) as handle:
        yield from process_stream(handle, k)


def top_from_scratch(votes, k=3):
    """Independent oracle: recount a whole prefix of the stream from nothing and sort."""
    first_vote, order = {}, {}
    for voter, candidate in votes:
        if voter not in first_vote:
            first_vote[voter] = candidate
            order.setdefault(candidate, len(order))
    counts = {}
    for candidate in first_vote.values():
        counts[candidate] = counts.get(candidate, 0) + 1
    ranked = sorted(counts, key=lambda c: (-counts[c], order[c]))
    return [(c, counts[c]) for c in ranked[:k]]


# --- Test Suite ---

def run_tests():
    lines = ["1,a", "2,a", "3,b", "4,c", "5,b", "6,a", "7,d", "8,d", "9,d", "10,d"]
    snapshots = [top for top, _ in process_stream(lines)]
    ok = (snapshots[2] == [("a", 2), ("b", 1)] and snapshots[5] == [("a", 3), ("b", 2), ("c", 1)]
          and snapshots[-1] == [("d", 4), ("a", 3), ("b", 2)])
    print(f"Test 1: {'PASS' if ok else 'FAIL'} | the top 3 is correct after every vote, not only at the end | Got: {snapshots[-1]}")

    counter = VoteCounter()
    counter.cast("v1", "a")
    results = [counter.cast("v1", "a"), counter.cast("v1", "b"), counter.cast("v2", "b")]
    print(f"Test 2: {'PASS' if results == [False, False, True] and counter.top() == [('a', 1), ('b', 1)] else 'FAIL'} | a repeat vote is ignored, even for a different candidate | Got: {results}, {counter.top()}")
    print(f"Test 3: {'PASS' if counter.fraudulent_voters == ['v1'] and counter.fraud == ['v1', 'v1'] else 'FAIL'} | the voter is reported as fraud (once in the voter list, twice in the event log)")

    flagged = [fraud for _, fraud in process_stream(["1,a", "2,b", "1,c", "3,a", "2,b"])]
    print(f"Test 4: {'PASS' if flagged == [None, None, '1', None, '2'] else 'FAIL'} | the stream reports fraud on exactly the offending lines | Got: {flagged}")

    counter = VoteCounter()
    for voter, candidate in (("1", "x"), ("2", "y"), ("3", "y"), ("4", "x")):
        counter.cast(voter, candidate)
    print(f"Test 5: {'PASS' if counter.top() == [('x', 2), ('y', 2)] else 'FAIL'} | a tie goes to the candidate who got their first vote earlier | Got: {counter.top()}")

    print(f"Test 6: {'PASS' if VoteCounter().top() == [] else 'FAIL'} | before any vote there are no leaders")

    counter = VoteCounter()
    for voter, candidate in (("1", "a"), ("2", "b"), ("3", "c"), ("4", "d")):
        counter.cast(voter, candidate)
    print(f"Test 7: {'PASS' if [c for c, _ in counter.top()] == ['a', 'b', 'c'] else 'FAIL'} | with all candidates tied, a latecomer does not displace the leaders")

    errors = []
    for bad in ("1", "1,2,3", ",a", "1,"):
        try:
            parse_vote(bad)
            errors.append(bad)
        except ValueError:
            pass
    print(f"Test 8: {'PASS' if not errors else 'FAIL'} | malformed lines raise ValueError | Accepted: {errors}")

    import os
    import random
    import tempfile
    rng = random.Random(117)
    votes = [(str(rng.randint(1, 400)), f"c{rng.randint(1, 12)}") for _ in range(600)]
    bad, frauds = [], 0
    with tempfile.TemporaryDirectory() as folder:
        path = os.path.join(folder, "votes.txt")
        with open(path, "w") as handle:
            handle.write("\n".join(f"{voter},{candidate}" for voter, candidate in votes) + "\n\n")
        for index, (top, fraud) in enumerate(process_file(path)):
            frauds += fraud is not None
            if top != top_from_scratch(votes[:index + 1]):
                bad.append(index)
    voters_seen = len({voter for voter, _ in votes})
    ok = not bad and frauds == len(votes) - voters_seen and frauds > 50
    print(f"Test 9: {'PASS' if ok else 'FAIL'} | a 600-vote file read as a stream: after every vote the top 3 equals a recount from scratch, and {frauds} repeat votes are flagged | Bad prefixes: {bad[:3]}")

    try:
        VoteCounter(0)
        print("Test 10: FAIL | k = 0 | Expected: ValueError")
    except ValueError:
        print("Test 10: PASS | k < 1 raises ValueError")


if __name__ == "__main__":
    run_tests()
