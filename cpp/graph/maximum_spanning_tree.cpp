/*
 * This problem was asked by Microsoft.
 *
 * Recall that the minimum spanning tree is the subset of edges of a tree
 * that connect all its vertices with the smallest possible total edge
 * weight. Given an undirected graph with weighted edges, compute the
 * maximum weight spanning tree
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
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

}  // namespace

/** An undirected weighted edge (u, v, weight). */
template <typename V>
struct Edge {
    V u;
    V v;
    int64_t weight;

    bool operator==(const Edge&) const = default;
};

/** The total weight and the chosen edges, in the order chosen (Python's (total_weight, chosen_edges) tuple). */
template <typename V>
struct Result {
    int64_t total;
    std::vector<Edge<V>> chosen;
};

namespace {

// Vertices are kept in insertion order (Java's LinkedHashSet): a vector of keys plus a set for membership.
// V needs operator< and operator== (Java's equals/hashCode).
template <typename V>
class VertexSet {
public:
    void add(const V& vertex) {
        if (members_.insert(vertex).second) {
            order_.push_back(vertex);
        }
    }

    size_t size() const { return order_.size(); }
    const V& first() const { return order_.front(); }
    const std::vector<V>& inOrder() const { return order_; }

private:
    std::set<V> members_;
    std::vector<V> order_;
};

template <typename V>
VertexSet<V> collectVertices(const std::vector<Edge<V>>& edges, const std::vector<V>& vertices) {
    VertexSet<V> all;
    for (const V& vertex : vertices) {
        all.add(vertex);
    }
    for (const Edge<V>& edge : edges) {
        all.add(edge.u);
        all.add(edge.v);
    }
    return all;
}

template <typename V>
V find(std::map<V, V>& parent, V v) {
    while (!(parent.at(v) == v)) {
        parent[v] = parent.at(parent.at(v));  // path halving
        v = parent.at(v);
    }
    return v;
}

template <typename V>
void combine(const std::vector<Edge<V>>& edges, size_t size, size_t start, std::vector<Edge<V>>& subset,
             const VertexSet<V>& vertices, int64_t& best, bool& found) {
    if (subset.size() == size) {
        std::set<V> reached;
        reached.insert(vertices.first());
        bool grew = true;
        while (grew) {
            grew = false;
            for (const Edge<V>& e : subset) {
                if ((reached.count(e.u) != 0) != (reached.count(e.v) != 0)) {
                    reached.insert(e.u);
                    reached.insert(e.v);
                    grew = true;
                }
            }
        }
        if (reached.size() == vertices.size()) {
            int64_t weight = 0;
            for (const Edge<V>& e : subset) {
                weight += e.weight;
            }
            if (!found || weight > best) {
                best = weight;
                found = true;
            }
        }
        return;
    }
    for (size_t i = start; i < edges.size(); ++i) {
        subset.push_back(edges[i]);
        combine(edges, size, i + 1, subset, vertices, best, found);
        subset.pop_back();
    }
}

}  // namespace

/**
 * Kruskal's algorithm run from the heaviest edge down: sort the edges by weight descending and keep an edge
 * exactly when it joins two groups not yet connected (tracked with a union-find structure), skipping edges that
 * would close a cycle. The same exchange argument that makes Kruskal optimal for minimum trees works for maximum
 * ones (it is the minimum spanning tree of the negated weights).
 *
 * `edges` is a list of (u, v, weight); weights may be negative or equal, parallel edges and self-loops
 * are fine (loops are never chosen). `vertices` lists extra vertices that have no edges. Returns the total
 * weight and the chosen edges in the order chosen. A graph with one vertex yields (0, []). Throws
 * std::invalid_argument if the graph is disconnected, since no spanning tree exists. Weights are
 * int64_t and the total is accumulated with overflow checking (std::overflow_error, like Math.addExact).
 *
 * Time Complexity: O(E log E)
 * Space Complexity: O(V)
 */
template <typename V>
Result<V> maximumSpanningTree(const std::vector<Edge<V>>& edges, const std::vector<V>& vertices) {
    const VertexSet<V> allVertices = collectVertices(edges, vertices);

    std::map<V, V> parent;
    for (const V& v : allVertices.inOrder()) {
        parent.emplace(v, v);
    }

    std::vector<Edge<V>> sorted = edges;
    std::stable_sort(sorted.begin(), sorted.end(),
                     [](const Edge<V>& a, const Edge<V>& b) { return a.weight > b.weight; });  // stable, heaviest first

    std::vector<Edge<V>> chosen;
    int64_t total = 0;
    for (const Edge<V>& edge : sorted) {
        const V rootU = find(parent, edge.u);
        const V rootV = find(parent, edge.v);
        if (!(rootU == rootV)) {
            parent[rootU] = rootV;
            chosen.push_back(edge);
            if (__builtin_add_overflow(total, edge.weight, &total)) {
                throw std::overflow_error("long overflow");
            }
        }
    }

    if (chosen.size() != (allVertices.size() > 0 ? allVertices.size() - 1 : 0)) {
        throw std::invalid_argument("graph is not connected, so it has no spanning tree");
    }
    return Result<V>{total, chosen};
}

template <typename V>
Result<V> maximumSpanningTree(const std::vector<Edge<V>>& edges) {
    return maximumSpanningTree(edges, std::vector<V>{});
}

