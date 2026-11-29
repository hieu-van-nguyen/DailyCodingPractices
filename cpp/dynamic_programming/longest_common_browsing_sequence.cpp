/*
 * This problem was asked by Facebook.
 *
 * We have some historical clickstream data gathered from our site anonymously using cookies. The histories contain URLs that users have visited in chronological order.
 *
 * Write a function that takes two users' browsing histories as input and returns the longest contiguous sequence of URLs that appear in both.
 *
 * For example, given the following two users' histories:
 *
 * user1 = ['/home', '/register', '/login', '/user', '/one', '/two']
 * user2 = ['/home', '/red', '/login', '/user', '/one', '/pink']
 * You should return the following:
 *
 * ['/login', '/user', '/one']
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/**
 * Longest common CONTIGUOUS run (longest common substring, over URLs instead of characters). run[j] is the
 * length of the common run ending at user1[i] and user2[j]: it extends the run ending at the previous pair
 * when the two URLs match, and resets to 0 when they differ. The best length and where it ends are tracked,
 * and the run is read back from user1. Only the previous row is kept. Ties go to the run that appears first
 * in user1. Returns an empty list when the histories share no URL.
 *
 * Time Complexity: O(n * m)
 * Space Complexity: O(m)
 */
static std::vector<std::string> longestCommonSequence(const std::vector<std::string>& user1,
                                                      const std::vector<std::string>& user2) {
    size_t bestLength = 0;
    size_t bestEnd = 0;
    std::vector<size_t> previous(user2.size() + 1, 0);
    for (size_t i = 1; i <= user1.size(); i++) {
        const std::string& url = user1[i - 1];
        std::vector<size_t> current(user2.size() + 1, 0);
        for (size_t j = 1; j <= user2.size(); j++) {
            if (url == user2[j - 1]) {
                current[j] = previous[j - 1] + 1;
                if (current[j] > bestLength) {
                    bestLength = current[j];
                    bestEnd = i;
                }
            }
        }
        previous = std::move(current);
    }
    const auto first = user1.begin() + static_cast<std::ptrdiff_t>(bestEnd - bestLength);
    return std::vector<std::string>(first, first + static_cast<std::ptrdiff_t>(bestLength));
}

static bool occursIn(const std::vector<std::string>& piece, const std::vector<std::string>& history) {
    for (size_t k = 0; k + piece.size() <= history.size(); k++) {
        if (std::equal(piece.begin(), piece.end(), history.begin() + static_cast<std::ptrdiff_t>(k))) {
            return true;
        }
    }
    return false;
}

/** Independent oracle: the length of the longest user1 slice that occurs as a slice of user2. */
static int32_t longestCommonByBruteForce(const std::vector<std::string>& user1, const std::vector<std::string>& user2) {
    size_t longest = 0;
    for (size_t start = 0; start < user1.size(); start++) {
        for (size_t end = start + 1; end <= user1.size(); end++) {
            const std::vector<std::string> piece(user1.begin() + static_cast<std::ptrdiff_t>(start),
                                                 user1.begin() + static_cast<std::ptrdiff_t>(end));
            if (occursIn(piece, user2)) {
                longest = std::max(longest, piece.size());
            }
        }
    }
    return static_cast<int32_t>(longest);
}

/** java.util.Random's exact 48-bit LCG, so the seeded tests reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java's "u - r + m < 0" relies on int overflow; do it unsigned.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                return r;
            }
        }
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString(): [a, b, c]. */
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

struct HistoryCase {
    std::vector<std::string> first;
    std::vector<std::string> second;
    std::vector<std::string> expected;
};

int main() {
    const std::vector<std::string> user1 = {"/home", "/register", "/login", "/user", "/one", "/two"};
    const std::vector<std::string> user2 = {"/home", "/red", "/login", "/user", "/one", "/pink"};
    std::vector<std::string> result = longestCommonSequence(user1, user2);
    check(1, result == std::vector<std::string>{"/login", "/user", "/one"}, "prompt example | Got: " + fmt(result));

    const std::vector<HistoryCase> testCases = {
        {{}, {}, {}},
        {{"a"}, {}, {}},
        {{"a"}, {"b"}, {}},
        {{"a"}, {"a"}, {"a"}},
        {{"a", "b"}, {"b", "a"}, {"a"}},
        {{"a", "b", "c"}, {"a", "b", "c"}, {"a", "b", "c"}},
        {{"a", "b", "c", "d"}, {"b", "c"}, {"b", "c"}},
        {{"a", "x", "b", "c"}, {"a", "b", "c"}, {"b", "c"}},               // a gap breaks contiguity
        {{"a", "b", "x", "c", "d"}, {"a", "b", "y", "c", "d"}, {"a", "b"}},  // tie: the first run in user1
        {{"a", "a", "a"}, {"a", "a"}, {"a", "a"}},
    };
    int testNumber = 1;
    for (const HistoryCase& testCase : testCases) {
        testNumber++;
        result = longestCommonSequence(testCase.first, testCase.second);
        check(testNumber, result == testCase.expected,
              fmt(testCase.first) + " vs " + fmt(testCase.second) + " | Expected: " + fmt(testCase.expected)
                  + ", Got: " + fmt(result));
    }

    testNumber++;
    JavaRandom rng(191);
    const std::string alphabet = "abc";
    std::vector<std::string> bad;
    for (int round = 0; round < 1500; round++) {
        std::vector<std::string> first;
        for (int32_t i = rng.nextInt(10); i > 0; i--) {
            first.emplace_back(1, alphabet[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(alphabet.size())))]);
        }
        std::vector<std::string> second;
        for (int32_t i = rng.nextInt(10); i > 0; i--) {
            second.emplace_back(1, alphabet[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(alphabet.size())))]);
        }
        result = longestCommonSequence(first, second);
        const bool found = occursIn(result, second) && occursIn(result, first);
        if (static_cast<int32_t>(result.size()) != longestCommonByBruteForce(first, second) || !found) {
            bad.push_back(fmt(first) + " vs " + fmt(second));
        }
    }
    check(testNumber, bad.empty(),
          "1500 seeded random histories: the length equals the brute-force maximum "
          "and the run really occurs in both | Bad: " + (bad.empty() ? std::string("[]") : bad[0]));

    testNumber++;
    std::vector<std::string> first;
    std::vector<std::string> second;
    for (int i = 0; i < 1500; i++) {
        first.push_back("/page" + std::to_string(i % 50));
        second.push_back("/page" + std::to_string((i + 7) % 50));
    }
    result = longestCommonSequence(first, second);
    check(testNumber, result.size() == 1493,
          "two 1500-click histories in O(n*m) with a single row of memory | Got length "
              + std::to_string(result.size()));

    return failures > 0 ? 1 : 0;
}
