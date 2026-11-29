/*
 * This problem was asked by Mozilla.
 *
 * A bridge in a connected (undirected) graph is an edge that, if removed,
 * causes the graph to become disconnected. Find all the bridges in a graph
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <initializer_list>
#include <iostream>
#include <map>
#include <optional>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <utility>
#include <vector>

// Formats values the way Java's toString does: [1, 2, 3] for lists.
template <typename T>
static std::string fmt(const T& value) {
    if constexpr (std::is_same_v<T, std::string>) {
        return value;
    } else if constexpr (std::is_arithmetic_v<T>) {
        return std::to_string(value);
    } else if constexpr (requires { value.toString(); }) {
        return value.toString();
    } else {
        std::string out = "[";
        bool first = true;
        for (const auto& element : value) {
            out += (first ? "" : ", ") + fmt(element);
            first = false;
        }
        return out + "]";
    }
}

/** An undirected edge between two vertices (Python: a (u, v) tuple). Ordered by u, then v. */
template <typename V>
struct Edge {
    V u;
    V v;

    /** The same edge written as (smaller, larger). */
    Edge ordered() const {
        return u <= v ? *this : Edge{v, u};
    }

    auto operator<=>(const Edge&) const = default;

    std::string toString() const {
        return "(" + fmt(u) + ", " + fmt(v) + ")";
    }
};

template <typename V>
static size_t vertexId(const V& vertex, std::map<V, size_t>& id, std::vector<V>& names,
                       std::vector<std::vector<std::pair<size_t, size_t>>>& adjacency) {
    auto existing = id.find(vertex);
    if (existing != id.end()) {
        return existing->second;
    }
    const size_t created = names.size();
    id[vertex] = created;
    names.push_back(vertex);
    adjacency.emplace_back();
    return created;
}

/**
 * Tarjan's bridge-finding algorithm with a depth-first search that records, for every vertex v, its
 * discovery time and low[v]: the earliest discovery time reachable from v's subtree using tree edges
 * and at most one back edge. A tree edge (parent, v) is a bridge exactly when low[v] > discovery[parent],
 * i.e. nothing in v's subtree can reach parent or above except through that edge. Edges are tracked by
 * their position in the input, so two parallel edges between the same pair are correctly not bridges (the
 * second one is a way around the first), and self-loops are ignored. The DFS uses an explicit stack, so
 * long paths cannot overflow the call stack.
 *
 * edges is a list of undirected edges. The graph need not be connected: bridges are reported for
 * every component. The result is a sorted list of edges written (smaller, larger).
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
template <typename V>
std::vector<Edge<V>> findBridges(const std::vector<Edge<V>>& edges) {
    constexpr size_t kNoEdge = static_cast<size_t>(-1);
    std::map<V, size_t> id;
    std::vector<V> names;
    std::vector<std::vector<std::pair<size_t, size_t>>> adjacency;  // per vertex: {neighbour, edge index}
    for (size_t index = 0; index < edges.size(); index++) {
        const Edge<V>& edge = edges[index];
        const size_t u = vertexId(edge.u, id, names, adjacency);
        const size_t v = vertexId(edge.v, id, names, adjacency);
        if (u != v) {
            adjacency[u].emplace_back(v, index);
            adjacency[v].emplace_back(u, index);
        }
    }

    const size_t n = names.size();
    std::vector<int32_t> discovery(n, -1);
    std::vector<int32_t> low(n, 0);
    std::vector<Edge<V>> bridges;
    int32_t clock = 0;

    std::vector<size_t> stackVertex(n);
    std::vector<size_t> stackArrivalEdge(n);
    std::vector<size_t> stackPosition(n);  // next neighbour to look at (the "iterator")

    for (size_t root = 0; root < n; root++) {
        if (discovery[root] != -1) {
            continue;
        }
        discovery[root] = low[root] = clock++;
        stackVertex[0] = root;
        stackArrivalEdge[0] = kNoEdge;
        stackPosition[0] = 0;
        size_t top = 1;
        while (top > 0) {
            const size_t vertex = stackVertex[top - 1];
            const size_t arrivalEdge = stackArrivalEdge[top - 1];
            const auto& neighbours = adjacency[vertex];
            bool advanced = false;
            while (stackPosition[top - 1] < neighbours.size()) {
                const auto entry = neighbours[stackPosition[top - 1]++];
                const size_t neighbour = entry.first;
                const size_t edgeIndex = entry.second;
                if (edgeIndex == arrivalEdge) {
                    continue;
                }
                if (discovery[neighbour] != -1) {
                    low[vertex] = std::min(low[vertex], discovery[neighbour]);  // a back edge
                } else {
                    discovery[neighbour] = low[neighbour] = clock++;
                    stackVertex[top] = neighbour;
                    stackArrivalEdge[top] = edgeIndex;
                    stackPosition[top] = 0;
                    top++;
                    advanced = true;
                    break;
                }
            }
            if (advanced) {
                continue;
            }
            top--;
            if (top > 0) {
                const size_t parent = stackVertex[top - 1];
                low[parent] = std::min(low[parent], low[vertex]);
                if (low[vertex] > discovery[parent]) {
                    bridges.push_back(Edge<V>{names[parent], names[vertex]}.ordered());
                }
            }
        }
    }
    std::stable_sort(bridges.begin(), bridges.end());
    return bridges;
}

static size_t find(std::vector<size_t>& parent, size_t v) {
    while (parent[v] != v) {
        parent[v] = parent[parent[v]];
        v = parent[v];
    }
    return v;
}

/** Number of connected components over the vertices of all, using only the edges of used. */
template <typename V>
static size_t components(const std::vector<Edge<V>>& all, const std::vector<Edge<V>>& used) {
    std::map<V, size_t> index;
    for (const Edge<V>& edge : all) {
        index.emplace(edge.u, index.size());
        index.emplace(edge.v, index.size());
    }
    std::vector<size_t> parent(index.size());
    for (size_t i = 0; i < parent.size(); i++) {
        parent[i] = i;
    }
    for (const Edge<V>& edge : used) {
        const size_t a = find(parent, index.at(edge.u));
        parent[a] = find(parent, index.at(edge.v));
    }
    size_t count = 0;
    for (size_t i = 0; i < parent.size(); i++) {
        if (find(parent, i) == i) {
            count++;
        }
    }
    return count;
}

