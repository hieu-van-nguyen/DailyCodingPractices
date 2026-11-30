/*
 * This problem was asked by Square.
 *
 * Given a list of words, return the shortest unique prefix of each word.
 * For example, given the list:
 *
 * dog
 * cat
 * apple
 * apricot
 * fish
 *
 * Return the list:
 *
 * d
 * c
 * app
 * apr
 * f
 */

#include <deque>
#include <format>
#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>

namespace {

/** Trie node: children by byte (non-owning links into an arena) and the number of words through it. */
struct Node {
    std::unordered_map<char, Node*> children;
    int passCount = 0;  // how many words go through this node
};

}  // namespace

/**
 * Insert every word into a trie, counting how many words pass through each node. The shortest unique prefix of
 * a word is the path up to and including the first node that only that word passes through (passCount == 1).
 *
 * If no such node exists -- the word is a prefix of another word (e.g. "app" next to "apple") or appears
 * twice -- it cannot be told apart by any proper prefix, so the whole word is returned. The input list is not
 * modified.
 *
 * Time Complexity: O(total characters)
 * Space Complexity: O(total characters)
 */
std::vector<std::string> shortestUniquePrefixes(const std::vector<std::string>& words) {
    std::deque<Node> arena;
    arena.emplace_back();
    Node* root = &arena.back();
    for (const std::string& word : words) {
        Node* node = root;
        for (const char c : word) {
            auto it = node->children.find(c);
            if (it == node->children.end()) {
                arena.emplace_back();
                it = node->children.emplace(c, &arena.back()).first;
            }
            node = it->second;
            node->passCount++;
        }
    }

    std::vector<std::string> prefixes;
    for (const std::string& word : words) {
        const Node* node = root;
        size_t end = word.size();
        for (size_t i = 0; i < word.size(); i++) {
            node = node->children.at(word[i]);
            if (node->passCount == 1) {
                end = i + 1;
                break;
            }
        }
        prefixes.push_back(word.substr(0, end));
    }
    return prefixes;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List<String>.toString(): [a, b, c]. */
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

static int countStartingWith(const std::vector<std::string>& words, const std::string& prefix) {
    int count = 0;
    for (const std::string& other : words) {
        if (other.starts_with(prefix)) {
            count++;
        }
    }
    return count;
}

int main() {
    using Words = std::vector<std::string>;
    const std::vector<Words> inputs = {
        {"dog", "cat", "apple", "apricot", "fish"},
        {},
        {"solo"},
        {"abc", "abd"},    // differ only at the last letter
        {"app", "apple"},  // a word that is a prefix of another keeps all of itself
        {"same", "same"},  // duplicates can't be told apart
        {"a", "b", "c"},
        {"zebra", "zoo", "zen"},
    };
    const std::vector<Words> expecteds = {
        {"d", "c", "app", "apr", "f"},
        {},
        {"s"},
        {"abc", "abd"},
        {"app", "appl"},
        {"same", "same"},
        {"a", "b", "c"},
        {"zeb", "zo", "zen"},
    };

    for (size_t i = 0; i < inputs.size(); i++) {
        const Words& words = inputs[i];
        const Words snapshot = words;
        const Words result = shortestUniquePrefixes(words);
        const bool ok = result == expecteds[i] && words == snapshot;
        check(static_cast<int>(i) + 1, ok,
              std::format("words={} | Expected: {}, Got: {}", fmt(words), fmt(expecteds[i]), fmt(result)));
    }

    // Every returned prefix of a non-nested, non-duplicate word must really be unique: no other word starts
    // with it.
    const Words words = {"dog", "cat", "apple", "apricot", "fish", "dove"};
    const Words prefixes = shortestUniquePrefixes(words);
    bool unique = true;
    bool shortest = true;
    for (const std::string& p : prefixes) {
        unique = unique && countStartingWith(words, p) == 1;
        shortest = shortest && (p.size() == 1 || countStartingWith(words, p.substr(0, p.size() - 1)) > 1);
    }
    check(static_cast<int>(inputs.size()) + 1, unique && shortest,
          std::format("prefixes are unique and one letter shorter would not be | Got: {}", fmt(prefixes)));

    return failures > 0 ? 1 : 0;
}
