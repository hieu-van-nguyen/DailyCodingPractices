/*
 * This problem was asked by Bloomberg.
 *
 * Determine whether there exists a one-to-one character mapping from one
 * string s1 to another s2.
 *
 * For example, given s1 = abc and s2 = bcd, return true since we can map a
 * to b, b to c, and c to d.
 *
 * Given s1 = foo and s2 = bar, return false since the o cannot map to two
 * characters
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace {

// Java's java.util.Random (48-bit LCG), so the seeded streams match Java exactly.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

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
            for (;;) {
                r = u % bound;
                const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(t) >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

// Decodes a (valid) UTF-8 string into Unicode code points, the counterpart of String.codePoints().
std::vector<int32_t> codePoints(const std::string& s) {
    std::vector<int32_t> result;
    for (size_t i = 0; i < s.size();) {
        const auto lead = static_cast<unsigned char>(s[i]);
        size_t length = 1;
        uint32_t cp = lead;
        if (lead >= 0xF0) {
            length = 4;
            cp = lead & 0x07U;
        } else if (lead >= 0xE0) {
            length = 3;
            cp = lead & 0x0FU;
        } else if (lead >= 0xC0) {
            length = 2;
            cp = lead & 0x1FU;
        }
        for (size_t k = 1; k < length && i + k < s.size(); ++k) {
            cp = (cp << 6) | (static_cast<unsigned char>(s[i + k]) & 0x3FU);
        }
        i += length;
        result.push_back(static_cast<int32_t>(cp));
    }
    return result;
}

}  // namespace

/**
 * Walk both strings together, recording the forward mapping (s1 char to s2 char) and the reverse mapping
 * (s2 char to s1 char). Both must stay consistent: a character may never map to two different characters
 * (foo to bar fails on the second 'o'), and two different characters may never map to the same one (ab to cc
 * fails, since "one-to-one" also forbids merging). Strings of different lengths can't be mapped position by
 * position. Characters are Unicode code points (UTF-8 input is decoded).
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(k), k = distinct characters
 */
static bool hasOneToOneMapping(const std::string& s1, const std::string& s2) {
    const std::vector<int32_t> a = codePoints(s1);
    const std::vector<int32_t> b = codePoints(s2);
    if (a.size() != b.size()) {
        return false;
    }

    std::unordered_map<int32_t, int32_t> forward;
    std::unordered_map<int32_t, int32_t> backward;
    for (size_t i = 0; i < a.size(); ++i) {
        const auto mapped = forward.try_emplace(a[i], b[i]);  // putIfAbsent
        if (!mapped.second && mapped.first->second != b[i]) {
            return false;
        }
        const auto source = backward.try_emplace(b[i], a[i]);
        if (!source.second && source.first->second != a[i]) {
            return false;
        }
    }
    return true;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Independent oracle: both strings follow the same first-occurrence pattern. */
static std::string pattern(const std::string& s) {
    std::unordered_map<int32_t, int32_t> firstSeen;
    std::string sb;
    for (int32_t cp : codePoints(s)) {
        auto found = firstSeen.find(cp);
        if (found == firstSeen.end()) {
            const auto id = static_cast<int32_t>(firstSeen.size());
            found = firstSeen.emplace(cp, id).first;
        }
        sb += std::to_string(found->second) + ',';
    }
    return sb;
}

struct TestCase {
    std::string s1;
    std::string s2;
    bool expected;
};

int main() {
    const std::vector<TestCase> testCases = {
        {"abc", "bcd", true},
        {"foo", "bar", false},          // 'o' would map to both 'a' and 'r'
        {"egg", "add", true},
        {"ab", "cc", false},            // two characters can't map to one
        {"aa", "bb", true},
        {"", "", true},
        {"abc", "ab", false},           // lengths differ
        {"a", "a", true},               // identity mapping
        {"paper", "title", true},
        {"badc", "baba", false},
        {"ab", "ba", true},             // a swap is still one-to-one
    };

    int number = 0;
    for (const TestCase& testCase : testCases) {
        ++number;
        const bool result = hasOneToOneMapping(testCase.s1, testCase.s2);
        check(number, result == testCase.expected,
              std::format("s1=\"{}\", s2=\"{}\" | Expected: {}, Got: {}", testCase.s1, testCase.s2, testCase.expected,
                          result));
    }

    // Extra (Java-only) checks: supplementary characters count as one character, and random strings agree with
    // the first-occurrence-pattern oracle.
    ++number;
    const std::string smileA = "\U0001F600";
    const std::string smileB = "\U0001F601";
    check(number,
          hasOneToOneMapping(smileA + smileB, "ab") && !hasOneToOneMapping(smileA + smileB, "aa")
              && !hasOneToOneMapping(smileA + smileA, "ab") && !hasOneToOneMapping(smileA, "ab"),
          "emoji count as single characters (they share a high surrogate)");

    ++number;
    JavaRandom rng(58);
    int32_t bad = 0;
    int32_t trues = 0;
    for (int round = 0; round < 3000; ++round) {
        const int32_t length = rng.nextInt(7);
        std::string x;
        std::string y;
        for (int32_t i = 0; i < length; ++i) {
            x += static_cast<char>('a' + rng.nextInt(3));
            y += static_cast<char>('p' + rng.nextInt(3));
        }
        const bool oracle = pattern(x) == pattern(y);
        trues += oracle ? 1 : 0;
        if (hasOneToOneMapping(x, y) != oracle) {
            ++bad;
        }
    }
    check(number, bad == 0 && trues > 100,
          std::format("3000 seeded random string pairs agree with the first-occurrence-pattern oracle ({} isomorphic) "
                      "| Mismatches: {}",
                      trues, bad));

    return failures > 0 ? 1 : 0;
}
