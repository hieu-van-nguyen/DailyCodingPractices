/*
 * This problem was asked by Quora.
 *
 * Word sense disambiguation is the problem of determining which sense a word
 * takes on in a particular setting, if that word has multiple meanings. For
 * example, in the sentence "I went to get money from the bank", bank probably
 * means the place where people deposit money, not the land beside a river or
 * lake.
 *
 * Suppose you are given a list of meanings for several words, formatted like
 * so:
 *
 * {
 *     "word_1": ["meaning one", "meaning two", ...],
 *     ...
 *     "word_n": ["meaning one", "meaning two", ...]
 * }
 *
 * Given a sentence, most of whose words are contained in the meaning list
 * above, create an algorithm that determines the likely sense of each possibly
 * ambiguous word.
 *
 * (In C++ the meaning list is an insertion-ordered vector of (word, meanings)
 * pairs, standing in for Java's LinkedHashMap<String, List<String>>.)
 */

#include <algorithm>
#include <cstddef>
#include <format>
#include <iostream>
#include <optional>
#include <set>
#include <string>
#include <string_view>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

// Text is handled as ASCII bytes; every byte outside [a-z0-9'] separates words.

using MeaningList = std::vector<std::string>;
// LinkedHashMap<String, List<String>>: insertion-ordered (key, value) pairs.
using Meanings = std::vector<std::pair<std::string, MeaningList>>;
// LinkedHashMap<String, String>: insertion-ordered (word, chosen meaning) pairs.
using Decisions = std::vector<std::pair<std::string, std::string>>;

// LinkedHashMap.put: replaces the value in place if the key exists, else appends.
template <class Map, class V>
static void put(Map& map, const std::string& key, V value) {
    for (auto& entry : map) {
        if (entry.first == key) {
            entry.second = std::move(value);
            return;
        }
    }
    map.emplace_back(key, std::move(value));
}

static std::optional<std::string> get(const Decisions& map, const std::string& key) {
    for (const auto& entry : map) {
        if (entry.first == key) {
            return entry.second;
        }
    }
    return std::nullopt;
}

static std::string toLowerAscii(const std::string& s) {
    std::string out = s;
    for (char& c : out) {
        if (c >= 'A' && c <= 'Z') {
            c = static_cast<char>(c - 'A' + 'a');
        }
    }
    return out;
}

static const std::unordered_set<std::string> STOP_WORDS = {
    "a", "an", "the", "of", "to", "in", "on", "at", "by", "for", "with", "from", "and", "or", "but", "is", "are",
    "was", "were", "be", "been", "am", "i", "you", "he", "she", "it", "we", "they", "my", "your", "his", "her",
    "its", "our", "their", "this", "that", "these", "those", "as", "if", "then", "so", "not", "no", "do", "does",
    "did", "have", "has", "had"};

