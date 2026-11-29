/*
 * This problem was asked by Apple.
 *
 * You are going on a road trip, and would like to create a suitable music
 * playlist.
 *
 * The trip will require N songs, though you only have M songs downloaded,
 * where M < N. A valid playlist should select each song at least once, and
 * guarantee a buffer of B songs between repeats.
 *
 * Given N, M, and B, determine the number of valid playlists.
 */

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <vector>

/**
 * Minimal non-negative big integer (base 1e9, little-endian limbs), just large
 * enough for this file: construction from an unsigned 64-bit value, addition,
 * multiplication by a small unsigned value, comparison and decimal printing.
 * Stands in for Java's BigInteger (only non-negative values occur here).
 */
class BigInt {
public:
    BigInt() = default;

    explicit BigInt(uint64_t value) {
        while (value > 0) {
            limbs_.push_back(static_cast<uint32_t>(value % kBase));
            value /= kBase;
        }
    }

    bool isZero() const { return limbs_.empty(); }

    BigInt add(const BigInt& other) const {
        BigInt result;
        uint64_t carry = 0;
        const size_t count = std::max(limbs_.size(), other.limbs_.size());
        for (size_t i = 0; i < count || carry > 0; i++) {
            uint64_t cur = carry;
            if (i < limbs_.size()) {
                cur += limbs_[i];
            }
            if (i < other.limbs_.size()) {
                cur += other.limbs_[i];
            }
            result.limbs_.push_back(static_cast<uint32_t>(cur % kBase));
            carry = cur / kBase;
        }
        return result;
    }

    /** Multiplies by a small factor (factor < 2^32). */
    BigInt multiply(uint32_t factor) const {
        BigInt result;
        if (factor == 0 || limbs_.empty()) {
            return result;
        }
        uint64_t carry = 0;
        for (size_t i = 0; i < limbs_.size() || carry > 0; i++) {
            uint64_t cur = carry;
            if (i < limbs_.size()) {
                cur += static_cast<uint64_t>(limbs_[i]) * factor;
            }
            result.limbs_.push_back(static_cast<uint32_t>(cur % kBase));
            carry = cur / kBase;
        }
        return result;
    }

    /** Three-way comparison: negative, zero, positive like Java's compareTo. */
    int compareTo(const BigInt& other) const {
        if (limbs_.size() != other.limbs_.size()) {
            return limbs_.size() < other.limbs_.size() ? -1 : 1;
        }
        for (size_t i = limbs_.size(); i-- > 0;) {
            if (limbs_[i] != other.limbs_[i]) {
                return limbs_[i] < other.limbs_[i] ? -1 : 1;
            }
        }
        return 0;
    }

    bool equals(const BigInt& other) const { return limbs_ == other.limbs_; }

    std::string toString() const {
        if (limbs_.empty()) {
            return "0";
        }
        std::string out = std::to_string(limbs_.back());
        for (size_t i = limbs_.size() - 1; i-- > 0;) {
            const std::string part = std::to_string(limbs_[i]);
            out += std::string(9 - part.size(), '0') + part;
        }
        return out;
    }

private:
    static constexpr uint32_t kBase = 1000000000U;
    std::vector<uint32_t> limbs_;   // no trailing zero limbs; zero is the empty vector
};

/**
 * Counts ordered playlists of N slots over M distinct songs such that
 * every song is used at least once and two plays of the same song always
 * have at least B other songs between them (so equal songs are at least
 * B + 1 positions apart).
 *
 * DP over the slots, tracking j, the number of DISTINCT songs used so far.
 * Let ways[j] count playlists of the slots filled so far that have used
 * exactly j distinct songs. The next slot is either
 *  - a song not used yet: M - j choices (from a state with j used, to
 *    j + 1 used); or
 *  - a repeat: the song must not be among the last B played. Those last
 *    B plays are B distinct songs whenever j > B (anything closer would
 *    already have broken the buffer), so there are j - B eligible songs
 *    (none if j <= B).
 * After N slots the answer is ways[M]: all M songs used. The counts are
 * exact BigInts (no modulus).
 *
 * If N < M, a playlist cannot use every song, so there are 0. Negative
 * arguments raise std::invalid_argument (Java's IllegalArgumentException).
 *
 * Time Complexity: O(N * M)
 * Space Complexity: O(M)
 */
BigInt countPlaylists(int32_t n, int32_t m, int32_t b) {
    if (n < 0 || m < 0 || b < 0) {
        throw std::invalid_argument("N, M and B must not be negative");
    }
    const auto size = static_cast<size_t>(m) + 1;
    std::vector<BigInt> ways(size);
    ways[0] = BigInt(1);
    for (int32_t slot = 0; slot < n; slot++) {
        std::vector<BigInt> next(size);
        for (int32_t used = 0; used <= m; used++) {
            const auto u = static_cast<size_t>(used);
            if (ways[u].isZero()) {
                continue;
            }
            if (used < m) {
                next[u + 1] = next[u + 1].add(ways[u].multiply(static_cast<uint32_t>(m - used)));
            }
            if (used > b) {
                next[u] = next[u].add(ways[u].multiply(static_cast<uint32_t>(used - b)));
            }
        }
        ways = std::move(next);
    }
    return ways[static_cast<size_t>(m)];
}

