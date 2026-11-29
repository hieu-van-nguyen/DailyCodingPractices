/*
 * This problem was asked by Facebook.
 *
 * Mastermind is a two-player game in which the first player attempts to guess the secret code of the second. In this version, the code may be any six-digit number with all distinct digits.
 *
 * Each turn the first player guesses some number, and the second player responds by saying how many digits in this number correctly matched their location in the secret code. For example, if the secret code were 123456, then a guess of 175286 would score two, since 1 and 6 were correctly placed.
 *
 * Write an algorithm which, given a sequence of guesses and their scores, determines whether there exists some secret code that could have produced them.
 *
 * For example, for the following scores you should return True, since they correspond to the secret code 123456:
 *
 * {175286: 2, 293416: 3, 654321: 0}
 * However, it is impossible for any key to result in the following scores, so in this case you should return False:
 *
 * {123456: 4, 345678: 4, 567890: 4}
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

static constexpr int32_t CODE_LENGTH = 6;

/** A {guess, score} pair, the C++ counterpart of Java's int[] (its length is checked, so it stays a vector). */
using Pair = std::vector<int32_t>;

/** Counterpart of Java's List<int[]>. */
using Pairs = std::vector<Pair>;

/**
 * Insertion-ordered Map<Integer, Integer> (Java's LinkedHashMap): put() on an existing key replaces the value
 * and keeps the key's original position. An empty IntMap plays the role of `new HashMap<Integer, Integer>()`.
 */
struct IntMap {
    std::vector<std::pair<int32_t, int32_t>> entries;

    void put(int32_t key, int32_t value) {
        for (auto& entry : entries) {
            if (entry.first == key) {
                entry.second = value;
                return;
            }
        }
        entries.emplace_back(key, value);
    }

    // Java's Map.toString: {a=1, b=2}.
    std::string toString() const {
        std::string out = "{";
        for (size_t i = 0; i < entries.size(); i++) {
            if (i > 0) {
                out += ", ";
            }
            out += std::format("{}={}", entries[i].first, entries[i].second);
        }
        out += "}";
        return out;
    }
};

static bool place(int32_t position, const std::vector<std::array<int32_t, 6>>& digitsOf,
                  const std::vector<int32_t>& scores, std::vector<int32_t>& matches, std::array<int32_t, 6>& code,
                  std::array<bool, 10>& used) {
    if (position == CODE_LENGTH) {
        for (size_t g = 0; g < scores.size(); g++) {
            if (matches[g] != scores[g]) {
                return false;
            }
        }
        return true;
    }
    const int32_t leftAfter = CODE_LENGTH - position - 1;
    const auto pos = static_cast<size_t>(position);
    for (int32_t digit = 0; digit < 10; digit++) {
        if (used[static_cast<size_t>(digit)] || (position == 0 && digit == 0)) {
            continue;
        }
        bool ok = true;
        for (size_t g = 0; g < scores.size(); g++) {
            if (digitsOf[g][pos] == digit) {
                matches[g]++;
            }
        }
        for (size_t g = 0; g < scores.size(); g++) {
            if (matches[g] > scores[g] || matches[g] + leftAfter < scores[g]) {
                ok = false;
                break;
            }
        }
        if (ok) {
            used[static_cast<size_t>(digit)] = true;
            code[pos] = digit;
            if (place(position + 1, digitsOf, scores, matches, code, used)) {
                return true;
            }
            used[static_cast<size_t>(digit)] = false;
        }
        for (size_t g = 0; g < scores.size(); g++) {
            if (digitsOf[g][pos] == digit) {
                matches[g]--;
            }
        }
    }
    return false;
}

/**
 * Backtracking over the six positions of the secret, left to right, trying each unused digit. For every guess
 * we keep how many of its digits matched so far, and abandon a partial code as soon as it cannot lead to the
 * required score: matches so far > score (already too many), or matches so far + positions left < score
 * (cannot reach the score). A complete code that survives satisfies every score. The search space is at most
 * 10*9*8*7*6*5 = 151200 codes and pruning usually cuts it far lower. The code must be a genuine six-digit
 * number: distinct digits, no leading zero.
 *
 * <p>`guesses` is a list of {guess, score} pairs (so the same guess may appear twice with
 * different scores); each guess must be a six-digit integer (100000..999999, digits may repeat in a guess)
 * and each score a count from 0 to 6, and each pair must have exactly two entries, otherwise
 * std::invalid_argument (IllegalArgumentException in Java). Returns a consistent code, or std::nullopt
 * (Java's null) if no code exists.
 *
 * <p>Time Complexity: O(10!/4! * G) worst case, a constant for the fixed code length (G guesses)
 * <p>Space Complexity: O(G)
 */