static bool isWordChar(char c) {
    return (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '\'';
}

// Equivalent of finding every match of the regex [a-z0-9']+ in the lower-cased text.
static std::vector<std::string> tokenize(const std::string& text) {
    std::vector<std::string> words;
    const std::string lower = toLowerAscii(text);
    std::size_t i = 0;
    while (i < lower.size()) {
        if (!isWordChar(lower[i])) {
            ++i;
            continue;
        }
        std::size_t start = i;
        while (i < lower.size() && isWordChar(lower[i])) {
            ++i;
        }
        words.push_back(lower.substr(start, i - start));
    }
    return words;
}

static std::set<std::string> contentWords(const std::vector<std::string>& words) {
    std::set<std::string> result;
    for (const std::string& word : words) {
        if (!STOP_WORDS.contains(word)) {
            result.insert(word);
        }
    }
    return result;
}

/**
 * A simplified Lesk algorithm. A word's sense is judged by the company it keeps: for every ambiguous word of
 * the sentence, score each of its meanings by how many content words (everything except common function
 * words like "the" and "of") the meaning's text shares with the REST of the sentence, and pick the meaning
 * with the highest overlap. The word being decided is excluded from its own context, but other ambiguous
 * words count, so "bank" is helped by "money" and "deposit".
 *
 * Ties (including no overlap at all) go to the FIRST listed meaning, so list the most common sense first,
 * the usual dictionary convention.
 *
 * `meanings` maps word to a list of meaning texts; matching is case-insensitive. Returns a map (in
 * order of first occurrence in the sentence) from word to chosen meaning for the words of the sentence that
 * appear in `meanings` (words with an empty list of meanings are skipped; a word appearing twice is
 * decided once).
 *
 * Time Complexity: O(W * M * L) for W sentence words, M meanings each, L words per meaning
 * Space Complexity: O(L)
 */
static Decisions disambiguate(const std::string& sentence, const Meanings& meanings) {
    std::unordered_map<std::string, MeaningList> table;
    for (const auto& entry : meanings) {
        if (!entry.second.empty()) {
            table[toLowerAscii(entry.first)] = entry.second;
        }
    }
    const std::vector<std::string> words = tokenize(sentence);
    Decisions chosen;
    for (std::size_t position = 0; position < words.size(); ++position) {
        const std::string& word = words[position];
        if (!table.contains(word) || get(chosen, word).has_value()) {
            continue;
        }
        std::vector<std::string> rest(words.begin(), words.begin() + static_cast<std::ptrdiff_t>(position));
        rest.insert(rest.end(), words.begin() + static_cast<std::ptrdiff_t>(position) + 1, words.end());
        const std::set<std::string> context = contentWords(rest);
        int bestScore = -1;
        std::string bestMeaning;
        for (const std::string& meaning : table.at(word)) {
            int overlap = 0;
            for (const std::string& w : contentWords(tokenize(meaning))) {
                if (context.contains(w)) {
                    ++overlap;
                }
            }
            if (overlap > bestScore) {
                bestScore = overlap;
                bestMeaning = meaning;
            }
        }
        chosen.emplace_back(word, bestMeaning);
    }
    return chosen;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List.toString(): [a, b, c]
static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    out += "]";
    return out;
}

// Java's Map.toString(): {a=1, b=2}
static std::string fmt(const Decisions& map) {
    std::string out = "{";
    for (std::size_t i = 0; i < map.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += map[i].first + "=" + map[i].second;
    }
    out += "}";
    return out;
}

static std::vector<std::string> keysOf(const Decisions& map) {
    std::vector<std::string> keys;
    for (const auto& entry : map) {
        keys.push_back(entry.first);
    }
    return keys;
}

// Java's String.valueOf(possibly null String).
static std::string str(const std::optional<std::string>& s) {
    return s.has_value() ? *s : std::string("null");
}

// result.get(key).startsWith(prefix); a missing key would be a NullPointerException in Java, here: false.
static bool startsWith(const std::optional<std::string>& s, std::string_view prefix) {
    return s.has_value() && std::string_view(*s).starts_with(prefix);
}

int main() {
    Meanings meanings;
    put(meanings, "bank", MeaningList{"a financial institution where people deposit and borrow money",
                                      "the land beside a river or lake"});
    put(meanings, "bat", MeaningList{"a flying nocturnal mammal that lives in caves",
                                     "a wooden club used to hit the ball in baseball"});
    put(meanings, "spring", MeaningList{"the season after winter with new flowers",
                                        "a coiled piece of metal that returns to its shape",
                                        "a source of water from the ground"});
    put(meanings, "money", MeaningList{"currency used to buy things"});

    Decisions result = disambiguate("I went to get money from the bank", meanings);
    check(1, startsWith(get(result, "bank"), "a financial institution"),
          "prompt example: bank next to money means the financial institution | Got: " + str(get(result, "bank")));

    result = disambiguate("We sat on the bank of the river and watched the lake", meanings);
    check(2, get(result, "bank") == std::string("the land beside a river or lake"),
          "river and lake point to the land beside water | Got: " + str(get(result, "bank")));

    check(3, startsWith(get(disambiguate("He swung the bat and hit the ball", meanings), "bat"), "a wooden club"),
          "hit the ball selects the baseball bat");

    MeaningList reversedBat = meanings[1].second;
    std::reverse(reversedBat.begin(), reversedBat.end());
    Meanings reordered;
    put(reordered, "bat", reversedBat);
    result = disambiguate("The bat is a nocturnal mammal that sleeps in caves", reordered);
    check(4, startsWith(get(result, "bat"), "a flying"),
          "the animal sense is chosen even when it is listed second (nocturnal, mammal and caves overlap with it)"
          " | Got: " + str(get(result, "bat")));

    check(5,
          startsWith(get(disambiguate("The spring was cold, with winter flowers", meanings), "spring"), "the season") &&
              startsWith(get(disambiguate("Water came from a spring in the ground", meanings), "spring"),
                         "a source of water"),
          "three senses: season (winter, flowers), water source (water, ground)");

    result = disambiguate("Nothing here is ambiguous", meanings);
    check(6, result.empty(), "sentences with no listed word give no decisions");

    result = disambiguate("bank", meanings);
    check(7, startsWith(get(result, "bank"), "a financial"),
          "no context at all: ties go to the first listed (most common) sense");

    result = disambiguate("Bank money, BANK river", meanings);
    check(8, keysOf(result) == std::vector<std::string>{"bank", "money"},
          "case-insensitive, and a word that occurs twice is decided once | Got: " + fmt(keysOf(result)));

    Meanings withBat = meanings;
    put(withBat, "bat", MeaningList{"a flying mammal", "a club to hit the ball"});
    result = disambiguate("I saw the bat near the bank where people deposit money", withBat);
    check(9, startsWith(get(result, "bank"), "a financial") && get(result, "bat") == std::string("a flying mammal"),
          "several ambiguous words in one sentence are each decided | Got: " + fmt(result));

    Meanings emptyMeanings;
    put(emptyMeanings, "bank", MeaningList{});
    check(10, disambiguate("the bank", emptyMeanings).empty() && disambiguate("", meanings).empty(),
          "words with no meanings, and an empty sentence, are skipped");

    return failures > 0 ? 1 : 0;
}
