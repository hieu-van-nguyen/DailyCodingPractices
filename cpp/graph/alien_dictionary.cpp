/*
 * This problem was asked by Airbnb.
 *
 * You come across a dictionary of sorted words in a language you've never
 * seen before. Write a program that returns the correct order of letters in
 * this language.
 *
 * For example, given ['xww', 'wxyz', 'wxyw', 'ywx', 'ywz'], you should
 * return ['x', 'z', 'w', 'y']
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

/**
 * Each pair of ADJACENT words reveals at most one ordering fact: at the first position where they differ,
 * the letter in the earlier word comes before the letter in the later one. Letters after that position say
 * nothing. Collect these facts as edges, then topologically sort the letters (Kahn's algorithm). Letters
 * never compared with anything are still part of the language and are placed by their first appearance in
 * the words, which also decides ties between independent letters, so the output is deterministic.
 *
 * <p>Throws std::invalid_argument for an impossible dictionary: a word followed by its own proper
 * prefix ("abc" before "ab" can't be sorted), or facts that contradict each other (a cycle).
 *
 * <p>Words are treated as ASCII/byte strings (one char per letter).
 *
 * <p>Time Complexity: O(total characters)
 * <p>Space Complexity: O(alphabet size^2) in the worst case for edges
 */
std::vector<char> alienOrder(const std::vector<std::string>& words) {
    std::unordered_map<char, int32_t> position;          // first-appearance order
    std::vector<char> letters;                           // keys of `position` in insertion order
    for (const std::string& word : words) {
        for (char ch : word) {
            if (position.emplace(ch, static_cast<int32_t>(position.size())).second) {
                letters.push_back(ch);
            }
        }
    }
    std::unordered_map<char, std::unordered_set<char>> after;
    std::unordered_map<char, int32_t> inDegree;
    for (char ch : letters) {
        after[ch];
        inDegree[ch] = 0;
    }

    for (size_t i = 0; i + 1 < words.size(); i++) {
        const std::string& earlier = words[i];
        const std::string& later = words[i + 1];
        const size_t common = std::min(earlier.size(), later.size());
        bool differed = false;
        for (size_t j = 0; j < common; j++) {
            const char a = earlier[j];
            const char b = later[j];
            if (a != b) {
                if (after[a].insert(b).second) {
                    inDegree[b] += 1;
                }
                differed = true;
                break;
            }
        }
        if (!differed && earlier.size() > later.size()) {
            throw std::invalid_argument("\"" + earlier + "\" cannot come before its own prefix \"" + later + "\"");
        }
    }

    std::deque<char> queue;
    for (char ch : letters) {
        if (inDegree[ch] == 0) {
            queue.push_back(ch);
        }
    }
    std::vector<char> order;
    while (!queue.empty()) {
        const char ch = queue.front();
        queue.pop_front();
        order.push_back(ch);
        std::vector<char> successors(after[ch].begin(), after[ch].end());
        std::stable_sort(successors.begin(), successors.end(),
                         [&position](char x, char y) { return position.at(x) < position.at(y); });
        for (char next : successors) {
            inDegree[next] -= 1;
            if (inDegree[next] == 0) {
                queue.push_back(next);
            }
        }
    }

    if (order.size() != letters.size()) {
        throw std::invalid_argument("the ordering facts contradict each other");
    }
    return order;
}

/** Lexicographic comparison of the rank sequences (a shorter prefix sorts first), like Python list comparison. */
static int compareByRank(const std::string& a, const std::string& b, const std::unordered_map<char, int32_t>& rank) {
    const size_t common = std::min(a.size(), b.size());
    for (size_t i = 0; i < common; i++) {
        const int32_t ra = rank.at(a[i]);
        const int32_t rb = rank.at(b[i]);
        const int c = ra < rb ? -1 : (ra > rb ? 1 : 0);
        if (c != 0) {
            return c;
        }
    }
    return a.size() < b.size() ? -1 : (a.size() > b.size() ? 1 : 0);
}

/** Independent check: are the words in non-decreasing order when letters are ranked by order? */
bool isSortedUnder(const std::vector<std::string>& words, const std::vector<char>& order) {
    std::unordered_map<char, int32_t> rank;
    for (size_t i = 0; i < order.size(); i++) {
        rank[order[i]] = static_cast<int32_t>(i);
    }
    for (size_t i = 0; i + 1 < words.size(); i++) {
        if (compareByRank(words[i], words[i + 1], rank) > 0) {
            return false;
        }
    }
    return true;
}

// --- Test Suite ---

