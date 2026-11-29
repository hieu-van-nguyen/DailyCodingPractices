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

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Random;

/**
 * The standard Elo model. Two players rated a and b are expected to score
 *
 * <pre>E(a vs b) = 1 / (1 + 10 ** ((b - a) / 400))</pre>
 *
 * against each other (1 = win, 0.5 = draw, 0 = loss): equal ratings give 0.5, and a gap of 400 points makes the
 * stronger player about 10 times as likely to win as to lose. After a game, a player's rating changes by
 *
 * <pre>K * (actual score - expected score)</pre>
 *
 * so a win moves the winner up by K * (1 - E): LARGE when the win was unlikely (E near 0), SMALL when it was
 * expected (E near 1). The loser gives up exactly the same amount, so the total number of points in the system
 * never changes, which is the "transfer" in the prompt. K (default 32) caps how many points one game can move,
 * and 400 is the conventional scale.
 *
 * <p>Every player starts at {@code initialRating} (default 1000) the first time they are seen. Ratings are
 * doubles and are not rounded, so no points are created or lost to rounding. Players are identified by name.
 *
 * <p>recordGame: O(1), leaderboard: O(P log P) for P players.
 */
public class EloRatingSystem {

    private final double initialRating;
    private final double kFactor;
    private final double scale;
    private final Map<String, Double> ratings = new HashMap<>();
    private final Map<String, Integer> games = new HashMap<>();

    public EloRatingSystem() {
        this(1000, 32, 400);
    }

    /** K factor and scale must be positive ({@link IllegalArgumentException} otherwise). */
    public EloRatingSystem(double initialRating, double kFactor, double scale) {
        if (!(kFactor > 0) || !(scale > 0)) {
            throw new IllegalArgumentException("k_factor and scale must be positive");
        }
        this.initialRating = initialRating;
        this.kFactor = kFactor;
        this.scale = scale;
    }

    public double rating(String player) {
        return ratings.getOrDefault(Objects.requireNonNull(player), initialRating);
    }

    /** Places a player at a chosen rating (for example to import existing rankings). */
    public void setRating(String player, double value) {
        ratings.put(Objects.requireNonNull(player), value);
        games.putIfAbsent(player, 0);
    }

    public int gamesPlayed(String player) {
        return games.getOrDefault(Objects.requireNonNull(player), 0);
    }

    /** The expected score of {@code player} against {@code opponent}, between 0 and 1. */
    public double expectedScore(String player, String opponent) {
        double difference = rating(opponent) - rating(player);
        return 1 / (1 + Math.pow(10, difference / scale));
    }

    private double apply(String player, String opponent, double score) {
        if (player.equals(opponent)) {
            throw new IllegalArgumentException("a player cannot play themselves");
        }
        double delta = kFactor * (score - expectedScore(player, opponent));
        ratings.put(player, rating(player) + delta);
        ratings.put(opponent, rating(opponent) - delta);
        games.merge(player, 1, Integer::sum);
        games.merge(opponent, 1, Integer::sum);
        return delta;
    }

    /** Records a win. Returns the number of points the loser transferred to the winner. */
    public double recordGame(String winner, String loser) {
        return apply(winner, loser, 1);
    }

    /**
     * Records a draw (each player scores 0.5). Returns the points moved to {@code first}, which is negative if
     * {@code first} was the favourite (a draw costs the stronger player).
     */
    public double recordDraw(String first, String second) {
        return apply(first, second, 0.5);
    }

    /** Players from highest to lowest rating (ties by name, so the order is stable). */
    public List<Map.Entry<String, Double>> leaderboard() {
        List<Map.Entry<String, Double>> entries = new ArrayList<>();
        for (Map.Entry<String, Double> entry : ratings.entrySet()) {
            entries.add(Map.entry(entry.getKey(), entry.getValue()));
        }
        entries.sort((a, b) -> {
            int byRating = Double.compare(b.getValue(), a.getValue());
            return byRating != 0 ? byRating : a.getKey().compareTo(b.getKey());
        });
        return entries;
    }

