/*
 * This problem was asked by MIT.
 *
 * Blackjack is a two player card game whose rules are as follows:
 *
 * The player and then the dealer are each given two cards.
 * The player can then "hit", or ask for arbitrarily many additional cards,
 * so long as their total does not exceed 21.
 * The dealer must then hit if their total is 16 or lower, otherwise pass.
 * Finally, the two compare totals, and the one with the greatest sum not
 * exceeding 21 is the winner.
 * For this problem, cards values are counted as follows: each card between
 * 2 and 10 counts as their face value, face cards count as 10, and aces
 * count as 1.
 *
 * Given perfect knowledge of the sequence of cards in the deck, implement a
 * blackjack solver that maximizes the player's score (that is, wins minus
 * losses).
 *
 * Rules fixed by this implementation, where the prompt leaves room:
 *   - The deck is an array of card VALUES (1 for an ace, 10 for 10/J/Q/K),
 *     dealt from the front and played through round after round.
 *   - Deal order in a round: two cards to the player, two to the dealer;
 *     then the player's hits come off the top, then the dealer's.
 *   - The player may keep hitting while the total is 21 or less; going over
 *     21 is a bust, a loss that ends the round at once (the dealer draws no
 *     more cards).
 *   - The dealer hits on 16 or less and stands on 17 or more.
 *   - A round is won (+1) by a higher total not over 21, or when the dealer
 *     busts; equal totals are a push (0).
 *   - A round can only be played if the deck holds every card it needs. When
 *     no option for the next round can be completed, the game is over.
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <initializer_list>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

/** Best total score and the number of hits to take in each successive round. */
struct Solution {
    int32_t score;
    std::vector<int32_t> plan;
};

/**
 * Plays one round from `position` with the player taking exactly `hits` extra cards. Returns
 * {result, nextPosition} with result in {+1, 0, -1}, or std::nullopt when the deck cannot supply the needed cards
 * (including an intermediate bust: the player cannot hit a hand that is already over 21).
 */
std::optional<std::array<int32_t, 2>> playRound(const std::vector<int32_t>& deck, int32_t position, int32_t hits) {
    const int32_t length = static_cast<int32_t>(deck.size());
    if (position + 4 > length) {
        return std::nullopt;
    }
    auto card = [&deck](int32_t index) { return deck[static_cast<size_t>(index)]; };

    int32_t player = card(position) + card(position + 1);
    int32_t dealer = card(position + 2) + card(position + 3);
    int32_t cursor = position + 4;

    for (int32_t h = 0; h < hits; ++h) {
        if (player > 21 || cursor >= length) {
            return std::nullopt;
        }
        player += card(cursor);
        ++cursor;
    }

    if (player > 21) {
        return std::array<int32_t, 2>{-1, cursor};
    }

    while (dealer <= 16) {
        if (cursor >= length) {
            return std::nullopt;
        }
        dealer += card(cursor);
        ++cursor;
    }

    if (dealer > 21 || player > dealer) {
        return std::array<int32_t, 2>{1, cursor};
    }
    if (player == dealer) {
        return std::array<int32_t, 2>{0, cursor};
    }
    return std::array<int32_t, 2>{-1, cursor};
}

namespace {

Solution solve(const std::vector<int32_t>& deck, int32_t position, std::unordered_map<int32_t, Solution>& cache) {
    const auto cached = cache.find(position);
    if (cached != cache.end()) {
        return cached->second;
    }
    std::optional<Solution> best;
    const int32_t length = static_cast<int32_t>(deck.size());
    for (int32_t hits = 0; hits < length; ++hits) {
        const auto outcome = playRound(deck, position, hits);
        if (!outcome) {
            if (hits > 0 && position + 4 + hits > length) {
                break;
            }
            continue;
        }
        const Solution later = solve(deck, (*outcome)[1], cache);
        const int32_t total = (*outcome)[0] + later.score;
        if (!best || total > best->score) {
            std::vector<int32_t> plan;
            plan.push_back(hits);
            plan.insert(plan.end(), later.plan.begin(), later.plan.end());
            best = Solution{total, std::move(plan)};
        }
    }
    if (!best) {
        best = Solution{0, {}};
    }
    cache[position] = *best;
    return *best;
}

int32_t go(const std::vector<int32_t>& deck, int32_t pos);

void consider(std::optional<int32_t>& best, int32_t value) {
    if (!best || value > *best) {
        best = value;
    }
}

std::optional<int32_t> dealerTurn(const std::vector<int32_t>& deck, int32_t pos, int32_t cursorStart, int32_t player) {
    if (player > 21) {
        return std::nullopt;
    }
    int32_t cursor = cursorStart;
    int32_t dealer = deck[static_cast<size_t>(pos + 2)] + deck[static_cast<size_t>(pos + 3)];
    while (dealer <= 16) {
        if (cursor >= static_cast<int32_t>(deck.size())) {
            return std::nullopt;
        }
        dealer += deck[static_cast<size_t>(cursor)];
        ++cursor;
    }
    int32_t outcome = 0;
    if (dealer > 21 || player > dealer) {
        outcome = 1;
    } else if (player == dealer) {
        outcome = 0;
    } else {
        outcome = -1;
    }
    return outcome + go(deck, cursor);
}

void playerTurn(const std::vector<int32_t>& deck, int32_t pos, int32_t cursor, int32_t player,
                std::optional<int32_t>& best) {
    // Option 1: stand (the player's total is final).
    const std::optional<int32_t> standValue = dealerTurn(deck, pos, cursor, player);
    if (standValue) {
        consider(best, *standValue);
    }
    // Option 2: hit, if allowed (total <= 21) and a card is left.
    if (player <= 21 && cursor < static_cast<int32_t>(deck.size())) {
        const int32_t newTotal = player + deck[static_cast<size_t>(cursor)];
        if (newTotal > 21) {
            consider(best, -1 + go(deck, cursor + 1));  // bust: round over right away
        } else {
            playerTurn(deck, pos, cursor + 1, newTotal, best);
        }
    }
}

int32_t go(const std::vector<int32_t>& deck, int32_t pos) {
    const int32_t n = static_cast<int32_t>(deck.size());
    if (pos + 4 > n) {
        return 0;
    }
    std::optional<int32_t> best;
    playerTurn(deck, pos, pos + 4, deck[static_cast<size_t>(pos)] + deck[static_cast<size_t>(pos + 1)], best);
    return best ? *best : 0;
}

}  // namespace

