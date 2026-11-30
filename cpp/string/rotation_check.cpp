/*
 * This problem was asked by Google.
 *
 * Given two strings A and B, return whether or not A can be shifted some
 * number of times to get B.
 *
 * For example, if A is abcde and B is cdeab, return true. If A is abc and
 * B is acb, return false.
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>

/** java.util.Random: the exact 48-bit linear congruential generator, so seeds reproduce Java's streams. */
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
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r;; u = next(31)) {
                r = u % bound;
                // Java: u - r + m < 0 (int overflow wraps); done on uint32_t.
                if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) +
                                         static_cast<uint32_t>(m)) >= 0) {
                    break;
                }
            }
        }
        return r;
    }

    bool nextBoolean() { return next(1) != 0; }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/**
 * Every rotation of A appears as a contiguous substring of A + A, and every length-len(A) substring of
 * A + A is a rotation of A. So B is a rotation of A exactly when the lengths match and B occurs in A + A.
 * Zero shifts counts as "some number of times", so a string is a rotation of itself.
 *
 * Time Complexity: O(n) with a linear-time substring search (std::string::find is O(n * m) worst
 * case, typically near-linear)
 * Space Complexity: O(n)
 */
static bool canShiftTo(const std::string& a, const std::string& b) {
    return a.size() == b.size() && (a + a).find(b) != std::string::npos;
}

/** Independent oracle: try every rotation explicitly. */
static bool canShiftToByRotating(const std::string& a, const std::string& b) {
    if (a.size() != b.size()) {
        return false;
    }
    if (a.empty()) {
        return true;
    }
    for (std::size_t shift = 0; shift < a.size(); ++shift) {
        if (a.substr(shift) + a.substr(0, shift) == b) {
            return true;
        }
    }
    return false;
}

static std::string randomString(JavaRandom& rng) {
    const int32_t length = rng.nextInt(7);
    std::string sb;
    for (int32_t i = 0; i < length; ++i) {
        sb.push_back(static_cast<char>('a' + rng.nextInt(2)));
    }
    return sb;
}

static std::string rotate(const std::string& s, int32_t shift) {
    if (s.empty()) {
        return s;
    }
    shift %= static_cast<int32_t>(s.size());
    const auto cut = static_cast<std::size_t>(shift);
    return s.substr(cut) + s.substr(0, cut);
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
    const std::array<std::pair<std::string, std::string>, 8> pairs = {{
        {"abcde", "cdeab"},
        {"abc", "acb"},             // same letters, not a rotation
        {"", ""},
        {"a", "a"},
        {"abc", "abcd"},            // different lengths
        {"abab", "baba"},           // periodic string
        {"aab", "aba"},
        {"abcde", "abced"},
    }};
    const std::array<bool, 8> expecteds = {true, false, true, true, false, true, true, false};

    int testNumber = 0;
    for (std::size_t i = 0; i < pairs.size(); ++i) {
        ++testNumber;
        const bool result = canShiftTo(pairs[i].first, pairs[i].second);
        check(testNumber, result == expecteds[i],
              std::format("A='{}', B='{}' | Expected: {}, Got: {}", pairs[i].first, pairs[i].second, expecteds[i],
                          result));
    }

    ++testNumber;
    JavaRandom rng(77);
    int bad = 0;
    for (int round = 0; round < 3000; ++round) {
        const std::string a = randomString(rng);
        const std::string b = rng.nextBoolean() ? randomString(rng)
                                                : rotate(a, rng.nextInt(static_cast<int32_t>(a.size()) + 1));
        if (canShiftTo(a, b) != canShiftToByRotating(a, b)) {
            ++bad;
        }
    }
    check(testNumber, bad == 0, std::format("3000 seeded random pairs match trying every rotation | Mismatches: {}", bad));

    return failures > 0 ? 1 : 0;
}
