/*
 * This problem was asked by Facebook.
 *
 * A graph is minimally-connected if it is connected and there is no edge
 * that can be removed while still leaving the graph connected. For example,
 * any binary tree is minimally-connected.
 *
 * Given an undirected graph, check if the graph is minimally-connected. You
 * can choose to represent the graph as either an adjacency matrix or
 * adjacency list.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <initializer_list>
#include <iostream>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <variant>
#include <vector>

namespace {

// Java's exact java.util.Random 48-bit LCG so the seeded tests reproduce Java's streams.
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
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java: u - r + m < 0 (int overflow wraps) means "retry"
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >= 0) {
                break;
            }
        }
        return r;
    }

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

// Graphs are adjacency lists {vertex: neighbours}. Java's LinkedHashMap/HashSet order is never observable in the
// results (only sets of vertices/edges are compared), so ordered std::map/std::set are used.

/** Distinct undirected edges (as sets of one or two vertices) and the full vertex set of an adjacency list. */
template <typename V>
struct EdgeSet {
    std::set<V> vertices;
    std::set<std::set<V>> edges;
};

template <typename V, typename Neighbours>
EdgeSet<V> edgeSet(const std::map<V, Neighbours>& graph) {
    EdgeSet<V> result;
    for (const auto& [key, neighbours] : graph) {
        result.vertices.insert(key);
    }
    for (const auto& [key, neighbours] : graph) {
        for (const V& v : neighbours) {
            result.vertices.insert(v);
            std::set<V> edge;
            edge.insert(key);
            edge.insert(v);
            result.edges.insert(edge);
        }
    }
    return result;
}

template <typename V>
bool isConnected(const std::set<V>& vertices, const std::set<std::set<V>>& edges) {
    if (vertices.empty()) {
        return false;
    }
    std::map<V, std::vector<V>> adjacency;
    for (const V& v : vertices) {
        adjacency[v];
    }
    for (const std::set<V>& edge : edges) {
        const std::vector<V> ends(edge.begin(), edge.end());
        const V& u = ends[0];
        const V& v = ends.size() == 1 ? ends[0] : ends[1];
        adjacency.at(u).push_back(v);
        adjacency.at(v).push_back(u);
    }

    const V& start = *vertices.begin();
    std::set<V> seen;
    seen.insert(start);
    std::vector<V> stack;
    stack.push_back(start);
    while (!stack.empty()) {
        const V top = stack.back();
        stack.pop_back();
        for (const V& neighbour : adjacency.at(top)) {
            if (seen.insert(neighbour).second) {
                stack.push_back(neighbour);
            }
        }
    }
    return seen.size() == vertices.size();
}

}  // namespace

/**
 * A connected graph on n vertices has at least n - 1 edges, and it is minimally connected exactly when it has
 * exactly n - 1, i.e. when it is a tree: with any extra edge there is a cycle, and an edge on a cycle can be
 * removed without disconnecting anything; with exactly n - 1 every edge is a bridge. So: count distinct edges,
 * require n - 1, then check connectivity with an iterative DFS.
 *
 * `graph` is an adjacency list {vertex: neighbours} of an undirected graph (listing an edge from either
 * end or both is fine; duplicates are collapsed). A self-loop is an extra edge, so it makes the graph not
 * minimally connected. A graph with no vertices is treated as not connected.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
template <typename V, typename Neighbours>
bool isMinimallyConnected(const std::map<V, Neighbours>& graph) {
    const EdgeSet<V> es = edgeSet(graph);
    if (static_cast<int64_t>(es.edges.size()) != static_cast<int64_t>(es.vertices.size()) - 1) {
        return false;
    }
    return isConnected(es.vertices, es.edges);
}

/** The same check for a symmetric 0/1 adjacency matrix. */
static bool isMinimallyConnectedMatrix(const std::vector<std::vector<int32_t>>& matrix) {
    std::map<int32_t, std::vector<int32_t>> graph;
    for (size_t i = 0; i < matrix.size(); ++i) {
        std::vector<int32_t> neighbours;
        for (size_t j = 0; j < matrix[i].size(); ++j) {
            if (matrix[i][j] != 0) {
                neighbours.push_back(static_cast<int32_t>(j));
            }
        }
        graph[static_cast<int32_t>(i)] = neighbours;
    }
    return isMinimallyConnected(graph);
}

