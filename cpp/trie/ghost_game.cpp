/*
 * This problem was asked by Two Sigma.
 *
 * Ghost is a two-person word game where players alternate appending letters
 * to a word. The first person who spells out a word, or creates a prefix for
 * which there is no possible continuation, loses. Here is a sample game:
 *
 * Player 1: g
 * Player 2: h
 * Player 1: o
 * Player 2: s
 * Player 1: t [loses]
 *
 * Given a dictionary of words, determine the letters the first player should
 * start with, such that with optimal play they cannot lose.
 *
 * For example, if the dictionary is ["cat", "calf", "dog", "bear"], the only
 * winning start letter would be b
 *
 * Erratum: under the rules as stated the winning start letters for that
 * dictionary are b AND c. After "c" the second player is forced to play "a";
 * the first player then plays "l" (not "t", which spells "cat" and loses),
 * and the second player is forced to finish "calf" and loses. Only "d" loses
 * (d-o-g: the first player is forced to spell "dog"). The tests below
 * confirm this with an independent search that works on plain strings.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <memory>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

// Letters are treated as ASCII bytes (char); the dictionary words here are lowercase ASCII.

namespace {

struct TrieNode {
    std::map<char, std::unique_ptr<TrieNode>> children;  // ordered map: iterates letters in sorted order
    bool isWord = false;
};

bool moverWins(const TrieNode& node, std::unordered_map<const TrieNode*, bool>& memo) {
    auto known = memo.find(&node);
    if (known != memo.end()) {
        return known->second;
    }
    bool wins = false;
    for (const auto& [letter, child] : node.children) {
        if (!child->isWord && !moverWins(*child, memo)) {
            wins = true;
            break;
        }
    }
    memo[&node] = wins;
    return wins;
}

bool moverWinsByStrings(const std::set<std::string>& words, const std::string& prefix) {
    std::set<char> letters;
    for (const std::string& word : words) {
        if (word.starts_with(prefix) && word.size() > prefix.size()) {
            letters.insert(word[prefix.size()]);
        }
    }
    for (char letter : letters) {
        std::string newPrefix = prefix + letter;
        if (words.contains(newPrefix)) {
            continue;  // spells a word: loses
        }
        if (!moverWinsByStrings(words, newPrefix)) {
            return true;
        }
    }
    return false;
}

}  // namespace

/**
 * A game-tree search over a trie of the words. At a prefix, the player to move must append a letter; a letter
 * that completes a dictionary word loses on the spot, and a letter that does not continue towards any word
 * creates a prefix with no continuation and also loses, so only letters that lead to a longer, still
 * incomplete prefix can ever be worth playing. The mover WINS from a prefix if some such letter leads to a
 * prefix from which the opponent loses; a mover with no such letter (every move completes a word) loses. The
 * first player's winning start letters are those first letters whose resulting prefix is a loss for the second
 * player (and which do not themselves spell a one-letter word).
 *
 * Returns the letters as a sorted list (empty if the first player has no safe start). Words are assumed to
 * be non-empty; duplicates are fine.
 *
 * Time Complexity: O(total letters in the dictionary)
 * Space Complexity: O(total letters in the dictionary)
 */
static std::vector<char> winningFirstLetters(const std::vector<std::string>& dictionary) {
    TrieNode root;
    for (const std::string& word : dictionary) {
        TrieNode* node = &root;
        for (char c : word) {
            std::unique_ptr<TrieNode>& slot = node->children[c];
            if (!slot) {
                slot = std::make_unique<TrieNode>();
            }
            node = slot.get();
        }
        node->isWord = true;
    }

    std::unordered_map<const TrieNode*, bool> memo;
    std::vector<char> result;
    for (const auto& [letter, child] : root.children) {  // std::map: already sorted
        if (!child->isWord && !moverWins(*child, memo)) {
            result.push_back(letter);
        }
    }
    return result;
}

/**
 * Independent oracle, no trie: the same game played on plain strings, looking up the dictionary by scanning it.
 */
