/*
 * This problem was asked by Zillow.
 *
 * A ternary search tree is a trie-like data structure where each node may
 * have up to three children. Here is an example which represents the words
 * code, cob, be, ax, war, and we.
 *
 *        c
 *     /  |  \
 *    b   o   w
 *  / |   |   |
 * a  e   d   a
 * |    / |   | \
 * x   b  e   r  e
 *
 * The tree is structured according to the following rules:
 *
 * - left child nodes link to words lexicographically earlier than the parent
 *   prefix
 * - right child nodes link to words lexicographically later than the parent
 *   prefix
 * - middle child nodes continue the current word
 *
 * For instance, since code is the first word inserted in the tree, and cob
 * lexicographically precedes cod, cob is represented as a left child
 * extending from cod.
 *
 * Implement insertion and search functions for a ternary search tree.
 */

#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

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

}  // namespace

/**
 * Each node holds ONE character and three links. While matching a word, compare its current character with the
 * node's: smaller goes to the LEFT link, larger to the RIGHT link (both stay on the same character position of the
 * word, just trying a different sibling), and equal follows the MIDDLE link to the next character. A node marked
 * isWord ends a stored word, which is how "be" and "bed" can both live on the same path.
 *
 * The shape depends on insertion order, exactly as in the prompt, where code goes in first so its letters form
 * the central spine and the later words hang off it (cob branches left from the 'd' of "cod"). Everything is
 * iterative, so long words cannot overflow the stack. Characters are compared as bytes (the tests are ASCII; the
 * Java version compares UTF-16 chars).
 *
 * Words must be non-empty strings (std::invalid_argument otherwise; Java's null word is std::nullopt here).
 * Insertion is idempotent.
 * n = number of words, L = word length: insert / search / startsWith: O(L + depth of sibling chains), O(log n + L)
 * on average for random insertion order, O(n * L) worst case.
 */
class TernarySearchTree {
public:
    /** Java's nullable String: std::nullopt plays the role of null. */
    using Word = std::optional<std::string>;

    struct Node {
        const char ch;
        Node* left = nullptr;
        Node* middle = nullptr;
        Node* right = nullptr;
        bool isWord = false;

        explicit Node(char c) : ch(c) {}
    };

    TernarySearchTree() = default;
    TernarySearchTree(const TernarySearchTree&) = delete;
    TernarySearchTree& operator=(const TernarySearchTree&) = delete;

    /** Number of distinct words stored. */
    int32_t size() const { return size_; }

    /** The root node (nullptr while the tree is empty); used by the shape test. */
    const Node* rootNode() const { return root_; }

    /** Adds word; returns true if it was new, false if it was already stored. */
    bool insert(const Word& wordOrNull) {
        const std::string& word = checkWord(wordOrNull);
        if (root_ == nullptr) {
            root_ = newNode(word[0]);
        }
        Node* node = root_;
        size_t index = 0;
        while (true) {
            const char c = word[index];
            if (c < node->ch) {
                if (node->left == nullptr) {
                    node->left = newNode(c);
                }
                node = node->left;
            } else if (c > node->ch) {
                if (node->right == nullptr) {
                    node->right = newNode(c);
                }
                node = node->right;
            } else {
                if (index == word.size() - 1) {
                    const bool isNew = !node->isWord;
                    node->isWord = true;
                    if (isNew) {
                        size_++;
                    }
                    return isNew;
                }
                index++;
                if (node->middle == nullptr) {
                    node->middle = newNode(word[index]);
                }
                node = node->middle;
            }
        }
    }

    /** True if exactly word was inserted (a mere prefix of a stored word does not count). */
    bool search(const Word& word) const {
        if (!word || word->empty()) {
            return false;
        }
        const Node* node = find(*word);
        return node != nullptr && node->isWord;
    }

    /** Same as search (the Python `in` operator). */
    bool contains(const Word& word) const { return search(word); }

    /** All stored words beginning with prefix, in alphabetical order (the empty prefix lists everything). */
    std::vector<std::string> startsWith(const Word& prefix) const {
        std::vector<std::string> words;
        const Node* start = nullptr;
        std::string base;
        if (!prefix || prefix->empty()) {
            start = root_;
        } else {
            const Node* node = find(*prefix);
            if (node == nullptr) {
                return {};
            }
            if (node->isWord) {
                words.push_back(*prefix);
            }
            start = node->middle;
            base = *prefix;
        }
        std::vector<Frame> stack;
        stack.push_back(Frame{start, base, false});
        // in-order walk: left subtree, this character (and the word ending here), middle subtree, then right subtree
        while (!stack.empty()) {
            Frame frame = std::move(stack.back());
            stack.pop_back();
            const Node* node = frame.node;
            if (node == nullptr) {
                continue;
            }
            if (!frame.emit) {
                stack.push_back(Frame{node->right, frame.text, false});
                stack.push_back(Frame{node->middle, frame.text + node->ch, false});
                if (node->isWord) {
                    stack.push_back(Frame{node, frame.text + node->ch, true});
                }
                stack.push_back(Frame{node->left, frame.text, false});
            } else {
                words.push_back(std::move(frame.text));
            }
        }
        return words;
    }

private:
    struct Frame {
        const Node* node;
        std::string text;
        bool emit;
    };

    std::deque<Node> arena_;  // owns every node; links are raw pointers into it
    Node* root_ = nullptr;
    int32_t size_ = 0;

    Node* newNode(char c) {
        arena_.emplace_back(c);
        return &arena_.back();
    }

    static const std::string& checkWord(const Word& word) {
        if (!word || word->empty()) {
            throw std::invalid_argument("a word must be a non-empty string");
        }
        return *word;
    }

