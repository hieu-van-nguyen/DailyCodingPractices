/*
 * This problem was asked by Gusto.
 *
 * Implement the function `embolden(s, lst)` which takes in a string s and list of substrings lst, and wraps all substrings in s with an HTML bold tag `<b>` and `</b>`.
 *
 * If two bold tags overlap or are contiguous, they should be merged.
 *
 * For example, given `s = abcdefg` and `lst = ["bc", "ef"]`, return the string `a<b>bc</b>d<b>ef</b>g`.
 *
 * Given `s = abcdefg` and `lst = ["bcd", "def"]`, return the string `a<b>bcdef</b>g`, since they overlap
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

// Strings are ASCII here, so std::string bytes stand in for Java chars.

/**
 * Mark which characters of s must be bold, then emit one tag pair per run of marked characters:
 * 1. For every substring in lst, find every occurrence in s (overlapping occurrences included: "aa" in
 *    "aaa" occurs at 0 and 1) and mark all of its characters.
 * 2. Walk through s; each maximal run of consecutive marked characters becomes `<b>...</b>`.
 *    Overlapping substrings and substrings that touch (the end of one right next to the start of the next)
 *    form one run, so they are merged automatically, as the prompt requires.
 * Empty substrings are ignored. Matching is case sensitive.
 *
 * Time Complexity: O(n * m) for m substrings of length up to n (std::string::find is used for each start)
 * Space Complexity: O(n)
 */
static std::string embolden(const std::string& s, const std::vector<std::string>& lst) {
    std::vector<bool> bold(s.size(), false);
    for (const std::string& word : lst) {
        if (word.empty()) {
            continue;
        }
        std::size_t start = s.find(word);
        while (start != std::string::npos) {
            for (std::size_t i = start; i < start + word.size(); i++) {
                bold[i] = true;
            }
            start = s.find(word, start + 1);
        }
    }
    std::string pieces;
    for (std::size_t i = 0; i < s.size(); i++) {
        if (bold[i] && (i == 0 || !bold[i - 1])) {
            pieces += "<b>";
        }
        pieces.push_back(s[i]);
        if (bold[i] && (i == s.size() - 1 || !bold[i + 1])) {
            pieces += "</b>";
        }
    }
    return pieces;
}

/** Independent oracle: collect [start, end) intervals, merge overlapping or touching ones, then wrap them. */
static std::string emboldenByIntervals(const std::string& s, const std::vector<std::string>& lst) {
    std::vector<std::array<std::size_t, 2>> intervals;
    for (const std::string& word : lst) {
        if (!word.empty() && word.size() <= s.size()) {
            for (std::size_t i = 0; i + word.size() <= s.size(); i++) {
                if (s.compare(i, word.size(), word) == 0) {
                    intervals.push_back({i, i + word.size()});
                }
            }
        }
    }
    std::stable_sort(intervals.begin(), intervals.end(),
                     [](const std::array<std::size_t, 2>& a, const std::array<std::size_t, 2>& b) {
                         return a[0] != b[0] ? a[0] < b[0] : a[1] < b[1];
                     });
    std::vector<std::array<std::size_t, 2>> merged;
    for (const auto& interval : intervals) {
        if (!merged.empty() && interval[0] <= merged.back()[1]) {
            auto& last = merged.back();
            last[1] = std::max(last[1], interval[1]);
        } else {
            merged.push_back({interval[0], interval[1]});
        }
    }
    std::string result;
    std::size_t position = 0;
    for (const auto& interval : merged) {
        result.append(s, position, interval[0] - position);
        result += "<b>";
        result.append(s, interval[0], interval[1] - interval[0]);
        result += "</b>";
        position = interval[1];
    }
    result.append(s, position, std::string::npos);
    return result;
}

// --- Test Suite ---

/** Java's java.util.Random 48-bit LCG, so the seeded tests reproduce Java's exact streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t bits = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * bits) >> 31);
        }
        int32_t value = bits % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(value) +
                                    static_cast<uint32_t>(m)) < 0) {
            bits = next(31);
            value = bits % bound;
        }
        return value;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string randomString(JavaRandom& rng, const std::string& letters, int32_t length) {
    std::string sb;
    for (int32_t i = 0; i < length; i++) {
        sb.push_back(letters[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(letters.size())))]);
    }
    return sb;
}

/** Java's String.replace(target, "") for every occurrence. */
static std::string removeAll(std::string text, const std::string& target) {
    std::size_t at = 0;
    while ((at = text.find(target, at)) != std::string::npos) {
        text.erase(at, target.size());
    }
    return text;
}

/** Java's List<String>.toString(): [a, b]. */
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += items[i];
    }
    return out + "]";
}

int main() {
    const std::vector<std::string> strings = {"abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg", "abcdefg",
                                              "abcdefg", "aaa",     "abab",    "",        "Hello hello", "abcabc"};
    const std::vector<std::vector<std::string>> lists = {
        {"bc", "ef"},
        {"bcd", "def"},
        {"bc", "de"},   // contiguous: merged
        {},
        {"xyz"},
        {""},
        {"abcdefg"},
        {"aa"},   // overlapping occurrences of one substring
        {"ab"},
        {"a"},
        {"hello"},
        {"c", "a"}};
    const std::vector<std::string> expecteds = {"a<b>bc</b>d<b>ef</b>g", "a<b>bcdef</b>g", "a<b>bcde</b>fg", "abcdefg",
                                                "abcdefg", "abcdefg", "<b>abcdefg</b>", "<b>aaa</b>", "<b>abab</b>", "",
                                                "Hello <b>hello</b>", "<b>a</b>b<b>ca</b>b<b>c</b>"};
    int number = 0;
    for (std::size_t i = 0; i < strings.size(); i++) {
        number++;
        const std::string result = embolden(strings[i], lists[i]);
        check(number, result == expecteds[i] && result == emboldenByIntervals(strings[i], lists[i]),
              std::format("s='{}', lst={} | Expected: {}, Got: {}", strings[i], fmt(lists[i]), expecteds[i], result));
    }

    number++;
    JavaRandom rng(187);
    int32_t bad = 0;
    for (int round = 0; round < 2000; round++) {
        const std::string s = randomString(rng, "abc", rng.nextInt(15));
        std::vector<std::string> lst;
        const int32_t count = rng.nextInt(5);
        for (int32_t i = 0; i < count; i++) {
            lst.push_back(randomString(rng, "abc", rng.nextInt(4)));
        }
        const std::string result = embolden(s, lst);
        const std::string stripped = removeAll(removeAll(result, "<b>"), "</b>");
        if (result != emboldenByIntervals(s, lst) || stripped != s || result.find("</b><b>") != std::string::npos) {
            bad++;
        }
    }
    check(number, bad == 0,
          std::format("2000 seeded random strings: equals the interval-merge method, the text itself is "
                      "unchanged, and no </b><b> seam is ever left | Bad: {}",
                      bad));

    number++;
    std::string s;
    for (int32_t i = 0; i < 50'000; i++) {
        s += "ab";
    }
    const std::string result = embolden(s, {"ab", "ba"});
    check(number, result == "<b>" + s + "</b>", "100000 characters, overlapping substrings merge into one tag pair");

    return failures > 0 ? 1 : 0;
}
