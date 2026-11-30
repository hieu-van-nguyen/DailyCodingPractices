/*
 * This problem was asked by Twitter.
 *
 * Implement an autocomplete system. That is, given a query string s and a set
 * of all possible query strings, return all strings in the set that have s as
 * a prefix.
 *
 * For example, given the query string de and the set of strings
 * [dog, deer, deal], return [deer, deal].
 *
 * Hint: Try preprocessing the dictionary into a more efficient data structure
 * to speed up queries.
 */

#include <algorithm>
#include <format>
#include <iostream>
#include <memory>
#include <string>
#include <unordered_map>
#include <vector>

// Strings are treated as ASCII bytes (one char per character), matching the ASCII words used here.
class Autocomplete {
public:
    /**
     * Preprocesses the dictionary into a trie so a query only needs to walk down prefix.size() characters and
     * then collect everything below that node, instead of scanning every word.
     *
     * Time Complexity: build O(total characters); query O(p + m) where p is the prefix length and m is the
     * number of characters in all matches.
     * Space Complexity: O(total characters) for the trie.
     */
    explicit Autocomplete(const std::vector<std::string>& words = {}) {
        for (const std::string& word : words) {
            add(word);
        }
    }

    void add(const std::string& word) {
        TrieNode* node = &root_;
        for (char c : word) {
            node = node->child(c, true);
        }
        node->isWord = true;
    }

    /** Returns every stored word that starts with the prefix (the empty prefix matches everything). */
    std::vector<std::string> query(const std::string& prefix) const {
        const TrieNode* node = &root_;
        for (char c : prefix) {
            node = node->child(c);
            if (node == nullptr) {
                return {};
            }
        }

        std::vector<std::string> matches;
        std::string path = prefix;
        collect(*node, path, matches);
        return matches;
    }

private:
    /** Children keep insertion order (like Java's LinkedHashMap): a key list plus a lookup map. */
    struct TrieNode {
        std::vector<char> order;
        std::unordered_map<char, std::unique_ptr<TrieNode>> children;
        bool isWord = false;

        const TrieNode* child(char c) const {
            auto it = children.find(c);
            return it == children.end() ? nullptr : it->second.get();
        }

        TrieNode* child(char c, bool create) {
            auto it = children.find(c);
            if (it != children.end()) {
                return it->second.get();
            }
            if (!create) {
                return nullptr;
            }
            order.push_back(c);
            return (children[c] = std::make_unique<TrieNode>()).get();
        }
    };

    static void collect(const TrieNode& node, std::string& path, std::vector<std::string>& matches) {
        if (node.isWord) {
            matches.push_back(path);
        }
        for (char c : node.order) {
            path.push_back(c);
            collect(*node.children.at(c), path, matches);
            path.pop_back();
        }
    }

    TrieNode root_;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::vector<std::string>& list) {
    std::string out = "[";
    for (size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += list[i];
    }
    return out + "]";
}

static std::vector<std::string> sorted(const std::vector<std::string>& list) {
    std::vector<std::string> copy = list;
    std::sort(copy.begin(), copy.end());
    return copy;
}

int main() {
    const std::vector<std::string> words = {"dog", "deer", "deal"};
    Autocomplete ac(words);

    const std::vector<std::string> prefixes = {"de", "d", "dog", "cat", ""};
    const std::vector<std::vector<std::string>> expecteds = {
        {"deal", "deer"},
        {"deal", "deer", "dog"},
        {"dog"},
        {},                           // no matches
        {"deal", "deer", "dog"},      // empty prefix matches everything
    };

    int number = 0;
    for (size_t i = 0; i < prefixes.size(); ++i) {
        ++number;
        std::vector<std::string> result = sorted(ac.query(prefixes[i]));
        check(number, result == sorted(expecteds[i]),
              std::format("Prefix: '{}' | Expected: {}, Got: {}", prefixes[i], fmt(sorted(expecteds[i])), fmt(result)));
    }

    Autocomplete grown({"car", "car", "cart"});
    grown.add("cat");
    ++number;
    check(number,
          sorted(grown.query("car")) == std::vector<std::string>{"car", "cart"} && sorted(grown.query("ca")).size() == 3 &&
              grown.query("cars").empty(),
          "duplicates are stored once, words can be added later, longer prefix misses");

    ++number;
    check(number, Autocomplete().query("").empty() && Autocomplete().query("a").empty(),
          "an empty autocomplete returns nothing");

    return failures > 0 ? 1 : 0;
}
