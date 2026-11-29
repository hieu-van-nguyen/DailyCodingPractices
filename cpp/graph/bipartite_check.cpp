/*
 * This problem was asked by Dropbox.
 *
 * Given an undirected graph G, check whether it is bipartite. Recall that a
 * graph is bipartite if its vertices can be divided into two independent
 * sets, U and V, such that no edge connects vertices of the same set
 *
 * (In C++ the graph is a vector of (vertex, neighbours) pairs in insertion order, the stand-in for a
 * Java Map from vertex to a collection of neighbours.)
 */

#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <initializer_list>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <variant>
#include <vector>

/** Ordered adjacency list {vertex: neighbours} (a LinkedHashMap in Java). */
template <typename V>
using Graph = std::vector<std::pair<V, std::vector<V>>>;

/** java.util.Random's exact 48-bit LCG, so the seeded tests reproduce Java's streams. */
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
        int32_t u = r;
        r = u % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) < 0) {
            u = next(31);
            r = u % bound;
        }
        return r;
    }

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (uint64_t{1} << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

/**
 * Two-colour the graph with BFS. Colour a start vertex 0, give every neighbour the opposite colour, and fail
 * on an edge whose ends already share a colour, which exposes an odd cycle. Run from every uncoloured vertex
 * so that disconnected graphs are handled; each component is checked on its own. A self-loop joins a vertex
 * to itself and so is never bipartite.
 *
 * <p>{@code graph} is an adjacency list {vertex: neighbours}. An edge may be listed from one end only;
 * vertices that appear only as neighbours are included. The empty graph is bipartite.
 *
 * <p>Time Complexity: O(V + E)
 * <p>Space Complexity: O(V + E)
 */
template <typename V>
bool isBipartite(const Graph<V>& graph) {
    // Symmetric adjacency (LinkedHashMap<V, LinkedHashSet<V>> in Java): vertices and neighbours keep first-seen order.
    std::unordered_map<V, size_t> id;
    std::vector<std::vector<size_t>> adjacency;
    std::unordered_set<uint64_t> seenEdges;
    auto vertexId = [&](const V& vertex) {
        auto [it, inserted] = id.try_emplace(vertex, adjacency.size());
        if (inserted) {
            adjacency.emplace_back();
        }
        return it->second;
    };
    auto addNeighbour = [&](size_t from, size_t to) {
        if (seenEdges.insert((static_cast<uint64_t>(from) << 32) | static_cast<uint64_t>(to)).second) {
            adjacency[from].push_back(to);
        }
    };
    for (const auto& entry : graph) {
        const size_t u = vertexId(entry.first);
        for (const V& neighbour : entry.second) {
            const size_t v = vertexId(neighbour);
            addNeighbour(u, v);
            addNeighbour(v, u);
        }
    }

    std::vector<int32_t> colour(adjacency.size(), -1);
    for (size_t start = 0; start < adjacency.size(); start++) {
        if (colour[start] != -1) {
            continue;
        }
        colour[start] = 0;
        std::deque<size_t> queue;
        queue.push_back(start);
        while (!queue.empty()) {
            const size_t u = queue.front();
            queue.pop_front();
            for (size_t v : adjacency[u]) {
                if (colour[v] == -1) {
                    colour[v] = 1 - colour[u];
                    queue.push_back(v);
                } else if (colour[v] == colour[u]) {
                    return false;
                }
            }
        }
    }
    return true;
}

/**
 * Independent oracle: try every assignment of the vertices to two sets (a bitmask over the vertices, so at
 * most 62 vertices).
 */
template <typename V>
bool isBipartiteBruteForce(const Graph<V>& graph) {
    std::unordered_map<V, size_t> index;
    size_t vertexCount = 0;
    auto vertexId = [&](const V& vertex) {
        auto [it, inserted] = index.try_emplace(vertex, vertexCount);
        if (inserted) {
            vertexCount++;
        }
        return it->second;
    };
    for (const auto& entry : graph) {
        vertexId(entry.first);
    }
    for (const auto& entry : graph) {
        for (const V& neighbour : entry.second) {
            vertexId(neighbour);
        }
    }
    if (vertexCount > 62) {
        throw std::invalid_argument("the brute force supports at most 62 vertices");
    }
    std::vector<std::pair<size_t, size_t>> edges;
    for (const auto& entry : graph) {
        for (const V& neighbour : entry.second) {
            edges.emplace_back(index.at(entry.first), index.at(neighbour));
        }
    }
    for (uint64_t assignment = 0; assignment < (uint64_t{1} << vertexCount); assignment++) {
        bool ok = true;
        for (const auto& edge : edges) {
            if (((assignment >> edge.first) & 1) == ((assignment >> edge.second) & 1)) {
                ok = false;
                break;
            }
        }
        if (ok) {
            return true;
        }
    }
    return false;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java used Object vertices (Integers and Strings mixed): a variant of the two.
using Vertex = std::variant<int32_t, std::string>;
using Row = std::vector<Vertex>;

/** Builds a graph from rows {vertex, neighbour, neighbour, ...}; a row holding only a vertex has no neighbours. */
static Graph<Vertex> graphOf(const std::vector<Row>& rows) {
    Graph<Vertex> graph;
    for (const Row& r : rows) {
        graph.emplace_back(r[0], std::vector<Vertex>(r.begin() + 1, r.end()));
    }
    return graph;
}

template <typename... Args>
static Row row(Args&&... values) {
    return Row{Vertex(std::forward<Args>(values))...};
}

int main() {
    const std::vector<std::string> names = {
        "empty graph", "single vertex", "one edge", "path", "even cycle (square)", "odd cycle (triangle)", "pentagon",
        "tree", "complete bipartite K2,3", "disconnected: square plus triangle", "disconnected, both bipartite",
        "self-loop", "edge listed from both ends", "odd cycle only found from the far end",
    };
    const std::vector<Graph<Vertex>> graphs = {
        graphOf({}),
        graphOf({row(1)}),
        graphOf({row(1, 2)}),
        graphOf({row(1, 2), row(2, 3), row(3, 4)}),
        graphOf({row(1, 2), row(2, 3), row(3, 4), row(4, 1)}),
        graphOf({row(1, 2), row(2, 3), row(3, 1)}),
        graphOf({row(1, 2), row(2, 3), row(3, 4), row(4, 5), row(5, 1)}),
        graphOf({row(1, 2, 3), row(2, 4, 5), row(3, 6)}),
        graphOf({row("a", 1, 2, 3), row("b", 1, 2, 3)}),
        graphOf({row(1, 2), row(2, 3), row(3, 4), row(4, 1), row(5, 6), row(6, 7), row(7, 5)}),
        graphOf({row(1, 2), row(3, 4)}),
        graphOf({row(1, 1)}),
        graphOf({row(1, 2), row(2, 1)}),
        graphOf({row(1), row(2, 3), row(3, 4), row(4, 2)}),
    };
    const std::vector<bool> expected = {true, true, true, true, true, false, false, true, true, false, true, false, true, false};

    int number = 0;
    for (size_t i = 0; i < names.size(); i++) {
        number++;
        const bool result = isBipartite(graphs[i]);
        check(number, result == expected[i], std::format("{} | Expected: {}, Got: {}", names[i], expected[i], result));
    }

    number++;
    JavaRandom rng(33);
    int bad = 0;
    bool sawTrue = false;
    bool sawFalse = false;
    for (int round = 0; round < 400; round++) {
        const int32_t n = rng.nextInt(8);
        Graph<int32_t> graph;
        for (int32_t v = 0; v < n; v++) {
            graph.emplace_back(v, std::vector<int32_t>{});
        }
        for (int32_t u = 0; u < n; u++) {
            for (int32_t v = u; v < n; v++) {
                if (rng.nextDouble() < 0.25) {
                    graph[static_cast<size_t>(u)].second.push_back(v);
                }
            }
        }
        const bool result = isBipartite(graph);
        sawTrue = sawTrue || result;
        sawFalse = sawFalse || !result;
        if (result != isBipartiteBruteForce(graph)) {
            bad++;
        }
    }
    const bool ok = bad == 0 && sawTrue && sawFalse;
    check(number, ok, std::format("400 seeded random graphs match the two-set brute force (both outcomes occur) | Bad: {}", bad));

    // Extra: a long path (BFS is iterative, so no deep recursion) and the same path closed into an odd cycle.
    number++;
    Graph<int32_t> path;
    path.reserve(200000);
    for (int32_t v = 0; v < 200000; v++) {
        path.emplace_back(v, std::vector<int32_t>{v + 1});
    }
    const bool pathOk = isBipartite(path);
    path[199999].second[0] = 0;              // close 0 - 1 - ... - 199999 - 0: 200000 vertices, an even cycle
    const bool evenCycle = isBipartite(path);
    path[199999].second[0] = 1;              // 1 - ... - 199999 - 1: 199999 vertices, an odd cycle
    const bool oddCycle = isBipartite(path);
    check(number, pathOk && evenCycle && !oddCycle, "200000-vertex path / even cycle are bipartite, odd cycle is not");

    return failures > 0 ? 1 : 0;
}
