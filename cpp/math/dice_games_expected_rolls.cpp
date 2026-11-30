/*
 * This problem was asked by Two Sigma.
 *
 * Alice wants to join her school's Probability Student Club. Membership
 * dues are computed via one of two simple probabilistic games.
 *
 * The first game: roll a die repeatedly. Stop rolling once you get a five
 * followed by a six. Your number of rolls is the amount you pay, in
 * dollars.
 *
 * The second game: same, except that the stopping condition is a five
 * followed by a five.
 *
 * Which of the two games should Alice elect to play? Does it even matter?
 * Write a program to simulate the two games and calculate their expected
 * value.
 *
 * Answer: it matters. Game 1 (five then six) costs 36 dollars on average;
 * game 2 (five then five) costs 42. Alice should choose the first game.
 * Both patterns occur at the same long-run rate (one position in 36), but
 * "55" can overlap itself (555 contains it twice) so its matches arrive in
 * clumps and the first one takes longer. Concretely, after rolling a 5, a
 * miss in game 1 can still be a 5, which keeps the partial match alive; a
 * miss in game 2 is never a 5, so progress always resets to zero.
 */

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <format>
#include <iostream>
#include <numeric>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

// ---------------------------------------------------------------------------
// java.util.Random, bit-exact (48-bit LCG) so the seeded Monte Carlo matches Java's stream.
// ---------------------------------------------------------------------------
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if ((t & 0x80000000U) == 0) {
                break;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

// Math.multiplyExact / addExact equivalents.
static int64_t multiplyExact(int64_t a, int64_t b) {
    int64_t r = 0;
    if (__builtin_mul_overflow(a, b, &r)) {
        throw std::overflow_error("long overflow");
    }
    return r;
}

static int64_t addExact(int64_t a, int64_t b) {
    int64_t r = 0;
    if (__builtin_add_overflow(a, b, &r)) {
        throw std::overflow_error("long overflow");
    }
    return r;
}

static int64_t subtractExact(int64_t a, int64_t b) {
    int64_t r = 0;
    if (__builtin_sub_overflow(a, b, &r)) {
        throw std::overflow_error("long overflow");
    }
    return r;
}

/**
 * Exact rational number (int64 numerator / positive denominator, always in lowest terms), playing the
 * role of Python's fractions.Fraction for the Gaussian elimination below.
 *
 * Java used BigInteger here; this file uses overflow-checked int64 instead (std::overflow_error on overflow)
 * because every value in the tests (patterns of length <= 4 over 6 faces) stays far below 2^63.
 */
class Fraction {
public:
    static const Fraction ZERO;
    static const Fraction ONE;

    static Fraction of(int64_t numerator, int64_t denominator) { return Fraction(numerator, denominator); }

    Fraction plus(const Fraction& o) const {
        return Fraction(addExact(multiplyExact(num_, o.den_), multiplyExact(o.num_, den_)), multiplyExact(den_, o.den_));
    }

    Fraction minus(const Fraction& o) const {
        return Fraction(subtractExact(multiplyExact(num_, o.den_), multiplyExact(o.num_, den_)),
                        multiplyExact(den_, o.den_));
    }

    Fraction times(const Fraction& o) const {
        return Fraction(multiplyExact(num_, o.num_), multiplyExact(den_, o.den_));
    }

    Fraction dividedBy(const Fraction& o) const {
        return Fraction(multiplyExact(num_, o.den_), multiplyExact(den_, o.num_));
    }

    bool isZero() const { return num_ == 0; }

    bool equals(const Fraction& o) const { return num_ == o.num_ && den_ == o.den_; }

    std::string toString() const {
        return den_ == 1 ? std::to_string(num_) : std::to_string(num_) + "/" + std::to_string(den_);
    }

private:
    int64_t num_;
    int64_t den_;

    Fraction(int64_t numerator, int64_t denominator) : num_(numerator), den_(denominator) {
        if (den_ == 0) {
            throw std::domain_error("zero denominator");
        }
        if (den_ < 0) {
            num_ = subtractExact(0, num_);
            den_ = subtractExact(0, den_);
        }
        const int64_t g = std::gcd(num_, den_);
        if (g != 0 && g != 1) {
            num_ /= g;
            den_ /= g;
        }
    }
};

const Fraction Fraction::ZERO = Fraction::of(0, 1);
const Fraction Fraction::ONE = Fraction::of(1, 1);

/**
 * Closed form for the expected number of rolls until pattern first appears as a consecutive run: the
 * sum of faces^k over every k for which the pattern's first k symbols equal its last k symbols (including
 * k = len(pattern) itself). Self-overlap adds terms, which is exactly why "55" takes longer than "56".
 * The result is an int64; std::overflow_error is thrown if it would overflow.
 *
 * Time Complexity: O(len(pattern)^2)
 * Space Complexity: O(1)
 */
static int64_t expectedRollsFormula(const std::vector<int32_t>& pattern, int32_t faces = 6) {
    const size_t n = pattern.size();
    int64_t total = 0;
    int64_t power = 1;
    for (size_t k = 1; k <= n; ++k) {
        power = multiplyExact(power, static_cast<int64_t>(faces));
        if (std::equal(pattern.begin(), pattern.begin() + static_cast<std::ptrdiff_t>(k),
                       pattern.end() - static_cast<std::ptrdiff_t>(k))) {
            total = addExact(total, power);
        }
    }
    return total;
}

/** Automaton transition: longest prefix of the pattern that is a suffix of (first `state` symbols + symbol). */
static size_t nextState(const std::vector<int32_t>& pattern, size_t state, int32_t symbol) {
    const size_t n = pattern.size();
    std::vector<int32_t> text(pattern.begin(), pattern.begin() + static_cast<std::ptrdiff_t>(state));
    text.push_back(symbol);
    for (size_t length = std::min(text.size(), n); length >= 1; --length) {
        bool matches = true;
        for (size_t i = 0; i < length && matches; ++i) {
            matches = text[text.size() - length + i] == pattern[i];
        }
        if (matches) {
            return length;
        }
    }
    return 0;
}

/**
 * Independent exact computation, by solving the linear equations of the pattern-matching automaton: state i
 * means "the last i rolls match the first i symbols of the pattern". E[i] = 1 + sum over each face of
 * (1/faces) * E[next state], with E[len(pattern)] = 0. The system is solved with Gaussian elimination in exact
 * fractions. All faces that do not occur in the pattern behave identically and are lumped into one "other"
 * symbol that always resets the state to 0.
 */
static Fraction expectedRollsExact(const std::vector<int32_t>& pattern, int32_t faces = 6) {
    const size_t n = pattern.size();
    if (n == 0) {
        throw std::invalid_argument("pattern must not be empty");
    }
    const std::set<int32_t> distinct(pattern.begin(), pattern.end());
    const int32_t otherFaces = faces - static_cast<int32_t>(distinct.size());

    // Equations: E[i] - sum_s w[s] * E[next(i, s)] = 1 for i < n; E[n] = 0.
    std::vector<std::vector<Fraction>> matrix(n, std::vector<Fraction>(n + 1, Fraction::ZERO));
    for (size_t i = 0; i < n; ++i) {
        matrix[i][i] = matrix[i][i].plus(Fraction::ONE);
        for (int32_t symbol : distinct) {
            const size_t j = nextState(pattern, i, symbol);
            if (j < n) {
                matrix[i][j] = matrix[i][j].minus(Fraction::of(1, faces));
            }
        }
        // the "other" symbol always resets to state 0
        matrix[i][0] = matrix[i][0].minus(Fraction::of(otherFaces, faces));
        matrix[i][n] = Fraction::ONE;
    }

    for (size_t col = 0; col < n; ++col) {
        bool found = false;
        size_t pivot = 0;
        for (size_t r = col; r < n; ++r) {
            if (!matrix[r][col].isZero()) {
                pivot = r;
                found = true;
                break;
            }
        }
        if (!found) {
            throw std::overflow_error("singular system");
        }
        std::swap(matrix[col], matrix[pivot]);
        const Fraction scale = matrix[col][col];
        for (size_t c = 0; c <= n; ++c) {
            matrix[col][c] = matrix[col][c].dividedBy(scale);
        }
        for (size_t r = 0; r < n; ++r) {
            if (r != col && !matrix[r][col].isZero()) {
                const Fraction factor = matrix[r][col];
                for (size_t c = 0; c <= n; ++c) {
                    matrix[r][c] = matrix[r][c].minus(factor.times(matrix[col][c]));
                }
            }
        }
    }
    return matrix[0][n];
}

/** Plays one game and returns the number of rolls it took. */
static int32_t simulateGame(const std::vector<int32_t>& pattern, Random& rng, int32_t faces) {
    std::vector<int32_t> recent(pattern.size(), 0);   // the last pattern.size() rolls, oldest first
    int32_t rolls = 0;
    while (true) {
        std::copy(recent.begin() + 1, recent.end(), recent.begin());
        recent.back() = rng.nextInt(faces) + 1;
        ++rolls;
        if (static_cast<size_t>(rolls) >= pattern.size() && recent == pattern) {
            return rolls;
        }
    }
}

static double simulateExpectedRolls(const std::vector<int32_t>& pattern, int32_t trials, Random& rng) {
    int64_t total = 0;
    for (int32_t t = 0; t < trials; ++t) {
        total += simulateGame(pattern, rng, 6);
    }
    return static_cast<double>(total) / trials;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<int32_t> game1 = {5, 6};
    const std::vector<int32_t> game2 = {5, 5};

    const int64_t result1 = expectedRollsFormula(game1);
    const int64_t result2 = expectedRollsFormula(game2);
    check(1, result1 == 36, std::format("game 1 (five then six), formula | Expected: 36, Got: {}", result1));
    check(2, result2 == 42, std::format("game 2 (five then five), formula | Expected: 42, Got: {}", result2));

    const Fraction exact1 = expectedRollsExact(game1);
    const Fraction exact2 = expectedRollsExact(game2);
    check(3, exact1.equals(Fraction::of(36, 1)) && exact2.equals(Fraction::of(42, 1)),
          std::format("exact automaton solve agrees: 36 and 42 | Got: {}, {}", exact1.toString(), exact2.toString()));

    const std::vector<std::vector<int32_t>> others = {{1}, {1, 2}, {1, 1}, {1, 2, 1}, {3, 3, 3}, {1, 2, 3},
                                                      {2, 1, 2, 1}, {4, 4, 5}};
    bool ok = true;
    for (const auto& p : others) {
        ok = Fraction::of(expectedRollsFormula(p), 1).equals(expectedRollsExact(p)) && ok;
    }
    check(4, ok, "formula equals the exact solver on 8 other patterns, incl. overlapping ones");

    check(5, result1 < result2, "game 1 is cheaper, so Alice should pick it");

    // Single-symbol check with a known answer: waiting for one specific face takes 6 rolls on average.
    check(6, expectedRollsFormula(std::vector<int32_t>{3}) == 6, "one specific face: 6 rolls");

    // Seeded Monte Carlo: deterministic (bit-exact java.util.Random), loose tolerance against the exact answers.
    Random rng(2026);
    const double sim1 = simulateExpectedRolls(game1, 30000, rng);
    const double sim2 = simulateExpectedRolls(game2, 30000, rng);
    ok = std::abs(sim1 - 36) < 1.5 && std::abs(sim2 - 42) < 1.5 && sim1 < sim2;
    check(7, ok, std::format("seeded simulation (30000 games each) is near 36 and 42 | Got: {:.2f}, {:.2f}", sim1, sim2));

    return failures > 0 ? 1 : 0;
}
