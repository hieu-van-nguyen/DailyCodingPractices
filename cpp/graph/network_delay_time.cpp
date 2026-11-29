/*
 * This problem was asked by Twitter.
 *
 * A network consists of nodes labeled 0 to N. You are given a list of edges
 * (a, b, t), describing the time t it takes for a message to be sent from
 * node a to node b. Whenever a node receives a message, it immediately
 * passes the message on to a neighboring node, if possible.
 *
 * Assuming all nodes are connected, determine how long it will take for
 * every node to receive a message that begins at node 0.
 *
 * For example, given N = 5, and the following edges:
 *
 * edges = [
 *     (0, 1, 5),
 *     (0, 2, 3),
 *     (0, 5, 4),
 *     (1, 3, 8),
 *     (2, 3, 1),
 *     (3, 5, 10),
 *     (3, 4, 5)
 * ]
 *
 * You should return 9, because propagating the message from 0 -> 2 -> 3 -> 4
 * will take that much time.
 *
 * (C++: each edge is a std::vector<int32_t>{a, b, t}; the list of edges is a std::vector of those.)
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <limits>
#include <queue>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

using Edge = std::vector<int32_t>;

static constexpr int64_t INF = std::numeric_limits<int64_t>::max();

/** Java's Arrays.toString for an int array: [1, 2, 3]. */
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

/**
 * A node hears the message at the length of the shortest path from node 0, because every node forwards it
 * immediately along all of its edges (the message travels all routes at once). So run Dijkstra from node 0
 * and the answer is the largest shortest-path distance: the moment the last node is reached.
 *
 * Nodes are labelled 0..n inclusive (n + 1 nodes, as in the prompt, where N = 5 gives nodes 0 to 5).
 * Edges are directed ({a, b, t}, time t >= 0); parallel edges are fine. Throws
 * std::invalid_argument for a bad node label, a negative time, an edge that is not a triple, or if
 * some node can never receive the message (the prompt promises this does not happen). Distances are int64_t
 * (a sum of int times cannot overflow an int64_t for fewer than 2^32 edges on a path).
 *
 * Time Complexity: O(E log V)
 * Space Complexity: O(V + E)
 */
static int64_t networkDelayTime(int32_t n, const std::vector<Edge>& edges) {
    if (n < 0) {
        throw std::invalid_argument("n must not be negative");
    }
    const size_t nodeCount = static_cast<size_t>(n) + 1;
    std::vector<std::vector<std::pair<int32_t, int32_t>>> adjacency(nodeCount);
    for (const Edge& edge : edges) {
        if (edge.size() != 3) {
            throw std::invalid_argument("each edge must be {a, b, t}");
        }
        const int32_t a = edge[0];
        const int32_t b = edge[1];
        const int32_t t = edge[2];
        if (!(0 <= a && a <= n && 0 <= b && b <= n)) {
            throw std::invalid_argument("edge " + fmt(edge) + " uses a node outside 0.." + std::to_string(n));
        }
        if (t < 0) {
            throw std::invalid_argument("times must not be negative");
        }
        adjacency[static_cast<size_t>(a)].emplace_back(b, t);
    }

    std::vector<int64_t> distance(nodeCount, INF);
    distance[0] = 0;
    using Item = std::pair<int64_t, int32_t>;
    std::priority_queue<Item, std::vector<Item>, std::greater<>> heap;
    heap.emplace(0, 0);
    while (!heap.empty()) {
        const Item top = heap.top();
        heap.pop();
        const int64_t d = top.first;
        const int32_t node = top.second;
        if (d > distance[static_cast<size_t>(node)]) {
            continue;
        }
        for (const auto& next : adjacency[static_cast<size_t>(node)]) {
            const int64_t candidate = d + next.second;
            if (candidate < distance[static_cast<size_t>(next.first)]) {
                distance[static_cast<size_t>(next.first)] = candidate;
                heap.emplace(candidate, next.first);
            }
        }
    }

    int64_t slowest = 0;
    for (const int64_t d : distance) {
        slowest = std::max(slowest, d);
    }
    if (slowest == INF) {
        throw std::invalid_argument("some node never receives the message");
    }
    return slowest;
}