/**
 * Dynamic programming over positions in the deck. best(pos) is the highest wins-minus-losses obtainable from
 * the cards at pos onward: try every number of hits for this round, add that round's result to the best of
 * what remains after it, and take the maximum (the smallest hit count wins ties). Positions repeat across
 * choices, so results are cached. Returns the score and the hits per round.
 *
 * Time Complexity: O(n^3) worst case (n positions, up to n hit counts each, and each option replays up
 * to n cards)
 * Space Complexity: O(n)
 */
Solution bestScore(const std::vector<int32_t>& deck) {
    const std::vector<int32_t> cards = deck;
    std::unordered_map<int32_t, Solution> cache;
    return solve(cards, 0, cache);
}

/**
 * Independent oracle: a card-by-card decision tree (hit or stand) with no caching, written without
 * playRound, scoring each finished round directly.
 */
int32_t bestScoreBruteForce(const std::vector<int32_t>& deck) {
    return go(deck, 0);
}

// --- Test Suite ---

namespace {

/** Exact java.util.Random 48-bit LCG so that seeds reproduce Java's streams. */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & mask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        int32_t u = r;
        while (true) {
            r = u % bound;
            // Java detects the rejection region through signed overflow of u - r + m; do it unsigned here.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
        }
        return r;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** Java's List<Integer>.toString: [1, 2, 3]. */
std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(v[i]);
    }
    return out + "]";
}

bool is(const Solution& s, int32_t score, std::initializer_list<int32_t> plan = {}) {
    return s.score == score && s.plan == std::vector<int32_t>(plan);
}

std::string show(const Solution& s) {
    return std::format("({}, {})", s.score, fmt(s.plan));
}

std::vector<int32_t> repeat(const std::vector<int32_t>& cards, size_t times) {
    std::vector<int32_t> out(cards.size() * times);
    for (size_t i = 0; i < out.size(); ++i) {
        out[i] = cards[i % cards.size()];
    }
    return out;
}

std::vector<int32_t> randomDeck(Random& rng, int32_t minLength, int32_t maxLength) {
    const std::vector<int32_t> values = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10};
    std::vector<int32_t> deck(static_cast<size_t>(minLength + rng.nextInt(maxLength - minLength + 1)));
    for (size_t i = 0; i < deck.size(); ++i) {
        deck[i] = values[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(values.size())))];
    }
    return deck;
}

}  // namespace

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    // Player 20, dealer 16 who must hit a 10 and busts.
    Solution s = bestScore({10, 10, 10, 6, 10});
    check(1, is(s, 1, {0}), "the dealer busts | Expected: (1, [0]), Got: " + show(s));

    // Player 17 against 20 and no cards left to hit with: a forced loss.
    s = bestScore({10, 7, 10, 10});
    check(2, is(s, -1, {0}), "a forced loss | Expected: (-1, [0]), Got: " + show(s));

    s = bestScore({10, 8, 10, 8});
    check(3, is(s, 0, {0}), "equal totals are a push | Expected: (0, [0]), Got: " + show(s));

    // Player 10, dealer 17 (stands). Hits 6 then 5 take the player to 21.
    s = bestScore({5, 5, 10, 7, 6, 5});
    check(4, is(s, 1, {2}), "hitting twice turns a loss into a win | Expected: (1, [2]), Got: " + show(s));

    s = bestScore(repeat({10, 10, 10, 6, 10}, 2));
    check(5, is(s, 2, {0, 0}), "two rounds back to back | Expected: (2, [0, 0]), Got: " + show(s));

    check(6, is(bestScore({}), 0) && is(bestScore({10, 10, 10}), 0), "too few cards for a round: score 0, no rounds");

    // Player 10, dealer 20: hitting a 10 makes 20 (a push); hitting 5 more makes 25 (a bust).
    s = bestScore({5, 5, 10, 10, 10, 5});
    check(7, is(s, 0, {1}), "the best available is a push | Expected: (0, [1]), Got: " + show(s));

    Random rng(57);
    int bad = 0;
    for (int round = 0; round < 250; ++round) {
        const std::vector<int32_t> deck = randomDeck(rng, 0, 14);
        if (bestScore(deck).score != bestScoreBruteForce(deck)) {
            ++bad;
        }
    }
    check(8, bad == 0, std::format("250 seeded random decks (up to 14 cards) match the card-by-card brute force | Bad: {}", bad));

    bad = 0;
    for (int round = 0; round < 100; ++round) {
        const std::vector<int32_t> deck = randomDeck(rng, 5, 14);
        const Solution solution = bestScore(deck);
        int32_t position = 0;
        std::optional<int32_t> total = 0;
        for (const int32_t hits : solution.plan) {
            const auto outcome = playRound(deck, position, hits);
            if (!outcome) {
                total = std::nullopt;
                break;
            }
            *total += (*outcome)[0];
            position = (*outcome)[1];
        }
        if (!total || *total != solution.score) {
            ++bad;
        }
    }
    check(9, bad == 0, std::format("replaying each returned plan reproduces its score | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