static std::optional<int32_t> findCode(const Pairs& guesses) {
    const size_t count = guesses.size();
    std::vector<std::array<int32_t, 6>> digitsOf(count);
    std::vector<int32_t> scores(count);
    for (size_t g = 0; g < count; g++) {
        const Pair& pair = guesses[g];
        if (pair.size() != 2) {
            throw std::invalid_argument("each entry must be a {guess, score} pair");
        }
        const int32_t guess = pair[0];
        const int32_t score = pair[1];
        if (guess < 100000 || guess > 999999) {
            throw std::invalid_argument(std::format("guess must be a six-digit integer, got {}", guess));
        }
        if (score < 0 || score > CODE_LENGTH) {
            throw std::invalid_argument(std::format("score must be between 0 and {}, got {}", CODE_LENGTH, score));
        }
        const std::string text = std::to_string(guess);
        for (size_t i = 0; i < 6; i++) {
            digitsOf[g][i] = text[i] - '0';
        }
        scores[g] = score;
    }

    std::vector<int32_t> matches(count, 0);
    std::array<int32_t, 6> code{};
    std::array<bool, 10> used{};
    if (!place(0, digitsOf, scores, matches, code, used)) {
        return std::nullopt;
    }
    int32_t value = 0;
    for (int32_t digit : code) {
        value = value * 10 + digit;
    }
    return value;
}

static Pairs toPairs(const IntMap& guesses) {
    Pairs pairs;
    for (const auto& entry : guesses.entries) {
        pairs.push_back(Pair{entry.first, entry.second});
    }
    return pairs;
}

/** Convenience overload taking a {guess: score} map, as in the prompt. */
static std::optional<int32_t> findCode(const IntMap& guesses) {
    return findCode(toPairs(guesses));
}

/** True if some secret code could have produced all of the scores. */
static bool isConsistent(const Pairs& guesses) {
    return findCode(guesses).has_value();
}

/** True if some secret code could have produced all of the scores (map form). */
static bool isConsistent(const IntMap& guesses) {
    return findCode(guesses).has_value();
}

static int32_t score(const std::array<int32_t, 6>& code, int32_t guess) {
    const std::string text = std::to_string(guess);
    int32_t matched = 0;
    for (size_t i = 0; i < 6; i++) {
        if (text[i] - '0' == code[i]) {
            matched++;
        }
    }
    return matched;
}

static bool bruteForce(std::array<int32_t, 6>& code, int32_t position, std::array<bool, 10>& used,
                       const Pairs& pairs) {
    if (position == CODE_LENGTH) {
        for (const Pair& pair : pairs) {
            if (score(code, pair[0]) != pair[1]) {
                return false;
            }
        }
        return true;
    }
    for (int32_t digit = position == 0 ? 1 : 0; digit < 10; digit++) {
        if (used[static_cast<size_t>(digit)]) {
            continue;
        }
        used[static_cast<size_t>(digit)] = true;
        code[static_cast<size_t>(position)] = digit;
        if (bruteForce(code, position + 1, used, pairs)) {
            return true;
        }
        used[static_cast<size_t>(digit)] = false;
    }
    return false;
}

/**
 * Independent oracle: test every code (arrangements of 6 distinct digits, no leading zero) against every
 * guess.
 */
static bool isConsistentByBruteForce(const IntMap& guesses) {
    const Pairs pairs = toPairs(guesses);
    std::array<int32_t, 6> code{};
    std::array<bool, 10> used{};
    return bruteForce(code, 0, used, pairs);
}

// --- Test Suite ---

// java.util.Random: the exact 48-bit linear congruential generator, so seeds reproduce Java's streams.
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & MASK) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & MASK;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            while (true) {
                r = u % bound;
                // Java: u - r + m < 0 detects int overflow; do the arithmetic unsigned and cast back.
                const auto sum = static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                                      + static_cast<uint32_t>(m));
                if (sum >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t MASK = (1ULL << 48) - 1;
    uint64_t seed_;
};

// Collections.shuffle(list, rng) for a random-access list.
template <typename T>
static void shuffle(std::vector<T>& v, Random& rng) {
    for (size_t i = v.size(); i > 1; i--) {
        std::swap(v[i - 1], v[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(i)))]);
    }
}

// Formats like Java's List<String>.toString: [a, b].
static std::string fmt(const std::vector<std::string>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += v[i];
    }
    out += "]";
    return out;
}

// Formats an optional Integer like a Java reference: the value, or null.
static std::string fmt(const std::optional<int32_t>& value) {
    return value.has_value() ? std::to_string(*value) : std::string("null");
}

