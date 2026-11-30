/*
 * This question was asked by Snapchat.
 *
 * Given the head to a singly linked list, where each node also has a
 * "random" pointer that points to anywhere in the linked list, deep clone
 * the list
 */

#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <type_traits>
#include <unordered_map>
#include <vector>

struct Node {
    int32_t val;
    Node* next = nullptr;
    Node* random = nullptr;

    explicit Node(int32_t v) : val(v) {}
};

/** Owns every node allocated through it; nodes keep stable addresses (deque), links are raw non-owning pointers. */
class NodeArena {
public:
    Node* make(int32_t val) {
        nodes_.emplace_back(val);
        return &nodes_.back();
    }

private:
    std::deque<Node> nodes_;
};

/**
 * Two passes with an identity map from each original node to its clone. Pass 1 creates a clone (value only)
 * for every node. Pass 2 wires up each clone's {@code next} and {@code random} by translating the original's
 * pointers through the map, so every pointer in the copy refers to a node inside the copy -- never back into
 * the original list. {@code nullptr} (end of list / no random target) maps to {@code nullptr}.
 *
 * <p>The original list is not modified. The clones are allocated in the given arena.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(n) for the map
 */
static Node* cloneList(NodeArena& arena, const Node* head) {
    if (head == nullptr) {
        return nullptr;
    }

    std::unordered_map<const Node*, Node*> clones;
    const Node* node = head;
    while (node != nullptr) {
        clones[node] = arena.make(node->val);
        node = node->next;
    }

    clones[nullptr] = nullptr;
    node = head;
    while (node != nullptr) {
        clones.at(node)->next = clones.at(node->next);
        clones.at(node)->random = clones.at(node->random);
        node = node->next;
    }

    return clones.at(head);
}

/** Builds a list from values; randomIndices[i] is an index, or -1 for no random pointer (Python's None). */
static Node* build(NodeArena& arena, const std::vector<int32_t>& values, const std::vector<int32_t>& randomIndices) {
    std::vector<Node*> nodes;
    for (int32_t value : values) {
        nodes.push_back(arena.make(value));
    }
    for (size_t i = 0; i < nodes.size(); i++) {
        if (i + 1 < nodes.size()) {
            nodes[i]->next = nodes[i + 1];
        }
        if (randomIndices[i] >= 0) {
            nodes[i]->random = nodes[static_cast<size_t>(randomIndices[i])];
        }
    }
    return !nodes.empty() ? nodes[0] : nullptr;
}

static std::vector<Node*> walk(Node* head) {
    std::vector<Node*> nodes;
    while (head != nullptr) {
        nodes.push_back(head);
        head = head->next;
    }
    return nodes;
}

// --- Test Suite ---

template <typename T>
static std::string fmt(const T& v);

static std::string fmtOptional(const std::optional<int32_t>& v) {
    return v.has_value() ? std::to_string(*v) : std::string("null");
}

template <typename T>
static std::string fmt(const T& v) {
    if constexpr (std::is_same_v<T, std::optional<int32_t>>) {
        return fmtOptional(v);
    } else {
        std::string s = "[";
        bool first = true;
        for (const auto& e : v) {
            if (!first) {
                s += ", ";
            }
            first = false;
            s += fmt(e);
        }
        return s + "]";
    }
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    NodeArena arena;
    //  1 -> 2 -> 3 -> 4 with random: 1->3, 2->1, 3->3 (self), 4->None
    Node* original = build(arena, {1, 2, 3, 4}, {2, 0, 2, -1});
    const std::vector<Node*> originalNodes = walk(original);
    Node* clone = cloneList(arena, original);
    const std::vector<Node*> cloneNodes = walk(clone);

    std::vector<int32_t> cloneValues;
    for (const Node* n : cloneNodes) {
        cloneValues.push_back(n->val);
    }
    check(1, cloneValues == std::vector<int32_t>{1, 2, 3, 4}, "values preserved in order");

    bool noShared = cloneNodes.size() == originalNodes.size();
    for (size_t i = 0; i < cloneNodes.size() && i < originalNodes.size(); i++) {
        noShared &= cloneNodes[i] != originalNodes[i];
    }
    check(2, noShared, "no clone node is an original node");

    std::unordered_map<const Node*, int32_t> indexOfClone;
    for (size_t i = 0; i < cloneNodes.size(); i++) {
        indexOfClone[cloneNodes[i]] = static_cast<int32_t>(i);
    }
    std::vector<std::optional<int32_t>> randomTargets;
    for (const Node* n : cloneNodes) {
        randomTargets.push_back(n->random != nullptr ? std::optional<int32_t>(indexOfClone.at(n->random))
                                                     : std::nullopt);
    }
    const std::vector<std::optional<int32_t>> expectedTargets = {2, 0, 2, std::nullopt};
    check(3, randomTargets == expectedTargets,
          std::format("random pointers point INTO the clone, same shape | Expected: {}, Got: {}",
                      fmt(expectedTargets), fmt(randomTargets)));

    bool leaks = false;
    for (size_t i = 0; i < cloneNodes.size(); i++) {
        const Node* c = cloneNodes[i];
        if (c->random != nullptr && c->random == originalNodes[i]->random) {
            leaks = true;
        }
    }
    check(4, !leaks, "no clone random pointer aliases an original node");

    std::vector<int32_t> originalValues;
    for (const Node* n : walk(original)) {
        originalValues.push_back(n->val);
    }
    const bool originalIntact =
        originalValues == std::vector<int32_t>{1, 2, 3, 4} && originalNodes[0]->random == originalNodes[2];
    check(5, originalIntact, "original list is unchanged");

    check(6, cloneList(arena, nullptr) == nullptr, "empty list -> None (nullptr)");

    Node* single = build(arena, {7}, {0});  // one node whose random points to itself
    Node* clonedSingle = cloneList(arena, single);
    const bool ok = clonedSingle != single && clonedSingle->random == clonedSingle;
    check(7, ok, "single node with self-random maps to the clone itself");

    return failures > 0 ? 1 : 0;
}
