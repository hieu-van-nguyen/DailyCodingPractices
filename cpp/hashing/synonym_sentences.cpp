/*
 * This problem was asked by Google.
 *
 * You are given a set of synonyms, such as (big, large) and (eat, consume).
 *
 * Using this set, determine if two sentences with the same number of words
 * are equivalent.
 *
 * For example, the following two sentences are equivalent:
 *
 * "He wants to eat food."
 * "He wants to consume food."
 * Note that the synonyms (a, b) and (a, c) do not necessarily imply (b, c):
 * consider the case of (coach, bus) and (coach, teacher).
 *
 * Follow-up: what if we can assume that (a, b) and (a, c) do in fact imply (b,
 * c)?
 *
 * (Synonym pairs are passed as a vector of two-element arrays; equivalentTransitive answers the follow-up.)
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <iostream>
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

using Synonyms = std::vector<std::array<std::string, 2>>;
using WordPair = std::pair<std::string, std::string>;

struct WordPairHash {
    size_t operator()(const WordPair& p) const {
        return std::hash<std::string>{}(p.first) * 31U + std::hash<std::string>{}(p.second);
    }
};

// Sentences are ASCII (the tests only use ASCII); lower-casing is done on ASCII letters.
std::string toLower(const std::string& s) {
    std::string out = s;
    for (char& c : out) {
        if (c >= 'A' && c <= 'Z') {
            c = static_cast<char>(c - 'A' + 'a');
        }
    }
    return out;
}

// Java's Pattern "[a-z0-9']+" applied to the lower-cased sentence.
bool isWordChar(char c) {
    return (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '\'';
}

/** Lower-cased words of a sentence; punctuation is dropped ("food." is "food"). */
std::vector<std::string> wordsOf(const std::string& sentence) {
    std::vector<std::string> words;
    const std::string lower = toLower(sentence);
    size_t i = 0;
    while (i < lower.size()) {
        if (!isWordChar(lower[i])) {
            ++i;
            continue;
        }
        size_t j = i;
        while (j < lower.size() && isWordChar(lower[j])) {
            ++j;
        }
        words.push_back(lower.substr(i, j - i));
        i = j;
    }
    return words;
}

/** Unordered pair key: the two lower-cased words in sorted order. */
WordPair pairKey(const std::string& a, const std::string& b) {
    return a <= b ? WordPair{a, b} : WordPair{b, a};
}

std::unordered_set<WordPair, WordPairHash> pairs(const Synonyms& synonyms) {
    std::unordered_set<WordPair, WordPairHash> result;
    for (const auto& pair : synonyms) {
        result.insert(pairKey(toLower(pair[0]), toLower(pair[1])));
    }
    return result;
}

/**
 * Two sentences are equivalent when they have the same number of words and, position by position, the two
 * words are identical or are listed together as a synonym pair. Synonymy here is NOT transitive: with
 * (coach, bus) and (coach, teacher), "bus" and "teacher" are not synonyms of each other, so only the listed
 * pairs count. The pairs are kept in a set of unordered pairs so each check is O(1), and the relation is
 * symmetric ((a, b) also means (b, a)). Case and punctuation are ignored.
 *
 * Time Complexity: O(S + n), S = number of synonym pairs, n = words
 * Space Complexity: O(S)
 */
bool equivalent(const std::string& first, const std::string& second, const Synonyms& synonyms) {
    const auto synonymPairs = pairs(synonyms);
    const std::vector<std::string> a = wordsOf(first);
    const std::vector<std::string> b = wordsOf(second);
    if (a.size() != b.size()) {
        return false;
    }
    for (size_t i = 0; i < a.size(); ++i) {
        const std::string& x = a[i];
        const std::string& y = b[i];
        if (x != y && !synonymPairs.contains(pairKey(x, y))) {
            return false;
        }
    }
    return true;
}

class UnionFind {
public:
    std::string find(const std::string& item) {
        parent_.emplace(item, item);
        std::string root = item;
        while (parent_.at(root) != root) {
            root = parent_.at(root);
        }
        std::string current = item;
        while (parent_.at(current) != root) {
            const std::string next = parent_.at(current);
            parent_[current] = root;
            current = next;
        }
        return root;
    }

    void unite(const std::string& a, const std::string& b) {
        const std::string rootA = find(a);
        const std::string rootB = find(b);
        parent_[rootA] = rootB;
    }

private:
    std::unordered_map<std::string, std::string> parent_;
};

/**
 * The follow-up: if (a, b) and (a, c) imply (b, c), synonymy is an equivalence relation, so words fall into
 * groups of mutual synonyms. A union-find structure merges the words of every pair into one group
 * (near-constant time per operation, no graph search needed), and two words match when they have the same
 * group representative. Everything else is as above.
 *
 * Time Complexity: O((S + n) * alpha)
 * Space Complexity: O(S)
 */
bool equivalentTransitive(const std::string& first, const std::string& second, const Synonyms& synonyms) {
    UnionFind groups;
    for (const auto& pair : synonyms) {
        groups.unite(toLower(pair[0]), toLower(pair[1]));
    }
    const std::vector<std::string> xWords = wordsOf(first);
    const std::vector<std::string> yWords = wordsOf(second);
    if (xWords.size() != yWords.size()) {
        return false;
    }
    for (size_t i = 0; i < xWords.size(); ++i) {
        const std::string& x = xWords[i];
        const std::string& y = yWords[i];
        if (x != y && groups.find(x) != groups.find(y)) {
            return false;
        }
    }
    return true;
}

