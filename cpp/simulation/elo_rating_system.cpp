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

#include <algorithm>
#include <cmath>
#include <compare>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

/** java.util.Random: the exact 48-bit LCG so seeded streams reproduce Java's. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        } else {
            int32_t u = r;
            while (true) {
                r = u % bound;
                if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/**
 * The standard Elo model. Two players rated a and b are expected to score
 *
 * E(a vs b) = 1 / (1 + 10 ** ((b - a) / 400))
 *
 * against each other (1 = win, 0.5 = draw, 0 = loss): equal ratings give 0.5, and a gap of 400 points makes the
 * stronger player about 10 times as likely to win as to lose. After a game, a player's rating changes by
 *
 * K * (actual score - expected score)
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
public:
    EloRatingSystem() : EloRatingSystem(1000, 32, 400) {}

    /** K factor and scale must be positive (std::invalid_argument otherwise). */
    EloRatingSystem(double initialRating, double kFactor, double scale)
        : initialRating_(initialRating), kFactor_(kFactor), scale_(scale) {
        if (!(kFactor > 0) || !(scale > 0)) {
            throw std::invalid_argument("k_factor and scale must be positive");
        }
    }

    double rating(const std::string& player) const {
        const auto found = ratings_.find(player);
        return found != ratings_.end() ? found->second : initialRating_;
    }

    /** Places a player at a chosen rating (for example to import existing rankings). */
    void setRating(const std::string& player, double value) {
        ratings_[player] = value;
        games_.emplace(player, 0);
    }

    int32_t gamesPlayed(const std::string& player) const {
        const auto found = games_.find(player);
        return found != games_.end() ? found->second : 0;
    }

    /** The expected score of `player` against `opponent`, between 0 and 1. */
    double expectedScore(const std::string& player, const std::string& opponent) const {
        const double difference = rating(opponent) - rating(player);
        return 1 / (1 + std::pow(10.0, difference / scale_));
    }

    /** Records a win. Returns the number of points the loser transferred to the winner. */
    double recordGame(const std::string& winner, const std::string& loser) {
        return apply(winner, loser, 1);
    }

    /**
     * Records a draw (each player scores 0.5). Returns the points moved to `first`, which is negative if
     * `first` was the favourite (a draw costs the stronger player).
     */
    double recordDraw(const std::string& first, const std::string& second) {
        return apply(first, second, 0.5);
    }

    /** Players from highest to lowest rating (ties by name, so the order is stable). */
    std::vector<std::pair<std::string, double>> leaderboard() const {
        std::vector<std::pair<std::string, double>> entries(ratings_.begin(), ratings_.end());
        std::stable_sort(entries.begin(), entries.end(), [](const auto& a, const auto& b) {
            const std::strong_ordering byRating = std::strong_order(b.second, a.second);  // Double.compare(b, a)
            if (byRating != 0) {
                return byRating < 0;
            }
            return a.first < b.first;
        });
        return entries;
    }

    double totalPoints() const {
        double total = 0;
        for (const auto& entry : ratings_) {
            total += entry.second;
        }
        return total;
    }

private:
    double initialRating_;
    double kFactor_;
    double scale_;
    std::unordered_map<std::string, double> ratings_;
    std::unordered_map<std::string, int32_t> games_;

    double apply(const std::string& player, const std::string& opponent, double score) {
        if (player == opponent) {
            throw std::invalid_argument("a player cannot play themselves");
        }
        const double delta = kFactor_ * (score - expectedScore(player, opponent));
        ratings_[player] = rating(player) + delta;
        ratings_[opponent] = rating(opponent) - delta;
        games_[player] += 1;
        games_[opponent] += 1;
        return delta;
    }
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Double.toString for the plain magnitudes used here: shortest round-trip text, at least one decimal. */
static std::string jd(double value) {
    std::string text = std::format("{}", value);
    if (text.find_first_of(".en") == std::string::npos) {
        text += ".0";
    }
    return text;
}

/** Java's List.toString() for a list of strings: [a, b]. */
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

static bool isClose(double a, double b) {
    return std::abs(a - b) <= std::max(1e-9 * std::max(std::abs(a), std::abs(b)), 0.0);
}

static double gainForUpset(double low, double high) {
    EloRatingSystem system;
    system.setRating("underdog", low);
    system.setRating("favourite", high);
    return system.recordGame("underdog", "favourite");
}

template <class E, class F>
static bool throwsAs(F&& action) {
    try {
        action();
        return false;
    } catch (const E&) {
        return true;
    }
}

