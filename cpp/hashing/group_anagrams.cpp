/*
 * This problem was asked by Robinhood.
 *
 * Given an array of strings, group anagrams together.
 *
 * For example, given the following array:
 *
 * ["eat", "ate", "apt", "pat", "tea", "now"]
 *
 * Return:
 *
 * [["eat", "ate", "tea"],
 *  ["apt", "pat"],
 *  ["now"]]
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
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

// Collections.shuffle(list, rnd): for i from size down to 2, swap(i - 1, nextInt(i)).
template <typename T>
void shuffle(std::vector<T>& list, JavaRandom& rnd) {
    for (auto i = static_cast<int32_t>(list.size()); i > 1; --i) {
        std::swap(list[static_cast<size_t>(i - 1)], list[static_cast<size_t>(rnd.nextInt(i))]);
    }
}

// UTF-8 <-> code points (input is assumed to be valid UTF-8); letters are Unicode code points.
std::vector<char32_t> decodeUtf8(const std::string& s) {
    std::vector<char32_t> result;
    for (size_t i = 0; i < s.size();) {
        const auto lead = static_cast<unsigned char>(s[i]);
        size_t length = 1;
        char32_t cp = lead;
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
        result.push_back(cp);
    }
    return result;
}

void appendCodePoint(std::string& out, char32_t cp) {
    if (cp < 0x80) {
        out += static_cast<char>(cp);
    } else if (cp < 0x800) {
        out += static_cast<char>(0xC0U | (cp >> 6));
        out += static_cast<char>(0x80U | (cp & 0x3FU));
    } else if (cp < 0x10000) {
        out += static_cast<char>(0xE0U | (cp >> 12));
        out += static_cast<char>(0x80U | ((cp >> 6) & 0x3FU));
        out += static_cast<char>(0x80U | (cp & 0x3FU));
    } else {
        out += static_cast<char>(0xF0U | (cp >> 18));
        out += static_cast<char>(0x80U | ((cp >> 12) & 0x3FU));
        out += static_cast<char>(0x80U | ((cp >> 6) & 0x3FU));
        out += static_cast<char>(0x80U | (cp & 0x3FU));
    }
}

}  // namespace

/**
 * Two words are anagrams exactly when they have the same letters in some order, i.e. the same sorted
 * letters. Use the sorted letters as a map key and collect words under it. An insertion-ordered map (a vector of
 * groups plus a key -> position index) keeps insertion order, so groups appear in the order their first word
 * appeared and words inside a group keep input order: for the prompt's list this reproduces its answer
 * exactly. Repeated words are kept (each occurrence is listed). Matching is case sensitive. Letters are Unicode
 * code points.
 *
 * <p>Time Complexity: O(n * k log k) for n words of length up to k
 * <p>Space Complexity: O(n * k)
 */
static std::vector<std::vector<std::string>> groupAnagrams(const std::vector<std::string>& words) {
    std::unordered_map<std::string, size_t> position;
    std::vector<std::vector<std::string>> groups;
    for (const std::string& word : words) {
        std::vector<char32_t> letters = decodeUtf8(word);
        std::sort(letters.begin(), letters.end());
        std::string key;
        for (char32_t cp : letters) {
            appendCodePoint(key, cp);
        }
        const auto inserted = position.try_emplace(key, groups.size());
        if (inserted.second) {
            groups.emplace_back();
        }
        groups[inserted.first->second].push_back(word);
    }
    return groups;
}

/**
 * Same grouping with an O(k) key per word instead of sorting: a map of letter counts (for any characters, a
 * sorted map of code point to count). Used as the independent check.
 */
static std::vector<std::vector<std::string>> groupAnagramsByCounts(const std::vector<std::string>& words) {
    std::map<std::map<char32_t, int32_t>, size_t> position;
    std::vector<std::vector<std::string>> groups;
    for (const std::string& word : words) {
        std::map<char32_t, int32_t> counts;
        for (char32_t cp : decodeUtf8(word)) {
            counts[cp] += 1;
        }
        const auto inserted = position.try_emplace(counts, groups.size());
        if (inserted.second) {
            groups.emplace_back();
        }
        groups[inserted.first->second].push_back(word);
    }
    return groups;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::string& s) {
    return s;
}