static std::vector<char> winningFirstLettersByStrings(const std::vector<std::string>& dictionary) {
    std::set<std::string> words(dictionary.begin(), dictionary.end());
    std::set<char> firstLetters;
    for (const std::string& word : words) {
        firstLetters.insert(word.at(0));
    }
    std::vector<char> result;
    for (char letter : firstLetters) {
        std::string prefix(1, letter);
        if (!words.contains(prefix) && !moverWinsByStrings(words, prefix)) {
            result.push_back(letter);
        }
    }
    return result;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java-style list text: [a, b, c]. */
template <class T>
static std::string fmt(const T& value) {
    return std::format("{}", value);
}

template <class T>
static std::string fmt(const std::vector<T>& list) {
    std::string out = "[";
    for (size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(list[i]);
    }
    return out + "]";
}

/** Java's java.util.Random: the exact 48-bit linear congruential generator, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        int32_t m = bound - 1;
        if ((bound & m) == 0) {  // power of two
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); the sum wraps in Java.
            int32_t u = r;
            for (;;) {
                r = u % bound;
                uint32_t wrapped = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(wrapped) >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

int main() {
    std::vector<char> result = winningFirstLetters({"cat", "calf", "dog", "bear"});
    check(1, result == std::vector<char>{'b', 'c'},
          "prompt dictionary: b and c win (the prompt says only b; see the erratum) | Expected: [b, c], Got: " +
              fmt(result));

    // The prompt's sample game: with "ghost" the fifth letter is typed by Player 1, so Player 1 loses.
    result = winningFirstLetters({"ghost"});
    check(2, result.empty(),
          "one five-letter word: Player 1 types the 1st, 3rd and 5th letters, so Player 1 "
          "must finish it | Expected: [], Got: " +
              fmt(result));

    result = winningFirstLetters({"ghos"});
    check(3, result == std::vector<char>{'g'},
          "a four-letter word: Player 2 types the last letter and loses | Expected: [g], Got: " + fmt(result));

    result = winningFirstLetters({"a", "bc"});
    check(4, result == std::vector<char>{'b'},
          "a one-letter word is a losing start; 'bc' ends on Player 2's letter | Got: " + fmt(result));

    result = winningFirstLetters({"abc", "abd"});
    check(5, result.empty(),
          "both words end on the third letter, which Player 1 must type | Expected: [], Got: " + fmt(result));

    check(6, winningFirstLetters({}).empty(), "empty dictionary");

    result = winningFirstLetters({"car", "cart"});
    check(7, result.empty(),
          "a word that is the prefix of another: whoever types the r of car loses | Got: " + fmt(result));

    JavaRandom rng(78);
    const std::string alphabet = "abc";
    std::vector<std::vector<std::string>> bad;
    int nonempty = 0;
    for (int round = 0; round < 500; ++round) {
        std::set<std::string> unique;
        int32_t wordCount = rng.nextInt(8);
        for (int32_t w = 0; w < wordCount; ++w) {
            std::string sb;
            int32_t length = 1 + rng.nextInt(5);
            for (int32_t i = 0; i < length; ++i) {
                sb += alphabet[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(alphabet.size())))];
            }
            unique.insert(sb);
        }
        std::vector<std::string> words(unique.begin(), unique.end());
        std::vector<char> ours = winningFirstLetters(words);
        std::vector<char> theirs = winningFirstLettersByStrings(words);
        if (!ours.empty()) {
            ++nonempty;
        }
        if (ours != theirs) {
            bad.push_back(words);
        }
    }
    bool ok = bad.empty() && nonempty > 20 && nonempty < 480;
    std::vector<std::vector<std::string>> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, bad.size())));
    check(8, ok,
          std::format("500 seeded random dictionaries match the plain-string game search ({} have a winning letter) "
                      "| Bad: {}",
                      nonempty, fmt(badHead)));

    return failures > 0 ? 1 : 0;
}
