"""
This problem was asked by Facebook.

In chess, the Elo rating system is used to calculate player strengths based
on game results.

A simplified description of the Elo system is as follows. Every player
begins at the same score. For each subsequent game, the loser transfers
some points to the winner, where the amount of points transferred depends
on how unlikely the win is. For example, a 1200-ranked player should gain
much more points for beating a 2000-ranked player than for beating a
1300-ranked player.

Implement this system.
"""


class EloRatingSystem:
    """
    The standard Elo model. Two players rated a and b are expected to score

        E(a vs b) = 1 / (1 + 10 ** ((b - a) / 400))

    against each other (1 = win, 0.5 = draw, 0, loss): equal ratings give
    0.5, and a gap of 400 points makes the stronger player about 10 times as
    likely to win as to lose. After a game, a player's rating changes by

        K * (actual score - expected score)

    so a win moves the winner up by K * (1 - E): LARGE when the win was
    unlikely (E near 0), SMALL when it was expected (E near 1). The loser
    gives up exactly the same amount, so the total number of points in the
    system never changes, which is the "transfer" in the prompt. K (default
    32) caps how many points one game can move, and 400 is the conventional
    scale.

    Every player starts at `initial_rating` (default 1000) the first time
    they are seen. Ratings are floats and are not rounded, so no points are
    created or lost to rounding.

    record_game: O(1), leaderboard: O(P log P) for P players.
    """

    def __init__(self, initial_rating=1000, k_factor=32, scale=400):
        if k_factor <= 0 or scale <= 0:
            raise ValueError("k_factor and scale must be positive")
        self.initial_rating = initial_rating
        self.k_factor = k_factor
        self.scale = scale
        self._ratings = {}
        self._games = {}

    def rating(self, player):
        return self._ratings.get(player, self.initial_rating)

    def set_rating(self, player, value):
        """Places a player at a chosen rating (for example to import existing rankings)."""
        self._ratings[player] = value
        self._games.setdefault(player, 0)

    def games_played(self, player):
        return self._games.get(player, 0)

    def expected_score(self, player, opponent):
        """The expected score of `player` against `opponent`, between 0 and 1."""
        difference = self.rating(opponent) - self.rating(player)
        return 1 / (1 + 10 ** (difference / self.scale))

    def _apply(self, player, opponent, score):
        if player == opponent:
            raise ValueError("a player cannot play themselves")
        delta = self.k_factor * (score - self.expected_score(player, opponent))
        self._ratings[player] = self.rating(player) + delta
        self._ratings[opponent] = self.rating(opponent) - delta
        for name in (player, opponent):
            self._games[name] = self._games.get(name, 0) + 1
        return delta

    def record_game(self, winner, loser):
        """Records a win. Returns the number of points the loser transferred to the winner."""
        return self._apply(winner, loser, 1)

    def record_draw(self, first, second):
        """
        Records a draw (each player scores 0.5). Returns the points moved to
        `first`, which is negative if `first` was the favourite (a draw
        costs the stronger player).
        """
        return self._apply(first, second, 0.5)

    def leaderboard(self):
        """Players from highest to lowest rating (ties by name, so the order is stable)."""
        return sorted(self._ratings.items(), key=lambda item: (-item[1], str(item[0])))

    def total_points(self):
        return sum(self._ratings.values())


# --- Test Suite ---

