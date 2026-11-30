/*
 * This problem was asked by Yahoo.
 *
 * You are given a string of length N and a parameter k. The string can be
 * manipulated by taking one of the first k letters and moving it to the end.
 *
 * Write a program to determine the lexicographically smallest string that can
 * be created after an unlimited number of moves.
 *
 * For example, suppose we are given the string daily and k = 1. The best we
 * can create in this case is ailyd
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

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

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/**
 * Two cases.
 * - k = 1: the only move takes the FIRST letter to the end, i.e. a rotation, and repeated moves reach every
 *   rotation. So the answer is the smallest rotation. It is found in linear time with the classic
 *   two-candidate scan (like comparing two rotation starts i and j and skipping ahead past a common prefix).
 * - k >= 2: any letter among the first two can be sent to the end, which is enough to perform an
 *   adjacent swap anywhere (rotate so the pair sits at the front, send them to the end in the order wanted,
 *   rotate back), so every permutation is reachable and the answer is just the letters sorted. A larger k only
 *   adds moves.
 *
 * k larger than the string is treated as the string's length. k < 1 throws std::invalid_argument.
 * Characters are compared as unsigned bytes (the text is ASCII, so this equals Java's UTF-16 unit order).
 *
 * Time Complexity: O(N) for k = 1, O(N log N) for k >= 2
 * Space Complexity: O(N)
 */
static std::string smallestString(const std::string& text, int32_t k) {
    if (k < 1) {
        throw std::invalid_argument("k must be at least 1");
    }
    const auto n = static_cast<int32_t>(text.size());
    if (n < 2) {
        return text;
    }
    if (k >= 2) {
        std::string letters = text;
        std::sort(letters.begin(), letters.end(),
                  [](char a, char b) { return static_cast<unsigned char>(a) < static_cast<unsigned char>(b); });
        return letters;
    }

    int32_t i = 0;
    int32_t j = 1;
    int32_t length = 0;                         // candidate starts i and j, `length` matched characters so far
    while (i < n && j < n && length < n) {
        const auto a = static_cast<unsigned char>(text[static_cast<std::size_t>((i + length) % n)]);
        const auto b = static_cast<unsigned char>(text[static_cast<std::size_t>((j + length) % n)]);
        if (a == b) {
            ++length;
            continue;
        }
        if (a > b) {
            i += length + 1;
        } else {
            j += length + 1;
        }
        if (i == j) {
            ++j;
        }
        length = 0;
    }
    const auto start = static_cast<std::size_t>(std::min(i, j));
    return text.substr(start) + text.substr(0, start);
}

/** Independent oracle: breadth-first search over every string reachable by the moves. */
static std::string smallestStringBySearch(const std::string& text, int32_t k) {
    std::unordered_set<std::string> seen;
    seen.insert(text);
    std::vector<std::string> frontier;
    frontier.push_back(text);
    while (!frontier.empty()) {
        std::vector<std::string> next;
        for (const std::string& current : frontier) {
            const std::size_t limit = std::min(static_cast<std::size_t>(k), current.size());
            for (std::size_t index = 0; index < limit; ++index) {
                std::string moved = current.substr(0, index) + current.substr(index + 1) + current[index];
                if (seen.insert(moved).second) {
                    next.push_back(std::move(moved));
                }
            }
        }
        frontier = std::move(next);
    }
    std::string best = text;
    for (const std::string& s : seen) {
        if (s.compare(best) < 0) {
            best = s;
        }
    }
    return best;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString() of the first `limit` strings: [a, b]. */
static std::string fmtFirst(const std::vector<std::string>& values, std::size_t limit) {
    std::string out = "[";
    const std::size_t shown = std::min(limit, values.size());
    for (std::size_t i = 0; i < shown; ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

int main() {
    std::string result = smallestString("daily", 1);
    check(1, result == "ailyd", "prompt example: daily, k = 1 | Expected: ailyd, Got: " + result);

    result = smallestString("daily", 2);
    check(2, result == "adily", "k = 2 allows any order: the letters sorted | Expected: adily, Got: " + result);

    const std::vector<std::string> texts = {"", "a", "ba", "cba", "cba", "aaaa", "abab", "baba", "zzza", "dcba"};
    const std::vector<int32_t> ks = {1, 1, 1, 1, 2, 1, 1, 1, 1, 100};
    const std::vector<std::string> expecteds = {"", "a", "ab", "acb", "abc", "aaaa", "abab", "abab", "azzz", "abcd"};
    int testNumber = 2;
    for (std::size_t i = 0; i < texts.size(); ++i) {
        ++testNumber;
        result = smallestString(texts[i], ks[i]);
        const int32_t searchK = std::min(ks[i], std::max(static_cast<int32_t>(texts[i].size()), 1));
        const bool ok = result == expecteds[i] && expecteds[i] == smallestStringBySearch(texts[i], searchK);
        check(testNumber, ok,
              std::format("'{}', k={} | Expected: '{}', Got: '{}'", texts[i], ks[i], expecteds[i], result));
    }

    ++testNumber;
    bool rejected = false;
    try {
        (void)smallestString("abc", 0);
    } catch (const std::invalid_argument&) {
        rejected = true;
    }
    check(testNumber, rejected, "k < 1 raises IllegalArgumentException");

    ++testNumber;
    JavaRandom rng(154);
    std::vector<std::string> bad;
    for (int round = 0; round < 1500; ++round) {
        const int32_t alphabet = 1 + rng.nextInt(3);
        std::string text;
        const int32_t length = rng.nextInt(8);
        for (int32_t i = 0; i < length; ++i) {
            text.push_back(static_cast<char>('a' + rng.nextInt(alphabet)));
        }
        const int32_t k = 1 + rng.nextInt(4);
        if (smallestString(text, k) != smallestStringBySearch(text, k)) {
            bad.push_back(text + "/" + std::to_string(k));
        }
    }
    check(testNumber, bad.empty(),
          "1500 seeded random strings and values of k match the exhaustive search over reachable strings | Bad: " +
              fmtFirst(bad, 2));

    ++testNumber;
    std::string big;
    for (int i = 0; i < 200'000; ++i) {
        big.push_back(static_cast<char>('a' + rng.nextInt(2)));
    }
    const std::string rotation = smallestString(big, 1);
    check(testNumber,
          rotation.size() == big.size() && (big + big).find(rotation) != std::string::npos &&
              rotation.compare(big) <= 0,
          "200000 characters, k = 1, in linear time: a rotation no larger than the original");

    return failures > 0 ? 1 : 0;
}
