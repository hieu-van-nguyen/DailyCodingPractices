// This problem was asked by MIT.
//
// Blackjack is a two player card game whose rules are as follows:
//
// The player and then the dealer are each given two cards.
// The player can then "hit", or ask for arbitrarily many additional cards,
// so long as their total does not exceed 21.
// The dealer must then hit if their total is 16 or lower, otherwise pass.
// Finally, the two compare totals, and the one with the greatest sum not
// exceeding 21 is the winner.
// For this problem, cards values are counted as follows: each card between
// 2 and 10 counts as their face value, face cards count as 10, and aces
// count as 1.
//
// Given perfect knowledge of the sequence of cards in the deck, implement a
// blackjack solver that maximizes the player's score (that is, wins minus
// losses).
//
// Rules fixed by this implementation, where the prompt leaves room:
//   - The deck is an array of card VALUES (1 for an ace, 10 for 10/J/Q/K),
//     dealt from the front and played through round after round.
//   - Deal order in a round: two cards to the player, two to the dealer;
//     then the player's hits come off the top, then the dealer's.
//   - The player may keep hitting while the total is 21 or less; going over
//     21 is a bust, a loss that ends the round at once (the dealer draws no
//     more cards).
//   - The dealer hits on 16 or less and stands on 17 or more.
//   - A round is won (+1) by a higher total not over 21, or when the dealer
//     busts; equal totals are a push (0).
//   - A round can only be played if the deck holds every card it needs. When
//     no option for the next round can be completed, the game is over.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;

/// Best total score and the number of hits to take in each successive round.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Solution {
    pub score: i32,
    pub plan: Vec<usize>,
}

/// Plays one round from `position` with the player taking exactly `hits` extra cards. Returns
/// Some((result, next_position)) with result in {+1, 0, -1}, or None when the deck cannot supply the needed cards
/// (including an intermediate bust: the player cannot hit a hand that is already over 21).
pub fn play_round(deck: &[i32], position: usize, hits: usize) -> Option<(i32, usize)> {
    if position + 4 > deck.len() {
        return None;
    }

    let mut player: i32 = deck[position] + deck[position + 1];
    let mut dealer: i32 = deck[position + 2] + deck[position + 3];
    let mut cursor: usize = position + 4;

    for _h in 0..hits {
        if player > 21 || cursor >= deck.len() {
            return None;
        }
        player += deck[cursor];
        cursor += 1;
    }

    if player > 21 {
        return Some((-1, cursor));
    }

    while dealer <= 16 {
        if cursor >= deck.len() {
            return None;
        }
        dealer += deck[cursor];
        cursor += 1;
    }

    if dealer > 21 || player > dealer {
        return Some((1, cursor));
    }
    if player == dealer {
        return Some((0, cursor));
    }
    Some((-1, cursor))
}

/// Dynamic programming over positions in the deck. best(pos) is the highest wins-minus-losses obtainable from
/// the cards at pos onward: try every number of hits for this round, add that round's result to the best of
/// what remains after it, and take the maximum (the smallest hit count wins ties). Positions repeat across
/// choices, so results are cached. Returns the score and the hits per round.
///
/// Time Complexity: O(n^3) worst case (n positions, up to n hit counts each, and each option replays up
/// to n cards)
/// Space Complexity: O(n)
pub fn best_score(deck: &[i32]) -> Solution {
    let cards: Vec<i32> = deck.to_vec();
    let mut cache: HashMap<usize, Solution> = HashMap::new();
    solve(&cards, 0, &mut cache)
}

fn solve(deck: &[i32], position: usize, cache: &mut HashMap<usize, Solution>) -> Solution {
    if let Some(cached) = cache.get(&position) {
        return cached.clone();
    }
    let mut best: Option<Solution> = None;
    for hits in 0..deck.len() {
        match play_round(deck, position, hits) {
            None => {
                if hits > 0 && position + 4 + hits > deck.len() {
                    break;
                }
                continue;
            }
            Some((result, next_position)) => {
                let later: Solution = solve(deck, next_position, cache);
                let total: i32 = result + later.score;
                let better: bool = match &best {
                    None => true,
                    Some(b) => total > b.score,
                };
                if better {
                    let mut plan: Vec<usize> = Vec::new();
                    plan.push(hits);
                    for h in later.plan.iter() {
                        plan.push(*h);
                    }
                    best = Some(Solution { score: total, plan });
                }
            }
        }
    }
    let result: Solution = match best {
        Some(b) => b,
        None => Solution { score: 0, plan: Vec::new() },
    };
    cache.insert(position, result.clone());
    result
}

/// Independent oracle: a card-by-card decision tree (hit or stand) with no caching, written without
/// `play_round`, scoring each finished round directly.
pub fn best_score_brute_force(deck: &[i32]) -> i32 {
    go(deck, 0)
}

fn go(deck: &[i32], pos: usize) -> i32 {
    let n: usize = deck.len();
    if pos + 4 > n {
        return 0;
    }
    let mut best: Option<i32> = None;
    player_turn(deck, pos, pos + 4, deck[pos] + deck[pos + 1], &mut best);
    match best {
        Some(v) => v,
        None => 0,
    }
}

fn player_turn(deck: &[i32], pos: usize, cursor: usize, player: i32, best: &mut Option<i32>) {
    // Option 1: stand (the player's total is final).
    let stand_value: Option<i32> = dealer_turn(deck, pos, cursor, player);
    if let Some(v) = stand_value {
        consider(best, v);
    }
    // Option 2: hit, if allowed (total <= 21) and a card is left.
    if player <= 21 && cursor < deck.len() {
        let new_total: i32 = player + deck[cursor];
        if new_total > 21 {
            let later: i32 = go(deck, cursor + 1);
            consider(best, -1 + later); // bust: round over right away
        } else {
            player_turn(deck, pos, cursor + 1, new_total, best);
        }
    }
}

