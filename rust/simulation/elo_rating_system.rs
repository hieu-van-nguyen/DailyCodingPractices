// This problem was asked by Facebook.
//
// In chess, the Elo rating system is used to calculate player strengths based
// on game results.
//
// A simplified description of the Elo system is as follows. Every player
// begins at the same score. For each subsequent game, the loser transfers
// some points to the winner, where the amount of points transferred depends
// on how unlikely the win is. For example, a 1200-ranked player should gain
// much more points for beating a 2000-ranked player than for beating a
// 1300-ranked player.
//
// Implement this system.

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::HashMap;
use std::collections::HashSet;

/// The standard Elo model. Two players rated a and b are expected to score
///
/// `E(a vs b) = 1 / (1 + 10 ** ((b - a) / 400))`
///
/// against each other (1 = win, 0.5 = draw, 0 = loss): equal ratings give 0.5, and a gap of 400 points makes the
/// stronger player about 10 times as likely to win as to lose. After a game, a player's rating changes by
///
/// `K * (actual score - expected score)`
///
/// so a win moves the winner up by K * (1 - E): LARGE when the win was unlikely (E near 0), SMALL when it was
/// expected (E near 1). The loser gives up exactly the same amount, so the total number of points in the system
/// never changes, which is the "transfer" in the prompt. K (default 32) caps how many points one game can move,
/// and 400 is the conventional scale.
///
/// Every player starts at `initial_rating` (default 1000) the first time they are seen. Ratings are
/// doubles and are not rounded, so no points are created or lost to rounding. Players are identified by name.
///
/// record_game: O(1), leaderboard: O(P log P) for P players.
pub struct EloRatingSystem {
    initial_rating: f64,
    k_factor: f64,
    scale: f64,
    ratings: HashMap<String, f64>,
    games: HashMap<String, i32>,
}

impl EloRatingSystem {
    pub fn new() -> EloRatingSystem {
        EloRatingSystem {
            initial_rating: 1000.0,
            k_factor: 32.0,
            scale: 400.0,
            ratings: HashMap::new(),
            games: HashMap::new(),
        }
    }

    /// K factor and scale must be positive (Err otherwise).
    pub fn with_params(initial_rating: f64, k_factor: f64, scale: f64) -> Result<EloRatingSystem, String> {
        if !(k_factor > 0.0) || !(scale > 0.0) {
            return Err("k_factor and scale must be positive".to_string());
        }
        Ok(EloRatingSystem {
            initial_rating,
            k_factor,
            scale,
            ratings: HashMap::new(),
            games: HashMap::new(),
        })
    }

    pub fn rating(&self, player: &str) -> f64 {
        match self.ratings.get(player) {
            Some(v) => *v,
            None => self.initial_rating,
        }
    }

    /// Places a player at a chosen rating (for example to import existing rankings).
    pub fn set_rating(&mut self, player: &str, value: f64) {
        self.ratings.insert(player.to_string(), value);
        if !self.games.contains_key(player) {
            self.games.insert(player.to_string(), 0);
        }
    }

    pub fn games_played(&self, player: &str) -> i32 {
        match self.games.get(player) {
            Some(v) => *v,
            None => 0,
        }
    }

    /// The expected score of `player` against `opponent`, between 0 and 1.
    pub fn expected_score(&self, player: &str, opponent: &str) -> f64 {
        let difference = self.rating(opponent) - self.rating(player);
        1.0 / (1.0 + 10f64.powf(difference / self.scale))
    }

    fn apply(&mut self, player: &str, opponent: &str, score: f64) -> Result<f64, String> {
        if player == opponent {
            return Err("a player cannot play themselves".to_string());
        }
        let delta = self.k_factor * (score - self.expected_score(player, opponent));
        let new_player = self.rating(player) + delta;
        let new_opponent = self.rating(opponent) - delta;
        self.ratings.insert(player.to_string(), new_player);
        self.ratings.insert(opponent.to_string(), new_opponent);
        let gp = self.games_played(player) + 1;
        self.games.insert(player.to_string(), gp);
        let go = self.games_played(opponent) + 1;
        self.games.insert(opponent.to_string(), go);
        Ok(delta)
    }

    /// Records a win. Returns the number of points the loser transferred to the winner.
    pub fn record_game(&mut self, winner: &str, loser: &str) -> Result<f64, String> {
        self.apply(winner, loser, 1.0)
    }

