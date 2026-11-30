/*
 * This problem was asked by Google.
 *
 * Given the root to a binary tree, implement serialize(root), which
 * serializes the tree into a string, and deserialize(s), which deserializes
 * the string back into the tree.
 *
 * For example, given the following Node class (C++ version)
 *
 * struct Node {
 *     const std::string val;
 *     Node* left;
 *     Node* right;
 *
 *     Node(std::string val, Node* left, Node* right);
 * };
 *
 * The following test should pass:
 *
 * Node* node = arena.make("root", arena.make("left", arena.make("left.left"), nullptr), arena.make("right"));
 * assert(deserialize(serialize(node)).root->left->left->val == "left.left");
 */

#include <cstddef>
#include <cstdint>
#include <deque>
#include <iostream>
#include <string>
#include <type_traits>
#include <utility>
#include <vector>

struct Node {
    /** Always the string form of the value passed in (like the Python Node, which stores str(val)). */
    const std::string val;
    Node* left;
    Node* right;

    explicit Node(std::string v, Node* l = nullptr, Node* r = nullptr) : val(std::move(v)), left(l), right(r) {}
};

/** Owns every Node created through it (nodes are linked with raw non-owning pointers, stable deque addresses). */
class Arena {
public:
    Node* make(std::string val, Node* left = nullptr, Node* right = nullptr) {
        nodes_.emplace_back(std::move(val), left, right);
        return &nodes_.back();
    }

    /** Java's Node(Object val, ...) stores String.valueOf(val): non-string values are stringified. */
    template <typename V>
        requires std::is_arithmetic_v<V>
    Node* make(V val, Node* left = nullptr, Node* right = nullptr) {
        return make(std::to_string(val), left, right);
    }

private:
    std::deque<Node> nodes_;
};

/** A deserialized tree together with the nodes it owns. */
struct Tree : Arena {
    Node* root = nullptr;
};

/**
 * Encodes a tree to a single comma-separated string using a level-order (BFS) traversal, writing the literal
 * "None" for every missing child. The empty tree is "None". Values must not contain commas and must not be
 * the literal "None" (below the root), or they would be indistinguishable from the delimiter / the marker.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static std::string serialize(const Node* root) {
    if (root == nullptr) {
        return "None";
    }

    std::string out;
    std::vector<const Node*> pending;   // an indexed vector is the queue (it may hold nullptr placeholders)
    pending.push_back(root);
    std::size_t head = 0;
    while (head < pending.size()) {
        const Node* node = pending[head++];
        if (!out.empty()) {
            out += ',';
        }
        if (node == nullptr) {
            out += "None";
            continue;
        }
        out += node->val;
        pending.push_back(node->left);
        pending.push_back(node->right);
    }
    return out;
}

/**
 * Decodes a string produced by serialize back into a binary tree. The first value is the root; then
 * nodes are processed in the same level-order, each consuming the next two values as its left and right child
 * ("None" meaning no child; running out of values also means no child). "None" and the empty string give an
 * empty tree (nullptr root). Empty fields between commas are ignored.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static Tree deserialize(const std::string& s) {
    Tree tree;
    if (s == "None") {
        return tree;
    }

    std::vector<std::string> values;
    std::size_t start = 0;
    while (start <= s.size()) {
        std::size_t comma = s.find(',', start);
        if (comma == std::string::npos) {
            comma = s.size();
        }
        if (comma > start) {
            values.push_back(s.substr(start, comma - start));
        }
        start = comma + 1;
    }
    if (values.empty()) {
        return tree;
    }

    std::size_t next = 0;
    tree.root = tree.make(values[next++]);
    std::deque<Node*> q;
    q.push_back(tree.root);

    while (!q.empty()) {
        Node* node = q.front();
        q.pop_front();

        std::string leftVal = next < values.size() ? values[next++] : "None";
        if (leftVal != "None") {
            node->left = tree.make(leftVal);
            q.push_back(node->left);
        } else {
            node->left = nullptr;
        }

        std::string rightVal = next < values.size() ? values[next++] : "None";
        if (rightVal != "None") {
            node->right = tree.make(rightVal);
            q.push_back(node->right);
        } else {
            node->right = nullptr;
        }
    }

    return tree;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Iterative structural equality (values and shape). */
