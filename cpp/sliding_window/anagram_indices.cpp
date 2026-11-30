/*
 * This problem was asked by Google.
 *
 * Given a word W and a string S, find all starting indices in S which are
 * anagrams of W.
 *
 * For example, given that W is "ab", and S is "abxaba", return 0, 3, and 4.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <stdexcept>
#include <string>
#include <vector>

/** java.util.Random: the exact 48-bit LCG so seeded streams reproduce Java's. */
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
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        } else {
            int32_t u = r;
            while (true) {
                r = u % bound;
                if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >= 0) {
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

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/**
 * Fixed-size sliding window of length len(W) over S. Keep a character count for the window and update it
 * incrementally (add the entering character, drop the leaving one) instead of recounting from scratch; the
 * window is an anagram whenever its counts equal W's. Zero counts are removed so map equality compares only
 * real entries. Characters are bytes (the strings used are ASCII; Java used UTF-16 chars).
 *
 * An empty W has no meaningful anagram positions, so it returns an empty list.
 *
 * Time Complexity: O(n * k) in the worst case where k is the number of distinct characters (each step
 * compares two small count tables)
 * Space Complexity: O(k)
 */
std::vector<int32_t> findAnagramIndices(const std::string& w, const std::string& s) {
    const std::size_t size = w.size();
    std::vector<int32_t> indices;
    if (size == 0 || size > s.size()) {
        return indices;
    }

    std::map<char, int32_t> need;
    for (std::size_t i = 0; i < size; i++) {
        need[w[i]] += 1;
    }
    std::map<char, int32_t> window;
    for (std::size_t i = 0; i < size; i++) {
        window[s[i]] += 1;
    }

    for (std::size_t start = 0; start + size <= s.size(); start++) {
        if (start > 0) {
            const char leaving = s[start - 1];
            if (--window[leaving] == 0) {
                window.erase(leaving);
            }
            window[s[start + size - 1]] += 1;
        }
        if (window == need) {
            indices.push_back(static_cast<int32_t>(start));
        }
    }
    return indices;
}

/** Independent oracle: sort every window and compare it with the sorted word. */
std::vector<int32_t> findAnagramIndicesBySorting(const std::string& w, const std::string& s) {
    std::vector<int32_t> indices;
    const std::size_t size = w.size();
    if (size == 0 || size > s.size()) {
        return indices;
    }
    std::string sortedW = w;
    std::sort(sortedW.begin(), sortedW.end());
    for (std::size_t start = 0; start + size <= s.size(); start++) {
        std::string window = s.substr(start, size);
        std::sort(window.begin(), window.end());
        if (window == sortedW) {
            indices.push_back(static_cast<int32_t>(start));
        }
    }
    return indices;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString(): [1, 2, 3]. */
static std::string fmt(const std::vector<int32_t>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(items[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::string> ws = {"ab", "aa", "abc", "", "a", "abc", "ab"};
    const std::vector<std::string> ss = {"abxaba", "aaaa", "ab", "abc", "", "cbaebabacd", "abab"};
    const std::vector<std::vector<int32_t>> expecteds = {
        {0, 3, 4},
        {0, 1, 2},           // overlapping matches
        {},                  // W longer than S
        {},
        {},
        {0, 6},
        {0, 1, 2},
    };

    int number = 0;
    for (std::size_t i = 0; i < ws.size(); i++) {
        number++;
        const std::vector<int32_t> result = findAnagramIndices(ws[i], ss[i]);
        check(number, result == expecteds[i],
            std::format("W=\"{}\", S=\"{}\" | Expected: {}, Got: {}", ws[i], ss[i], fmt(expecteds[i]), fmt(result)));
    }

    // Extra (Java): seeded random strings match the sort-every-window oracle.
    number++;
    JavaRandom rng(33);
    int32_t bad = 0;
    for (int round = 0; round < 1000; round++) {
        std::string w;
        std::string s;
        const int32_t wl = rng.nextInt(5);
        const int32_t sl = rng.nextInt(16);
        for (int32_t i = 0; i < wl; i++) {
            w += static_cast<char>('a' + rng.nextInt(3));
        }
        for (int32_t i = 0; i < sl; i++) {
            s += static_cast<char>('a' + rng.nextInt(3));
        }
        if (findAnagramIndices(w, s) != findAnagramIndicesBySorting(w, s)) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("1000 seeded random strings match sorting every window | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
