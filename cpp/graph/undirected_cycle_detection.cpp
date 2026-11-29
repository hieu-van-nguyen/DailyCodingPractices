/*
 * This problem was asked by Pandora.
 *
 * Given an undirected graph, determine if it contains a cycle.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

/** java.util.Random: the exact 48-bit LCG, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r;; u = next(31)) {
                r = u % bound;
                // Java: u - r + m < 0 (int overflow) means reject.
                const int32_t probe = static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                                           + static_cast<uint32_t>(m));
                if (probe >= 0) {
                    break;
                }
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** An undirected edge between two vertices (u == v is a self-loop). */
template <typename V>
struct Edge {
    V u;
    V v;
    bool operator==(const Edge&) const = default;
};

template <typename V>
struct EdgeHash {
    std::size_t operator()(const Edge<V>& edge) const {
        const std::size_t a = std::hash<V>{}(edge.u);
        const std::size_t b = std::hash<V>{}(edge.v);
        return a * 1000003U + b;
    }
};

namespace {

template <typename V>
struct Arc {
    V to;
    int32_t edgeIndex;
};

template <typename V>
struct Visit {
    V vertex;
    int32_t arrivalEdge;
};

}  // namespace

/**
 * Iterative depth-first search over an edge list. Walking from a vertex, any edge that leads to an
 * already-visited vertex, other than the very edge we arrived by, closes a cycle. Edges are identified by
 * their position in the list rather than by their endpoints, so that
 * - two parallel edges between the same vertices ARE a cycle (the second is a different edge from the one
 *   arrived by), and
 * - a self-loop (u, u) IS a cycle.
 * Each connected component is searched separately.
 *
 * (The graph is given as edges rather than an adjacency list, because an adjacency list cannot tell one
 * friendship listed twice from two real parallel edges. edgesFromAdjacency converts a symmetric
 * adjacency list, treating a repeated pair as one edge.)
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
template <typename V>
bool hasCycle(const std::vector<Edge<V>>& edges) {
    // Insertion-ordered adjacency (Java LinkedHashMap): key order + map.
    std::vector<V> order;
    std::unordered_map<V, std::vector<Arc<V>>> adjacency;
    auto touch = [&](const V& key) -> std::vector<Arc<V>>& {
        auto found = adjacency.find(key);
        if (found == adjacency.end()) {
            order.push_back(key);
            found = adjacency.emplace(key, std::vector<Arc<V>>{}).first;
        }
        return found->second;
    };
    for (std::size_t index = 0; index < edges.size(); ++index) {
        const V& u = edges[index].u;
        const V& v = edges[index].v;
        if (u == v) {
            return true;
        }
        const auto edgeIndex = static_cast<int32_t>(index);
        touch(u).push_back(Arc<V>{v, edgeIndex});
        touch(v).push_back(Arc<V>{u, edgeIndex});
    }

    std::unordered_set<V> visited;
    for (const V& root : order) {
        if (visited.contains(root)) {
            continue;
        }
        visited.insert(root);
        std::vector<Visit<V>> stack;  // (vertex, edge used to reach it)
        stack.push_back(Visit<V>{root, -1});
        while (!stack.empty()) {
            const Visit<V> current = stack.back();
            stack.pop_back();
            for (const Arc<V>& arc : adjacency.at(current.vertex)) {
                if (arc.edgeIndex == current.arrivalEdge) {
                    continue;
                }
                if (visited.contains(arc.to)) {
                    return true;
                }
                visited.insert(arc.to);
                stack.push_back(Visit<V>{arc.to, arc.edgeIndex});
            }
        }
    }
    return false;
}

/**
 * Turns a map {vertex to neighbours} into an edge list. In an undirected graph every edge appears at both
 * ends (u lists v and v lists u), so the mirrored entries collapse into one edge: between two different
 * vertices the multiplicity is the larger of the two directed counts (listing a pair twice from the same
 * side means two parallel edges). A vertex listing itself is a self-loop, once per listing.
 *
 * The graph is given as insertion-ordered (vertex, neighbours) pairs (Java LinkedHashMap).
 */
