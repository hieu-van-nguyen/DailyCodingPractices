/*
 * This problem was asked by Google.
 *
 * An XOR linked list is a more memory efficient doubly linked list. Instead
 * of each node holding next and prev fields, it holds a field named both,
 * which is an XOR of the next node and the previous node. Implement an XOR
 * linked list; it has an add(element) which adds the element to the end, and
 * a get(index) which returns the node at index.
 *
 * If using a language that has no pointers (such as Java), you can assume
 * you have access to getPointer and dereferencePointer functions that
 * convert between nodes and memory addresses.
 *
 * The Java original has no real pointers/addresses, so getPointer/dereferencePointer
 * are simulated there with an integer "address" table that holds a strong
 * reference to each node. This port keeps that design: a 32-bit integer
 * "address" table holds a non-owning pointer to each node (real pointers do not
 * fit in the 32-bit "both" field), so nodes are looked up by address instead
 * of by reinterpreting integers as pointers.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

template <typename T>
class XorLinkedList {
public:
    /** A list node: the value plus the XOR of the previous and next node addresses. */
    struct Node {
        const T val;
        int32_t both;   // XOR of prev address and next address

        explicit Node(T v) : val(std::move(v)), both(0) {}
    };

    XorLinkedList() {
        table_.push_back(nullptr);   // slot 0 is the null address
    }

    XorLinkedList(const XorLinkedList&) = delete;
    XorLinkedList& operator=(const XorLinkedList&) = delete;

    int32_t headAddr() const {
        return headAddr_;
    }

    int32_t tailAddr() const {
        return tailAddr_;
    }

    /**
     * Registers a node (once) and returns its simulated address (0 = null). Calling this again on the same node
     * object returns the same address, matching the real pointer semantics the prompt implies.
     */
    int32_t getPointer(Node* node) {
        if (node == nullptr) {
            return 0;
        }
        const auto existing = reverse_.find(node);
        if (existing != reverse_.end()) {
            return existing->second;
        }
        const int32_t addr = nextAddr_++;
        table_.push_back(node);   // index == addr
        reverse_.emplace(node, addr);
        return addr;
    }

    /** Returns the node stored at a simulated address (nullptr if 0 or unknown). */
    Node* dereferencePointer(int32_t addr) const {
        if (addr <= 0 || static_cast<size_t>(addr) >= table_.size()) {
            return nullptr;
        }
        return table_[static_cast<size_t>(addr)];
    }

    /**
     * Appends element to the end of the list.
     *
     * Time Complexity: O(1)
     * Space Complexity: O(1) per call (amortized over the list, O(n) total)
     */
    void add(T element) {
        owned_.push_back(std::make_unique<Node>(std::move(element)));
        Node* newNode = owned_.back().get();
        const int32_t newAddr = getPointer(newNode);

        if (headAddr_ == 0) {
            headAddr_ = newAddr;
            tailAddr_ = newAddr;
            newNode->both = 0;
            return;
        }

        Node* tailNode = dereferencePointer(tailAddr_);
        // tailNode currently has next = 0, so XOR-ing in newAddr flips its next from 0 -> newAddr while leaving
        // its prev untouched.
        tailNode->both ^= newAddr;
        // newNode's prev is the old tail, its next is 0 (it's now last).
        newNode->both = tailAddr_;
        tailAddr_ = newAddr;
    }

    /**
     * Returns the value at index by walking from head, recovering each "next" address as both XOR prev. Throws
     * std::out_of_range (Java: IndexOutOfBoundsException) for a negative or too-large index.
     *
     * Time Complexity: O(n)
     * Space Complexity: O(1)
     */
    T get(int32_t index) const {
        if (index < 0) {
            throw std::out_of_range("index out of range");
        }

        int32_t prev = 0;
        int32_t cur = headAddr_;
        for (int32_t i = 0; i < index; i++) {
            if (cur == 0) {
                throw std::out_of_range("index out of range");
            }
            const Node* node = dereferencePointer(cur);
            const int32_t nxt = node->both ^ prev;
            prev = cur;
            cur = nxt;
        }

        if (cur == 0) {
            throw std::out_of_range("index out of range");
        }

        return dereferencePointer(cur)->val;
    }

private:
    std::vector<std::unique_ptr<Node>> owned_;                 // nodes created by add(); loose nodes stay with the caller
    std::vector<Node*> table_;                                 // simulated memory: address -> Node
    std::unordered_map<const Node*, int32_t> reverse_;         // node -> address, keeps getPointer a bijection
    int32_t nextAddr_ = 1;                                     // address 0 is reserved for "null"
    int32_t headAddr_ = 0;
    int32_t tailAddr_ = 0;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString form: [a, b, c]. */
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

/** Runs f and reports whether it threw an E. */
template <class E, class F>
static bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    }
    return false;
}

int main() {
    // Test 1: basic add + get in order
    XorLinkedList<std::string> lst;
    for (const std::string element : {"a", "b", "c", "d"}) {
        lst.add(element);
    }
    std::vector<std::string> result;
    for (int32_t i = 0; i < 4; i++) {
        result.push_back(lst.get(i));
    }
    check(1, result == std::vector<std::string>{"a", "b", "c", "d"},
          std::format("basic add + get in order | Got: {}", fmt(result)));

    // Test 2: single element
    XorLinkedList<int32_t> single;
    single.add(42);
    check(2, single.get(0) == 42, "single element");

    // Test 3: out-of-range index raises
    const bool raised = throwsAs<std::out_of_range>([&] { single.get(5); });
    check(3, raised, "out-of-range index raises IndexOutOfBoundsException");

    // Test 4: larger list, spot-check a few indices
    XorLinkedList<int32_t> big;
    for (int32_t n = 0; n < 20; n++) {
        big.add(n);
    }
    check(4, big.get(0) == 0 && big.get(10) == 10 && big.get(19) == 19, "larger list, spot-check indices 0, 10, 19");

    // Extra Java-side checks (the Python suite has only the four above).
    const bool negativeRaises = throwsAs<std::out_of_range>([&] { big.get(-1); });
    const bool emptyRaises = throwsAs<std::out_of_range>([] {
        const XorLinkedList<int32_t> empty;
        empty.get(0);
    });
    check(5, negativeRaises && emptyRaises && big.get(19) == 19, "negative index and any index on an empty list raise");

    XorLinkedList<std::string> pointers;
    XorLinkedList<std::string>::Node loose("x");
    const int32_t first = pointers.getPointer(&loose);
    const bool stable = first != 0 && pointers.getPointer(&loose) == first && pointers.dereferencePointer(first) == &loose
            && pointers.getPointer(nullptr) == 0 && pointers.dereferencePointer(0) == nullptr
            && pointers.dereferencePointer(99) == nullptr;
    check(6, stable, "getPointer is stable per node, 0 means null, and dereferencePointer round-trips");

    XorLinkedList<int32_t> thousand;
    for (int32_t n = 0; n < 1000; n++) {
        thousand.add(n * 3);
    }
    bool all = true;
    for (int32_t n = 0; n < 1000; n++) {
        all = all && thousand.get(n) == n * 3;
    }
    // Java allows null elements (String null): modelled with std::optional<std::string>.
    XorLinkedList<std::optional<std::string>> withNull;
    withNull.add(std::nullopt);
    withNull.add("after");
    check(7, all && !withNull.get(0).has_value() && withNull.get(1) == std::optional<std::string>("after"),
          "1000 elements read back in order; null elements are allowed");

    return failures > 0 ? 1 : 0;
}
