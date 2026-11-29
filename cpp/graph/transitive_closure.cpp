/*
 * This problem was asked by Microsoft.
 *
 * The transitive closure of a graph is a measure of which vertices are
 * reachable from other vertices. It can be represented as a matrix M, where
 * M[i][j] == 1 if there is a path between vertices i and j, and otherwise 0.
 *
 * For example, suppose we are given the following graph in adjacency list
 * form:
 *
 * std::vector<std::vector<int32_t>> graph = {
 *     {0, 1, 3},
 *     {1, 2},
 *     {2},
 *     {3}
 * };
 *
 * The transitive closure of this graph would be:
 *
 * [1, 1, 1, 1]
 * [0, 1, 1, 0]
 * [0, 0, 1, 0]
 * [0, 0, 0, 1]
 *
 * Given a graph, find its transitive closure.
 */

#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

using Matrix = std::vector<std::vector<int32_t>>;

/** Exact java.util.Random 48-bit LCG so that seeds reproduce Java's streams. */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & mask) {}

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
        while (true) {
            r = u % bound;
            // Java detects the rejection region through signed overflow of u - r + m; do it unsigned here.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
        }
        return r;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/**
 * Search from every vertex. graph[i] lists the vertices that vertex i has a (directed) edge to; a
 * breadth-first search from i marks everything reachable from it, and that set is row i of the matrix. Every
 * vertex reaches itself (the prompt's matrix has 1s on the diagonal, whether or not the adjacency list
 * mentions a self-loop), so the closure is the reflexive-transitive one. Neighbour indices outside 0..n-1
 * raise std::invalid_argument.
 *
 * Time Complexity: O(V * (V + E))
 * Space Complexity: O(V^2) for the matrix
 */
Matrix transitiveClosure(const Matrix& graph) {
    const auto n = static_cast<int32_t>(graph.size());
    for (const auto& neighbours : graph) {
        for (const int32_t v : neighbours) {
            if (v < 0 || v >= n) {
                throw std::invalid_argument(std::format("vertex {} is outside 0..{}", v, n - 1));
            }
        }
    }

    Matrix closure(graph.size());
    for (int32_t start = 0; start < n; start++) {
        std::vector<int32_t> seen(graph.size(), 0);
        seen[static_cast<std::size_t>(start)] = 1;
        std::deque<int32_t> queue;
        queue.push_back(start);
        while (!queue.empty()) {
            const int32_t u = queue.front();
            queue.pop_front();
            for (const int32_t v : graph[static_cast<std::size_t>(u)]) {
                if (seen[static_cast<std::size_t>(v)] == 0) {
                    seen[static_cast<std::size_t>(v)] = 1;
                    queue.push_back(v);
                }
            }
        }
        closure[static_cast<std::size_t>(start)] = std::move(seen);
    }
    return closure;
}

/**
 * Independent method (Warshall's algorithm): allow one more vertex k at a time as an intermediate stop, so
 * reach[i][j] becomes true if i reaches k and k reaches j.
 *
 * Time Complexity: O(V^3)
 * Space Complexity: O(V^2)
 */
Matrix transitiveClosureWarshall(const Matrix& graph) {
    const std::size_t n = graph.size();
    Matrix reach(n, std::vector<int32_t>(n, 0));
    for (std::size_t i = 0; i < n; i++) {
        reach[i][i] = 1;
    }
    for (std::size_t u = 0; u < n; u++) {
        for (const int32_t v : graph[u]) {
            reach[u][static_cast<std::size_t>(v)] = 1;
        }
    }
    for (std::size_t k = 0; k < n; k++) {
        for (std::size_t i = 0; i < n; i++) {
            if (reach[i][k] != 0) {
                for (std::size_t j = 0; j < n; j++) {
                    if (reach[k][j] != 0) {
                        reach[i][j] = 1;
                    }
                }
            }
        }
    }
    return reach;
}

// --- Test Suite ---

/** Arrays.deepToString: [[1, 1], [0, 1]]. */
std::string fmt(const Matrix& matrix) {
    std::string out = "[";
    for (std::size_t i = 0; i < matrix.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += "[";
        for (std::size_t j = 0; j < matrix[i].size(); j++) {
            if (j > 0) {
                out += ", ";
            }
            out += std::to_string(matrix[i][j]);
        }
        out += "]";
    }
    return out + "]";
}

}  // namespace

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const Matrix graph = {{0, 1, 3}, {1, 2}, {2}, {3}};
    Matrix expected = {{1, 1, 1, 1},
                       {0, 1, 1, 0},
                       {0, 0, 1, 0},
                       {0, 0, 0, 1}};
    Matrix result = transitiveClosure(graph);
    check(1, result == expected, "prompt example | Got: " + fmt(result));

    check(2, transitiveClosure(Matrix{}) == Matrix{}, "empty graph");
    check(3, transitiveClosure(Matrix{{}}) == Matrix{{1}}, "one vertex reaches itself");

    result = transitiveClosure(Matrix{{1}, {2}, {3}, {}});
    expected = Matrix{{1, 1, 1, 1}, {0, 1, 1, 1}, {0, 0, 1, 1}, {0, 0, 0, 1}};
    check(4, result == expected, "a path 0 -> 1 -> 2 -> 3 reaches forward only | Got: " + fmt(result));

    result = transitiveClosure(Matrix{{1}, {2}, {0}});
    check(5, result == Matrix{{1, 1, 1}, {1, 1, 1}, {1, 1, 1}},
          "a cycle makes everything reach everything | Got: " + fmt(result));

    result = transitiveClosure(Matrix{{1}, {0}, {3}, {2}});
    expected = Matrix{{1, 1, 0, 0}, {1, 1, 0, 0}, {0, 0, 1, 1}, {0, 0, 1, 1}};
    check(6, result == expected, "two separate components | Got: " + fmt(result));

    bool raised = false;
    try {
        transitiveClosure(Matrix{{1}, {5}});
    } catch (const std::invalid_argument&) {
        raised = true;
    }
    check(7, raised, "neighbour out of range raises IllegalArgumentException");

    Random rng(74);
    int bad = 0;
    std::string firstBad;
    for (int round = 0; round < 400; round++) {
        const int32_t n = rng.nextInt(9);
        Matrix random(static_cast<std::size_t>(n));
        for (auto& row : random) {
            row.assign(static_cast<std::size_t>(rng.nextInt(3)), 0);
            for (auto& v : row) {
                v = rng.nextInt(n);
            }
        }
        if (transitiveClosure(random) != transitiveClosureWarshall(random)) {
            if (bad == 0) {
                firstBad = fmt(random);
            }
            bad++;
        }
    }
    check(8, bad == 0,
          "400 seeded random graphs: the search per vertex equals Warshall's algorithm | Bad: " + std::to_string(bad)
              + " " + firstBad);

    return failures > 0 ? 1 : 0;
}