    /** The node reached after matching all of text (non-empty), or nullptr. */
    const Node* find(const std::string& text) const {
        const Node* node = root_;
        size_t index = 0;
        while (node != nullptr) {
            const char c = text[index];
            if (c < node->ch) {
                node = node->left;
            } else if (c > node->ch) {
                node = node->right;
            } else if (index == text.size() - 1) {
                return node;
            } else {
                index++;
                node = node->middle;
            }
        }
        return nullptr;
    }
};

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

static std::string randomWord(JavaRandom& rng, int length) {
    std::string word;
    for (int i = 0; i < length; i++) {
        word += "abc"[rng.nextInt(3)];
    }
    return word;
}

/** True if node is non-null and holds character c (Java threw NullPointerException on a missing link). */
static bool has(const TernarySearchTree::Node* node, char c) {
    return node != nullptr && node->ch == c;
}

static bool shapeMatchesPrompt(const TernarySearchTree& tree) {
    const TernarySearchTree::Node* r = tree.rootNode();
    if (!has(r, 'c') || !has(r->left, 'b') || !has(r->right, 'w') || !has(r->middle, 'o')) {
        return false;
    }
    return has(r->left->left, 'a') && has(r->left->middle, 'e') && has(r->left->left->middle, 'x') &&
           has(r->middle->middle, 'd') && has(r->middle->middle->left, 'b') &&
           has(r->middle->middle->middle, 'e') && has(r->right->middle, 'a') &&
           has(r->right->middle->middle, 'r') && has(r->right->middle->right, 'e');
}

int main() {
    using Words = std::vector<std::string>;
    const Words promptWords = {"code", "cob", "be", "ax", "war", "we"};
    TernarySearchTree tree;
    bool allNew = true;
    for (const std::string& w : promptWords) {
        allNew = tree.insert(w) && allNew;
    }
    check(1, allNew && tree.size() == 6, "the prompt's six words are all inserted as new");

    bool allFound = true;
    for (const std::string& w : promptWords) {
        allFound = tree.search(w) && allFound;
    }
    check(2, allFound, "every inserted word is found");

    const Words absent = {"co", "cod", "codes", "b", "a", "wa", "w", "x", "cat", "zebra", "wars", "web"};
    Words wronglyFound;
    for (const std::string& w : absent) {
        if (tree.search(w)) {
            wronglyFound.push_back(w);
        }
    }
    check(3, wronglyFound.empty(),
          "prefixes and unrelated words are not found | Wrongly found: " + fmt(wronglyFound));

    check(4, shapeMatchesPrompt(tree),
          "the tree has exactly the prompt's shape (b, o, w under c; cob hangs LEFT "
          "of the d in cod; 'we' is the RIGHT sibling of the a in war)");

    check(5, !tree.insert("code") && tree.size() == 6, "inserting a word again is a no-op that reports false");
    tree.insert("codes");
    tree.insert("co");
    check(6,
          tree.search("co") && tree.search("code") && tree.search("codes") && !tree.search("cod") &&
              tree.size() == 8,
          "words that are prefixes of each other coexist (co, code, codes) while the unstored 'cod' is still "
          "absent");

    check(7,
          tree.startsWith("co") == Words{"co", "cob", "code", "codes"} && tree.startsWith("w") == Words{"war", "we"} &&
              tree.startsWith("zz").empty(),
          "prefix listing in alphabetical order | Got: " + fmt(tree.startsWith("co")));
    check(8, tree.startsWith("") == Words{"ax", "be", "co", "cob", "code", "codes", "war", "we"},
          "the empty prefix lists every word, sorted");

    // The Python test also passes the non-string 5, which C++'s types rule out; nullopt (Java's null) is the
    // nearest case.
    Words notRaised;
    const std::vector<TernarySearchTree::Word> badWords = {std::string(), std::nullopt};
    for (const auto& bad : badWords) {
        try {
            tree.insert(bad);
            notRaised.push_back(bad ? *bad : "null");
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(9,
          notRaised.empty() && !tree.search("") && !tree.search(std::nullopt) && !TernarySearchTree().search("x"),
          "empty and null words raise IllegalArgumentException on insert; searching an empty tree or for \"\" "
          "is just false");

    JavaRandom rng(155);
    int bad = 0;
    for (int round = 0; round < 300; round++) {
        const int count = rng.nextInt(26);
        TernarySearchTree random;
        std::set<std::string> stored;
        for (int i = 0; i < count; i++) {
            const std::string word = randomWord(rng, 1 + rng.nextInt(5));
            random.insert(word);
            stored.insert(word);
        }
        Words probes;
        for (int i = 0; i < 40; i++) {
            probes.push_back(randomWord(rng, 1 + rng.nextInt(6)));
        }
        const std::string prefix = probes[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(probes.size())))];
        bool ok = static_cast<size_t>(random.size()) == stored.size();
        for (const std::string& p : probes) {
            ok = ok && random.search(p) == stored.contains(p);
        }
        ok = ok && random.startsWith("") == Words(stored.begin(), stored.end());
        Words expectedWithPrefix;
        for (const std::string& w : stored) {
            if (w.starts_with(prefix)) {
                expectedWithPrefix.push_back(w);
            }
        }
        ok = ok && random.startsWith(prefix) == expectedWithPrefix;
        if (!ok) {
            bad++;
        }
    }
    check(10, bad == 0,
          std::format("300 seeded random dictionaries: size, search, prefix listing and full listing all match "
                      "a TreeSet | Bad: {}",
                      bad));

    TernarySearchTree longTree;
    const std::string longWord(50000, 'a');
    longTree.insert(longWord);
    check(11, longTree.search(longWord) && !longTree.search(std::string(49999, 'a')),
          "a 50000-letter word (no recursion)");

    return failures > 0 ? 1 : 0;
}