template <typename V>
std::vector<Edge<V>> edgesFromAdjacency(const std::vector<std::pair<V, std::vector<V>>>& graph) {
    // Insertion-ordered counts (Java LinkedHashMap<Edge, Integer>): ordered keys + index map.
    std::vector<std::pair<Edge<V>, int32_t>> counts;
    std::unordered_map<Edge<V>, std::size_t, EdgeHash<V>> position;
    for (const auto& entry : graph) {
        for (const V& v : entry.second) {
            const Edge<V> key{entry.first, v};
            auto found = position.find(key);
            if (found == position.end()) {
                position.emplace(key, counts.size());
                counts.emplace_back(key, 1);
            } else {
                ++counts[found->second].second;
            }
        }
    }
    std::vector<Edge<V>> edges;
    std::unordered_set<Edge<V>, EdgeHash<V>> done;  // unordered pairs: both orientations are checked
    for (const auto& entry : counts) {
        const V& u = entry.first.u;
        const V& v = entry.first.v;
        const int32_t count = entry.second;
        if (u == v) {
            for (int32_t i = 0; i < count; ++i) {
                edges.push_back(Edge<V>{u, v});
            }
            continue;
        }
        if (done.contains(Edge<V>{u, v}) || done.contains(Edge<V>{v, u})) {
            continue;
        }
        done.insert(Edge<V>{u, v});
        int32_t reverse = 0;
        auto back = position.find(Edge<V>{v, u});
        if (back != position.end()) {
            reverse = counts[back->second].second;
        }
        const int32_t multiplicity = count > reverse ? count : reverse;
        for (int32_t i = 0; i < multiplicity; ++i) {
            edges.push_back(Edge<V>{u, v});
        }
    }
    return edges;
}

namespace {

template <typename V>
V find(std::unordered_map<V, V>& parent, const V& start) {
    V v = start;
    parent.emplace(v, v);  // putIfAbsent
    while (!(parent.at(v) == v)) {
        const V grand = parent.at(parent.at(v));
        parent[v] = grand;
        v = parent.at(v);
    }
    return v;
}

}  // namespace

/**
 * Independent oracle: a graph is a forest exactly when E = V - C (edges = vertices - components); any extra
 * edge, including a parallel edge or a self-loop, means a cycle. Components come from union-find.
 */