static int64_t enumerate(std::vector<int32_t>& playlist, size_t position, int32_t m, int32_t b) {
    if (position == playlist.size()) {
        std::vector<bool> seen(static_cast<size_t>(m), false);
        int32_t distinct = 0;
        for (const int32_t song : playlist) {
            if (!seen[static_cast<size_t>(song)]) {
                seen[static_cast<size_t>(song)] = true;
                distinct++;
            }
        }
        if (distinct != m) {
            return 0;
        }
        std::vector<int32_t> lastSeen(static_cast<size_t>(m), -1);
        for (size_t p = 0; p < playlist.size(); p++) {
            const auto song = static_cast<size_t>(playlist[p]);
            if (lastSeen[song] >= 0 && static_cast<int32_t>(p) - lastSeen[song] <= b) {
                return 0;
            }
            lastSeen[song] = static_cast<int32_t>(p);
        }
        return 1;
    }
    int64_t count = 0;
    for (int32_t song = 0; song < m; song++) {
        playlist[position] = song;
        count += enumerate(playlist, position + 1, m, b);
    }
    return count;
}

/** Independent oracle: build every sequence of N songs out of M and test the two rules directly. */
int64_t countPlaylistsByEnumeration(int32_t n, int32_t m, int32_t b) {
    std::vector<int32_t> playlist(static_cast<size_t>(n), 0);
    return enumerate(playlist, 0, m, b);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Formats a vector the way Java prints a List / Arrays.toString: [1, 2, 3]. */
template <class T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        if constexpr (std::is_same_v<T, std::string>) {
            out += v[i];
        } else {
            out += std::to_string(v[i]);
        }
    }
    return out + "]";
}

/** Java's list.subList(0, min(count, size)). */
template <class T>
static std::vector<T> head(const std::vector<T>& v, size_t count) {
    return std::vector<T>(v.begin(), v.begin() + static_cast<std::ptrdiff_t>(std::min(count, v.size())));
}

int main() {
    const std::vector<std::vector<int32_t>> testCases = {
        {3, 3, 1, 6},   // no repeats possible: every ordering of the three songs
        {3, 2, 0, 6},   // with no buffer, any sequence that uses both songs
        {3, 2, 1, 2},   // a repeat needs one song between: ABA and BAB
        {2, 3, 1, 0},   // fewer slots than songs: cannot use them all
        {0, 0, 0, 1},   // nothing to play, nothing to choose
        {4, 2, 1, 2},   // ABAB, BABA
        {4, 2, 2, 0},   // a buffer of 2 cannot be kept with only 2 songs
        {5, 3, 1, 42},
        {1, 1, 5, 1},
    };
    int testNumber = 0;
    for (const auto& tc : testCases) {
        testNumber++;
        const BigInt result = countPlaylists(tc[0], tc[1], tc[2]);
        const int64_t oracle = countPlaylistsByEnumeration(tc[0], tc[1], tc[2]);
        check(testNumber, result.equals(BigInt(static_cast<uint64_t>(tc[3]))) && tc[3] == oracle,
              std::format("N={}, M={}, B={} | Expected: {}, Got: {}, enumeration: {}", tc[0], tc[1], tc[2], tc[3],
                          result.toString(), oracle));
    }

    testNumber++;
    std::vector<std::string> bad;
    for (int32_t m = 0; m < 5; m++) {
        for (int32_t n = 0; n < 8; n++) {
            for (int32_t b = 0; b < 4; b++) {
                if (std::pow(m, n) <= 20000 &&
                    !countPlaylists(n, m, b).equals(BigInt(static_cast<uint64_t>(countPlaylistsByEnumeration(n, m, b))))) {
                    bad.push_back(std::format("({}, {}, {})", n, m, b));
                }
            }
        }
    }
    check(testNumber, bad.empty(),
          "every N < 8, M <= 4, B <= 3 (where M^N <= 20000) matches full enumeration | Bad: " + fmt(head(bad, 3)));

    testNumber++;
    bool ok = true;
    BigInt factorial(1);
    for (int32_t m = 0; m < 12; m++) {
        if (m > 0) {
            factorial = factorial.multiply(static_cast<uint32_t>(m));
        }
        for (int32_t b = 0; b < 14; b++) {
            ok &= countPlaylists(m, m, b).equals(factorial);
        }
    }
    check(testNumber, ok, "with N = M (each song exactly once) the answer is M! whatever the buffer");

    testNumber++;
    const BigInt value = countPlaylists(200, 100, 20);
    BigInt tenPow300(1);
    for (int i = 0; i < 300; i++) {
        tenPow300 = tenPow300.multiply(10);
    }
    check(testNumber, value.compareTo(tenPow300) > 0 && countPlaylists(200, 100, 20).equals(value),
          std::format("N = 200, M = 100, B = 20 is an exact {}-digit integer", value.toString().size()));

    testNumber++;
    const std::vector<std::vector<int32_t>> invalid = {{-1, 2, 1}, {3, -2, 1}, {3, 2, -1}};
    std::vector<std::string> accepted;
    for (const auto& args3 : invalid) {
        try {
            countPlaylists(args3[0], args3[1], args3[2]);
            accepted.push_back(fmt(args3));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(testNumber, accepted.empty(),
          "negative arguments raise IllegalArgumentException | Accepted: " + fmt(accepted));

    return failures > 0 ? 1 : 0;
}
