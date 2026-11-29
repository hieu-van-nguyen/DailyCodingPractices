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

import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

/** One entry of the leaderboard: a candidate and their counted votes. */
interface Standing<C> {
  candidate: C;
  votes: number;
}

/** A parsed vote line. */
interface Vote {
  voter: string;
  candidate: string;
}

/** What the stream reports after one vote: the current top candidates and the voter caught cheating, if any. */
interface Update {
  top: Standing<string>[];
  fraudulentVoter: string | null;
}

/**
 * Tallies votes one at a time and always knows the current leaders.
 *
 * A map records which voters have already voted, and another holds each candidate's votes. A voter's FIRST
 * vote is the one that counts; any later vote from the same voter (for the same candidate or a different one)
 * is ignored and the voter is reported as fraud.
 *
 * The top-k list is kept up to date incrementally instead of re-sorting every candidate after each vote.
 * Counts only ever go UP, and only the candidate who just received a vote changed, so the new leaders are the
 * old leaders plus, possibly, that one candidate. Updating therefore touches at most k + 1 candidates:
 * O(k log k) per vote, independent of how many candidates there are.
 *
 * Ranking: more votes first; equal votes go to the candidate who received their first counted vote
 * earlier in the stream (this needs nothing of the candidate ids except that they can be map keys).
 *
 * Time Complexity: O(k log k) per vote (k = 3 by default), O(1) for a repeat voter
 * Space Complexity: O(voters + candidates)
 */
class VoteCounter<V, C> {
  private readonly k: number;
  private readonly votes = new Map<V, C>(); // voter -> candidate of the counted vote
  private readonly counts = new Map<C, number>(); // candidate -> votes
  private readonly order = new Map<C, number>(); // candidate -> position of first counted vote
  private readonly leaders: C[] = []; // up to k candidates, best first
  private readonly fraud: V[] = []; // one entry per extra vote

  private readonly ranking = (a: C, b: C): number => {
    const byVotes = -(this.counts.get(a) as number) - -(this.counts.get(b) as number);
    if (byVotes !== 0) {
      return byVotes;
    }
    return (this.order.get(a) as number) - (this.order.get(b) as number);
  };

  constructor(k: number = 3) {
    if (k < 1) {
      throw new Error("k must be at least 1");
    }
    this.k = k;
  }

  /** Registers one vote. Returns true if it counted, false if it was fraud (and so ignored). */
  cast(voter: V, candidate: C): boolean {
    if (this.votes.has(voter)) {
      this.fraud.push(voter);
      return false;
    }
    this.votes.set(voter, candidate);
    if (!this.counts.has(candidate)) {
      this.counts.set(candidate, 0);
      this.order.set(candidate, this.order.size);
    }
    this.counts.set(candidate, (this.counts.get(candidate) as number) + 1);

    if (this.leaders.includes(candidate)) {
      this.leaders.sort(this.ranking);
    } else if (this.leaders.length < this.k) {
      this.leaders.push(candidate);
      this.leaders.sort(this.ranking);
    } else if (this.ranking(candidate, this.leaders[this.leaders.length - 1]) < 0) {
      this.leaders[this.leaders.length - 1] = candidate;
      this.leaders.sort(this.ranking);
    }
    return true;
  }

  /** The current leaders as a list of (candidate, votes), best first. */
  top(): Standing<C>[] {
    return this.leaders.map((candidate) => ({ candidate, votes: this.counts.get(candidate) as number }));
  }

  /** One entry per extra vote, in the order they were cast. */
  fraudEvents(): V[] {
    return [...this.fraud];
  }

  /** Each voter caught at least once, in the order they were first caught. */
  fraudulentVoters(): V[] {
    return [...new Set(this.fraud)];
  }
}

/** Reads "voter_id,candidate_id" (surrounding spaces ignored). Both ids stay as strings. */
function parseVote(line: string): Vote {
  const parts = line.split(",").map((part) => part.trim());
  if (parts.length !== 2 || parts[0] === "" || parts[1] === "") {
    throw new Error(`malformed vote line: '${line}'`);
  }
  return { voter: parts[0], candidate: parts[1] };
}

/** Lazy iterator over the updates of a vote stream, with the Java-style hasNext()/next() shape. */
class UpdateIterator implements Iterable<Update> {
  private readonly lines: Iterator<string>;
  private readonly counter: VoteCounter<string, string>;
  private pending: Update | null = null;
  private exhausted = false;

  constructor(lines: Iterator<string>, k: number) {
    this.lines = lines;
    this.counter = new VoteCounter<string, string>(k);
  }