/** Independent oracle: try every set of V - 1 edges, keep those that connect everything. */
template <typename V>
int64_t maximumSpanningTreeWeightBruteForce(const std::vector<Edge<V>>& edges, const std::vector<V>& vertices) {
    const VertexSet<V> allVertices = collectVertices(edges, vertices);
    const size_t n = allVertices.size();
    if (n <= 1) {
        return 0;
    }
    int64_t best = 0;
    bool found = false;
    std::vector<Edge<V>> subset;
    combine(edges, n - 1, 0, subset, allVertices, best, found);
    if (!found) {
        throw std::invalid_argument("graph is not connected");
    }
    return best;
}

template <typename V>
int64_t maximumSpanningTreeWeightBruteForce(const std::vector<Edge<V>>& edges) {
    return maximumSpanningTreeWeightBruteForce(edges, std::vector<V>{});
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

template <typename V>
static Edge<V> e(V u, V v, int64_t w) {
    return Edge<V>{u, v, w};
}

// Java record toString: Edge[u=1, v=2, weight=8]; lists print as [a, b].
template <typename V>
static std::string fmt(const Edge<V>& edge) {
    return std::format("Edge[u={}, v={}, weight={}]", edge.u, edge.v, edge.weight);
}

template <typename V>
static std::string fmt(const std::vector<Edge<V>>& edges) {
    std::string out = "[";
    for (size_t i = 0; i < edges.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(edges[i]);
    }
    return out + "]";
}

template <typename V>
static std::string fmt(const std::optional<std::vector<Edge<V>>>& edges) {
    return edges ? fmt(*edges) : std::string("null");
}

int main() {
    using StrEdge = Edge<std::string>;
    using IntEdge = Edge<int32_t>;

    Result<std::string> r = maximumSpanningTree(
        std::vector<StrEdge>{e<std::string>("a", "b", 1), e<std::string>("b", "c", 2), e<std::string>("a", "c", 3)});
    check(1, r.total == 5 && r.chosen.size() == 2,
          std::format("triangle keeps the two heaviest edges | Expected: 5, Got: {}, {}", r.total, fmt(r.chosen)));

    Result<int32_t> ri = maximumSpanningTree(
        std::vector<IntEdge>{e(1, 2, 10), e(2, 3, 5), e(3, 4, 7), e(1, 4, 2), e(1, 3, 9)});
    check(2, ri.total == 26, std::format("4 vertices: 10 + 9 + 7 | Expected: 26, Got: {}, {}", ri.total, fmt(ri.chosen)));

    const Result<std::string> single = maximumSpanningTree(std::vector<StrEdge>{}, std::vector<std::string>{"x"});
    check(3, single.total == 0 && single.chosen.empty(), "one vertex, no edges");

    ri = maximumSpanningTree(std::vector<IntEdge>{e(1, 2, -4), e(2, 3, -1), e(1, 3, -9)});
    check(4, ri.total == -5, std::format("all weights negative: the least negative edges win | Expected: -5, Got: {}", ri.total));

    ri = maximumSpanningTree(std::vector<IntEdge>{e(1, 1, 100), e(1, 2, 3), e(1, 2, 8)});
    check(5, ri.total == 8 && ri.chosen == std::vector<IntEdge>{e(1, 2, 8)},
          std::format("self-loops are ignored and the heavier parallel edge wins | Got: {}, {}", ri.total, fmt(ri.chosen)));

    const std::vector<std::string> names = {"two components", "an isolated extra vertex"};
    const std::vector<std::vector<IntEdge>> graphEdges = {{e(1, 2, 5), e(3, 4, 6)}, {e(1, 2, 5)}};
    const std::vector<std::vector<int32_t>> graphVertices = {{}, {9}};
    for (size_t i = 0; i < 2; ++i) {
        const int number = 6 + static_cast<int>(i);
        try {
            maximumSpanningTree(graphEdges[i], graphVertices[i]);
            check(number, false, names[i] + " | Expected: IllegalArgumentException");
        } catch (const std::invalid_argument&) {
            check(number, true, names[i] + " raises IllegalArgumentException");
        }
    }

    JavaRandom rng(53);
    int bad = 0;
    int tested = 0;
    std::optional<std::vector<IntEdge>> firstBad;
    for (int round = 0; round < 300; ++round) {
        const int32_t n = 1 + rng.nextInt(6);
        std::vector<IntEdge> edges;
        for (int32_t u = 0; u < n; ++u) {
            for (int32_t v = u + 1; v < n; ++v) {
                if (rng.nextDouble() < 0.6) {
                    edges.push_back(e(u, v, static_cast<int64_t>(rng.nextInt(15) - 5)));
                }
            }
        }
        std::vector<int32_t> vertices;
        for (int32_t v = 0; v < n; ++v) {
            vertices.push_back(v);
        }
        int64_t expected = 0;
        try {
            expected = maximumSpanningTreeWeightBruteForce(edges, vertices);
        } catch (const std::invalid_argument&) {
            continue;  // disconnected sample: covered by tests 6 and 7
        }
        ++tested;
        const Result<int32_t> got = maximumSpanningTree(edges, vertices);
        int64_t sum = 0;
        for (const IntEdge& edge : got.chosen) {
            sum += edge.weight;
        }
        if (got.total != expected || got.chosen.size() != static_cast<size_t>(n - 1) || sum != got.total) {
            ++bad;
            if (!firstBad) {
                firstBad = edges;
            }
        }
    }
    check(8, bad == 0 && tested > 50,
          std::format("{} connected random graphs match the exhaustive best tree | Bad: {}", tested, fmt(firstBad)));

    return failures > 0 ? 1 : 0;
}