// Java's java.util.Random (48-bit LCG), so the seeded streams match the Java tests exactly.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        if ((bound & -bound) == bound) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(next(31))) >> 31);
        }
        int32_t bits = 0;
        int32_t val = 0;
        do {
            bits = next(31);
            val = bits % bound;
        } while (static_cast<int32_t>(static_cast<uint32_t>(bits - val) + static_cast<uint32_t>(bound - 1)) < 0);
        return val;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

// Collections.shuffle(list, rnd): for i from size down to 2, swap(i - 1, rnd.nextInt(i)).
template <class T>
static void shuffle(std::vector<T>& list, JavaRandom& rnd) {
    for (size_t i = list.size(); i > 1; i--) {
        std::swap(list[i - 1], list[static_cast<size_t>(rnd.nextInt(static_cast<int32_t>(i)))]);
    }
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

template <class E, class F>
static bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    } catch (...) {
        return false;
    }
    return false;
}

// Java's List<Character>.toString: [x, z, w, y].
static std::string fmt(const std::vector<char>& list) {
    std::string out = "[";
    for (size_t i = 0; i < list.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += list[i];
    }
    return out + "]";
}

static std::vector<char> chars(const std::string& s) {
    return std::vector<char>(s.begin(), s.end());
}

int main() {
    const std::vector<std::string> words = {"xww", "wxyz", "wxyw", "ywx", "ywz"};
    std::vector<char> result = alienOrder(words);
    check(1, result == chars("xzwy"), "prompt example | Expected: [x, z, w, y], Got: " + fmt(result));

    check(2, alienOrder({}).empty(), "no words");
    check(3, alienOrder({"abc"}) == chars("abc"), "one word: letters in order of appearance");

    const std::vector<std::string> classic = {"wrt", "wrf", "er", "ett", "rftt"};
    result = alienOrder(classic);
    const bool ok = result == chars("wertf") && isSortedUnder(classic, result);
    check(4, ok, "classic example | Expected: [w, e, r, t, f], Got: " + fmt(result));

    result = alienOrder({"abc", "abd"});
    check(5, result == chars("abcd"), "only c < d is known; the rest keeps first-appearance order | Got: " + fmt(result));

    result = alienOrder({"ab", "abc"});
    check(6, result == chars("abc"), "a prefix may come before the longer word | Got: " + fmt(result));

    const std::vector<std::string> names = {"a word before its own prefix", "a cycle (a < b < a)",
                                            "a three-letter cycle"};
    const std::vector<std::vector<std::string>> impossible = {{"abc", "ab"}, {"ab", "ba", "ab"}, {"a", "b", "c", "a"}};
    for (size_t i = 0; i < impossible.size(); i++) {
        const bool threw = throwsAs<std::invalid_argument>([&] { alienOrder(impossible[i]); });
        check(7 + static_cast<int>(i), threw, names[i] + " raises IllegalArgumentException");
    }

    JavaRandom rng(45);
    int bad = 0;
    for (int round = 0; round < 400; round++) {
        std::vector<char> shuffled = chars("abcdef");
        shuffle(shuffled, rng);
        const int32_t alphabetSize = rng.nextInt(6) + 1;
        const std::vector<char> alphabet(shuffled.begin(), shuffled.begin() + alphabetSize);
        std::unordered_map<char, int32_t> rank;
        for (size_t i = 0; i < alphabet.size(); i++) {
            rank[alphabet[i]] = static_cast<int32_t>(i);
        }
        std::vector<std::string> sortedWords;             // insertion-ordered set (Java LinkedHashSet)
        std::unordered_set<std::string> generated;
        const int32_t wordCount = rng.nextInt(9);
        for (int32_t w = 0; w < wordCount; w++) {
            std::string sb;
            const int32_t len = rng.nextInt(4) + 1;
            for (int32_t c = 0; c < len; c++) {
                sb += alphabet[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(alphabet.size())))];
            }
            if (generated.insert(sb).second) {
                sortedWords.push_back(sb);
            }
        }
        std::stable_sort(sortedWords.begin(), sortedWords.end(),
                         [&rank](const std::string& x, const std::string& y) { return compareByRank(x, y, rank) < 0; });
        const std::vector<char> order = alienOrder(sortedWords);
        std::set<char> used;
        for (const std::string& w : sortedWords) {
            for (char ch : w) {
                used.insert(ch);
            }
        }
        std::vector<char> sortedOrder(order);
        std::sort(sortedOrder.begin(), sortedOrder.end());
        if (sortedOrder != std::vector<char>(used.begin(), used.end()) || !isSortedUnder(sortedWords, order)) {
            bad++;
        }
    }
    check(10, bad == 0,
          std::format("400 seeded random dictionaries: the order contains every letter and sorts the words | Bad: {}",
                      bad));

    return failures > 0 ? 1 : 0;
}