  private advance(): void {
    while (this.pending === null && !this.exhausted) {
      const step = this.lines.next();
      if (step.done) {
        this.exhausted = true;
        break;
      }
      const line = step.value;
      if (line.trim() === "") {
        continue;
      }
      const vote = parseVote(line);
      const counted = this.counter.cast(vote.voter, vote.candidate);
      this.pending = { top: this.counter.top(), fraudulentVoter: counted ? null : vote.voter };
    }
  }

  hasNext(): boolean {
    this.advance();
    return this.pending !== null;
  }

  next(): Update {
    this.advance();
    if (this.pending === null) {
      throw new Error("no such element");
    }
    const result = this.pending;
    this.pending = null;
    return result;
  }

  [Symbol.iterator](): Iterator<Update> {
    return {
      next: (): IteratorResult<Update> => (this.hasNext() ? { done: false, value: this.next() } : { done: true, value: undefined }),
    };
  }
}

/**
 * Consumes the vote stream line by line (blank lines are skipped) and yields, after EVERY vote, an
 * Update (top candidates, fraudulent voter or null), where the voter is set only if that very line was
 * a repeat vote. The result is a lazy iterator over any iterator (or iterable) of lines, so a file is read
 * lazily and never loaded into memory as a whole. A malformed line makes next() throw an Error.
 */
function processStream(lines: Iterator<string> | Iterable<string>, k: number): UpdateIterator {
  const source: Iterator<string> = Symbol.iterator in lines ? (lines as Iterable<string>)[Symbol.iterator]() : (lines as Iterator<string>);
  return new UpdateIterator(source, k);
}

