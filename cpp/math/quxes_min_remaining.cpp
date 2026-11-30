/*
 * This problem was asked by Facebook.
 *
 * On a mysterious island there are creatures known as Quxes which come in
 * three colors: red, green, and blue. One power of the Qux is that if two of
 * them are standing next to each other, they can transform into a single
 * creature of the third color.
 *
 * Given N Quxes standing in a line, determine the smallest number of them
 * remaining after any possible sequence of such transformations.
 *
 * For example, given the input ['R', 'G', 'B', 'G', 'B'], it is possible to
 * end up with a single Qux through the following steps:
 *
 *         Arrangement       |   Change
 * ----------------------------------------
 * ['R', 'G', 'B', 'G', 'B'] | (R, G) -> B
 * ['B', 'B', 'G', 'B']      | (B, G) -> R
 * ['B', 'R', 'B']           | (R, B) -> G
 * ['B', 'G']                | (B, G) -> R
 * ['R']                     |
 *
 * (In C++ the line of Quxes is a std::string such as "RGBGB", one character per Qux.)
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

/**
 * Closed form, from one invariant. A transformation changes the three colour counts (R, G, B) by
 * (-1, -1, +1) in some order, so every count flips parity at once: the parities of the three counts always
 * differ from each other in the same pattern. If all three counts have the same parity, that stays true
 * after every move; one Qux left would be parities (1, 0, 0), which is impossible, so at least 2 must
 * remain. Otherwise the line can always be reduced to a single Qux.
 * Therefore, with counts r, g, b:
 * <ul>
 * <li>only one colour present (two counts are 0): nothing can combine, the answer is N;</li>
 * <li>otherwise, if r, g and b all have the same parity: 2;</li>
 * <li>otherwise: 1.</li>
 * </ul>
 * (An empty line has 0.) Characters must be 'R', 'G' or 'B', otherwise std::invalid_argument.
 *
 * <p>The answers 1 and 2 rely on a constructive argument (a mixed line can always make progress); the tests
 * confirm the whole formula against an exhaustive search of every line of up to 8 Quxes.
 *
 * <p>Time Complexity: O(N)
 * <p>Space Complexity: O(1)
 */
static int32_t minQuxesRemaining(const std::string& quxes) {
    int32_t r = 0;
    int32_t g = 0;
    int32_t b = 0;
    for (const char c : quxes) {
        switch (c) {
            case 'R':
                r++;
                break;
            case 'G':
                g++;
                break;
            case 'B':
                b++;
                break;
            default:
                throw std::invalid_argument("quxes must be 'R', 'G' or 'B'");
        }
    }
    const int32_t zeros = (r == 0 ? 1 : 0) + (g == 0 ? 1 : 0) + (b == 0 ? 1 : 0);
    if (zeros >= 2) {
        return static_cast<int32_t>(quxes.size());
    }
    if (r % 2 == g % 2 && g % 2 == b % 2) {
        return 2;
    }
    return 1;
}

static char third(char a, char b) {
    return static_cast<char>('R' + 'G' + 'B' - a - b);
}

static int32_t best(const std::string& line, std::unordered_map<std::string, int32_t>& memo) {
    const auto cached = memo.find(line);
    if (cached != memo.end()) {
        return cached->second;
    }
    int32_t smallest = static_cast<int32_t>(line.size());
    for (size_t i = 0; i + 1 < line.size(); i++) {
        if (line[i] != line[i + 1]) {
            const std::string merged = line.substr(0, i) + third(line[i], line[i + 1]) + line.substr(i + 2);
            smallest = std::min(smallest, best(merged, memo));
        }
    }
    memo[line] = smallest;
    return smallest;
}

