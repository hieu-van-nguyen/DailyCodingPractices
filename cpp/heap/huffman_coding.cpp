/*
 * This problem was asked by Amazon.
 *
 * Huffman coding is a method of encoding characters based on their
 * frequency. Each letter is assigned a variable-length binary string, such
 * as 0101 or 111110, where shorter lengths correspond to more common
 * letters. To accomplish this, a binary tree is built such that the path
 * from the root to any leaf uniquely maps to a character. When traversing
 * the path, descending to a left child corresponds to a 0 in the prefix,
 * while descending right corresponds to 1.
 *
 * Here is an example tree (note that only the leaf nodes have letters):
 *
 *         *
 *       /   \
 *     *       *
 *    / \     / \
 *   *   a   t   *
 *  /             \
 * c               s
 *
 * With this encoding, cats would be represented as 0000110111.
 *
 * Given a dictionary of character frequencies, build a Huffman tree, and use
 * it to determine a mapping between characters and their encoded binary
 * strings.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <initializer_list>
#include <iostream>
#include <optional>
#include <queue>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

/** Exact java.util.Random 48-bit LCG so that seeds reproduce Java's streams. */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & mask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        int32_t u = r;
        while (true) {
            r = u % bound;
            // Java detects the rejection region through signed overflow of u - r + m; do it unsigned here.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
        }
        return r;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/** Insertion-ordered map (Java's LinkedHashMap); equality ignores order like Map.equals. Linear lookups: tiny maps. */
template <typename K, typename V>
class LinkedMap {
public:
    LinkedMap() = default;

    LinkedMap(std::initializer_list<std::pair<K, V>> init) {
        for (const auto& entry : init) {
            put(entry.first, entry.second);
        }
    }

    void put(const K& key, const V& value) {
        for (auto& entry : entries_) {
            if (entry.first == key) {
                entry.second = value;
                return;
            }
        }
        entries_.emplace_back(key, value);
    }

    /** Pointer to the value, or nullptr if absent (Java's get returning null). */
    const V* find(const K& key) const {
        for (const auto& entry : entries_) {
            if (entry.first == key) {
                return &entry.second;
            }
        }
        return nullptr;
    }

    /** Sums into an Integer-valued entry, like map.merge(key, value, Integer::sum). */
    void merge(const K& key, const V& value) {
        for (auto& entry : entries_) {
            if (entry.first == key) {
                entry.second += value;
                return;
            }
        }
        entries_.emplace_back(key, value);
    }

    const std::vector<std::pair<K, V>>& entries() const {
        return entries_;
    }

    size_t size() const {
        return entries_.size();
    }

    bool empty() const {
        return entries_.empty();
    }

    bool operator==(const LinkedMap& other) const {
        if (size() != other.size()) {
            return false;
        }
        for (const auto& entry : entries_) {
            const V* found = other.find(entry.first);
            if (found == nullptr || !(*found == entry.second)) {
                return false;
            }
        }
        return true;
    }

private:
    std::vector<std::pair<K, V>> entries_;
};

using Frequencies = LinkedMap<char, int32_t>;
using Codes = LinkedMap<char, std::string>;

/** Tree node; {@code ch} is set on leaves only. Links are non-owning; the HuffmanTree arena owns the nodes. */
struct HuffmanNode {
    std::optional<char> ch;
    const HuffmanNode* left;
    const HuffmanNode* right;
};

/** Owning arena of nodes plus the root pointer (Java's HuffmanNode.leaf / HuffmanNode.node factories live here). */
struct HuffmanTree {
    std::deque<HuffmanNode> nodes;
    const HuffmanNode* root = nullptr;

    const HuffmanNode* leaf(char ch) {
        nodes.push_back(HuffmanNode{ch, nullptr, nullptr});
        return &nodes.back();
    }

    const HuffmanNode* node(const HuffmanNode* left, const HuffmanNode* right) {
        nodes.push_back(HuffmanNode{std::nullopt, left, right});
        return &nodes.back();
    }
};