// bad.subList(0, Math.min(limit, bad.size()))
static std::vector<std::string> firstOf(const std::vector<std::string>& v, size_t limit) {
    return std::vector<std::string>(v.begin(), v.begin() + static_cast<std::ptrdiff_t>(std::min(limit, v.size())));
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static IntMap map(const std::vector<int32_t>& keyValues) {
    IntMap result;
    for (size_t i = 0; i < keyValues.size(); i += 2) {
        result.put(keyValues[i], keyValues[i + 1]);
    }
    return result;
}

static Pairs pairs(const std::vector<int32_t>& keyValues) {
    Pairs result;
    for (size_t i = 0; i < keyValues.size(); i += 2) {
        result.push_back(Pair{keyValues[i], keyValues[i + 1]});
    }
    return result;
}

int main() {
    const IntMap first = map({175286, 2, 293416, 3, 654321, 0});
    std::optional<int32_t> result = findCode(first);
    check(1, isConsistent(first) && result.has_value(),
          "prompt example 1: consistent (123456 works) | Got: " + fmt(result));

    bool checks = result.has_value();
    if (result.has_value()) {
        std::array<int32_t, 6> code{};
        const std::string codeText = std::to_string(*result);
        std::array<bool, 10> seen{};
        bool distinct = codeText.size() == static_cast<size_t>(CODE_LENGTH);
        for (size_t i = 0; distinct && i < 6; i++) {
            code[i] = codeText[i] - '0';
            distinct = !seen[static_cast<size_t>(code[i])];
            seen[static_cast<size_t>(code[i])] = true;
        }
        for (const auto& entry : first.entries) {
            checks = checks && score(code, entry.first) == entry.second;
        }
        checks = checks && distinct;
    }
    check(2, checks, "the code returned reproduces every score and has six distinct digits | Code: " + fmt(result));

    const IntMap second = map({123456, 4, 345678, 4, 567890, 4});
    check(3, !isConsistent(second) && !findCode(second).has_value(), "prompt example 2: impossible");

    const std::optional<int32_t> perfect = findCode(map({123456, 6}));
    check(4,
          isConsistent(IntMap{}) && isConsistent(map({123456, 6})) && perfect.has_value() && *perfect == 123456,
          "no guesses, or a perfect score, are consistent");

    check(5, !isConsistent(pairs({123456, 6, 123456, 5})) && isConsistent(pairs({123456, 5})),
          "the same guess with two different scores is rejected, while a lone score of 5 is possible "
          "(the sixth digit comes from 0, 7, 8 or 9)");

    check(6, !isConsistent(map({112233, 6})) && isConsistent(map({112233, 2})),
          "a guess with repeated digits can never score 6 but can score less");

    int testNumber = 6;
    // Python also rejects a str guess and a float score; those cannot be expressed with int pairs, so they are
    // replaced by a pair of the wrong length.
    std::vector<Pairs> malformed = {pairs({12345, 1}),  pairs({1234567, 1}), pairs({123456, 7}),
                                    pairs({123456, -1}), pairs({-12345, 1})};
    malformed.push_back(Pairs{Pair{123456}});
    std::vector<std::string> errors;
    for (const Pairs& bad : malformed) {
        try {
            findCode(bad);
            errors.push_back(!bad[0].empty() ? std::to_string(bad[0][0]) : std::string("?"));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    testNumber++;
    check(testNumber, errors.empty(),
          "malformed guesses or scores raise IllegalArgumentException | Accepted: " + fmt(errors));

    Random rng(165);
    testNumber++;
    std::vector<std::string> bad;
    for (int round = 0; round < 300; round++) {
        std::array<int32_t, 6> secret{};
        secret[0] = 1 + rng.nextInt(9);
        std::vector<int32_t> pool;
        for (int32_t d = 0; d < 10; d++) {
            if (d != secret[0]) {
                pool.push_back(d);
            }
        }
        shuffle(pool, rng);
        for (size_t i = 1; i < 6; i++) {
            secret[i] = pool[i - 1];
        }
        IntMap guesses;
        const int32_t games = 1 + rng.nextInt(5);
        for (int32_t k = 0; k < games; k++) {
            int32_t guess = 1 + rng.nextInt(9);
            for (int32_t i = 1; i < CODE_LENGTH; i++) {
                guess = guess * 10 + rng.nextInt(10);
            }
            guesses.put(guess, score(secret, guess));
        }
        if (!isConsistent(guesses)) {
            bad.push_back(guesses.toString());
        }
    }
    check(testNumber, bad.empty(),
          "300 seeded random games generated from a hidden secret are all reported consistent | Bad: "
              + fmt(firstOf(bad, 1)));

    testNumber++;
    bad.clear();
    int inconsistent = 0;
    for (int round = 0; round < 40; round++) {
        IntMap guesses;
        const int32_t games = 2 + rng.nextInt(3);
        for (int32_t k = 0; k < games; k++) {
            // Java evaluates put(100000 + nextInt(900000), nextInt(6)) left to right; keep that order.
            const int32_t guess = 100000 + rng.nextInt(900000);
            const int32_t guessScore = rng.nextInt(6);
            guesses.put(guess, guessScore);
        }
        const bool expected = isConsistentByBruteForce(guesses);
        if (!expected) {
            inconsistent++;
        }
        if (isConsistent(guesses) != expected) {
            bad.push_back(guesses.toString());
        }
    }
    check(testNumber, bad.empty(),
          std::format("40 seeded random score sets (so {} are impossible) match the exhaustive check over all codes "
                      "| Bad: {}",
                      inconsistent, fmt(firstOf(bad, 1))));

    return failures > 0 ? 1 : 0;
}