/** Oracle straight from the definition: connected, and removing any single edge disconnects it. */
template <typename V, typename Neighbours>
bool isMinimallyConnectedByDefinition(const std::map<V, Neighbours>& graph) {
    const EdgeSet<V> es = edgeSet(graph);
    if (!isConnected(es.vertices, es.edges)) {
        return false;
    }
    for (const std::set<V>& edge : es.edges) {
        std::set<std::set<V>> without = es.edges;
        without.erase(edge);
        if (isConnected(es.vertices, without)) {
            return false;
        }
    }
    return true;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Heterogeneous fixture vertices (Java's Object keys): an int or a string.
using Obj = std::variant<int32_t, std::string>;
using ObjGraph = std::map<Obj, std::vector<Obj>>;

/** Builds a fixture map from key / neighbour-list pairs. */
static ObjGraph mapOf(std::initializer_list<std::pair<Obj, std::vector<Obj>>> pairs) {
    ObjGraph m;
    for (const auto& [key, neighbours] : pairs) {
        m[key] = neighbours;
    }
    return m;
}

using IntGraph = std::map<int32_t, std::vector<int32_t>>;

// Java's toString forms: [a, b], {k=[..]}, true/false.
static std::string fmt(const IntGraph& graph) {
    std::string out = "{";
    bool firstEntry = true;
    for (const auto& [vertex, neighbours] : graph) {
        if (!firstEntry) {
            out += ", ";
        }
        firstEntry = false;
        out += std::format("{}=[", vertex);
        for (size_t i = 0; i < neighbours.size(); ++i) {
            if (i > 0) {
                out += ", ";
            }
            out += std::to_string(neighbours[i]);
        }
        out += "]";
    }
    return out + "}";
}

static std::string fmt(const std::vector<IntGraph>& graphs) {
    std::string out = "[";
    for (size_t i = 0; i < graphs.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(graphs[i]);
    }
    return out + "]";
}

static std::string fmt(const std::set<bool>& values) {
    std::string out = "[";
    for (bool value : values) {
        if (out.size() > 1) {
            out += ", ";
        }
        out += value ? "true" : "false";
    }
    return out + "]";
}

int main() {
    std::vector<std::string> names;
    std::vector<ObjGraph> graphs;
    std::vector<bool> expecteds;

    names.push_back("binary tree");
    graphs.push_back(mapOf({{1, {2, 3}}, {2, {4, 5}}, {3, {}}, {4, {}}, {5, {}}}));
    expecteds.push_back(true);
    names.push_back("path");
    graphs.push_back(mapOf({{"a", {"b"}}, {"b", {"c"}}}));
    expecteds.push_back(true);
    names.push_back("triangle (cycle)");
    graphs.push_back(mapOf({{1, {2, 3}}, {2, {3}}}));
    expecteds.push_back(false);
    names.push_back("disconnected");
    graphs.push_back(mapOf({{1, {2}}, {3, {4}}}));
    expecteds.push_back(false);
    names.push_back("single vertex");
    graphs.push_back(mapOf({{1, {}}}));
    expecteds.push_back(true);
    names.push_back("two isolated vertices");
    graphs.push_back(mapOf({{1, {}}, {2, {}}}));
    expecteds.push_back(false);
    names.push_back("empty graph");
    graphs.push_back(mapOf({}));
    expecteds.push_back(false);
    names.push_back("cycle plus a tail");
    graphs.push_back(mapOf({{1, {2}}, {2, {3}}, {3, {1, 4}}}));
    expecteds.push_back(false);
    names.push_back("edge listed from both ends");
    graphs.push_back(mapOf({{1, {2}}, {2, {1}}}));
    expecteds.push_back(true);
    names.push_back("self-loop on a single vertex");
    graphs.push_back(mapOf({{1, {1}}}));
    expecteds.push_back(false);
    names.push_back("connected with a cycle but n-1 edges is impossible; 4-cycle");
    graphs.push_back(mapOf({{1, {2}}, {2, {3}}, {3, {4}}, {4, {1}}}));
    expecteds.push_back(false);

    for (size_t i = 0; i < names.size(); ++i) {
        const bool result = isMinimallyConnected(graphs[i]);
        check(static_cast<int>(i) + 1, result == expecteds[i],
              std::format("{} | Expected: {}, Got: {}", names[i], static_cast<bool>(expecteds[i]), result));
    }

    int testNumber = static_cast<int>(names.size()) + 1;
    const std::vector<std::vector<int32_t>> matrixTree = {{0, 1, 0}, {1, 0, 1}, {0, 1, 0}};
    const std::vector<std::vector<int32_t>> matrixCycle = {{0, 1, 1}, {1, 0, 1}, {1, 1, 0}};
    check(testNumber, isMinimallyConnectedMatrix(matrixTree) && !isMinimallyConnectedMatrix(matrixCycle),
          "adjacency matrix: path is minimal, triangle is not");

    ++testNumber;
    JavaRandom rng(5);
    std::vector<IntGraph> disagreements;
    std::set<bool> seen;
    for (int round = 0; round < 600; ++round) {
        const int32_t n = 1 + rng.nextInt(6);
        IntGraph graph;
        for (int32_t v = 0; v < n; ++v) {
            graph[v] = {};
        }
        for (int32_t u = 0; u < n; ++u) {
            for (int32_t v = u + 1; v < n; ++v) {
                if (rng.nextDouble() < 0.35) {
                    graph[u].push_back(v);
                }
            }
        }
        const bool fast = isMinimallyConnected(graph);
        seen.insert(fast);
        if (fast != isMinimallyConnectedByDefinition(graph)) {
            disagreements.push_back(graph);
        }
    }
    const std::vector<IntGraph> firstTwo(disagreements.begin(),
                                         disagreements.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, disagreements.size())));
    check(testNumber, disagreements.empty() && seen.size() == 2,
          "600 seeded random graphs match the remove-any-edge definition (both outcomes occur) | Bad: " + fmt(firstTwo) +
              ", outcomes: " + fmt(seen));

    return failures > 0 ? 1 : 0;
}