// Java's List.toString(): [a, b, c] (nested lists work too).
template <typename T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        out += (i > 0 ? ", " : "") + fmt(v[i]);
    }
    return out + "]";
}

static std::string sortedLetters(const std::string& word) {
    std::string letters = word;
    std::sort(letters.begin(), letters.end());
    return letters;
}

int main() {
    using Groups = std::vector<std::vector<std::string>>;
    const std::vector<std::string> words = {"eat", "ate", "apt", "pat", "tea", "now"};
    Groups result = groupAnagrams(words);
    check(1, result == Groups{{"eat", "ate", "tea"}, {"apt", "pat"}, {"now"}}, "prompt example | Got: " + fmt(result));

    const std::vector<std::vector<std::string>> itemsList = {
        {}, {"a"}, {"", ""}, {"ab", "ba", "ab"}, {"abc", "abd"}, {"Ab", "bA", "ab"}, {"aab", "aba", "abb"}};
    const std::vector<Groups> expecteds = {
        {}, {{"a"}}, {{"", ""}}, {{"ab", "ba", "ab"}}, {{"abc"}, {"abd"}}, {{"Ab", "bA"}, {"ab"}},
        {{"aab", "aba"}, {"abb"}}};
    int testNumber = 1;
    for (size_t i = 0; i < itemsList.size(); ++i) {
        ++testNumber;
        const std::vector<std::string>& items = itemsList[i];
        const Groups& expected = expecteds[i];
        result = groupAnagrams(items);
        check(testNumber, result == expected && expected == groupAnagramsByCounts(items),
              fmt(items) + " | Expected: " + fmt(expected) + ", Got: " + fmt(result));
    }

    ++testNumber;
    JavaRandom rng(195);
    Groups bad;
    for (int round = 0; round < 1500; ++round) {
        std::vector<std::string> items;
        const int32_t count = rng.nextInt(13);
        for (int32_t w = 0; w < count; ++w) {
            std::string word;
            const int32_t length = rng.nextInt(5);
            for (int32_t c = 0; c < length; ++c) {
                word += "abc"[rng.nextInt(3)];
            }
            items.push_back(word);
        }
        result = groupAnagrams(items);
        std::vector<std::string> flat;
        bool sameGroupOk = true;
        std::unordered_set<std::string> keys;
        for (const auto& group : result) {
            flat.insert(flat.end(), group.begin(), group.end());
            for (const std::string& w : group) {
                sameGroupOk &= sortedLetters(w) == sortedLetters(group[0]);
            }
            keys.insert(sortedLetters(group[0]));
        }
        std::vector<std::string> sortedItems = items;
        std::sort(flat.begin(), flat.end());
        std::sort(sortedItems.begin(), sortedItems.end());
        const bool distinctGroupsOk = keys.size() == result.size();
        if (result != groupAnagramsByCounts(items) || flat != sortedItems || !sameGroupOk || !distinctGroupsOk) {
            bad.push_back(items);
        }
    }
    const Groups badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(1, bad.size())));
    check(testNumber, bad.empty(),
          "1500 seeded random word lists: every word appears once, each group holds true anagrams, no two groups are "
          "anagrams of each other, and the count-key method agrees | Bad: "
              + fmt(badHead));

    ++testNumber;
    std::vector<std::string> many;
    for (int32_t i = 0; i < 50'000; ++i) {
        std::vector<char> letters;
        for (char c : std::string("abcdefghij")) {
            letters.push_back(c);
        }
        JavaRandom shuffleRng(i % 500);
        shuffle(letters, shuffleRng);
        std::string word;
        for (size_t j = 0; j < 6; ++j) {
            word += letters[j];
        }
        many.push_back(word);
    }
    size_t placed = 0;
    for (const auto& group : groupAnagrams(many)) {
        placed += group.size();
    }
    check(testNumber, placed == 50'000, "50000 words are all placed");

    return failures > 0 ? 1 : 0;
}