static bool sameTree(const Node* a, const Node* b) {
    std::vector<std::pair<const Node*, const Node*>> stack;
    stack.emplace_back(a, b);
    while (!stack.empty()) {
        auto [x, y] = stack.back();
        stack.pop_back();
        if (x == nullptr || y == nullptr) {
            if (x != y) {
                return false;
            }
            continue;
        }
        if (x->val != y->val) {
            return false;
        }
        stack.emplace_back(x->left, y->left);
        stack.emplace_back(x->right, y->right);
    }
    return true;
}

/** Deterministic splitmix64 generator standing in for java.util.Random (the numeric stream differs from Java). */
class Random {
public:
    explicit Random(uint64_t seed) : state_(seed) {}

    uint64_t nextLong() {
        state_ += 0x9E3779B97F4A7C15ULL;
        uint64_t z = state_;
        z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ULL;
        z = (z ^ (z >> 27)) * 0x94D049BB133111EBULL;
        return z ^ (z >> 31);
    }

    /** Uniform in [0, bound) via rejection sampling. */
    int32_t nextInt(int32_t bound) {
        const uint64_t b = static_cast<uint64_t>(bound);
        const uint64_t threshold = (UINT64_MAX - b + 1) % b;
        uint64_t r = nextLong();
        while (r < threshold) {
            r = nextLong();
        }
        return static_cast<int32_t>(r % b);
    }

    double nextDouble() { return static_cast<double>(nextLong() >> 11) * 0x1.0p-53; }

private:
    uint64_t state_;
};

static Node* randomTree(Random& rng, Arena& arena, int32_t depth) {
    if (depth == 0 || rng.nextDouble() < 0.25) {
        return nullptr;
    }
    int32_t val = rng.nextInt(100) - 50;
    Node* left = randomTree(rng, arena, depth - 1);
    Node* right = randomTree(rng, arena, depth - 1);
    return arena.make(val, left, right);
}

int main() {
    Arena arena;

    // Test case 1: the prompt example.
    Node* node1 = arena.make("root", arena.make("left", arena.make("left.left"), nullptr), arena.make("right"));
    std::string s1 = serialize(node1);
    Tree rebuilt1 = deserialize(s1);
    const Node* r1 = rebuilt1.root;
    check(1, s1 == "root,left,right,left.left,None,None,None,None,None",
          "Serialized string (BFS order: root, left, right, left.left, then None placeholders): " + s1);
    check(2,
          r1 != nullptr && r1->val == "root" && r1->left->val == "left" && r1->right->val == "right" &&
              r1->left->left != nullptr && r1->left->left->val == "left.left",
          "Reconstructed tree matches expected structure (deserialize(serialize(node)).left.left.val is left.left)");

    // Test case 2: simple single node (a non-string value is stored as its string form).
    Tree rebuilt2 = deserialize(serialize(arena.make(1)));
    check(3, rebuilt2.root != nullptr && rebuilt2.root->val == "1" && rebuilt2.root->left == nullptr &&
                 rebuilt2.root->right == nullptr,
          "Single node serialization/deserialization works");

    // Test case 3: empty tree.
    std::string s3 = serialize(nullptr);
    check(4, deserialize(s3).root == nullptr && s3 == "None", "Empty tree handled correctly");

    // Extras.
    check(5, deserialize("").root == nullptr && deserialize(",,").root == nullptr,
          "empty / delimiter-only strings give an empty tree");

    Random rng(21);
    int bad = 0;
    for (int round = 0; round < 500; ++round) {
        Arena roundArena;
        Node* tree = randomTree(rng, roundArena, 6);
        if (!sameTree(tree, deserialize(serialize(tree)).root)) {
            ++bad;
        }
    }
    check(6, bad == 0, "500 seeded random trees survive a serialize/deserialize round trip | Bad: " + std::to_string(bad));

    Node* chain = nullptr;
    for (int32_t i = 0; i < 100'000; ++i) {
        chain = arena.make(i, chain, nullptr);
    }
    check(7, sameTree(chain, deserialize(serialize(chain)).root), "100000-deep chain round trips (iterative)");

    return failures > 0 ? 1 : 0;
}