def run_tests():
    import math
    import random

    def gain_for_upset(low, high):
        system = EloRatingSystem()
        system.set_rating("underdog", low)
        system.set_rating("favourite", high)
        return system.record_game("underdog", "favourite")

    big, small = gain_for_upset(1200, 2000), gain_for_upset(1200, 1300)
    print(f"Test 1: {'PASS' if big > small and big > 30 and small < 22 else 'FAIL'} | the prompt's claim: 1200 beating 2000 gains {big:.2f} points, beating 1300 only {small:.2f}")

    expected_big = 32 * (1 - 1 / (1 + 10 ** ((2000 - 1200) / 400)))
    print(f"Test 2: {'PASS' if math.isclose(big, expected_big) and math.isclose(big, 31.683168316831683) else 'FAIL'} | the 1200-beats-2000 gain equals K * (1 - 1/(1 + 10^2)) = 31.68")

    system = EloRatingSystem()
    gain = system.record_game("ann", "bob")
    print(f"Test 3: {'PASS' if gain == 16 and system.rating('ann') == 1016 and system.rating('bob') == 984 else 'FAIL'} | equal ratings: the winner takes K/2 = 16 points from the loser | Got: {system.rating('ann')}, {system.rating('bob')}")

    system = EloRatingSystem()
    system.set_rating("strong", 1400)
    system.set_rating("weak", 1000)
    expected_strong = system.expected_score("strong", "weak")
    ok = math.isclose(expected_strong + system.expected_score("weak", "strong"), 1) and math.isclose(expected_strong, 10 / 11)
    print(f"Test 4: {'PASS' if ok else 'FAIL'} | expected scores of two players sum to 1, and a 400-point favourite is expected to score 10/11 | Got: {expected_strong:.4f}")

    favourite_gain = system.record_game("strong", "weak")
    print(f"Test 5: {'PASS' if 0 < favourite_gain < 16 and math.isclose(favourite_gain, 32 / 11) else 'FAIL'} | the favourite winning gains little (32/11 = 2.91 points) but still something | Got: {favourite_gain:.3f}")

    system = EloRatingSystem()
    system.set_rating("strong", 1400)
    system.set_rating("weak", 1000)
    moved = system.record_draw("strong", "weak")
    ok = moved < 0 and math.isclose(system.rating("strong") + system.rating("weak"), 2400) and system.rating("weak") > 1000
    print(f"Test 6: {'PASS' if ok else 'FAIL'} | a draw takes points from the favourite and gives them to the underdog | Got: {moved:.3f}")

    system = EloRatingSystem(initial_rating=1500, k_factor=20)
    system.record_game("x", "y")
    print(f"Test 7: {'PASS' if system.rating('x') == 1510 and system.rating('y') == 1490 and system.rating('new') == 1500 else 'FAIL'} | a custom starting rating and K factor are used (and unseen players start at the initial rating)")

    system = EloRatingSystem()
    rng = random.Random(139)
    players = [f"p{i}" for i in range(12)]
    for _ in range(3000):
        a, b = rng.sample(players, 2)
        system.record_game(a, b) if rng.random() < 0.5 else system.record_draw(a, b)
    ok = math.isclose(system.total_points(), 1000 * len(players), abs_tol=1e-6)
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | after 3000 random games and draws the total points are unchanged ({system.total_points():.6f}): every gain is exactly some other player's loss")

    # Strong players should come out on top when results follow true strengths.
    strength = {name: 800 + 100 * i for i, name in enumerate(players)}
    system = EloRatingSystem()
    for _ in range(20_000):
        a, b = rng.sample(players, 2)
        a_wins = rng.random() < 1 / (1 + 10 ** ((strength[b] - strength[a]) / 400))
        system.record_game(a, b) if a_wins else system.record_game(b, a)
    order = [name for name, _ in system.leaderboard()]
    top, bottom = set(order[:3]), set(order[-3:])
    print(f"Test 9: {'PASS' if top == {'p11', 'p10', 'p9'} and bottom == {'p0', 'p1', 'p2'} else 'FAIL'} | 20000 games decided by hidden true strengths: the leaderboard puts the three strongest first and the three weakest last | Top: {order[:3]}")

    errors = []
    for action in (lambda: EloRatingSystem().record_game("a", "a"), lambda: EloRatingSystem().record_draw("a", "a"),
                   lambda: EloRatingSystem(k_factor=0), lambda: EloRatingSystem(scale=-1)):
        try:
            action()
            errors.append("accepted")
        except ValueError:
            pass
    print(f"Test 10: {'PASS' if not errors else 'FAIL'} | playing oneself and non-positive K or scale raise ValueError")

    system = EloRatingSystem()
    system.record_game("a", "b")
    system.record_game("a", "c")
    print(f"Test 11: {'PASS' if system.games_played('a') == 2 and system.games_played('b') == 1 and system.games_played('zed') == 0 else 'FAIL'} | games played are counted per player")


if __name__ == "__main__":
    run_tests()