namespace {

struct Entry {
    int64_t weight;
    int32_t order;
    const HuffmanNode* tree;
};

/** priority_queue keeps the "largest" on top, so order by (weight, order) descending to pop the smallest first. */
struct EntryAfter {
    bool operator()(const Entry& a, const Entry& b) const {
        return a.weight != b.weight ? a.weight > b.weight : a.order > b.order;
    }
};

}  // namespace

/**
 * Greedy merging with a min-heap. Start with one leaf per character, weighted by its frequency. Repeatedly
 * remove the two lightest trees and join them under a new internal node whose weight is their sum, until one
 * tree remains. Rare characters therefore end up deep and common ones near the root, and the result minimises
 * the total encoded length (sum of frequency x code length). The lighter tree becomes the left child (code
 * bit 0). A running counter breaks ties between equal weights, so the output is deterministic and nodes are
 * never compared.
 *
 * <p>Returns the root (in the returned arena), or a null root for an empty map. A single character gets a root
 * that is itself the leaf. Frequencies must be positive (std::invalid_argument otherwise). Use a LinkedMap if the
 * insertion order should decide ties (as in Python's dict).
 *
 * <p>Time Complexity: O(n log n)
 * <p>Space Complexity: O(n)
 */
static HuffmanTree buildHuffmanTree(const Frequencies& frequencies) {
    for (const auto& entry : frequencies.entries()) {
        if (entry.second <= 0) {
            throw std::invalid_argument("frequencies must be positive");
        }
    }

    HuffmanTree tree;
    std::priority_queue<Entry, std::vector<Entry>, EntryAfter> heap;
    int32_t order = 0;
    for (const auto& e : frequencies.entries()) {
        heap.push(Entry{e.second, order++, tree.leaf(e.first)});
    }
    while (heap.size() > 1) {
        const Entry a = heap.top();
        heap.pop();
        const Entry b = heap.top();
        heap.pop();
        heap.push(Entry{a.weight + b.weight, order++, tree.node(a.tree, b.tree)});
    }
    tree.root = heap.empty() ? nullptr : heap.top().tree;
    return tree;
}

/**
 * Walks the tree: left is 0, right is 1, and the path to a leaf is its code. A tree that is only a single leaf
 * has an empty path, but a code must have at least one bit, so that lone character gets "0". Works for any
 * tree, including the prompt's (which is not an optimal one).
 *
 * <p>Time Complexity: O(total code length)
 * <p>Space Complexity: O(total code length)
 */
static Codes codesFromTree(const HuffmanNode* root) {
    Codes codes;
    if (root == nullptr) {
        return codes;
    }
    if (root->ch) {
        codes.put(*root->ch, "0");
        return codes;
    }

    std::vector<std::pair<const HuffmanNode*, std::string>> stack;
    stack.emplace_back(root, "");
    while (!stack.empty()) {
        auto [node, prefix] = std::move(stack.back());
        stack.pop_back();
        if (node->ch) {
            codes.put(*node->ch, prefix);
            continue;
        }
        if (node->right != nullptr) {
            stack.emplace_back(node->right, prefix + "1");
        }
        if (node->left != nullptr) {
            stack.emplace_back(node->left, prefix + "0");
        }
    }
    return codes;
}

/** The mapping the prompt asks for: character -> binary string. */
static Codes huffmanCodes(const Frequencies& frequencies) {
    const HuffmanTree tree = buildHuffmanTree(frequencies);
    return codesFromTree(tree.root);
}

/** Concatenates the code of every character; a character without a code throws NoSuchElementException. */
static std::string encode(const std::string& text, const Codes& codes) {
    std::string bits;
    for (const char c : text) {
        const std::string* code = codes.find(c);
        if (code == nullptr) {
            throw NoSuchElementException(std::string("no code for character '") + c + "'");
        }
        bits += *code;
    }
    return bits;
}

