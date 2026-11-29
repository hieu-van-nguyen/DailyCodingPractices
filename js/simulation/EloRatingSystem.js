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

"use strict";

function requireNonNull(value) {
  if (value === null || value === undefined) {
    throw new TypeError("player must not be null");
  }
  return value;
}

/**
 * The standard Elo model. Two players rated a and b are expected to score
 *
 *   E(a vs b) = 1 / (1 + 10 ** ((b - a) / 400))
 *
 * against each other (1 = win, 0.5 = draw, 0 = loss): equal ratings give 0.5, and a gap of 400 points makes the
 * stronger player about 10 times as likely to win as to lose. After a game, a player's rating changes by
 *
 *   K * (actual score - expected score)
 *
 * so a win moves the winner up by K * (1 - E): LARGE when the win was unlikely (E near 0), SMALL when it was
 * expected (E near 1). The loser gives up exactly the same amount, so the total number of points in the system
 * never changes, which is the "transfer" in the prompt. K (default 32) caps how many points one game can move,
 * and 400 is the conventional scale.
 *
 * Every player starts at `initialRating` (default 1000) the first time they are seen. Ratings are
 * doubles and are not rounded, so no points are created or lost to rounding. Players are identified by name.
 *
 * recordGame: O(1), leaderboard: O(P log P) for P players.
 */
class EloRatingSystem {
  /** K factor and scale must be positive (RangeError otherwise). */
  constructor(initialRating = 1000, kFactor = 32, scale = 400) {
    if (!(kFactor > 0) || !(scale > 0)) {
      throw new RangeError("k_factor and scale must be positive");
    }
    this.initialRating = initialRating;
    this.kFactor = kFactor;
    this.scale = scale;
    this.ratings = new Map();
    this.games = new Map();
  }

  rating(player) {
    requireNonNull(player);
    return this.ratings.has(player) ? this.ratings.get(player) : this.initialRating;
  }

  /** Places a player at a chosen rating (for example to import existing rankings). */
  setRating(player, value) {
    requireNonNull(player);
    this.ratings.set(player, value);
    if (!this.games.has(player)) {
      this.games.set(player, 0);
    }
  }

  gamesPlayed(player) {
    requireNonNull(player);
    return this.games.has(player) ? this.games.get(player) : 0;
  }

  /** The expected score of `player` against `opponent`, between 0 and 1. */
  expectedScore(player, opponent) {
    const difference = this.rating(opponent) - this.rating(player);
    return 1 / (1 + Math.pow(10, difference / this.scale));
  }

  _apply(player, opponent, score) {
    if (player === opponent) {
      throw new RangeError("a player cannot play themselves");
    }
    const delta = this.kFactor * (score - this.expectedScore(player, opponent));
    this.ratings.set(player, this.rating(player) + delta);
    this.ratings.set(opponent, this.rating(opponent) - delta);
    this.games.set(player, this.gamesPlayed(player) + 1);
    this.games.set(opponent, this.gamesPlayed(opponent) + 1);
    return delta;
  }

  /** Records a win. Returns the number of points the loser transferred to the winner. */
  recordGame(winner, loser) {
    return this._apply(winner, loser, 1);
  }

  /**
   * Records a draw (each player scores 0.5). Returns the points moved to `first`, which is negative if
   * `first` was the favourite (a draw costs the stronger player).
   */
  recordDraw(first, second) {
    return this._apply(first, second, 0.5);
  }

  /** Players from highest to lowest rating (ties by name, so the order is stable), as {key, value} entries. */
  leaderboard() {
    const entries = [];
    for (const [key, value] of this.ratings) {
      entries.push({ key, value });
    }
    entries.sort((a, b) => {
      if (b.value !== a.value) {
        return b.value < a.value ? -1 : 1;
      }
      return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
    });
    return entries;
  }