    public double totalPoints() {
        double total = 0;
        for (double value : ratings.values()) {
            total += value;
        }
        return total;
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static boolean isClose(double a, double b) {
        return Math.abs(a - b) <= Math.max(1e-9 * Math.max(Math.abs(a), Math.abs(b)), 0.0);
    }

    private static double gainForUpset(double low, double high) {
        EloRatingSystem system = new EloRatingSystem();
        system.setRating("underdog", low);
        system.setRating("favourite", high);
        return system.recordGame("underdog", "favourite");
    }

    private static boolean throwsIllegalArgument(Runnable action) {
        try {
            action.run();
            return false;
        } catch (IllegalArgumentException expected) {
            return true;
        }
    }

    public static void main(String[] args) {
        double big = gainForUpset(1200, 2000);
        double small = gainForUpset(1200, 1300);
        check(1, big > small && big > 30 && small < 22, String.format(
                "the prompt's claim: 1200 beating 2000 gains %.2f points, beating 1300 only %.2f", big, small));

        double expectedBig = 32 * (1 - 1 / (1 + Math.pow(10, (2000 - 1200) / 400.0)));
        check(2, isClose(big, expectedBig) && isClose(big, 31.683168316831683),
                "the 1200-beats-2000 gain equals K * (1 - 1/(1 + 10^2)) = 31.68");

        EloRatingSystem system = new EloRatingSystem();
        double gain = system.recordGame("ann", "bob");
        check(3, gain == 16 && system.rating("ann") == 1016 && system.rating("bob") == 984,
                "equal ratings: the winner takes K/2 = 16 points from the loser | Got: " + system.rating("ann") + ", "
                        + system.rating("bob"));

        system = new EloRatingSystem();
        system.setRating("strong", 1400);
        system.setRating("weak", 1000);
        double expectedStrong = system.expectedScore("strong", "weak");
        boolean ok = isClose(expectedStrong + system.expectedScore("weak", "strong"), 1) && isClose(expectedStrong, 10.0 / 11);
        check(4, ok, String.format(
                "expected scores of two players sum to 1, and a 400-point favourite is expected to score 10/11 | Got: %.4f",
                expectedStrong));

        double favouriteGain = system.recordGame("strong", "weak");
        check(5, 0 < favouriteGain && favouriteGain < 16 && isClose(favouriteGain, 32.0 / 11), String.format(
                "the favourite winning gains little (32/11 = 2.91 points) but still something | Got: %.3f", favouriteGain));

        system = new EloRatingSystem();
        system.setRating("strong", 1400);
        system.setRating("weak", 1000);
        double moved = system.recordDraw("strong", "weak");
        ok = moved < 0 && isClose(system.rating("strong") + system.rating("weak"), 2400) && system.rating("weak") > 1000;
        check(6, ok, String.format("a draw takes points from the favourite and gives them to the underdog | Got: %.3f", moved));

        system = new EloRatingSystem(1500, 20, 400);
        system.recordGame("x", "y");
        check(7, system.rating("x") == 1510 && system.rating("y") == 1490 && system.rating("new") == 1500,
                "a custom starting rating and K factor are used (and unseen players start at the initial rating)");

        system = new EloRatingSystem();
        Random rng = new Random(140);
        List<String> players = new ArrayList<>();
        for (int i = 0; i < 12; i++) {
            players.add("p" + i);
        }
        for (int i = 0; i < 3000; i++) {
            int a = rng.nextInt(players.size());
            int b = rng.nextInt(players.size() - 1);
            if (b >= a) {
                b++;
            }
            if (rng.nextDouble() < 0.5) {
                system.recordGame(players.get(a), players.get(b));
            } else {
                system.recordDraw(players.get(a), players.get(b));
            }
        }
        ok = Math.abs(system.totalPoints() - 1000.0 * players.size()) <= 1e-6;
        check(8, ok, String.format("after 3000 random games and draws the total points are unchanged (%.6f): every gain is "
                + "exactly some other player's loss", system.totalPoints()));

        // Strong players should come out on top when results follow true strengths.
        Map<String, Integer> strength = new HashMap<>();
        for (int i = 0; i < players.size(); i++) {
            strength.put(players.get(i), 800 + 100 * i);
        }
        system = new EloRatingSystem();
        for (int i = 0; i < 20_000; i++) {
            int ai = rng.nextInt(players.size());
            int bi = rng.nextInt(players.size() - 1);
            if (bi >= ai) {
                bi++;
            }
            String a = players.get(ai);
            String b = players.get(bi);
            boolean aWins = rng.nextDouble() < 1 / (1 + Math.pow(10, (strength.get(b) - strength.get(a)) / 400.0));
            if (aWins) {
                system.recordGame(a, b);
            } else {
                system.recordGame(b, a);
            }
        }
        List<String> order = new ArrayList<>();
        for (Map.Entry<String, Double> entry : system.leaderboard()) {
            order.add(entry.getKey());
        }
        java.util.Set<String> top = new java.util.HashSet<>(order.subList(0, 3));
        java.util.Set<String> bottom = new java.util.HashSet<>(order.subList(order.size() - 3, order.size()));
        check(9, top.equals(java.util.Set.of("p11", "p10", "p9")) && bottom.equals(java.util.Set.of("p0", "p1", "p2")),
                "20000 games decided by hidden true strengths: the leaderboard puts the three strongest first and the three "
                        + "weakest last | Top: " + order.subList(0, 3));

        boolean allRejected = throwsIllegalArgument(() -> new EloRatingSystem().recordGame("a", "a"))
                && throwsIllegalArgument(() -> new EloRatingSystem().recordDraw("a", "a"))
                && throwsIllegalArgument(() -> new EloRatingSystem(1000, 0, 400))
                && throwsIllegalArgument(() -> new EloRatingSystem(1000, 32, -1));
        check(10, allRejected, "playing oneself and non-positive K or scale raise IllegalArgumentException");

        system = new EloRatingSystem();
        system.recordGame("a", "b");
        system.recordGame("a", "c");
        check(11, system.gamesPlayed("a") == 2 && system.gamesPlayed("b") == 1 && system.gamesPlayed("zed") == 0,
                "games played are counted per player");

        // Extra (Java): the leaderboard breaks rating ties by name.
        system = new EloRatingSystem();
        system.setRating("b", 1000);
        system.setRating("a", 1000);
        system.setRating("c", 1100);
        List<Map.Entry<String, Double>> board = system.leaderboard();
        check(12, board.get(0).getKey().equals("c") && board.get(1).getKey().equals("a") && board.get(2).getKey().equals("b"),
                "leaderboard orders by rating, ties by name");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