using Graph = std::unordered_map<std::string, std::unordered_set<std::string>>;

bool related(const Graph& graph, const std::string& x, const std::string& y, bool transitive) {
    if (x == y) {
        return true;
    }
    if (!transitive) {
        const auto it = graph.find(x);
        return it != graph.end() && it->second.contains(y);
    }
    std::unordered_set<std::string> seen{x};
    std::vector<std::string> stack{x};
    while (!stack.empty()) {
        const std::string top = stack.back();
        stack.pop_back();
        const auto it = graph.find(top);
        if (it == graph.end()) {
            continue;
        }
        for (const std::string& neighbour : it->second) {
            if (neighbour == y) {
                return true;
            }
            if (seen.insert(neighbour).second) {
                stack.push_back(neighbour);
            }
        }
    }
    return false;
}

/** Independent oracle: build the synonym graph and either look at direct neighbours or search for a path. */
bool equivalentByGraphSearch(const std::string& first, const std::string& second, const Synonyms& synonyms, bool transitive) {
    Graph graph;
    for (const auto& pair : synonyms) {
        const std::string a = toLower(pair[0]);
        const std::string b = toLower(pair[1]);
        graph[a].insert(b);
        graph[b].insert(a);
    }
    const std::vector<std::string> a = wordsOf(first);
    const std::vector<std::string> b = wordsOf(second);
    if (a.size() != b.size()) {
        return false;
    }
    for (size_t i = 0; i < a.size(); ++i) {
        if (!related(graph, a[i], b[i], transitive)) {
            return false;
        }
    }
    return true;
}

std::string randomSentence(JavaRandom& rng, const std::vector<std::string>& vocabulary) {
    const int32_t count = rng.nextInt(4);
    std::string sb;
    for (int32_t i = 0; i < count; ++i) {
        if (i > 0) {
            sb += " ";
        }
        sb += vocabulary[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(vocabulary.size())))];
    }
    return sb;
}

}  // namespace

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const Synonyms synonyms = {{"big", "large"}, {"eat", "consume"}};
    const std::string first = "He wants to eat food.";
    const std::string second = "He wants to consume food.";
    check(1, equivalent(first, second, synonyms), "prompt example: eat / consume | Expected: true");
    check(2, equivalent(second, first, synonyms), "the relation is symmetric");
    check(3, equivalent("A big dog.", "A large dog.", synonyms) && !equivalent("A big dog.", "A tiny dog.", synonyms),
          "big / large works, big / tiny does not");
    check(4, !equivalent("He eats", "He eats food", synonyms), "different numbers of words are never equivalent");
    check(5, equivalent("The BIG one!", "the Large ONE", synonyms), "case and punctuation are ignored");
    check(6, equivalent("same words", "same words", Synonyms{}) && equivalent("", "", Synonyms{}),
          "identical sentences need no synonyms; two empty sentences match");

    const Synonyms coach = {{"coach", "bus"}, {"coach", "teacher"}};
    const bool direct = equivalent("take the bus", "take the teacher", coach);
    const bool transitive = equivalentTransitive("take the bus", "take the teacher", coach);
    check(7, !direct && transitive,
          "the prompt's coach example: bus / teacher are NOT equivalent directly, but are in the transitive follow-up");
    check(8, equivalent("a coach", "a bus", coach) && equivalent("a coach", "a teacher", coach)
                 && equivalentTransitive("a bus", "a coach", coach),
          "the listed pairs themselves work in both versions");

    const Synonyms chain = {{"a", "b"}, {"b", "c"}, {"c", "d"}};
    check(9, equivalentTransitive("a", "d", chain) && !equivalent("a", "d", chain),
          "a chain a-b-c-d links a and d only in the transitive version");

    JavaRandom rng(152);
    std::vector<std::string> vocabulary(8);
    for (size_t i = 0; i < vocabulary.size(); ++i) {
        vocabulary[i] = "w" + std::to_string(i);
    }
    int bad = 0;
    for (int round = 0; round < 1500; ++round) {
        Synonyms randomPairs(static_cast<size_t>(rng.nextInt(7)));
        for (auto& pair : randomPairs) {
            const int32_t i = rng.nextInt(static_cast<int32_t>(vocabulary.size()));
            int32_t j = rng.nextInt(static_cast<int32_t>(vocabulary.size()) - 1);
            if (j >= i) {
                ++j;                                   // two distinct words, like sampling without replacement
            }
            pair = {vocabulary[static_cast<size_t>(i)], vocabulary[static_cast<size_t>(j)]};
        }
        const std::string s1 = randomSentence(rng, vocabulary);
        const std::string s2 = randomSentence(rng, vocabulary);
        if (equivalent(s1, s2, randomPairs) != equivalentByGraphSearch(s1, s2, randomPairs, false)
            || equivalentTransitive(s1, s2, randomPairs) != equivalentByGraphSearch(s1, s2, randomPairs, true)) {
            ++bad;
        }
    }
    check(10, bad == 0, "1500 seeded random sentence pairs: both versions match a graph-search oracle | Bad: " + std::to_string(bad));

    return failures > 0 ? 1 : 0;
}
