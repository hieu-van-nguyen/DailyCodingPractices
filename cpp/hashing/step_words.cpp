/*
 * This problem was asked by Pivotal.
 *
 * A step word is formed by taking a given word, adding a letter, and
 * anagramming the result. For example, starting with the word "APPLE", you
 * can add an "A" and anagram to get "APPEAL".
 *
 * Given a dictionary of words and an input word, create a function that
 * returns all valid step words.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <map>
#include <stdexcept>
#include <string>
#include <unordered_set>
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

// Words are ASCII (the tests only use ASCII), so letters are bytes and lower-casing is std::tolower on ASCII.
std::string toLower(const std::string& s) {
    std::string out = s;
    for (char& c : out) {
        if (c >= 'A' && c <= 'Z') {
            c = static_cast<char>(c - 'A' + 'a');
        }
    }
    return out;
}

std::map<char, int> letterCounts(const std::string& s) {
    std::map<char, int> counts;
    for (const char c : toLower(s)) {
        ++counts[c];
    }
    return counts;
}

int countOf(const std::map<char, int>& counts, char key) {
    const auto it = counts.find(key);
    return it == counts.end() ? 0 : it->second;
}

/**
 * A dictionary word is a step word of `word` exactly when it is one letter longer and its multiset of
 * letters contains all of the input's letters plus one extra. Compare letter counts rather than trying
 * every added letter and every anagram: subtracting the input's counts from the candidate's must leave
 * exactly one letter, and the input must have nothing left over. An anagram may be the identity
 * arrangement, so "APPLES" (APPLE plus S, in order) counts.
 *
 * Matching is case-insensitive; words are returned as spelled in the dictionary, in dictionary order,
 * without duplicates.
 *
 * Time Complexity: O(D * L) for D dictionary words of length about L
 * Space Complexity: O(alphabet) per comparison
 */
std::vector<std::string> stepWords(const std::vector<std::string>& dictionary, const std::string& word) {
    const std::map<char, int> target = letterCounts(word);
    const size_t size = word.size() + 1;
    std::vector<std::string> found;
    std::unordered_set<std::string> seen;
    for (const std::string& candidate : dictionary) {
        if (candidate.size() != size || seen.contains(candidate)) {
            continue;
        }
        const std::map<char, int> counts = letterCounts(candidate);
        bool targetCovered = true;                        // target - counts is empty
        for (const auto& [letter, need] : target) {
            if (countOf(counts, letter) < need) {
                targetCovered = false;
                break;
            }
        }
        int extra = 0;                                    // sum of (counts - target)
        for (const auto& [letter, have] : counts) {
            extra += std::max(0, have - countOf(target, letter));
        }
        if (targetCovered && extra == 1) {
            found.push_back(candidate);
            seen.insert(candidate);
        }
    }
    return found;
}

std::string sortedLetters(const std::string& s) {
    std::string letters = toLower(s);
    std::sort(letters.begin(), letters.end());
    return letters;
}

/** Independent oracle: add each letter a-z to the word, sort the letters, and compare with sorted dictionary words. */
std::vector<std::string> stepWordsByTryingLetters(const std::vector<std::string>& dictionary, const std::string& word) {
    std::unordered_set<std::string> reachable;
    for (char letter = 'a'; letter <= 'z'; ++letter) {
        reachable.insert(sortedLetters(toLower(word) + letter));
    }
    std::vector<std::string> found;
    std::unordered_set<std::string> seen;
    for (const std::string& candidate : dictionary) {
        if (reachable.contains(sortedLetters(candidate)) && candidate.size() == word.size() + 1 && !seen.contains(candidate)) {
            found.push_back(candidate);
            seen.insert(candidate);
        }
    }
    return found;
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

// Java's List<String>.toString(): [a, b, c]
static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

int main() {
    using Words = std::vector<std::string>;
    const Words dictionary = {"APPEAL", "APPLES", "APPLE", "LAPPED", "PAPALE", "ORANGE", "PEAL", "PAPERS", "APPLY"};
    Words result = stepWords(dictionary, "APPLE");
    Words expected = {"APPEAL", "APPLES", "LAPPED", "PAPALE"};
    check(1, result == expected, "prompt word APPLE (APPEAL = APPLE + A) | Expected: " + fmt(expected) + ", Got: " + fmt(result));

    result = stepWords({"ABC", "ABCD", "ABDC", "XBCD", "ABCDE"}, "ABC");
    check(2, result == Words{"ABCD", "ABDC"}, "same letters plus D, in any order | Got: " + fmt(result));

    check(3, stepWords(dictionary, "ZZZZ").empty(), "no step words");
    check(4, stepWords({}, "APPLE").empty(), "empty dictionary");

    result = stepWords({"aa", "ab", "ba"}, "a");
    check(5, result == Words{"aa", "ab", "ba"}, "a one-letter word | Got: " + fmt(result));

    result = stepWords({"Apples", "APPLES", "apples"}, "apple");
    check(6, result == Words{"Apples", "APPLES", "apples"}, "case-insensitive, original spelling kept | Got: " + fmt(result));

    result = stepWords({"APPLES", "APPLES"}, "APPLE");
    check(7, result == Words{"APPLES"}, "duplicates in the dictionary appear once | Got: " + fmt(result));

    const bool ok = stepWords({"ABB"}, "AB") == Words{"ABB"} && stepWords({"AAB"}, "AB") == Words{"AAB"}
                    && stepWords({"ABC"}, "AA").empty();
    check(8, ok, "repeated letters need the right counts (ABB from AB, but not ABC from AA)");

    JavaRandom rng(94);
    int bad = 0;
    const std::string abc = "abc";
    const std::string abcd = "abcd";
    for (int round = 0; round < 500; ++round) {
        std::string word;
        const int32_t length = rng.nextInt(4) + 1;
        for (int32_t i = 0; i < length; ++i) {
            word += abc[static_cast<size_t>(rng.nextInt(3))];
        }
        Words words;
        for (int w = 0; w < 12; ++w) {
            std::string candidate;
            const int32_t candidateLength = rng.nextInt(6) + 1;
            for (int32_t i = 0; i < candidateLength; ++i) {
                candidate += abcd[static_cast<size_t>(rng.nextInt(4))];
            }
            words.push_back(candidate);
        }
        if (stepWords(words, word) != stepWordsByTryingLetters(words, word)) {
            ++bad;
        }
    }
    check(9, bad == 0, "500 seeded random cases match the add-a-letter-and-sort oracle | Bad: " + std::to_string(bad));

    return failures > 0 ? 1 : 0;
}