/** Independent oracle: relax every edge n times (no heap, no adjacency lists). */
static int64_t networkDelayTimeBellmanFord(int32_t n, const std::vector<Edge>& edges) {
    std::vector<int64_t> distance(static_cast<size_t>(n) + 1, INF);
    distance[0] = 0;
    for (int32_t round = 0; round < n; ++round) {
        for (const Edge& edge : edges) {
            const size_t from = static_cast<size_t>(edge[0]);
            const size_t to = static_cast<size_t>(edge[1]);
            if (distance[from] != INF && distance[from] + edge[2] < distance[to]) {
                distance[to] = distance[from] + edge[2];
            }
        }
    }
    int64_t slowest = 0;
    for (const int64_t d : distance) {
        slowest = std::max(slowest, d);
    }
    if (slowest == INF) {
        throw std::invalid_argument("unreachable");
    }
    return slowest;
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

static bool raises(int32_t n, const std::vector<Edge>& edges) {
    try {
        networkDelayTime(n, edges);
        return false;
    } catch (const std::invalid_argument&) {
        return true;
    }
}

int main() {
    const std::vector<Edge> prompt = {{0, 1, 5}, {0, 2, 3}, {0, 5, 4}, {1, 3, 8}, {2, 3, 1}, {3, 5, 10}, {3, 4, 5}};
    int64_t result = networkDelayTime(5, prompt);
    check(1, result == 9, std::format("prompt example: 0 -> 2 -> 3 -> 4 | Expected: 9, Got: {}", result));

    result = networkDelayTime(0, std::vector<Edge>{});
    check(2, result == 0, std::format("a single node already has the message | Got: {}", result));

    result = networkDelayTime(3, {{0, 1, 2}, {1, 2, 2}, {2, 3, 2}});
    check(3, result == 6, std::format("a chain adds up | Got: {}", result));

    result = networkDelayTime(2, {{0, 1, 10}, {0, 1, 3}, {1, 2, 1}});
    check(4, result == 4, std::format("parallel edges use the faster one | Got: {}", result));

    result = networkDelayTime(2, {{0, 1, 10}, {0, 2, 1}, {2, 1, 2}});
    check(5, result == 3, std::format("a longer route can be faster (0 -> 2 -> 1 = 3 beats 10) | Got: {}", result));

    result = networkDelayTime(2, {{0, 1, 0}, {1, 2, 0}});
    check(6, result == 0, std::format("zero-time edges | Got: {}", result));

    result = networkDelayTime(1, {{0, 1, 4}, {1, 0, 100}});
    check(7, result == 4, std::format("edges are directed; the return edge is irrelevant | Got: {}", result));

    const std::vector<std::string> names = {"node 2 unreachable", "edges only point towards node 0",
                                            "label outside 0..N", "negative time"};
    const std::vector<int32_t> ns = {2, 1, 1, 1};
    const std::vector<std::vector<Edge>> badEdges = {{{0, 1, 1}}, {{1, 0, 1}}, {{0, 5, 1}}, {{0, 1, -1}}};
    for (size_t i = 0; i < names.size(); ++i) {
        check(8 + static_cast<int>(i), raises(ns[i], badEdges[i]), names[i] + " raises IllegalArgumentException");
    }

    JavaRandom rng(97);
    int bad = 0;
    int reachable = 0;
    int unreachable = 0;
    for (int round = 0; round < 600; ++round) {
        const int32_t n = rng.nextInt(8);
        const int32_t edgeCount = rng.nextInt(15);
        std::vector<Edge> edges(static_cast<size_t>(edgeCount));
        for (Edge& edge : edges) {
            const int32_t a = rng.nextInt(n + 1);
            const int32_t b = rng.nextInt(n + 1);
            const int32_t t = rng.nextInt(10);
            edge = {a, b, t};
        }
        int64_t outcomes[2] = {0, 0};
        for (int f = 0; f < 2; ++f) {
            try {
                outcomes[f] = f == 0 ? networkDelayTime(n, edges) : networkDelayTimeBellmanFord(n, edges);
            } catch (const std::invalid_argument&) {
                outcomes[f] = -1;
            }
        }
        if (outcomes[0] != -1) {
            ++reachable;
        } else {
            ++unreachable;
        }
        if (outcomes[0] != outcomes[1]) {
            ++bad;
        }
    }
    check(12, bad == 0 && reachable > 50 && unreachable > 50,
          std::format("600 seeded random directed graphs match Bellman-Ford, including which are unreachable "
                      "({} reachable, {} not) | Bad: {}",
                      reachable, unreachable, bad));

    // Extra: times near the int limit must not overflow when summed along a path.
    const int64_t big = networkDelayTime(2, {{0, 1, std::numeric_limits<int32_t>::max()},
                                             {1, 2, std::numeric_limits<int32_t>::max()}});
    check(13, big == 2LL * std::numeric_limits<int32_t>::max(),
          std::format("path sums beyond int range are exact (long distances) | Got: {}", big));

    return failures > 0 ? 1 : 0;
}
