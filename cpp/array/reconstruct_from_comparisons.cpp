/*
 * This problem was asked by Pinterest.
 *
 * The sequence [0, 1, ..., N] has been jumbled, and the only clue you have
 * for its order is an array representing whether each number is larger or
 * smaller than the last. Given this information, reconstruct an array that
 * is consistent with it. For example, given [None, +, +, -, +], you could
 * return [1, 2, 3, 0, 4]
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

// Java's Character[] (null allowed): an optional char per position.
using Signs = std::vector<std::optional<char>>;

/**
 * Keep the pool of unused numbers as the range lo..hi. For each position look at the sign of the NEXT comparison:
 * if the next number must be larger, this position takes the smallest unused number (lo), leaving everything
 * bigger available; if the next must be smaller, it takes the largest unused number (hi). That keeps the choice
 * for the next position always possible, and the final position gets the single number left (lo == hi). The
 * input uses std::nullopt (Python's None) for the first position (nothing to compare with) and '+' (larger than
 * the previous) or '-' (smaller) afterwards.
 *
 * <p>Any consistent array is accepted by the prompt; this returns one, and not necessarily the prompt's
 * [1, 2, 3, 0, 4] (for that input it gives [0, 1, 4, 2, 3]). A consistent answer always exists. An empty array,
 * a non-null first entry, or any later entry other than '+' / '-' (including std::nullopt) throws
 * std::invalid_argument.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(n) for the result
 */
std::vector<int32_t> reconstruct(const Signs& signs) {
    const char* const message = "expected [null, then '+' or '-' for every later position]";
    if (signs.empty() || signs[0].has_value()) {
        throw std::invalid_argument(message);
    }
    for (size_t i = 1; i < signs.size(); i++) {
        if (!signs[i] || (*signs[i] != '+' && *signs[i] != '-')) {
            throw std::invalid_argument(message);
        }
    }

    int32_t low = 0;
    auto high = static_cast<int32_t>(signs.size()) - 1;
    std::vector<int32_t> result(signs.size());
    for (size_t i = 1; i < signs.size(); i++) {
        if (signs[i] == '+') {
            result[i - 1] = low;
            low++;
        } else {
            result[i - 1] = high;
            high--;
        }
    }
    result[signs.size() - 1] = low;           // low == high: the last unused number
    return result;
}

/** Independent check: a permutation of 0..N whose neighbours agree with every sign. */
bool isConsistent(const Signs& signs, const std::vector<int32_t>& arrangement) {
    std::vector<int32_t> sorted = arrangement;
    std::sort(sorted.begin(), sorted.end());
    if (sorted.size() != signs.size()) {
        return false;
    }
    for (size_t i = 0; i < sorted.size(); i++) {
        if (sorted[i] != static_cast<int32_t>(i)) {
            return false;
        }
    }
    for (size_t i = 1; i < signs.size(); i++) {
        const int32_t a = arrangement[i - 1];
        const int32_t b = arrangement[i];
        const bool good = signs[i] == '+' ? b > a : b < a;
        if (!good) {
            return false;
        }
    }
    return true;
}

// --- Test Suite ---

// Java's Arrays.toString / List.toString: [1, 2, 3]
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    out += ']';
    return out;
}

static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    out += ']';
    return out;
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's Random: the exact 48-bit LCG so the seeded streams match the Java tests.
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
            return static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java's "u - r + m < 0" int-overflow test, done on the unsigned type.
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >= 0) {
                break;
            }
        }
        return r;
    }

    bool nextBoolean() { return next(1) != 0; }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

/** Builds [null, c1, c2, ...] from the characters of rest. */
static Signs signsOf(const std::string& rest) {
    Signs out(rest.size() + 1);
    for (size_t i = 0; i < rest.size(); i++) {
        out[i + 1] = rest[i];
    }
    return out;
}

int main() {
    const Signs signs = signsOf("++-+");
    const std::vector<int32_t> result = reconstruct(signs);
    check(1, isConsistent(signs, result), std::format("prompt example gives a valid array | Got: {}", fmt(result)));
    check(2, isConsistent(signs, {1, 2, 3, 0, 4}), "the prompt's own answer [1, 2, 3, 0, 4] satisfies the checker");
    check(3, result == std::vector<int32_t>{0, 1, 4, 2, 3},
          std::format("the exact array this method builds | Expected: [0, 1, 4, 2, 3], Got: {}", fmt(result)));

    check(4, reconstruct(signsOf("")) == std::vector<int32_t>{0}, "one element");
    const std::vector<int32_t> single = reconstruct(signsOf("-"));
    check(5, single == std::vector<int32_t>{1, 0}, std::format("a single decrease | Got: {}", fmt(single)));
    const std::vector<int32_t> ups = reconstruct(signsOf("+++"));
    check(6, ups == std::vector<int32_t>{0, 1, 2, 3}, std::format("all increases | Got: {}", fmt(ups)));
    const std::vector<int32_t> downs = reconstruct(signsOf("---"));
    check(7, downs == std::vector<int32_t>{3, 2, 1, 0}, std::format("all decreases | Got: {}", fmt(downs)));

    std::vector<std::string> errors;
    const std::vector<std::string> names = {"empty", "first not null", "bad symbol", "null in the middle"};
    const std::vector<Signs> badInputs = {
        Signs{},
        Signs{'+', '+'},
        Signs{std::nullopt, '+', 'x'},
        Signs{std::nullopt, '+', std::nullopt},
    };
    for (size_t i = 0; i < badInputs.size(); i++) {
        try {
            reconstruct(badInputs[i]);
            errors.push_back(names[i]);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(8, errors.empty(), std::format("malformed input raises IllegalArgumentException | Not rejected: {}", fmt(errors)));

    JavaRandom rng(79);
    std::vector<std::string> bad;
    for (int round = 0; round < 500; round++) {
        std::string rest;
        const int32_t len = rng.nextInt(13);
        for (int32_t i = 0; i < len; i++) {
            rest += rng.nextBoolean() ? '+' : '-';
        }
        const Signs randomSigns = signsOf(rest);
        if (!isConsistent(randomSigns, reconstruct(randomSigns))) {
            bad.push_back(rest);
        }
    }
    const std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, bad.size())));
    check(9, bad.empty(),
          std::format("500 seeded random sign lists: the result is a permutation of 0..N that agrees with every sign | Bad: {}",
                      fmt(badHead)));

    return failures > 0 ? 1 : 0;
}
