/*
 * This problem was asked by Yahoo.
 *
 * Write an algorithm that computes the reversal of a directed graph. For
 * example, if a graph consists of A -> B -> C, it should become A <- B <- C
 */

#include <cstdint>
#include <format>
#include <initializer_list>
#include <iostream>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/** Insertion-ordered map (Java's LinkedHashMap): a vector of entries plus a key -> position index. */
template <typename K, typename V>
class LinkedMap {
public:
    using Entry = std::pair<K, V>;

    LinkedMap() = default;

    LinkedMap(std::initializer_list<Entry> init) {
        for (const Entry& entry : init) {
            put(entry.first, entry.second);
        }
    }

    void put(const K& key, V value) {
        const auto it = index_.find(key);
        if (it == index_.end()) {
            index_.emplace(key, entries_.size());
            entries_.emplace_back(key, std::move(value));
        } else {
            entries_[it->second].second = std::move(value);
        }
    }

    /** Java's computeIfAbsent(key, k -> new V()). */
    V& getOrCreate(const K& key) {
        const auto it = index_.find(key);
        if (it != index_.end()) {
            return entries_[it->second].second;
        }
        index_.emplace(key, entries_.size());
        entries_.emplace_back(key, V{});
        return entries_.back().second;
    }

    const V* find(const K& key) const {
        const auto it = index_.find(key);
        return it == index_.end() ? nullptr : &entries_[it->second].second;
    }

    bool empty() const { return entries_.empty(); }
    size_t size() const { return entries_.size(); }
    const std::vector<Entry>& entries() const { return entries_; }

    /** Java's Map.equals: same keys with equal values, insertion order ignored. */
    bool operator==(const LinkedMap& other) const {
        if (size() != other.size()) {
            return false;
        }
        for (const Entry& entry : entries_) {
            const V* match = other.find(entry.first);
            if (match == nullptr || !(*match == entry.second)) {
                return false;
            }
        }
        return true;
    }

private:
    std::vector<Entry> entries_;
    std::map<K, size_t> index_;
};

template <typename V>
using Graph = LinkedMap<V, std::vector<V>>;

template <typename V>
static std::string str(const V& value) {
    if constexpr (std::is_same_v<V, std::string>) {
        return value;
    } else {
        return std::to_string(value);
    }
}

/** Java's List.toString: [a, b, c]. */
template <typename V>
static std::string fmt(const std::vector<V>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += str(values[i]);
    }
    return out + "]";
}

/** Java's Map.toString: {a=[b], c=[]}. */
template <typename V>
static std::string fmt(const Graph<V>& graph) {
    std::string out = "{";
    bool first = true;
    for (const auto& entry : graph.entries()) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += str(entry.first) + "=" + fmt(entry.second);
    }
    return out + "}";
}

/**
 * Every edge u -> v becomes v -> u. Walk each adjacency list once and append u to v's list in the new graph.
 * Every vertex that appears anywhere (as a source or only as a target) is a key of the result, possibly with
 * an empty list, so no vertex is lost. Parallel edges are preserved, and the input graph is not modified.
 *
 * `graph` is an adjacency list {vertex: successors}.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
template <typename V>
static Graph<V> reverseGraph(const Graph<V>& graph) {
    Graph<V> reversed;
    for (const auto& entry : graph.entries()) {
        reversed.put(entry.first, std::vector<V>{});
    }
    for (const auto& entry : graph.entries()) {
        for (const V& v : entry.second) {
            reversed.getOrCreate(v).push_back(entry.first);
        }
    }
    return reversed;
}

/** Counts how many times each (u, v) edge occurs. */
template <typename V>
static std::map<std::pair<V, V>, int32_t> edgeMultiset(const Graph<V>& graph) {
    std::map<std::pair<V, V>, int32_t> counts;
    for (const auto& entry : graph.entries()) {
        for (const V& v : entry.second) {
            counts[std::make_pair(entry.first, v)] += 1;
        }
    }
    return counts;
}

template <typename V>
static std::set<V> keySet(const Graph<V>& graph) {
    std::set<V> keys;
    for (const auto& entry : graph.entries()) {
        keys.insert(entry.first);
    }
    return keys;
}

// --- Java's java.util.Random (48-bit LCG), so seeded tests reproduce Java's exact streams ---

class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;;) {
            r = u % bound;
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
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

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    using SGraph = Graph<std::string>;
    using IGraph = Graph<int32_t>;

    // A -> B -> C becomes A <- B <- C, i.e. B -> A and C -> B.
    const SGraph result = reverseGraph(SGraph({{"A", {"B"}}, {"B", {"C"}}, {"C", {}}}));
    const SGraph expected = SGraph({{"A", {}}, {"B", {"A"}}, {"C", {"B"}}});
    check(1, result == expected, "prompt example | Expected: " + fmt(expected) + ", Got: " + fmt(result));

    check(2, reverseGraph(SGraph{}).empty(), "empty graph");

    const SGraph onlyTarget = reverseGraph(SGraph({{"A", {"B"}}}));
    check(3, onlyTarget == SGraph({{"A", {}}, {"B", {"A"}}}),
          "a vertex that is only a target is kept | Got: " + fmt(onlyTarget));

    const IGraph cycle = reverseGraph(IGraph({{1, {2, 3}}, {2, {3}}, {3, {1}}}));
    const IGraph cycleExpected = IGraph({{1, {3}}, {2, {1}}, {3, {1, 2}}});
    check(4, cycle == cycleExpected, "cycle with a shortcut | Expected: " + fmt(cycleExpected) + ", Got: " + fmt(cycle));

    const IGraph loop = reverseGraph(IGraph({{1, {1}}}));
    check(5, loop == IGraph({{1, {1}}}), "self-loop is its own reverse | Got: " + fmt(loop));

    const IGraph parallel = reverseGraph(IGraph({{1, {2, 2}}}));
    check(6, parallel == IGraph({{1, {}}, {2, {1, 1}}}), "parallel edges are preserved | Got: " + fmt(parallel));

    const SGraph original = SGraph({{"A", {"B", "C"}}, {"B", {"C"}}});
    SGraph snapshot;
    for (const auto& entry : original.entries()) {
        snapshot.put(entry.first, std::vector<std::string>(entry.second));
    }
    reverseGraph(original);
    check(7, original == snapshot, "input is not modified");

    const SGraph twice = reverseGraph(reverseGraph(original));
    const bool ok = edgeMultiset(twice) == edgeMultiset(original) &&
                    keySet(twice) == std::set<std::string>{"A", "B", "C"};
    check(8, ok, "reversing twice gives back the same edges");

    JavaRandom rng(39);
    int bad = 0;
    for (int round = 0; round < 300; ++round) {
        const int32_t n = rng.nextInt(8);
        IGraph graph;
        for (int32_t v = 0; v < n; ++v) {
            std::vector<int32_t> successors;
            const int32_t count = rng.nextInt(4);
            for (int32_t k = 0; k < count; ++k) {
                successors.push_back(rng.nextInt(n));
            }
            graph.put(v, successors);
        }
        std::map<std::pair<int32_t, int32_t>, int32_t> flipped;
        for (const auto& edge : edgeMultiset(graph)) {
            flipped[std::make_pair(edge.first.second, edge.first.first)] = edge.second;
        }
        if (edgeMultiset(reverseGraph(graph)) != flipped) {
            ++bad;
        }
    }
    check(9, bad == 0, std::format("300 seeded random graphs: the edge multiset is exactly flipped | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