/** Independent oracle: try every possible sequence of merges (memoised on the arrangement). */
static int32_t minQuxesRemainingBySearch(const std::string& quxes) {
    std::unordered_map<std::string, int32_t> memo;
    return best(quxes, memo);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's exact java.util.Random 48-bit LCG (only nextInt(bound) is needed). */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        if ((bound & -bound) == bound) {  // power of two
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(next(31))) >> 31);
        }
        int32_t bits = 0;
        int32_t val = 0;
        do {
            bits = next(31);
            val = bits % bound;
            // Java: bits - val + (bound - 1) < 0 detects int overflow; do it in unsigned arithmetic.
        } while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(val) +
                                      static_cast<uint32_t>(bound - 1)) < 0);
        return val;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bitCount) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bitCount)));
    }

    uint64_t seed_;
};

/** Every string over R, G, B of the given length. */
static void allLines(const std::string& prefix, size_t length, std::vector<std::string>& out) {
    if (prefix.size() == length) {
        out.push_back(prefix);
        return;
    }
    for (const char c : std::string("RGB")) {
        allLines(prefix + c, length, out);
    }
}

/** Java's List.toString for strings, e.g. [RG, GB]. */
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

static std::string fmt(const std::set<int32_t>& items) {
    std::string out = "[";
    bool first = true;
    for (const int32_t v : items) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += std::to_string(v);
    }
    return out + "]";
}

/** Java's bad.subList(0, Math.min(3, bad.size())). */
static std::vector<std::string> firstThree(const std::vector<std::string>& bad) {
    return std::vector<std::string>(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(3, bad.size())));
}

int main() {
    int32_t result = minQuxesRemaining("RGBGB");
    check(1, result == 1, std::format("prompt example reduces to a single Qux | Expected: 1, Got: {}", result));

    const std::vector<std::string> lines = {"", "R", "RRR", "RG", "RGB", "RRGG", "RRG", "RRGGBB", "RGG"};
    const std::vector<int32_t> expected = {0, 1, 3, 1, 2, 2, 1, 2, 1};
    int number = 1;
    for (size_t i = 0; i < lines.size(); i++) {
        number++;
        result = minQuxesRemaining(lines[i]);
        const int32_t oracle = minQuxesRemainingBySearch(lines[i]);
        check(number, result == expected[i] && expected[i] == oracle,
              std::format("{} | Expected: {}, Got: {}, search says: {}", lines[i].empty() ? "(empty)" : lines[i], expected[i], result, oracle));
    }

    number++;
    std::vector<std::string> bad;
    int32_t total = 0;
    for (size_t length = 0; length <= 8; length++) {
        std::vector<std::string> all;
        allLines("", length, all);
        for (const std::string& line : all) {
            total++;
            if (minQuxesRemaining(line) != minQuxesRemainingBySearch(line)) {
                bad.push_back(line);
            }
        }
    }
    check(number, bad.empty() && total == 9841,
          std::format("all {} lines of 0-8 Quxes match exhaustive search | Bad: {}", total, fmt(firstThree(bad))));

    number++;
    JavaRandom rng(110);
    bad.clear();
    for (int round = 0; round < 60; round++) {
        std::string line;
        const int32_t length = 9 + rng.nextInt(3);
        for (int32_t i = 0; i < length; i++) {
            line += std::string("RGB")[static_cast<size_t>(rng.nextInt(3))];
        }
        if (minQuxesRemaining(line) != minQuxesRemainingBySearch(line)) {
            bad.push_back(line);
        }
    }
    check(number, bad.empty(), std::format("60 seeded random lines of 9-11 Quxes also match | Bad: {}", fmt(firstThree(bad))));

    number++;
    std::vector<std::string> sixes;
    allLines("", 6, sixes);
    std::set<int32_t> results;
    for (const std::string& line : sixes) {
        results.insert(minQuxesRemaining(line));
    }
    check(number, results == std::set<int32_t>{1, 2, 6},
          std::format("on 6 Quxes the answers 1, 2 and 6 all occur | Got: {}", fmt(results)));

    number++;
    try {
        minQuxesRemaining("RX");
        check(number, false, "colour 'X' | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(number, true, "an unknown colour raises IllegalArgumentException");
    }

    return failures > 0 ? 1 : 0;
}