/** Reads the prefix-free bit string back into text; bits ending mid-code throw std::invalid_argument. */
static std::string decode(const std::string& bits, const Codes& codes) {
    std::unordered_map<std::string, char> reverse;
    for (const auto& e : codes.entries()) {
        reverse[e.second] = e.first;
    }
    std::string text;
    std::string current;
    for (const char bit : bits) {
        current += bit;
        const auto found = reverse.find(current);
        if (found != reverse.end()) {
            text += found->second;
            current.clear();
        }
    }
    if (!current.empty()) {
        throw std::invalid_argument("bits end in the middle of a code");
    }
    return text;
}

/**
 * Independent oracle for the minimum total encoded length: with the classic fact that the cost equals the sum
 * of every merged weight, found here by repeatedly merging the two smallest values of a plain sorted list (no
 * tree, no heap).
 */
static int64_t optimalCost(const Frequencies& frequencies) {
    std::vector<int64_t> weights;
    for (const auto& e : frequencies.entries()) {
        weights.push_back(e.second);
    }
    std::sort(weights.begin(), weights.end());
    int64_t cost = 0;
    while (weights.size() > 1) {
        const int64_t merged = weights[0] + weights[1];
        cost += merged;
        weights.erase(weights.begin(), weights.begin() + 2);
        weights.push_back(merged);
        std::sort(weights.begin(), weights.end());
    }
    return cost;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Map.toString: {a=1, b=2}. */
template <typename V>
static std::string fmt(const LinkedMap<char, V>& map) {
    std::string out = "{";
    bool first = true;
    for (const auto& e : map.entries()) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += std::format("{}={}", e.first, e.second);
    }
    return out + "}";
}

static bool startsWith(const std::string& text, const std::string& prefix) {
    return text.size() >= prefix.size() && text.compare(0, prefix.size(), prefix) == 0;
}

static bool prefixFree(const Codes& codeMap) {
    std::vector<std::string> values;
    for (const auto& e : codeMap.entries()) {
        values.push_back(e.second);
    }
    for (size_t i = 0; i < values.size(); i++) {
        for (size_t j = 0; j < values.size(); j++) {
            if (i != j && startsWith(values[j], values[i])) {
                return false;
            }
        }
    }
    return true;
}

static int64_t totalCost(const Frequencies& freqs, const Codes& codes) {
    int64_t cost = 0;
    for (const auto& e : codes.entries()) {
        cost += static_cast<int64_t>(*freqs.find(e.first)) * static_cast<int64_t>(e.second.size());
    }
    return cost;
}

static std::vector<int32_t> sortedLengths(const Codes& codes) {
    std::vector<int32_t> lengths;
    for (const auto& e : codes.entries()) {
        lengths.push_back(static_cast<int32_t>(e.second.size()));
    }
    std::sort(lengths.begin(), lengths.end());
    return lengths;
}

