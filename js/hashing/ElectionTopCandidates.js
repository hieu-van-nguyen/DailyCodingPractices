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

"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { isDeepStrictEqual } = require("node:util");

/** One entry of the leaderboard: a candidate and their counted votes. */
function standing(candidate, votes) {
  return { candidate, votes };
}

/** A parsed vote line. */
function vote(voter, candidate) {
  return { voter, candidate };
}

/** What the stream reports after one vote: the current top candidates and the voter caught cheating, if any. */
function update(top, fraudulentVoter) {
  return { top, fraudulentVoter };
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
class VoteCounter {
  constructor(k = 3) {
    if (k < 1) {
      throw new RangeError("k must be at least 1");
    }
    this.k = k;
    this.votes = new Map(); // voter -> candidate of the counted vote
    this.counts = new Map(); // candidate -> votes
    this.order = new Map(); // candidate -> position of first counted vote
    this.leaders = []; // up to k candidates, best first
    this.fraud = []; // one entry per extra vote
    this.ranking = (a, b) => {
      const byVotes = this.counts.get(b) - this.counts.get(a);
      return byVotes !== 0 ? byVotes : this.order.get(a) - this.order.get(b);
    };
  }

  /** Registers one vote. Returns true if it counted, false if it was fraud (and so ignored). */
  cast(voter, candidate) {
    if (this.votes.has(voter)) {
      this.fraud.push(voter);
      return false;
    }
    this.votes.set(voter, candidate);
    if (!this.counts.has(candidate)) {
      this.counts.set(candidate, 0);
      this.order.set(candidate, this.order.size);
    }
    this.counts.set(candidate, this.counts.get(candidate) + 1);

    const leaders = this.leaders;
    if (leaders.includes(candidate)) {
      leaders.sort(this.ranking);
    } else if (leaders.length < this.k) {
      leaders.push(candidate);
      leaders.sort(this.ranking);
    } else if (this.ranking(candidate, leaders[leaders.length - 1]) < 0) {
      leaders[leaders.length - 1] = candidate;
      leaders.sort(this.ranking);
    }
    return true;
  }

  /** The current leaders as a list of (candidate, votes), best first. */
  top() {
    return this.leaders.map((candidate) => standing(candidate, this.counts.get(candidate)));
  }

  /** One entry per extra vote, in the order they were cast. */
  fraudEvents() {
    return [...this.fraud];
  }

  /** Each voter caught at least once, in the order they were first caught. */
  fraudulentVoters() {
    return [...new Set(this.fraud)];
  }
}

/** Reads "voter_id,candidate_id" (surrounding spaces ignored). Both ids stay as strings. */
function parseVote(line) {
  const parts = line.split(",").map((part) => part.trim());
  if (parts.length !== 2 || parts[0] === "" || parts[1] === "") {
    throw new RangeError(`malformed vote line: '${line}'`);
  }
  return vote(parts[0], parts[1]);
}

/** Wraps any iterable (or an object that already has hasNext()/next()) in a lazy hasNext()/next() iterator. */
function toHasNextIterator(lines) {
  if (typeof lines.hasNext === "function") {
    return lines;
  }
  const it = lines[Symbol.iterator]();
  let peeked = null;
  return {
    hasNext() {
      if (peeked === null) {
        peeked = it.next();
      }
      return !peeked.done;
    },
    next() {
      if (!this.hasNext()) {
        throw new Error("no more elements");
      }
      const value = peeked.value;
      peeked = null;
      return value;
    },
  };
}

/**
 * Consumes the vote stream line by line (blank lines are skipped) and yields, after EVERY vote, an
 * update (top candidates, fraudulent voter or null), where the voter is set only if that very line was
 * a repeat vote. The result is a lazy iterator over any iterable/iterator of lines (the counterpart of the Python
 * generator), so a file is read lazily and never loaded into memory as a whole. A malformed line makes
 * next() throw RangeError. The result has hasNext()/next() and is also a JS iterable.
 */
function processStream(lines, k = 3) {
  const source = toHasNextIterator(lines);
  const counter = new VoteCounter(k);
  let pending = null;

  function advance() {
    while (pending === null && source.hasNext()) {
      const line = source.next();
      if (line.trim() === "") {
        continue;
      }
      const v = parseVote(line);
      const counted = counter.cast(v.voter, v.candidate);
      pending = update(counter.top(), counted ? null : v.voter);
    }
  }

  return {
    hasNext() {
      advance();
      return pending !== null;
    },
    next() {
      advance();
      if (pending === null) {
        throw new Error("no more updates");
      }
      const result = pending;
      pending = null;
      return result;
    },
    *[Symbol.iterator]() {
      while (this.hasNext()) {
        yield this.next();
      }
    },
  };
}

/** Lazily yields the lines of a UTF-8 text file, reading it in small chunks (never the whole file at once). */
function* readLines(filePath) {
  const fd = fs.openSync(filePath, "r");
  try {
    const decoder = new TextDecoder("utf-8");
    const buffer = Buffer.alloc(8192);
    let rest = "";
    for (;;) {
      const n = fs.readSync(fd, buffer, 0, buffer.length, null);
      if (n === 0) {
        break;
      }
      rest += decoder.decode(buffer.subarray(0, n), { stream: true });
      const pieces = rest.split(/\r\n|\n|\r/);
      rest = pieces.pop();
      yield* pieces;
    }
    rest += decoder.decode();
    if (rest !== "") {
      yield rest;
    }
  } finally {
    fs.closeSync(fd);
  }
}

/**
 * The same, reading the text file at filePath as a stream: each line is read, processed and handed to
 * consumer before the next one is read.
 */
function processFile(filePath, k, consumer) {
  const counter = new VoteCounter(k);
  for (const line of readLines(filePath)) {
    if (line.trim() === "") {
      continue;
    }
    const v = parseVote(line);
    const counted = counter.cast(v.voter, v.candidate);
    consumer(update(counter.top(), counted ? null : v.voter));
  }
}

/** Independent oracle: recount a whole prefix of the stream from nothing and sort. */
function topFromScratch(votes, k) {
  const firstVote = new Map();
  const order = new Map();
  for (const v of votes) {
    if (!firstVote.has(v.voter)) {
      firstVote.set(v.voter, v.candidate);
      if (!order.has(v.candidate)) {
        order.set(v.candidate, order.size);
      }
    }
  }
  const counts = new Map();
  for (const candidate of firstVote.values()) {
    counts.set(candidate, (counts.get(candidate) || 0) + 1);
  }
  const ranked = [...counts.keys()];
  ranked.sort((a, b) => counts.get(b) - counts.get(a) || order.get(a) - order.get(b));
  return ranked.slice(0, Math.min(k, ranked.length)).map((candidate) => standing(candidate, counts.get(candidate)));
}

// --- Test Suite ---

/** Small seeded PRNG (mulberry32); Java's Random streams cannot be reproduced. */
class Random {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

function s(candidate, votes) {
  return standing(candidate, votes);
}

function show(standings) {
  return `[${standings.map((x) => `${x.candidate}=${x.votes}`).join(", ")}]`;
}

function runTests() {
  const lines = ["1,a", "2,a", "3,b", "4,c", "5,b", "6,a", "7,d", "8,d", "9,d", "10,d"];
  const snapshots = [];
  for (const it = processStream(lines, 3); it.hasNext(); ) {
    snapshots.push(it.next().top);
  }
  let ok =
    isDeepStrictEqual(snapshots[2], [s("a", 2), s("b", 1)]) &&
    isDeepStrictEqual(snapshots[5], [s("a", 3), s("b", 2), s("c", 1)]) &&
    isDeepStrictEqual(snapshots[snapshots.length - 1], [s("d", 4), s("a", 3), s("b", 2)]);
  check(1, ok, `the top 3 is correct after every vote, not only at the end | Got: ${show(snapshots[snapshots.length - 1])}`);

  let counter = new VoteCounter();
  counter.cast("v1", "a");
  const results = [counter.cast("v1", "a"), counter.cast("v1", "b"), counter.cast("v2", "b")];
  check(
    2,
    isDeepStrictEqual(results, [false, false, true]) && isDeepStrictEqual(counter.top(), [s("a", 1), s("b", 1)]),
    `a repeat vote is ignored, even for a different candidate | Got: [${results.join(", ")}], ${show(counter.top())}`,
  );
  check(
    3,
    isDeepStrictEqual(counter.fraudulentVoters(), ["v1"]) && isDeepStrictEqual(counter.fraudEvents(), ["v1", "v1"]),
    "the voter is reported as fraud (once in the voter list, twice in the event log)",
  );

  const flagged = [];
  for (const it = processStream(["1,a", "2,b", "1,c", "3,a", "2,b"], 3); it.hasNext(); ) {
    flagged.push(it.next().fraudulentVoter);
  }
  check(
    4,
    isDeepStrictEqual(flagged, [null, null, "1", null, "2"]),
    `the stream reports fraud on exactly the offending lines | Got: [${flagged.map(String).join(", ")}]`,
  );

  counter = new VoteCounter();
  for (const [voter, candidate] of [["1", "x"], ["2", "y"], ["3", "y"], ["4", "x"]]) {
    counter.cast(voter, candidate);
  }
  check(
    5,
    isDeepStrictEqual(counter.top(), [s("x", 2), s("y", 2)]),
    `a tie goes to the candidate who got their first vote earlier | Got: ${show(counter.top())}`,
  );

  check(6, new VoteCounter().top().length === 0, "before any vote there are no leaders");

  counter = new VoteCounter();
  for (const [voter, candidate] of [["1", "a"], ["2", "b"], ["3", "c"], ["4", "d"]]) {
    counter.cast(voter, candidate);
  }
  const leaders = counter.top().map((x) => x.candidate);
  check(
    7,
    isDeepStrictEqual(leaders, ["a", "b", "c"]),
    "with all candidates tied, a latecomer does not displace the leaders",
  );

  const errors = [];
  for (const bad of ["1", "1,2,3", ",a", "1,"]) {
    try {
      parseVote(bad);
      errors.push(bad);
    } catch (expected) {
      if (!(expected instanceof RangeError)) {
        errors.push(bad);
      }
    }
  }
  check(8, errors.length === 0, `malformed lines raise RangeError | Accepted: [${errors.join(", ")}]`);

  const rng = new Random(117);
  const votes = [];
  for (let i = 0; i < 600; i++) {
    votes.push(vote(String(rng.nextInt(400) + 1), `c${rng.nextInt(12) + 1}`));
  }
  const bad = [];
  let frauds = 0;
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "votes"));
  const filePath = path.join(folder, "votes.txt");
  try {
    let text = "";
    for (let i = 0; i < votes.length; i++) {
      text += `${i > 0 ? "\n" : ""}${votes[i].voter},${votes[i].candidate}`;
    }
    text += "\n\n";
    fs.writeFileSync(filePath, text);
    let index = 0;
    processFile(filePath, 3, (u) => {
      if (u.fraudulentVoter !== null) {
        frauds++;
      }
      if (!isDeepStrictEqual(u.top, topFromScratch(votes.slice(0, index + 1), 3))) {
        bad.push(index);
      }
      index++;
    });
  } finally {
    fs.rmSync(folder, { recursive: true, force: true });
  }
  const votersSeen = new Set(votes.map((v) => v.voter));
  ok = bad.length === 0 && frauds === votes.length - votersSeen.size && frauds > 50;
  check(
    9,
    ok,
    `a 600-vote file read as a stream: after every vote the top 3 equals a recount from scratch, and ${frauds} repeat votes are flagged | Bad prefixes: [${bad.slice(0, 3).join(", ")}]`,
  );

  check(10, throwsError(() => new VoteCounter(0), RangeError), "k < 1 raises RangeError");

  if (failures > 0) process.exitCode = 1;
}

runTests();
