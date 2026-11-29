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

export {};

/**
 * The standard Elo model. Two players rated a and b are expected to score
 *
 *     E(a vs b) = 1 / (1 + 10 ** ((b - a) / 400))
 *
 * against each other (1 = win, 0.5 = draw, 0 = loss): equal ratings give 0.5, and a gap of 400 points makes the
 * stronger player about 10 times as likely to win as to lose. After a game, a player's rating changes by
 *
 *     K * (actual score - expected score)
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
  private readonly initialRating: number;
  private readonly kFactor: number;
  private readonly scale: number;
  private readonly ratings: Map<string, number> = new Map();
  private readonly games: Map<string, number> = new Map();

  /** K factor and scale must be positive (Error otherwise). */
  constructor(initialRating: number = 1000, kFactor: number = 32, scale: number = 400) {
    if (!(kFactor > 0) || !(scale > 0)) {
      throw new Error("k_factor and scale must be positive");
    }
    this.initialRating = initialRating;
    this.kFactor = kFactor;
    this.scale = scale;
  }

  rating(player: string): number {
    return this.ratings.get(player) ?? this.initialRating;
  }

  /** Places a player at a chosen rating (for example to import existing rankings). */
  setRating(player: string, value: number): void {
    this.ratings.set(player, value);
    if (!this.games.has(player)) {
      this.games.set(player, 0);
    }
  }

  gamesPlayed(player: string): number {
    return this.games.get(player) ?? 0;
  }

  /** The expected score of `player` against `opponent`, between 0 and 1. */
  expectedScore(player: string, opponent: string): number {
    const difference = this.rating(opponent) - this.rating(player);
    return 1 / (1 + Math.pow(10, difference / this.scale));
  }

  private apply(player: string, opponent: string, score: number): number {
    if (player === opponent) {
      throw new Error("a player cannot play themselves");
    }
    const delta = this.kFactor * (score - this.expectedScore(player, opponent));
    this.ratings.set(player, this.rating(player) + delta);
    this.ratings.set(opponent, this.rating(opponent) - delta);
    this.games.set(player, (this.games.get(player) ?? 0) + 1);
    this.games.set(opponent, (this.games.get(opponent) ?? 0) + 1);
    return delta;
  }

  /** Records a win. Returns the number of points the loser transferred to the winner. */
  recordGame(winner: string, loser: string): number {
    return this.apply(winner, loser, 1);
  }

  /**
   * Records a draw (each player scores 0.5). Returns the points moved to `first`, which is negative if
   * `first` was the favourite (a draw costs the stronger player).
   */
  recordDraw(first: string, second: string): number {
    return this.apply(first, second, 0.5);
  }

  /** Players from highest to lowest rating (ties by name, so the order is stable), as [name, rating] pairs. */
  leaderboard(): Array<[string, number]> {
    const entries: Array<[string, number]> = [];
    for (const [name, value] of this.ratings) {
      entries.push([name, value]);
    }
    entries.sort((a, b) => {
      const byRating = b[1] < a[1] ? -1 : b[1] > a[1] ? 1 : 0;
      if (byRating !== 0) {
        return byRating;
      }
      return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0;
    });
    return entries;
  }

  totalPoints(): number {
    let total = 0;
    for (const value of this.ratings.values()) {
      total += value;
    }
    return total;
  }
}

// --- Test Suite ---

let failures = 0;

function check(number: number, ok: boolean, description: string): void {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) {
    failures++;
  }
}

// Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced.
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function nextInt(rng: () => number, bound: number): number {
  return Math.floor(rng() * bound);
}

function isClose(a: number, b: number): boolean {
  return Math.abs(a - b) <= Math.max(1e-9 * Math.max(Math.abs(a), Math.abs(b)), 0.0);
}

function gainForUpset(low: number, high: number): number {
  const system = new EloRatingSystem();
  system.setRating("underdog", low);
  system.setRating("favourite", high);
  return system.recordGame("underdog", "favourite");
}

function throwsError(action: () => void): boolean {
  try {
    action();
    return false;
  } catch (e: unknown) {
    return e instanceof Error;
  }
}

/** Java-style double text: integral values print with one decimal ("1016.0"). */
function jd(x: number): string {
  return Number.isInteger(x) ? x.toFixed(1) : String(x);
}

function setEquals(a: Set<string>, b: string[]): boolean {
  return a.size === b.length && b.every((x) => a.has(x));
}

function main(): void {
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
    `equal ratings: the winner takes K/2 = 16 points from the loser | Got: ${jd(system.rating("ann"))}, `
    + `${jd(system.rating("bob"))}`);

  system = new EloRatingSystem();
  system.setRating("strong", 1400);
  system.setRating("weak", 1000);
  const expectedStrong = system.expectedScore("strong", "weak");
  let ok = isClose(expectedStrong + system.expectedScore("weak", "strong"), 1) && isClose(expectedStrong, 10.0 / 11);
  check(4, ok,
    "expected scores of two players sum to 1, and a 400-point favourite is expected to score 10/11 | Got: "
    + expectedStrong.toFixed(4));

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
  const rng = mulberry32(140);
  const players: string[] = [];
  for (let i = 0; i < 12; i++) {
    players.push("p" + i);
  }
  for (let i = 0; i < 3000; i++) {
    const a = nextInt(rng, players.length);
    let b = nextInt(rng, players.length - 1);
    if (b >= a) {
      b++;
    }
    if (rng() < 0.5) {
      system.recordGame(players[a], players[b]);
    } else {
      system.recordDraw(players[a], players[b]);
    }
  }
  ok = Math.abs(system.totalPoints() - 1000.0 * players.length) <= 1e-6;
  check(8, ok, `after 3000 random games and draws the total points are unchanged (${system.totalPoints().toFixed(6)}): `
    + "every gain is exactly some other player's loss");

  // Strong players should come out on top when results follow true strengths.
  const strength = new Map<string, number>();
  for (let i = 0; i < players.length; i++) {
    strength.set(players[i], 800 + 100 * i);
  }
  system = new EloRatingSystem();
  for (let i = 0; i < 20_000; i++) {
    const ai = nextInt(rng, players.length);
    let bi = nextInt(rng, players.length - 1);
    if (bi >= ai) {
      bi++;
    }
    const a = players[ai];
    const b = players[bi];
    const aWins = rng() < 1 / (1 + Math.pow(10, ((strength.get(b) as number) - (strength.get(a) as number)) / 400.0));
    if (aWins) {
      system.recordGame(a, b);
    } else {
      system.recordGame(b, a);
    }
  }
  const order: string[] = system.leaderboard().map((entry) => entry[0]);
  const top = new Set(order.slice(0, 3));
  const bottom = new Set(order.slice(order.length - 3));
  check(9, setEquals(top, ["p11", "p10", "p9"]) && setEquals(bottom, ["p0", "p1", "p2"]),
    "20000 games decided by hidden true strengths: the leaderboard puts the three strongest first and the three "
    + `weakest last | Top: [${order.slice(0, 3).join(", ")}]`);

  const allRejected = throwsError(() => new EloRatingSystem().recordGame("a", "a"))
    && throwsError(() => new EloRatingSystem().recordDraw("a", "a"))
    && throwsError(() => new EloRatingSystem(1000, 0, 400))
    && throwsError(() => new EloRatingSystem(1000, 32, -1));
  check(10, allRejected, "playing oneself and non-positive K or scale raise an Error (Java IllegalArgumentException)");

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
  check(12, board[0][0] === "c" && board[1][0] === "a" && board[2][0] === "b",
    "leaderboard orders by rating, ties by name");

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
