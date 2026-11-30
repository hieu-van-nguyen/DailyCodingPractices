/*
 * This problem was asked by Google.
 *
 * Given two singly linked lists that intersect at some point, find the
 * intersecting node. The lists are non-cyclical.
 *
 * For example, given A = 3 -> 7 -> 8 -> 10 and B = 99 -> 1 -> 8 -> 10, return
 * the node with value 8.
 *
 * In this example, assume nodes with the same value are the exact same node
 * objects.
 *
 * Do this in O(M + N) time (where M and N are the lengths of the lists) and
 * constant space.
 */

#include <cstdint>
#include <deque>
#include <iostream>
#include <string>
#include <utility>

template <typename T>
struct Node {
    T val;
    Node<T>* next;

    explicit Node(T v, Node<T>* n = nullptr) : val(std::move(v)), next(n) {}
};

/** Owns every node allocated through it; nodes keep stable addresses (deque), links are raw non-owning pointers. */
template <typename T>
class NodeArena {
public:
    Node<T>* make(T val, Node<T>* next = nullptr) {
        nodes_.emplace_back(std::move(val), next);
        return &nodes_.back();
    }

private:
    std::deque<Node<T>> nodes_;
};

template <typename T>
static int32_t length(const Node<T>* node) {
    int32_t count = 0;
    while (node != nullptr) {
        count++;
        node = node->next;
    }
    return count;
}

/**
 * Length-difference walk: measure both lists' lengths, advance the pointer on the longer list by the
 * difference so both pointers are the same distance from the end, then step both forward together -- they
 * must meet at the intersection node (or both hit nullptr if there is none). Avoids the O(M+N) extra space a
 * visited-set approach would use. Returns the shared node (compared by reference), or nullptr if the lists never
 * converge.
 *
 * <p>Time Complexity: O(M + N)
 * <p>Space Complexity: O(1)
 */
template <typename T>
static Node<T>* getIntersectionNode(Node<T>* headA, Node<T>* headB) {
    const int32_t lenA = length(headA);
    const int32_t lenB = length(headB);
    Node<T>* a = headA;
    Node<T>* b = headB;

    if (lenA > lenB) {
        for (int32_t i = 0; i < lenA - lenB; i++) {
            a = a->next;
        }
    } else {
        for (int32_t i = 0; i < lenB - lenA; i++) {
            b = b->next;
        }
    }

    while (a != b) {
        a = a->next;
        b = b->next;
    }

    return a;  // the shared node, or nullptr if the lists never converge
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    NodeArena<int32_t> ints;
    NodeArena<std::string> strings;

    // Shared tail: 8 -> 10
    Node<int32_t>* shared = ints.make(8, ints.make(10));
    Node<int32_t>* a = ints.make(3, ints.make(7, shared));
    Node<int32_t>* b = ints.make(99, ints.make(1, shared));

    Node<int32_t>* result = getIntersectionNode(a, b);
    check(1, result == shared,
          "Expected node with val 8, Got val " + (result == nullptr ? std::string("null") : std::to_string(result->val)));

    // Same length lists, intersection near the head.
    Node<std::string>* shared2 = strings.make("x");
    Node<std::string>* a2 = strings.make("1", shared2);
    Node<std::string>* b2 = strings.make("2", shared2);
    Node<std::string>* result2 = getIntersectionNode(a2, b2);
    check(2, result2 == shared2, "Expected shared2 node");

    // No intersection at all.
    Node<int32_t>* a3 = ints.make(1, ints.make(2));
    Node<int32_t>* b3 = ints.make(3, ints.make(4));
    Node<int32_t>* result3 = getIntersectionNode(a3, b3);
    check(3, result3 == nullptr, std::string("Expected None (nullptr), Got ") + (result3 == nullptr ? "null" : "node"));

    // One list empty.
    Node<int32_t>* result4 = getIntersectionNode<int32_t>(nullptr, ints.make(1));
    check(4, result4 == nullptr, std::string("Expected None (nullptr), Got ") + (result4 == nullptr ? "null" : "node"));

    // Identical single shared node with very different prefix lengths.
    Node<std::string>* tail = strings.make("end");
    Node<std::string>* longList = strings.make("1", strings.make("2", strings.make("3", strings.make("4", tail))));
    Node<std::string>* shortList = strings.make("9", tail);
    Node<std::string>* result5 = getIntersectionNode(longList, shortList);
    check(5, result5 == tail, "Expected tail node");

    return failures > 0 ? 1 : 0;
}
