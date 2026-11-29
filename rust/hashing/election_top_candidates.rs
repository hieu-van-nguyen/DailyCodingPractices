// This problem was asked by Uber.
//
// On election day, a voting machine writes data in the form (voter_id,
// candidate_id) to a text file.
//
// Write a program that reads this file as a stream and returns the top 3
// candidates at any given time.
//
// If you find a voter voting more than once, report this as fraud.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::cmp::Ordering;
use std::collections::HashMap;
use std::collections::HashSet;
use std::fs;
use std::hash::Hash;
use std::io::BufRead;
use std::io::BufReader;
use std::path::Path;

/// One entry of the leaderboard: a candidate and their counted votes.
#[derive(Debug, Clone, PartialEq)]
pub struct Standing<C> {
    pub candidate: C,
    pub votes: u32,
}

/// A parsed vote line.
#[derive(Debug, Clone, PartialEq)]
pub struct Vote {
    pub voter: String,
    pub candidate: String,
}

/// What the stream reports after one vote: the current top candidates and the voter caught cheating, if any.
#[derive(Debug, Clone, PartialEq)]
pub struct Update {
    pub top: Vec<Standing<String>>,
    pub fraudulent_voter: Option<String>,
}

/// Ranking: more votes first; equal votes go to the candidate whose first counted vote came earlier.
fn rank_cmp<C: Eq + Hash>(
    counts: &HashMap<C, u32>,
    order: &HashMap<C, usize>,
    a: &C,
    b: &C,
) -> Ordering {
    let count_a: u32 = counts[a];
    let count_b: u32 = counts[b];
    let order_a: usize = order[a];
    let order_b: usize = order[b];
    count_b.cmp(&count_a).then(order_a.cmp(&order_b))
}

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
pub struct VoteCounter<V, C> {
    k: usize,
    votes: HashMap<V, C>,      // voter -> candidate of the counted vote
    counts: HashMap<C, u32>,   // candidate -> votes
    order: HashMap<C, usize>,  // candidate -> position of first counted vote
    leaders: Vec<C>,           // up to k candidates, best first
    fraud: Vec<V>,             // one entry per extra vote
}

impl<V: Clone + Eq + Hash, C: Clone + Eq + Hash> VoteCounter<V, C> {
    /// A counter that tracks the top 3 candidates.
    pub fn new_default() -> Self {
        VoteCounter {
            k: 3,
            votes: HashMap::new(),
            counts: HashMap::new(),
            order: HashMap::new(),
            leaders: Vec::new(),
            fraud: Vec::new(),
        }
    }

    /// A counter that tracks the top k candidates. Err if k < 1.
    pub fn new(k: usize) -> Result<Self, String> {
        if k < 1 {
            return Err(String::from("k must be at least 1"));
        }
        Ok(VoteCounter {
            k: k,
            votes: HashMap::new(),
            counts: HashMap::new(),
            order: HashMap::new(),
            leaders: Vec::new(),
            fraud: Vec::new(),
        })
    }

    fn resort(&mut self) {
        let counts = &self.counts;
        let order = &self.order;
        self.leaders.sort_by(|a, b| rank_cmp(counts, order, a, b));
    }

    /// Registers one vote. Returns true if it counted, false if it was fraud (and so ignored).
    pub fn cast(&mut self, voter: V, candidate: C) -> bool {
        if self.votes.contains_key(&voter) {
            self.fraud.push(voter);
            return false;
        }
        self.votes.insert(voter, candidate.clone());
        if !self.counts.contains_key(&candidate) {
            self.counts.insert(candidate.clone(), 0);
            let position: usize = self.order.len();
            self.order.insert(candidate.clone(), position);
        }
        *self.counts.get_mut(&candidate).unwrap() += 1;

        if self.leaders.contains(&candidate) {
            self.resort();
        } else if self.leaders.len() < self.k {
            self.leaders.push(candidate);
            self.resort();
        } else {
            let last_index: usize = self.leaders.len() - 1;
            let worst: C = self.leaders[last_index].clone();
            if rank_cmp(&self.counts, &self.order, &candidate, &worst) == Ordering::Less {
                self.leaders[last_index] = candidate;
                self.resort();
            }
        }
        true
    }