int main() {
    HuffmanTree promptArena;
    const HuffmanNode* c = promptArena.leaf('c');
    const HuffmanNode* a = promptArena.leaf('a');
    const HuffmanNode* t = promptArena.leaf('t');
    const HuffmanNode* s = promptArena.leaf('s');
    const HuffmanNode* promptTree = promptArena.node(
        promptArena.node(promptArena.node(c, nullptr), a),
        promptArena.node(t, promptArena.node(nullptr, s)));
    Codes codes = codesFromTree(promptTree);
    const Codes promptCodes = {{'c', "000"}, {'a', "01"}, {'t', "10"}, {'s', "111"}};
    check(1, codes == promptCodes && encode("cats", codes) == "0000110111",
          "the prompt's tree encodes 'cats' as 0000110111 | Got: " + fmt(codes));

    const Frequencies frequencies = {{'a', 45}, {'b', 13}, {'c', 12}, {'d', 16}, {'e', 9}, {'f', 5}};
    codes = huffmanCodes(frequencies);
    const int64_t cost = totalCost(frequencies, codes);
    check(2, cost == 224 && cost == optimalCost(frequencies) && sortedLengths(codes) == std::vector<int32_t>{1, 3, 3, 3, 4, 4},
          "the textbook example: total cost 224 and code lengths 1, 3, 3, 3, 4, 4 | Got: " + fmt(codes));

    size_t maxLen = 0;
    for (const auto& e : codes.entries()) {
        maxLen = std::max(maxLen, e.second.size());
    }
    int64_t kraftScaled = 0;   // sum of 2^-len scaled by 2^maxLen, so the check is exact
    for (const auto& e : codes.entries()) {
        kraftScaled += int64_t{1} << (maxLen - e.second.size());
    }
    check(3, prefixFree(codes) && kraftScaled == (int64_t{1} << maxLen),
          std::format("no code is a prefix of another and the code space is exactly full (Kraft sum {}/{})",
                      kraftScaled, int64_t{1} << maxLen));

    const std::string text = "abacabadabacabaeabacabadabacabaf";
    Frequencies counts;
    for (const char ch : text) {
        counts.merge(ch, 1);
    }
    const std::string bits = encode(text, huffmanCodes(counts));
    const bool ok = decode(bits, huffmanCodes(counts)) == text;
    check(4, ok, std::format("encoding then decoding gives the text back ({} bits for {} characters)", bits.size(),
                             text.size()));

    check(5, huffmanCodes(Frequencies{{'x', 7}}) == Codes{{'x', "0"}}, "a single character still gets one bit");
    check(6, huffmanCodes(Frequencies{}).empty(), "no characters, no codes");

    codes = huffmanCodes(Frequencies{{'p', 5}, {'q', 5}, {'r', 5}, {'s', 5}});
    check(7, sortedLengths(codes) == std::vector<int32_t>{2, 2, 2, 2},
          "four equal frequencies give four 2-bit codes | Got: " + fmt(codes));

    check(8, huffmanCodes(frequencies) == huffmanCodes(Frequencies(frequencies)),
          "the same input always gives the same codes");

    try {
        huffmanCodes(Frequencies{{'a', 0}});
        check(9, false, "zero frequency | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(9, true, "non-positive frequency raises IllegalArgumentException");
    }

    Random rng(91);
    std::vector<Frequencies> bad;
    for (int round = 0; round < 300; round++) {
        Frequencies freqs;
        const int32_t size = 2 + rng.nextInt(8);
        for (int32_t i = 0; i < size; i++) {
            const int32_t weight = 1 + rng.nextInt(30);
            freqs.put(static_cast<char>('a' + i), weight);
        }
        const Codes randomCodes = huffmanCodes(freqs);
        bool sameKeys = randomCodes.size() == freqs.size();
        for (const auto& e : freqs.entries()) {
            sameKeys = sameKeys && randomCodes.find(e.first) != nullptr;
        }
        if (totalCost(freqs, randomCodes) != optimalCost(freqs) || !prefixFree(randomCodes) || !sameKeys) {
            bad.push_back(freqs);
        }
    }
    check(10, bad.empty(), "300 seeded random alphabets: prefix-free codes with the minimum possible total "
                           "length | Bad: " + (bad.empty() ? std::string("[]") : fmt(bad.front())));

    // Java-specific extras: decode/encode error handling.
    bool decodeFails = false;
    try {
        decode("0", Codes{{'a', "00"}, {'b', "01"}});
    } catch (const std::invalid_argument&) {
        decodeFails = true;
    }
    bool encodeFails = false;
    try {
        encode("z", huffmanCodes(frequencies));
    } catch (const NoSuchElementException&) {
        encodeFails = true;
    }
    check(11, decodeFails && encodeFails,
          "bits ending mid-code raise IllegalArgumentException; an unknown character raises NoSuchElementException");

    return failures > 0 ? 1 : 0;
}