    /// Records a draw (each player scores 0.5). Returns the points moved to `first`, which is negative if
    /// `first` was the favourite (a draw costs the stronger player).
    pub fn record_draw(&mut self, first: &str, second: &str) -> Result<f64, String> {
        self.apply(first, second, 0.5)
    }

    /// Players from highest to lowest rating (ties by name, so the order is stable).
    pub fn leaderboard(&self) -> Vec<(String, f64)> {
        let mut entries: Vec<(String, f64)> = Vec::new();
        for (k, v) in self.ratings.iter() {
            entries.push((k.clone(), *v));
        }
        entries.sort_by(|a, b| {
            let by_rating = b.1.partial_cmp(&a.1).unwrap();
            by_rating.then_with(|| a.0.cmp(&b.0))
        });
        entries
    }

    pub fn total_points(&self) -> f64 {
        let mut total = 0.0;
        for v in self.ratings.values() {
            total += *v;
        }
        total
    }
}

// --- Test Suite ---

struct Rng(u64);

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng(seed)
    }

    fn next_u64(&mut self) -> u64 {
        self.0 = self.0.wrapping_add(0x9E3779B97F4A7C15);
        let mut z: u64 = self.0;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EB);
        z ^ (z >> 31)
    }

    fn next_int(&mut self, bound: u64) -> u64 {
        self.next_u64() % bound
    }

    fn next_f64(&mut self) -> f64 {
        (self.next_u64() >> 11) as f64 / ((1u64 << 53) as f64)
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

fn is_close(a: f64, b: f64) -> bool {
    let m = if a.abs() > b.abs() { a.abs() } else { b.abs() };
    let tol = if 1e-9 * m > 0.0 { 1e-9 * m } else { 0.0 };
    (a - b).abs() <= tol
}

fn gain_for_upset(low: f64, high: f64) -> f64 {
    let mut system = EloRatingSystem::new();
    system.set_rating("underdog", low);
    system.set_rating("favourite", high);
    system.record_game("underdog", "favourite").unwrap()
}

fn main() {
    let mut t = Tester { failures: 0 };

    let big = gain_for_upset(1200.0, 2000.0);
    let small = gain_for_upset(1200.0, 1300.0);
    t.check(
        1,
        big > small && big > 30.0 && small < 22.0,
        &format!(
            "the prompt's claim: 1200 beating 2000 gains {:.2} points, beating 1300 only {:.2}",
            big, small
        ),
    );

    let expected_big = 32.0 * (1.0 - 1.0 / (1.0 + 10f64.powf((2000.0 - 1200.0) / 400.0)));
    t.check(
        2,
        is_close(big, expected_big) && is_close(big, 31.683168316831683),
        "the 1200-beats-2000 gain equals K * (1 - 1/(1 + 10^2)) = 31.68",
    );

    let mut system = EloRatingSystem::new();
    let gain = system.record_game("ann", "bob").unwrap();
    t.check(
        3,
        gain == 16.0 && system.rating("ann") == 1016.0 && system.rating("bob") == 984.0,
        &format!(
            "equal ratings: the winner takes K/2 = 16 points from the loser | Got: {:?}, {:?}",
            system.rating("ann"),
            system.rating("bob")
        ),
    );

    system = EloRatingSystem::new();
    system.set_rating("strong", 1400.0);
    system.set_rating("weak", 1000.0);
    let expected_strong = system.expected_score("strong", "weak");
    let mut ok = is_close(expected_strong + system.expected_score("weak", "strong"), 1.0)
        && is_close(expected_strong, 10.0 / 11.0);
    t.check(
        4,
        ok,
        &format!(
            "expected scores of two players sum to 1, and a 400-point favourite is expected to score 10/11 | Got: {:.4}",
            expected_strong
        ),
    );

    let favourite_gain = system.record_game("strong", "weak").unwrap();
    t.check(
        5,
        0.0 < favourite_gain && favourite_gain < 16.0 && is_close(favourite_gain, 32.0 / 11.0),
        &format!(
            "the favourite winning gains little (32/11 = 2.91 points) but still something | Got: {:.3}",
            favourite_gain
        ),
    );

    system = EloRatingSystem::new();
    system.set_rating("strong", 1400.0);
    system.set_rating("weak", 1000.0);
    let moved = system.record_draw("strong", "weak").unwrap();
    ok = moved < 0.0
        && is_close(system.rating("strong") + system.rating("weak"), 2400.0)
        && system.rating("weak") > 1000.0;
    t.check(
        6,
        ok,
        &format!(
            "a draw takes points from the favourite and gives them to the underdog | Got: {:.3}",
            moved
        ),
    );

    system = EloRatingSystem::with_params(1500.0, 20.0, 400.0).unwrap();
    system.record_game("x", "y").unwrap();
    t.check(
        7,
        system.rating("x") == 1510.0 && system.rating("y") == 1490.0 && system.rating("new") == 1500.0,
        "a custom starting rating and K factor are used (and unseen players start at the initial rating)",
    );

    system = EloRatingSystem::new();
    let mut rng = Rng::new(140);
    let mut players: Vec<String> = Vec::new();
    for i in 0..12 {
        players.push(format!("p{}", i));
    }
    for _i in 0..3000 {
        let a = rng.next_int(players.len() as u64) as usize;
        let mut b = rng.next_int((players.len() - 1) as u64) as usize;
        if b >= a {
            b += 1;
        }
        if rng.next_f64() < 0.5 {
            system.record_game(&players[a], &players[b]).unwrap();
        } else {
            system.record_draw(&players[a], &players[b]).unwrap();
        }
    }
    ok = (system.total_points() - 1000.0 * (players.len() as f64)).abs() <= 1e-6;
    t.check(
        8,
        ok,
        &format!(
            "after 3000 random games and draws the total points are unchanged ({:.6}): every gain is exactly some other player's loss",
            system.total_points()
        ),
    );

    // Strong players should come out on top when results follow true strengths.
    let mut strength: HashMap<String, i32> = HashMap::new();
    for i in 0..players.len() {
        strength.insert(players[i].clone(), 800 + 100 * (i as i32));
    }
    system = EloRatingSystem::new();
    for _i in 0..20000 {
        let ai = rng.next_int(players.len() as u64) as usize;
        let mut bi = rng.next_int((players.len() - 1) as u64) as usize;
        if bi >= ai {
            bi += 1;
        }
        let a: String = players[ai].clone();
        let b: String = players[bi].clone();
        let diff = (strength[&b] - strength[&a]) as f64;
        let a_wins = rng.next_f64() < 1.0 / (1.0 + 10f64.powf(diff / 400.0));
        if a_wins {
            system.record_game(&a, &b).unwrap();
        } else {
            system.record_game(&b, &a).unwrap();
        }
    }
    let mut order: Vec<String> = Vec::new();
    for entry in system.leaderboard().iter() {
        order.push(entry.0.clone());
    }
    let mut top: Vec<String> = order[0..3].to_vec();
    top.sort();
    let mut bottom: Vec<String> = order[(order.len() - 3)..].to_vec();
    bottom.sort();
    let mut want_top: Vec<String> = vec!["p11".to_string(), "p10".to_string(), "p9".to_string()];
    want_top.sort();
    let mut want_bottom: Vec<String> = vec!["p0".to_string(), "p1".to_string(), "p2".to_string()];
    want_bottom.sort();
    t.check(
        9,
        top == want_top && bottom == want_bottom,
        &format!(
            "20000 games decided by hidden true strengths: the leaderboard puts the three strongest first and the three weakest last | Top: {:?}",
            &order[0..3]
        ),
    );

    let all_rejected = EloRatingSystem::new().record_game("a", "a").is_err()
        && EloRatingSystem::new().record_draw("a", "a").is_err()
        && EloRatingSystem::with_params(1000.0, 0.0, 400.0).is_err()
        && EloRatingSystem::with_params(1000.0, 32.0, -1.0).is_err();
    t.check(
        10,
        all_rejected,
        "playing oneself and non-positive K or scale are rejected with an error",
    );

    system = EloRatingSystem::new();
    system.record_game("a", "b").unwrap();
    system.record_game("a", "c").unwrap();
    t.check(
        11,
        system.games_played("a") == 2 && system.games_played("b") == 1 && system.games_played("zed") == 0,
        "games played are counted per player",
    );

    // Extra (Java): the leaderboard breaks rating ties by name.
    system = EloRatingSystem::new();
    system.set_rating("b", 1000.0);
    system.set_rating("a", 1000.0);
    system.set_rating("c", 1100.0);
    let board = system.leaderboard();
    t.check(
        12,
        board[0].0 == "c" && board[1].0 == "a" && board[2].0 == "b",
        "leaderboard orders by rating, ties by name",
    );

    if t.failures > 0 {
        std::process::exit(1);
    }
}