/** Independent oracle: an edge is a bridge if deleting it increases the number of connected components. */
template <typename V>
std::vector<Edge<V>> findBridgesByRemoval(const std::vector<Edge<V>>& edges) {
    const size_t base = components(edges, edges);
    std::vector<Edge<V>> result;
    for (size_t i = 0; i < edges.size(); i++) {
        const Edge<V>& edge = edges[i];
        if (edge.u == edge.v) {
            continue;
        }
        std::vector<Edge<V>> without(edges.begin(), edges.begin() + static_cast<std::ptrdiff_t>(i));
        without.insert(without.end(), edges.begin() + static_cast<std::ptrdiff_t>(i) + 1, edges.end());
        if (components(edges, without) > base) {
            result.push_back(edge.ordered());
        }
    }
    std::stable_sort(result.begin(), result.end());
    return result;
}

// --- Test Suite ---

// Java's Random: the exact 48-bit LCG, so the seeded streams match the Java original.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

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
        r = u % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) < 0) {
            u = next(31);
            r = u % bound;
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** edges({1, 2, 2, 3}) is the edge list [(1, 2), (2, 3)]. */
template <typename V = int32_t>
static std::vector<Edge<V>> edges(std::initializer_list<V> endpoints = {}) {
    const std::vector<V> flat(endpoints);
    std::vector<Edge<V>> result;
    for (size_t i = 0; i + 1 < flat.size(); i += 2) {
        result.push_back(Edge<V>{flat[i], flat[i + 1]});
    }
    return result;
}

static void runCase(int number, const std::string& name, const std::vector<Edge<int32_t>>& graphEdges,
                    const std::vector<Edge<int32_t>>& expected) {
    const std::vector<Edge<int32_t>> result = findBridges(graphEdges);
    check(number, result == expected, std::format("{} | Expected: {}, Got: {}", name, fmt(expected), fmt(result)));
}

int main() {
    const std::vector<Edge<std::string>> pathLetters = edges<std::string>({"A", "B", "B", "C"});
    const std::vector<Edge<std::string>> letterResult = findBridges(pathLetters);
    check(1, letterResult == pathLetters,
          std::format("path A-B-C: every edge is a bridge | Expected: {}, Got: {}", fmt(pathLetters), fmt(letterResult)));
    runCase(2, "triangle: no bridges", edges({1, 2, 2, 3, 3, 1}), edges());
    runCase(3, "triangle with a tail", edges({1, 2, 2, 3, 3, 1, 3, 4}), edges({3, 4}));
    runCase(4, "two triangles joined by one edge", edges({1, 2, 2, 3, 3, 1, 3, 4, 4, 5, 5, 6, 6, 4}), edges({3, 4}));
    runCase(5, "a tree: all edges", edges({1, 2, 1, 3, 3, 4, 3, 5}), edges({1, 2, 1, 3, 3, 4, 3, 5}));
    runCase(6, "parallel edges are not bridges", edges({1, 2, 1, 2, 2, 3}), edges({2, 3}));
    runCase(7, "self-loops are ignored", edges({1, 1, 1, 2}), edges({1, 2}));
    runCase(8, "empty graph", edges(), edges());
    runCase(9, "two components", edges({1, 2, 3, 4, 4, 5, 5, 3}), edges({1, 2}));
    runCase(10, "square with a diagonal: none", edges({1, 2, 2, 3, 3, 4, 4, 1, 1, 3}), edges());

    std::vector<Edge<int32_t>> path;
    for (int32_t i = 0; i < 5000; i++) {
        path.push_back(Edge<int32_t>{i, i + 1});
    }
    check(11, findBridges(path) == path, "a 5000-edge path is handled without recursion");

    JavaRandom rng(92);
    std::vector<std::vector<Edge<int32_t>>> bad;
    int32_t withBridges = 0;
    int32_t without = 0;
    for (int round = 0; round < 500; round++) {
        const int32_t n = 1 + rng.nextInt(8);
        std::vector<Edge<int32_t>> graph;
        const int32_t count = rng.nextInt(13);
        for (int32_t i = 0; i < count; i++) {
            const int32_t first = rng.nextInt(n);  // sequenced explicitly: Java evaluates arguments left to right
            const int32_t second = rng.nextInt(n);
            graph.push_back(Edge<int32_t>{first, second});
        }
        const std::vector<Edge<int32_t>> result = findBridges(graph);
        if (result.empty()) {
            without++;
        } else {
            withBridges++;
        }
        if (result != findBridgesByRemoval(graph)) {
            bad.push_back(graph);
        }
    }
    const bool ok = bad.empty() && withBridges > 50 && without > 50;
    check(12, ok,
          std::format("500 seeded random multigraphs match 'remove each edge and count components' ({} with bridges, "
                      "{} without) | Bad: {}",
                      withBridges, without, bad.empty() ? std::string("[]") : fmt(bad.front())));

    const std::vector<Edge<int32_t>> reversed = edges({2, 1, 3, 2});
    check(13, findBridges(reversed) == edges({1, 2, 2, 3}),
          "edges given as (larger, smaller) are reported as (smaller, larger)");

    return failures > 0 ? 1 : 0;
}