int main() {
    const double big = gainForUpset(1200, 2000);
    const double small = gainForUpset(1200, 1300);
    check(1, big > small && big > 30 && small < 22,
        std::format("the prompt's claim: 1200 beating 2000 gains {:.2f} points, beating 1300 only {:.2f}", big, small));

    const double expectedBig = 32 * (1 - 1 / (1 + std::pow(10.0, (2000 - 1200) / 400.0)));
    check(2, isClose(big, expectedBig) && isClose(big, 31.683168316831683),
        "the 1200-beats-2000 gain equals K * (1 - 1/(1 + 10^2)) = 31.68");

    EloRatingSystem system;
    const double gain = system.recordGame("ann", "bob");
    check(3, gain == 16 && system.rating("ann") == 1016 && system.rating("bob") == 984,
        "equal ratings: the winner takes K/2 = 16 points from the loser | Got: " + jd(system.rating("ann")) + ", "
            + jd(system.rating("bob")));

    system = EloRatingSystem();
    system.setRating("strong", 1400);
    system.setRating("weak", 1000);
    const double expectedStrong = system.expectedScore("strong", "weak");
    bool ok = isClose(expectedStrong + system.expectedScore("weak", "strong"), 1) && isClose(expectedStrong, 10.0 / 11);
    check(4, ok, std::format(
        "expected scores of two players sum to 1, and a 400-point favourite is expected to score 10/11 | Got: {:.4f}",
        expectedStrong));

    const double favouriteGain = system.recordGame("strong", "weak");
    check(5, 0 < favouriteGain && favouriteGain < 16 && isClose(favouriteGain, 32.0 / 11), std::format(
        "the favourite winning gains little (32/11 = 2.91 points) but still something | Got: {:.3f}", favouriteGain));

    system = EloRatingSystem();
    system.setRating("strong", 1400);
    system.setRating("weak", 1000);
    const double moved = system.recordDraw("strong", "weak");
    ok = moved < 0 && isClose(system.rating("strong") + system.rating("weak"), 2400) && system.rating("weak") > 1000;
    check(6, ok, std::format("a draw takes points from the favourite and gives them to the underdog | Got: {:.3f}", moved));

    system = EloRatingSystem(1500, 20, 400);
    system.recordGame("x", "y");
    check(7, system.rating("x") == 1510 && system.rating("y") == 1490 && system.rating("new") == 1500,
        "a custom starting rating and K factor are used (and unseen players start at the initial rating)");

    system = EloRatingSystem();
    JavaRandom rng(140);
    std::vector<std::string> players;
    for (int i = 0; i < 12; i++) {
        players.push_back("p" + std::to_string(i));
    }
    const int32_t playerCount = static_cast<int32_t>(players.size());
    for (int i = 0; i < 3000; i++) {
        const int32_t a = rng.nextInt(playerCount);
        int32_t b = rng.nextInt(playerCount - 1);
        if (b >= a) {
            b++;
        }
        if (rng.nextDouble() < 0.5) {
            system.recordGame(players[static_cast<std::size_t>(a)], players[static_cast<std::size_t>(b)]);
        } else {
            system.recordDraw(players[static_cast<std::size_t>(a)], players[static_cast<std::size_t>(b)]);
        }
    }
    ok = std::abs(system.totalPoints() - 1000.0 * playerCount) <= 1e-6;
    check(8, ok, std::format("after 3000 random games and draws the total points are unchanged ({:.6f}): every gain is "
        "exactly some other player's loss", system.totalPoints()));

    // Strong players should come out on top when results follow true strengths.
    std::unordered_map<std::string, int32_t> strength;
    for (int32_t i = 0; i < playerCount; i++) {
        strength[players[static_cast<std::size_t>(i)]] = 800 + 100 * i;
    }
    system = EloRatingSystem();
    for (int i = 0; i < 20000; i++) {
        const int32_t ai = rng.nextInt(playerCount);
        int32_t bi = rng.nextInt(playerCount - 1);
        if (bi >= ai) {
            bi++;
        }
        const std::string& a = players[static_cast<std::size_t>(ai)];
        const std::string& b = players[static_cast<std::size_t>(bi)];
        const bool aWins = rng.nextDouble() < 1 / (1 + std::pow(10.0, (strength[b] - strength[a]) / 400.0));
        if (aWins) {
            system.recordGame(a, b);
        } else {
            system.recordGame(b, a);
        }
    }
    std::vector<std::string> order;
    for (const auto& entry : system.leaderboard()) {
        order.push_back(entry.first);
    }
    const std::set<std::string> top(order.begin(), order.begin() + 3);
    const std::set<std::string> bottom(order.end() - 3, order.end());
    check(9, top == std::set<std::string>{"p11", "p10", "p9"} && bottom == std::set<std::string>{"p0", "p1", "p2"},
        "20000 games decided by hidden true strengths: the leaderboard puts the three strongest first and the three "
        "weakest last | Top: " + fmt(std::vector<std::string>(order.begin(), order.begin() + 3)));

    const bool allRejected = throwsAs<std::invalid_argument>([] { EloRatingSystem().recordGame("a", "a"); })
        && throwsAs<std::invalid_argument>([] { EloRatingSystem().recordDraw("a", "a"); })
        && throwsAs<std::invalid_argument>([] { EloRatingSystem sys(1000, 0, 400); })
        && throwsAs<std::invalid_argument>([] { EloRatingSystem sys(1000, 32, -1); });
    check(10, allRejected, "playing oneself and non-positive K or scale raise IllegalArgumentException");

    system = EloRatingSystem();
    system.recordGame("a", "b");
    system.recordGame("a", "c");
    check(11, system.gamesPlayed("a") == 2 && system.gamesPlayed("b") == 1 && system.gamesPlayed("zed") == 0,
        "games played are counted per player");

    // Extra (Java): the leaderboard breaks rating ties by name.
    system = EloRatingSystem();
    system.setRating("b", 1000);
    system.setRating("a", 1000);
    system.setRating("c", 1100);
    const auto board = system.leaderboard();
    check(12, board[0].first == "c" && board[1].first == "a" && board[2].first == "b",
        "leaderboard orders by rating, ties by name");

    return failures > 0 ? 1 : 0;
}