fn dealer_turn(deck: &[i32], pos: usize, cursor_start: usize, player: i32) -> Option<i32> {
    if player > 21 {
        return None;
    }
    let mut cursor: usize = cursor_start;
    let mut dealer: i32 = deck[pos + 2] + deck[pos + 3];
    while dealer <= 16 {
        if cursor >= deck.len() {
            return None;
        }
        dealer += deck[cursor];
        cursor += 1;
    }
    let outcome: i32;
    if dealer > 21 || player > dealer {
        outcome = 1;
    } else if player == dealer {
        outcome = 0;
    } else {
        outcome = -1;
    }
    Some(outcome + go(deck, cursor))
}

fn consider(best: &mut Option<i32>, value: i32) {
    let better: bool = match *best {
        None => true,
        Some(b) => value > b,
    };
    if better {
        *best = Some(value);
    }
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E37_79B9_7F4A_7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58_476D_1CE4_E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D0_49BB_1331_11EB);
        z ^ (z >> 31)
    }

    /// Uniform-ish integer in [0, bound).
    fn next_int(&mut self, bound: i32) -> i32 {
        (self.next_u64() % (bound as u64)) as i32
    }
}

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

fn is(s: &Solution, score: i32, plan: &[usize]) -> bool {
    s.score == score && s.plan.as_slice() == plan
}

fn show(s: &Solution) -> String {
    format!("({}, {:?})", s.score, s.plan)
}

fn repeat(cards: &[i32], times: usize) -> Vec<i32> {
    let total: usize = cards.len() * times;
    let mut out: Vec<i32> = vec![0; total];
    for i in 0..total {
        out[i] = cards[i % cards.len()];
    }
    out
}

fn random_deck(rng: &mut Rng, min_length: i32, max_length: i32) -> Vec<i32> {
    let values: [i32; 13] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10];
    let len: usize = (min_length + rng.next_int(max_length - min_length + 1)) as usize;
    let mut deck: Vec<i32> = vec![0; len];
    for i in 0..len {
        deck[i] = values[rng.next_int(13) as usize];
    }
    deck
}

fn main() {
    let mut t = Tester { failures: 0 };

    // Player 20, dealer 16 who must hit a 10 and busts.
    let mut s: Solution = best_score(&[10, 10, 10, 6, 10]);
    t.check(1, is(&s, 1, &[0]), &format!("the dealer busts | Expected: (1, [0]), Got: {}", show(&s)));

    // Player 17 against 20 and no cards left to hit with: a forced loss.
    s = best_score(&[10, 7, 10, 10]);
    t.check(2, is(&s, -1, &[0]), &format!("a forced loss | Expected: (-1, [0]), Got: {}", show(&s)));

    s = best_score(&[10, 8, 10, 8]);
    t.check(3, is(&s, 0, &[0]), &format!("equal totals are a push | Expected: (0, [0]), Got: {}", show(&s)));

    // Player 10, dealer 17 (stands). Hits 6 then 5 take the player to 21.
    s = best_score(&[5, 5, 10, 7, 6, 5]);
    t.check(
        4,
        is(&s, 1, &[2]),
        &format!("hitting twice turns a loss into a win | Expected: (1, [2]), Got: {}", show(&s)),
    );

    s = best_score(&repeat(&[10, 10, 10, 6, 10], 2));
    t.check(
        5,
        is(&s, 2, &[0, 0]),
        &format!("two rounds back to back | Expected: (2, [0, 0]), Got: {}", show(&s)),
    );

    let empty_deck: Vec<i32> = Vec::new();
    let no_rounds_empty: bool = is(&best_score(&empty_deck), 0, &[]);
    let no_rounds_three: bool = is(&best_score(&[10, 10, 10]), 0, &[]);
    t.check(6, no_rounds_empty && no_rounds_three, "too few cards for a round: score 0, no rounds");

    // Player 10, dealer 20: hitting a 10 makes 20 (a push); hitting 5 more makes 25 (a bust).
    s = best_score(&[5, 5, 10, 10, 10, 5]);
    t.check(
        7,
        is(&s, 0, &[1]),
        &format!("the best available is a push | Expected: (0, [1]), Got: {}", show(&s)),
    );

    let mut rng = Rng(57);
    let mut bad: i32 = 0;
    for _round in 0..250 {
        let deck: Vec<i32> = random_deck(&mut rng, 0, 14);
        if best_score(&deck).score != best_score_brute_force(&deck) {
            bad += 1;
        }
    }
    t.check(
        8,
        bad == 0,
        &format!("250 seeded random decks (up to 14 cards) match the card-by-card brute force | Bad: {}", bad),
    );

    bad = 0;
    for _round in 0..100 {
        let deck: Vec<i32> = random_deck(&mut rng, 5, 14);
        let solution: Solution = best_score(&deck);
        let mut position: usize = 0;
        let mut total: i32 = 0;
        let mut valid: bool = true;
        for &hits in solution.plan.iter() {
            match play_round(&deck, position, hits) {
                None => {
                    valid = false;
                    break;
                }
                Some((result, next_position)) => {
                    total += result;
                    position = next_position;
                }
            }
        }
        if !valid || total != solution.score {
            bad += 1;
        }
    }
    t.check(9, bad == 0, &format!("replaying each returned plan reproduces its score | Bad: {}", bad));

    if t.failures > 0 {
        std::process::exit(1);
    }
}