  totalPoints() {
    let total = 0;
    for (const value of this.ratings.values()) {
      total += value;
    }
    return total;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

// Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced.
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextUint32() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextDouble() {
    return this.nextUint32() / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function isClose(a, b) {
  return Math.abs(a - b) <= Math.max(1e-9 * Math.max(Math.abs(a), Math.abs(b)), 0.0);
}

function gainForUpset(low, high) {
  const system = new EloRatingSystem();
  system.setRating("underdog", low);
  system.setRating("favourite", high);
  return system.recordGame("underdog", "favourite");
}

function throwsIllegalArgument(action) {
  try {
    action();
    return false;
  } catch (e) {
    return e instanceof RangeError;
  }
}

function setEquals(set, items) {
  return set.size === items.length && items.every((x) => set.has(x));
}

function runTests() {
  const big = gainForUpset(1200, 2000);
  const small = gainForUpset(1200, 1300);
  check(1, big > small && big > 30 && small < 22,
    `the prompt's claim: 1200 beating 2000 gains ${big.toFixed(2)} points, beating 1300 only ${small.toFixed(2)}`);

  const expectedBig = 32 * (1 - 1 / (1 + Math.pow(10, (2000 - 1200) / 400.0)));
  check(2, isClose(big, expectedBig) && isClose(big, 31.683168316831683),
    "the 1200-beats-2000 gain equals K * (1 - 1/(1 + 10^2)) = 31.68");

  let system = new EloRatingSystem();
  const gain = system.recordGame("ann", "bob");
  check(3, gain === 16 && system.rating("ann") === 1016 && system.rating("bob") === 984,
    `equal ratings: the winner takes K/2 = 16 points from the loser | Got: ${system.rating("ann")}, ${system.rating("bob")}`);

  system = new EloRatingSystem();
  system.setRating("strong", 1400);
  system.setRating("weak", 1000);
  const expectedStrong = system.expectedScore("strong", "weak");
  let ok = isClose(expectedStrong + system.expectedScore("weak", "strong"), 1) && isClose(expectedStrong, 10.0 / 11);
  check(4, ok,
    `expected scores of two players sum to 1, and a 400-point favourite is expected to score 10/11 | Got: ${expectedStrong.toFixed(4)}`);

  const favouriteGain = system.recordGame("strong", "weak");
  check(5, 0 < favouriteGain && favouriteGain < 16 && isClose(favouriteGain, 32.0 / 11),
    `the favourite winning gains little (32/11 = 2.91 points) but still something | Got: ${favouriteGain.toFixed(3)}`);

  system = new EloRatingSystem();
  system.setRating("strong", 1400);
  system.setRating("weak", 1000);
  const moved = system.recordDraw("strong", "weak");
  ok = moved < 0 && isClose(system.rating("strong") + system.rating("weak"), 2400) && system.rating("weak") > 1000;
  check(6, ok, `a draw takes points from the favourite and gives them to the underdog | Got: ${moved.toFixed(3)}`);

  system = new EloRatingSystem(1500, 20, 400);
  system.recordGame("x", "y");
  check(7, system.rating("x") === 1510 && system.rating("y") === 1490 && system.rating("new") === 1500,
    "a custom starting rating and K factor are used (and unseen players start at the initial rating)");

  system = new EloRatingSystem();
  const rng = new SeededRandom(140);
  const players = [];
  for (let i = 0; i < 12; i++) {
    players.push(`p${i}`);
  }
  for (let i = 0; i < 3000; i++) {
    const a = rng.nextInt(players.length);
    let b = rng.nextInt(players.length - 1);
    if (b >= a) {
      b++;
    }
    if (rng.nextDouble() < 0.5) {
      system.recordGame(players[a], players[b]);
    } else {
      system.recordDraw(players[a], players[b]);
    }
  }
  ok = Math.abs(system.totalPoints() - 1000.0 * players.length) <= 1e-6;
  check(8, ok, `after 3000 random games and draws the total points are unchanged (${system.totalPoints().toFixed(6)}): every gain is `
    + "exactly some other player's loss");

  // Strong players should come out on top when results follow true strengths.
  const strength = new Map();
  for (let i = 0; i < players.length; i++) {
    strength.set(players[i], 800 + 100 * i);
  }
  system = new EloRatingSystem();
  for (let i = 0; i < 20000; i++) {
    const ai = rng.nextInt(players.length);
    let bi = rng.nextInt(players.length - 1);
    if (bi >= ai) {
      bi++;
    }
    const a = players[ai];
    const b = players[bi];
    const aWins = rng.nextDouble() < 1 / (1 + Math.pow(10, (strength.get(b) - strength.get(a)) / 400.0));
    if (aWins) {
      system.recordGame(a, b);
    } else {
      system.recordGame(b, a);
    }
  }
  const order = system.leaderboard().map((entry) => entry.key);
  const top = new Set(order.slice(0, 3));
  const bottom = new Set(order.slice(order.length - 3));
  check(9, setEquals(top, ["p11", "p10", "p9"]) && setEquals(bottom, ["p0", "p1", "p2"]),
    "20000 games decided by hidden true strengths: the leaderboard puts the three strongest first and the three "
    + `weakest last | Top: [${order.slice(0, 3).join(", ")}]`);

  const allRejected = throwsIllegalArgument(() => new EloRatingSystem().recordGame("a", "a"))
    && throwsIllegalArgument(() => new EloRatingSystem().recordDraw("a", "a"))
    && throwsIllegalArgument(() => new EloRatingSystem(1000, 0, 400))
    && throwsIllegalArgument(() => new EloRatingSystem(1000, 32, -1));
  check(10, allRejected, "playing oneself and non-positive K or scale raise RangeError");

  system = new EloRatingSystem();
  system.recordGame("a", "b");
  system.recordGame("a", "c");
  check(11, system.gamesPlayed("a") === 2 && system.gamesPlayed("b") === 1 && system.gamesPlayed("zed") === 0,
    "games played are counted per player");

  // Extra (Java): the leaderboard breaks rating ties by name.
  system = new EloRatingSystem();
  system.setRating("b", 1000);
  system.setRating("a", 1000);
  system.setRating("c", 1100);
  const board = system.leaderboard();
  check(12, board[0].key === "c" && board[1].key === "a" && board[2].key === "b",
    "leaderboard orders by rating, ties by name");

  if (failures > 0) process.exitCode = 1;
}

runTests();