    /// The current leaders as a list of (candidate, votes), best first.
    pub fn top(&self) -> Vec<Standing<C>> {
        let mut result: Vec<Standing<C>> = Vec::new();
        for candidate in self.leaders.iter() {
            let votes: u32 = self.counts[candidate];
            result.push(Standing { candidate: candidate.clone(), votes: votes });
        }
        result
    }

    /// One entry per extra vote, in the order they were cast.
    pub fn fraud_events(&self) -> Vec<V> {
        self.fraud.clone()
    }

    /// Each voter caught at least once, in the order they were first caught.
    pub fn fraudulent_voters(&self) -> Vec<V> {
        let mut seen: HashSet<V> = HashSet::new();
        let mut result: Vec<V> = Vec::new();
        for voter in self.fraud.iter() {
            if seen.insert(voter.clone()) {
                result.push(voter.clone());
            }
        }
        result
    }
}

/// Reads "voter_id,candidate_id" (surrounding spaces ignored). Both ids stay as strings.
pub fn parse_vote(line: &str) -> Result<Vote, String> {
    let mut parts: Vec<String> = Vec::new();
    for piece in line.split(',') {
        parts.push(piece.trim().to_string());
    }
    if parts.len() != 2 || parts[0].is_empty() || parts[1].is_empty() {
        return Err(format!("malformed vote line: '{}'", line));
    }
    Ok(Vote { voter: parts[0].clone(), candidate: parts[1].clone() })
}

/// The lazy iterator returned by `process_stream`: it pulls one line at a time from the underlying line
/// iterator, so a file is read lazily and never loaded into memory as a whole.
pub struct StreamProcessor<I: Iterator<Item = String>> {
    lines: I,
    counter: VoteCounter<String, String>,
}

impl<I: Iterator<Item = String>> Iterator for StreamProcessor<I> {
    type Item = Result<Update, String>;

    fn next(&mut self) -> Option<Result<Update, String>> {
        loop {
            let line: String = self.lines.next()?;
            if line.trim().is_empty() {
                continue;
            }
            match parse_vote(&line) {
                Err(message) => return Some(Err(message)),
                Ok(vote) => {
                    let voter: String = vote.voter.clone();
                    let counted: bool = self.counter.cast(vote.voter, vote.candidate);
                    let fraudulent_voter: Option<String> = if counted { None } else { Some(voter) };
                    return Some(Ok(Update { top: self.counter.top(), fraudulent_voter: fraudulent_voter }));
                }
            }
        }
    }
}

/// Consumes the vote stream line by line (blank lines are skipped) and yields, after EVERY vote, an
/// `Update` (top candidates, fraudulent voter or None), where the voter is set only if that very line was
/// a repeat vote. The result is a lazy iterator over any iterator of lines (the counterpart of the Python
/// generator). A malformed line makes the iterator yield an `Err`. Err if k < 1.
pub fn process_stream<I: Iterator<Item = String>>(lines: I, k: usize) -> Result<StreamProcessor<I>, String> {
    let counter: VoteCounter<String, String> = VoteCounter::new(k)?;
    Ok(StreamProcessor { lines: lines, counter: counter })
}

/// The same, reading the text file at `path` as a stream: each line is read, processed and handed to
/// `consumer` before the next one is read.
pub fn process_file<F: FnMut(Update)>(path: &Path, k: usize, mut consumer: F) -> Result<(), String> {
    let file = fs::File::open(path).map_err(|e| e.to_string())?;
    let reader = BufReader::new(file);
    let mut counter: VoteCounter<String, String> = VoteCounter::new(k)?;
    for line_result in reader.lines() {
        let line: String = line_result.map_err(|e| e.to_string())?;
        if line.trim().is_empty() {
            continue;
        }
        let vote: Vote = parse_vote(&line)?;
        let voter: String = vote.voter.clone();
        let counted: bool = counter.cast(vote.voter, vote.candidate);
        let fraudulent_voter: Option<String> = if counted { None } else { Some(voter) };
        consumer(Update { top: counter.top(), fraudulent_voter: fraudulent_voter });
    }
    Ok(())
}