/** Reads a UTF-8 text file lazily, one line at a time (handles \n, \r\n and \r). */
function* readLines(file: string): Generator<string> {
  const fd = fs.openSync(file, "r");
  try {
    const decoder = new TextDecoder("utf-8");
    const chunk = new Uint8Array(1 << 12);
    let carry = "";
    for (;;) {
      const n = fs.readSync(fd, chunk, 0, chunk.length, null);
      if (n === 0) {
        break;
      }
      carry += decoder.decode(chunk.subarray(0, n), { stream: true });
      const pieces = carry.split(/\r\n|\n|\r/);
      carry = pieces.pop() as string;
      for (const piece of pieces) {
        yield piece;
      }
    }
    carry += decoder.decode();
    if (carry !== "") {
      yield carry;
    }
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * The same, reading the text file at `file` as a stream: each line is read, processed and handed to
 * `consumer` before the next one is read.
 */
function processFile(file: string, k: number, consumer: (update: Update) => void): void {
  const counter = new VoteCounter<string, string>(k);
  for (const line of readLines(file)) {
    if (line.trim() === "") {
      continue;
    }
    const vote = parseVote(line);
    const counted = counter.cast(vote.voter, vote.candidate);
    consumer({ top: counter.top(), fraudulentVoter: counted ? null : vote.voter });
  }
}

/** Independent oracle: recount a whole prefix of the stream from nothing and sort. */
function topFromScratch(votes: Vote[], k: number): Standing<string>[] {
  const firstVote = new Map<string, string>();
  const order = new Map<string, number>();
  for (const vote of votes) {
    if (!firstVote.has(vote.voter)) {
      firstVote.set(vote.voter, vote.candidate);
      if (!order.has(vote.candidate)) {
        order.set(vote.candidate, order.size);
      }
    }
  }
  const counts = new Map<string, number>();
  for (const candidate of firstVote.values()) {
    counts.set(candidate, (counts.get(candidate) ?? 0) + 1);
  }
  const ranked = [...counts.keys()];
  ranked.sort(
    (a, b) => (counts.get(b) as number) - (counts.get(a) as number) || (order.get(a) as number) - (order.get(b) as number),
  );
  return ranked.slice(0, Math.min(k, ranked.length)).map((candidate) => ({ candidate, votes: counts.get(candidate) as number }));
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

function s(candidate: string, votes: number): Standing<string> {
  return { candidate, votes };
}

function standingsEqual(a: Standing<string>[], b: Standing<string>[]): boolean {
  return a.length === b.length && a.every((x, i) => x.candidate === b[i].candidate && x.votes === b[i].votes);
}

function listEqual<T>(a: T[], b: T[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Java-style text of a standings list, e.g. [Standing[candidate=a, votes=2]]. */
function fmtStandings(list: Standing<string>[]): string {
  return `[${list.map((x) => `Standing[candidate=${x.candidate}, votes=${x.votes}]`).join(", ")}]`;
}

function fmtList(list: unknown[]): string {
  return `[${list.map((x) => String(x)).join(", ")}]`;
}

/** Seeded PRNG returning values in [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, n: number): number {
  return Math.floor(rng() * n);
}

function main(): void {
  const lines = ["1,a", "2,a", "3,b", "4,c", "5,b", "6,a", "7,d", "8,d", "9,d", "10,d"];
  const snapshots: Standing<string>[][] = [];
  for (const it = processStream(lines, 3); it.hasNext(); ) {
    snapshots.push(it.next().top);
  }
  let ok =
    standingsEqual(snapshots[2], [s("a", 2), s("b", 1)]) &&
    standingsEqual(snapshots[5], [s("a", 3), s("b", 2), s("c", 1)]) &&
    standingsEqual(snapshots[snapshots.length - 1], [s("d", 4), s("a", 3), s("b", 2)]);
  check(1, ok, `the top 3 is correct after every vote, not only at the end | Got: ${fmtStandings(snapshots[snapshots.length - 1])}`);

  let counter = new VoteCounter<string, string>();
  counter.cast("v1", "a");
  const results = [counter.cast("v1", "a"), counter.cast("v1", "b"), counter.cast("v2", "b")];
  check(
    2,
    listEqual(results, [false, false, true]) && standingsEqual(counter.top(), [s("a", 1), s("b", 1)]),
    `a repeat vote is ignored, even for a different candidate | Got: ${fmtList(results)}, ${fmtStandings(counter.top())}`,
  );
  check(
    3,
    listEqual(counter.fraudulentVoters(), ["v1"]) && listEqual(counter.fraudEvents(), ["v1", "v1"]),
    "the voter is reported as fraud (once in the voter list, twice in the event log)",
  );

  const flagged: (string | null)[] = [];
  for (const it = processStream(["1,a", "2,b", "1,c", "3,a", "2,b"], 3); it.hasNext(); ) {
    flagged.push(it.next().fraudulentVoter);
  }
  check(4, listEqual(flagged, [null, null, "1", null, "2"]), `the stream reports fraud on exactly the offending lines | Got: ${fmtList(flagged)}`);

  counter = new VoteCounter<string, string>();
  const tieVotes = [
    ["1", "x"],
    ["2", "y"],
    ["3", "y"],
    ["4", "x"],
  ];
  for (const vote of tieVotes) {
    counter.cast(vote[0], vote[1]);
  }
  check(5, standingsEqual(counter.top(), [s("x", 2), s("y", 2)]), `a tie goes to the candidate who got their first vote earlier | Got: ${fmtStandings(counter.top())}`);

  check(6, new VoteCounter<string, string>().top().length === 0, "before any vote there are no leaders");

  counter = new VoteCounter<string, string>();
  const allTied = [
    ["1", "a"],
    ["2", "b"],
    ["3", "c"],
    ["4", "d"],
  ];
  for (const vote of allTied) {
    counter.cast(vote[0], vote[1]);
  }
  const leaders: string[] = counter.top().map((standing) => standing.candidate);
  check(7, listEqual(leaders, ["a", "b", "c"]), "with all candidates tied, a latecomer does not displace the leaders");

  const errors: string[] = [];
  for (const bad of ["1", "1,2,3", ",a", "1,"]) {
    try {
      parseVote(bad);
      errors.push(bad);
    } catch (expected: unknown) {
      // expected
    }
  }
  check(8, errors.length === 0, `malformed lines raise an error | Accepted: ${fmtList(errors)}`);

  const rng = mulberry32(117);
  const votes: Vote[] = [];
  for (let i = 0; i < 600; i++) {
    votes.push({ voter: String(nextInt(rng, 400) + 1), candidate: `c${nextInt(rng, 12) + 1}` });
  }
  const badPrefixes: number[] = [];
  let frauds = 0;
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "votes"));
  const file = path.join(folder, "votes.txt");
  try {
    const text = votes.map((vote) => `${vote.voter},${vote.candidate}`).join("\n") + "\n\n";
    fs.writeFileSync(file, text);
    let index = 0;
    processFile(file, 3, (update) => {
      if (update.fraudulentVoter !== null) {
        frauds++;
      }
      if (!standingsEqual(update.top, topFromScratch(votes.slice(0, index + 1), 3))) {
        badPrefixes.push(index);
      }
      index++;
    });
  } finally {
    fs.rmSync(file, { force: true });
    fs.rmSync(folder, { force: true, recursive: true });
  }
  const votersSeen = new Set(votes.map((vote) => vote.voter));
  ok = badPrefixes.length === 0 && frauds === votes.length - votersSeen.size && frauds > 50;
  check(
    9,
    ok,
    `a 600-vote file read as a stream: after every vote the top 3 equals a recount from scratch, and ${frauds} repeat votes are flagged | Bad prefixes: ${fmtList(badPrefixes.slice(0, 3))}`,
  );

  try {
    new VoteCounter<string, string>(0);
    check(10, false, "k = 0 | Expected: error");
  } catch (expected: unknown) {
    check(10, true, "k < 1 raises an error");
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
