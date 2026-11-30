/*
 * This problem was asked by Facebook.
 *
 * Given a string of parentheses, find the balanced string that can be
 * produced from it using the minimum number of insertions and deletions.
 * If there are multiple solutions, return any of them.
 *
 * For example, given "(()", you could return "(())". Given "))()(", you
 * could return "()()()()"
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * Scan left to right counting currently unmatched '('. A ')' with nothing to close is a dead end that must be
 * fixed by either deleting it or inserting a '(' before it; a '(' still open at the end must be fixed by
 * deleting it or inserting a ')'. Either way each unmatched character costs exactly one edit, so the minimum
 * number of edits is (unmatched ')') + (unmatched '('), and no edit sequence can do better because every
 * unmatched character needs at least one.
 *
 * This returns the insertion-only repair, which is what the prompt's examples show ("(()" -> "(())",
 * "))()(" -> "()()()()"): insert '(' before each unmatched ')', append ')' for each unmatched '('. (The
 * deletion-only repair, dropping those characters, uses the same number of edits; see
 * min_parens_to_remove.cpp for that variant.) Any other character throws std::invalid_argument.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static std::string balanceParentheses(const std::string& s) {
    std::string result;
    int32_t openCount = 0;
    for (const char c : s) {
        if (c == '(') {
            openCount++;
        } else if (c == ')') {
            if (openCount == 0) {
                result.push_back('(');
            } else {
                openCount--;
            }
        } else {
            throw std::invalid_argument(std::string("unexpected character '") + c + "'");
        }
        result.push_back(c);
    }
    result.append(static_cast<std::size_t>(openCount), ')');
    return result;
}

/** Minimum insertions plus deletions needed to balance s (without building the string). */
static int32_t minEdits(const std::string& s) {
    int32_t openCount = 0;
    int32_t unmatchedClose = 0;
    for (const char c : s) {
        if (c == '(') {
            openCount++;
        } else if (c == ')') {
            if (openCount > 0) {
                openCount--;
            } else {
                unmatchedClose++;
            }
        } else {
            throw std::invalid_argument(std::string("unexpected character '") + c + "'");
        }
    }
    return unmatchedClose + openCount;
}

static bool isBalanced(const std::string& s) {
    int32_t depth = 0;
    for (const char c : s) {
        depth += c == '(' ? 1 : -1;
        if (depth < 0) {
            return false;
        }
    }
    return depth == 0;
}

static void build(const std::string& prefix, int32_t opened, int32_t closed, int32_t half,
                  std::vector<std::string>& out) {
    if (opened == half && closed == half) {
        out.push_back(prefix);
        return;
    }
    if (opened < half) {
        build(prefix + "(", opened + 1, closed, half, out);
    }
    if (closed < opened) {
        build(prefix + ")", opened, closed + 1, half, out);
    }
}

static int32_t lcs(const std::string& a, const std::string& b) {
    std::vector<std::vector<int32_t>> table(a.size() + 1, std::vector<int32_t>(b.size() + 1, 0));
    for (std::size_t i = 0; i < a.size(); i++) {
        for (std::size_t j = 0; j < b.size(); j++) {
            table[i + 1][j + 1] = a[i] == b[j] ? table[i][j] + 1 : std::max(table[i][j + 1], table[i + 1][j]);
        }
    }
    return table[a.size()][b.size()];
}

/**
 * Independent oracle: the insert+delete distance from s to a target t is len(s) + len(t) - 2 * LCS(s, t).
 * Take the minimum over every balanced t up to twice the length of s (more edits than that is never needed).
 */
static int32_t minEditsBruteForce(const std::string& s) {
    int32_t best = std::numeric_limits<int32_t>::max();
    const auto sLen = static_cast<int32_t>(s.size());
    for (int32_t length = 0; length <= 2 * sLen; length += 2) {
        std::vector<std::string> targets;
        if (length == 0) {
            targets.emplace_back("");
        } else {
            build("", 0, 0, length / 2, targets);
        }
        for (const std::string& t : targets) {
            best = std::min(best, sLen + static_cast<int32_t>(t.size()) - 2 * lcs(s, t));
        }
    }
    return best;
}

static bool isSubsequence(const std::string& small, const std::string& big) {
    std::size_t j = 0;
    for (std::size_t i = 0; i < big.size() && j < small.size(); i++) {
        if (big[i] == small[j]) {
            j++;
        }
    }
    return j == small.size();
}

// --- Test Suite ---

// Java's java.util.Random 48-bit LCG, so the seeded streams reproduce Java's exactly.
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
            // Java: u - r + m < 0 (int overflow) means the draw fell in the biased tail; retry.
            if (static_cast<int64_t>(u) - r + m <= std::numeric_limits<int32_t>::max()) {
                break;
            }
        }
        return r;
    }

    bool nextBoolean() { return next(1) != 0; }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

static std::string fmt(const std::vector<std::string>& v) {
    std::string out = "[";
    for (std::size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += v[i];
    }
    return out + "]";
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    std::string result = balanceParentheses("(()");
    check(1, result == "(())", std::format("prompt example | Expected: (()), Got: {}", result));

    result = balanceParentheses("))()(");
    check(2, result == "()()()()", std::format("prompt example | Expected: ()()()(), Got: {}", result));

    check(3, balanceParentheses("").empty(), "empty string");
    check(4, balanceParentheses("()()") == "()()", "already balanced is unchanged");
    check(5, balanceParentheses(")(") == "()()",
          std::format("wrong order needs two insertions | Got: {}", balanceParentheses(")(")));

    const bool ok = minEdits("(()") == 1 && minEdits("))()(") == 3 && minEdits("((((") == 4 && minEdits("))))") == 4;
    check(6, ok, "edit counts: 1, 3, 4, 4");

    try {
        balanceParentheses("(a)");
        check(7, false, "invalid character | Expected: IllegalArgumentException, Got: no exception");
    } catch (const std::invalid_argument&) {
        check(7, true, "invalid character raises IllegalArgumentException");
    }

    JavaRandom rng(26);
    std::vector<std::string> bad;
    for (int round = 0; round < 300; round++) {
        std::string s;
        const int32_t len = rng.nextInt(7);
        for (int32_t i = 0; i < len; i++) {
            s.push_back(rng.nextBoolean() ? '(' : ')');
        }
        const std::string t = balanceParentheses(s);
        const int32_t edits = static_cast<int32_t>(t.size()) - static_cast<int32_t>(s.size());
        if (!isBalanced(t) || !isSubsequence(s, t) || edits != minEdits(s) || edits != minEditsBruteForce(s)) {
            bad.push_back(s + " -> " + t);
        }
    }
    const std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(2, bad.size())));
    check(8, bad.empty(),
          std::format("300 seeded random strings: balanced, contains the original, edit count equals the "
                      "exhaustive minimum | Bad: {}",
                      fmt(badHead)));

    return failures > 0 ? 1 : 0;
}