/// Independent oracle: recount a whole prefix of the stream from nothing and sort.
pub fn top_from_scratch(votes: &[Vote], k: usize) -> Vec<Standing<String>> {
    let mut first_vote: HashMap<String, String> = HashMap::new();
    let mut order: HashMap<String, usize> = HashMap::new();
    for vote in votes.iter() {
        if !first_vote.contains_key(&vote.voter) {
            first_vote.insert(vote.voter.clone(), vote.candidate.clone());
            if !order.contains_key(&vote.candidate) {
                let position: usize = order.len();
                order.insert(vote.candidate.clone(), position);
            }
        }
    }
    let mut counts: HashMap<String, u32> = HashMap::new();
    for candidate in first_vote.values() {
        *counts.entry(candidate.clone()).or_insert(0) += 1;
    }
    let mut ranked: Vec<String> = Vec::new();
    for candidate in counts.keys() {
        ranked.push(candidate.clone());
    }
    ranked.sort_by(|a, b| {
        let count_a: u32 = counts[a];
        let count_b: u32 = counts[b];
        let order_a: usize = order[a];
        let order_b: usize = order[b];
        count_b.cmp(&count_a).then(order_a.cmp(&order_b))
    });
    let mut result: Vec<Standing<String>> = Vec::new();
    let limit: usize = std::cmp::min(k, ranked.len());
    for i in 0..limit {
        let candidate: String = ranked[i].clone();
        let votes_for: u32 = counts[&candidate];
        result.push(Standing { candidate: candidate, votes: votes_for });
    }
    result
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!("Test {}: {} | {}", number, if ok { "PASS" } else { "FAIL" }, description);
        if !ok {
            self.failures += 1;
        }
    }
}

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u32) -> u32 {
        ((self.next_u64() >> 33) % (bound as u64)) as u32
    }
}

fn s(candidate: &str, votes: u32) -> Standing<String> {
    Standing { candidate: candidate.to_string(), votes: votes }
}

fn strs(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for item in items.iter() {
        out.push(item.to_string());
    }
    out
}