template <typename V>
bool hasCycleByCounting(const std::vector<Edge<V>>& edges) {
    std::unordered_map<V, V> parent;
    for (const Edge<V>& edge : edges) {
        const V rootU = find(parent, edge.u);
        const V rootV = find(parent, edge.v);
        parent[rootU] = rootV;
    }
    std::unordered_set<V> vertices;
    for (const Edge<V>& edge : edges) {
        vertices.insert(edge.u);
        vertices.insert(edge.v);
    }
    std::unordered_set<V> roots;
    for (const V& v : vertices) {
        roots.insert(find(parent, v));
    }
    return edges.size() > vertices.size() - roots.size();
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Edge list from flat pairs: ints(1, 2, 2, 3) is [(1, 2), (2, 3)]. */
template <typename... Ts>
static std::vector<Edge<int32_t>> ints(Ts... values) {
    const std::vector<int32_t> flat{static_cast<int32_t>(values)...};
    std::vector<Edge<int32_t>> edges;
    for (std::size_t i = 0; i < flat.size(); i += 2) {
        edges.push_back(Edge<int32_t>{flat[i], flat[i + 1]});
    }
    return edges;
}

/** Java record toString form: [Edge[u=1, v=2], Edge[u=2, v=3]]. */
static std::string fmt(const std::vector<Edge<int32_t>>& edges) {
    std::string out = "[";
    for (std::size_t i = 0; i < edges.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("Edge[u={}, v={}]", edges[i].u, edges[i].v);
    }
    return out + "]";
}

static int testNumber = 0;

static void expect(const std::string& name, bool result, bool expected) {
    ++testNumber;
    check(testNumber, result == expected, std::format("{} | Expected: {}, Got: {}", name, expected, result));
}

int main() {
    expect("empty graph", hasCycle(ints()), false);
    expect("single edge", hasCycle(ints(1, 2)), false);
    expect("path", hasCycle(ints(1, 2, 2, 3, 3, 4)), false);
    expect("triangle", hasCycle(ints(1, 2, 2, 3, 3, 1)), true);
    expect("tree", hasCycle(ints(1, 2, 1, 3, 2, 4, 2, 5)), false);
    expect("tree plus one edge", hasCycle(ints(1, 2, 1, 3, 2, 4, 2, 5, 4, 5)), true);
    expect("self-loop", hasCycle(ints(1, 1)), true);
    expect("parallel edges", hasCycle(ints(1, 2, 1, 2)), true);
    expect("cycle in the second component", hasCycle(ints(1, 2, 3, 4, 4, 5, 5, 3)), true);
    expect("two separate trees", hasCycle(ints(1, 2, 3, 4)), false);
    const std::vector<Edge<char>> square{Edge<char>{'a', 'b'}, Edge<char>{'b', 'c'}, Edge<char>{'c', 'd'},
                                         Edge<char>{'d', 'a'}};
    expect("a 4-cycle", hasCycle(square), true);
    expect("reversed duplicate of the same pair", hasCycle(ints(1, 2, 2, 1)), true);

    ++testNumber;
    const std::vector<std::pair<int32_t, std::vector<int32_t>>> mirrored{
        {0, {1, 2}}, {1, {0, 3}}, {2, {0}}, {3, {1}}};
    const std::vector<std::pair<int32_t, std::vector<int32_t>>> cyclic{{0, {1, 2}}, {1, {0, 2}}, {2, {0, 1}}};
    const bool adjacencyOk = !hasCycle(edgesFromAdjacency(mirrored)) && hasCycle(edgesFromAdjacency(cyclic))
                             && edgesFromAdjacency(mirrored).size() == 3 && edgesFromAdjacency(cyclic).size() == 3;
    check(testNumber, adjacencyOk,
          "adjacency-list input: mirrored entries are one edge (a tree is acyclic), a triangle is a cycle");

    ++testNumber;
    JavaRandom rng(103);
    int bad = 0;
    int cyclicCount = 0;
    int acyclicCount = 0;
    std::string firstBad;
    for (int round = 0; round < 1500; ++round) {
        const int32_t n = 1 + rng.nextInt(8);
        const int32_t count = rng.nextInt(9);
        std::vector<Edge<int32_t>> edges;
        for (int32_t i = 0; i < count; ++i) {
            const int32_t a = rng.nextInt(n);
            const int32_t b = rng.nextInt(n);
            edges.push_back(Edge<int32_t>{a, b});
        }
        const bool result = hasCycle(edges);
        if (result) {
            ++cyclicCount;
        } else {
            ++acyclicCount;
        }
        if (result != hasCycleByCounting(edges)) {
            if (bad == 0) {
                firstBad = fmt(edges);
            }
            ++bad;
        }
    }
    check(testNumber, bad == 0 && cyclicCount > 100 && acyclicCount > 100,
          std::format("1500 seeded random multigraphs match the E > V - C oracle ({} cyclic, {} acyclic) | Bad: {} {}",
                      cyclicCount, acyclicCount, bad, firstBad));

    ++testNumber;
    std::vector<Edge<int32_t>> path;
    for (int32_t i = 0; i < 100000; ++i) {
        path.push_back(Edge<int32_t>{i, i + 1});
    }
    const bool pathAcyclic = !hasCycle(path);
    std::vector<Edge<int32_t>> ring = path;
    ring.push_back(Edge<int32_t>{100000, 0});
    check(testNumber, pathAcyclic && hasCycle(ring), "a 100000-edge path, then closed into a ring (no recursion)");

    return failures > 0 ? 1 : 0;
}