fn main() {
    let mut t = Tester { failures: 0 };

    let lines: Vec<String> = strs(&["1,a", "2,a", "3,b", "4,c", "5,b", "6,a", "7,d", "8,d", "9,d", "10,d"]);
    let mut snapshots: Vec<Vec<Standing<String>>> = Vec::new();
    for update in process_stream(lines.into_iter(), 3).unwrap() {
        snapshots.push(update.unwrap().top);
    }
    let last_index: usize = snapshots.len() - 1;
    let ok1: bool = snapshots[2] == vec![s("a", 2), s("b", 1)]
        && snapshots[5] == vec![s("a", 3), s("b", 2), s("c", 1)]
        && snapshots[last_index] == vec![s("d", 4), s("a", 3), s("b", 2)];
    t.check(
        1,
        ok1,
        &format!(
            "the top 3 is correct after every vote, not only at the end | Got: {:?}",
            snapshots[last_index]
        ),
    );

    let mut counter: VoteCounter<String, String> = VoteCounter::new_default();
    counter.cast("v1".to_string(), "a".to_string());
    let r1: bool = counter.cast("v1".to_string(), "a".to_string());
    let r2: bool = counter.cast("v1".to_string(), "b".to_string());
    let r3: bool = counter.cast("v2".to_string(), "b".to_string());
    let results: Vec<bool> = vec![r1, r2, r3];
    t.check(
        2,
        results == vec![false, false, true] && counter.top() == vec![s("a", 1), s("b", 1)],
        &format!("a repeat vote is ignored, even for a different candidate | Got: {:?}, {:?}", results, counter.top()),
    );
    t.check(
        3,
        counter.fraudulent_voters() == strs(&["v1"]) && counter.fraud_events() == strs(&["v1", "v1"]),
        "the voter is reported as fraud (once in the voter list, twice in the event log)",
    );

    let mut flagged: Vec<Option<String>> = Vec::new();
    let flag_lines: Vec<String> = strs(&["1,a", "2,b", "1,c", "3,a", "2,b"]);
    for update in process_stream(flag_lines.into_iter(), 3).unwrap() {
        flagged.push(update.unwrap().fraudulent_voter);
    }
    let expected_flagged: Vec<Option<String>> =
        vec![None, None, Some("1".to_string()), None, Some("2".to_string())];
    t.check(
        4,
        flagged == expected_flagged,
        &format!("the stream reports fraud on exactly the offending lines | Got: {:?}", flagged),
    );

    counter = VoteCounter::new_default();
    let tie_votes: Vec<(&str, &str)> = vec![("1", "x"), ("2", "y"), ("3", "y"), ("4", "x")];
    for vote in tie_votes.iter() {
        counter.cast(vote.0.to_string(), vote.1.to_string());
    }
    t.check(
        5,
        counter.top() == vec![s("x", 2), s("y", 2)],
        &format!("a tie goes to the candidate who got their first vote earlier | Got: {:?}", counter.top()),
    );

    let fresh: VoteCounter<String, String> = VoteCounter::new_default();
    t.check(6, fresh.top().is_empty(), "before any vote there are no leaders");

    counter = VoteCounter::new_default();
    let all_tied: Vec<(&str, &str)> = vec![("1", "a"), ("2", "b"), ("3", "c"), ("4", "d")];
    for vote in all_tied.iter() {
        counter.cast(vote.0.to_string(), vote.1.to_string());
    }
    let mut leaders: Vec<String> = Vec::new();
    for standing in counter.top().iter() {
        leaders.push(standing.candidate.clone());
    }
    t.check(
        7,
        leaders == strs(&["a", "b", "c"]),
        "with all candidates tied, a latecomer does not displace the leaders",
    );

    let mut errors: Vec<String> = Vec::new();
    for bad_line in ["1", "1,2,3", ",a", "1,"].iter() {
        if parse_vote(bad_line).is_ok() {
            errors.push(bad_line.to_string());
        }
    }
    t.check(
        8,
        errors.is_empty(),
        &format!("malformed lines raise IllegalArgumentException (return Err) | Accepted: {:?}", errors),
    );

    let mut rng = Rng(117);
    let mut votes: Vec<Vote> = Vec::new();
    for _i in 0..600 {
        let voter: u32 = rng.next_int(400) + 1;
        let candidate: u32 = rng.next_int(12) + 1;
        votes.push(Vote { voter: voter.to_string(), candidate: format!("c{}", candidate) });
    }
    let mut bad: Vec<usize> = Vec::new();
    let mut frauds: usize = 0;
    let folder = std::env::temp_dir().join(format!("votes_election_top_{}", std::process::id()));
    let path = folder.join("votes.txt");
    let mut file_error: Option<String> = None;
    match fs::create_dir_all(&folder) {
        Ok(_) => {}
        Err(e) => file_error = Some(e.to_string()),
    }
    if file_error.is_none() {
        let mut text = String::new();
        for i in 0..votes.len() {
            if i > 0 {
                text.push('\n');
            }
            text.push_str(&votes[i].voter);
            text.push(',');
            text.push_str(&votes[i].candidate);
        }
        text.push_str("\n\n");
        match fs::write(&path, text) {
            Ok(_) => {}
            Err(e) => file_error = Some(e.to_string()),
        }
    }
    if file_error.is_none() {
        let mut index: usize = 0;
        let outcome: Result<(), String> = process_file(&path, 3, |update: Update| {
            if update.fraudulent_voter.is_some() {
                frauds += 1;
            }
            if update.top != top_from_scratch(&votes[0..index + 1], 3) {
                bad.push(index);
            }
            index += 1;
        });
        if let Err(e) = outcome {
            file_error = Some(e);
        }
    }
    let _ = fs::remove_file(&path);
    let _ = fs::remove_dir(&folder);
    let mut voters_seen: HashSet<String> = HashSet::new();
    for vote in votes.iter() {
        voters_seen.insert(vote.voter.clone());
    }
    let ok9: bool = file_error.is_none()
        && bad.is_empty()
        && frauds == votes.len() - voters_seen.len()
        && frauds > 50;
    let shown_bad: Vec<usize> = bad.iter().take(3).cloned().collect();
    t.check(
        9,
        ok9,
        &format!(
            "a 600-vote file read as a stream: after every vote the top 3 equals a recount from scratch, and {} repeat votes are flagged | Bad prefixes: {:?} | File error: {:?}",
            frauds, shown_bad, file_error
        ),
    );

    let zero: Result<VoteCounter<String, String>, String> = VoteCounter::new(0);
    t.check(10, zero.is_err(), "k < 1 raises IllegalArgumentException (returns Err)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
