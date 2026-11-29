/*
 * This problem was asked by Google.
 *
 * In a directed graph, each node is assigned an uppercase letter. We define
 * a path's value as the number of most frequently-occurring letter along
 * that path. For example, if a path in the graph goes through "ABACA", the
 * value of the path is 3, since there are 3 occurrences of 'A' on the
 * path.
 *
 * Given a graph with n nodes and m directed edges, return the largest
 * value path of the graph. If the largest value is infinite, then return
 * null.
 *
 * The graph is represented with a string and an edge list. The i-th
 * character represents the uppercase letter of the i-th node. Each tuple
 * in the edge list (i, j) means there is a directed edge from the i-th
 * node to the j-th node. Self-edges are possible, as well as multi-edges.
 *
 * For example, the following input graph:
 *
 * ABACA
 * [(0, 1),
 *  (0, 2),
 *  (2, 3),
 *  (3, 4)]
 *
 * Would have maximum value 3 using the path of vertices [0, 2, 3, 4],
 * (A, A, C, A).
 *
 * The following input graph:
 *
 * A
 * [(0, 0)]
 *
 * Should return null, since we have an infinite loop.
 *
 * (In C++ the edge list is a vector of {i, j} pairs and the result is a std::optional<int32_t>, std::nullopt meaning infinite.)
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <vector>

namespace {

using Edge = std::array<int32_t, 2>;

// Arrays.deepToString for an int[][]: [[0, 1], [0, 2]]
std::string deepToString(const std::vector<Edge>& edges) {
    std::string out = "[";
    for (size_t i = 0; i < edges.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("[{}, {}]", edges[i][0], edges[i][1]);
    }
    return out + "]";
}

std::string toString(const std::optional<int32_t>& value) {
    return value ? std::to_string(*value) : std::string("null");
}

}  // namespace

/**
 * If the graph has any cycle reachable in a path, the path can loop around it forever, driving the value to
 * infinity -- detect that via Kahn's topological sort (in-degree counted per edge occurrence, since multi-edges
 * are allowed): if topological order can't include every node, a cycle exists, so return null.
 *
 * Otherwise, process nodes in topological order with a DP table `dp[node][letter]` = the maximum count
 * of `letter` along any path ending at `node`. Every node starts with a floor of 1 for its own
 * letter (the trivial length-1 path). Each outgoing edge u -> v merges <em>all 26</em> of u's letter counts
 * into v, not just the one matching v's own letter -- every other letter's running count must also carry
 * forward unchanged, since a later node further down the path could match any of them. Only the component
 * matching v's own letter gets the extra +1 for visiting v. The answer is the max single count over every
 * node/letter pair.
 *
 * Letters must be 'A'..'Z'; edge endpoints must be valid node indexes.
 *
 * Time Complexity: O((n + m) * 26)
 * Space Complexity: O(n * 26)
 */
static std::optional<int32_t> largestValuePath(const std::string& letters, const std::vector<Edge>& edges) {
    const size_t n = letters.size();
    std::vector<std::vector<size_t>> adjacency(n);
    std::vector<int32_t> inDegree(n, 0);
    for (const Edge& edge : edges) {
        const auto from = static_cast<size_t>(edge[0]);
        const auto to = static_cast<size_t>(edge[1]);
        adjacency[from].push_back(to);
        ++inDegree[to];
    }

    std::vector<std::array<int32_t, 26>> dp(n);
    for (size_t node = 0; node < n; ++node) {
        dp[node].fill(0);
        dp[node][static_cast<size_t>(letters[node] - 'A')] = 1;
    }

    std::deque<size_t> queue;
    for (size_t node = 0; node < n; ++node) {
        if (inDegree[node] == 0) {
            queue.push_back(node);
        }
    }
    size_t visitedCount = 0;
    int32_t best = 0;

    while (!queue.empty()) {
        const size_t node = queue.front();
        queue.pop_front();
        ++visitedCount;
        for (int32_t count : dp[node]) {
            best = std::max(best, count);
        }

        for (size_t neighbor : adjacency[node]) {
            const auto neighborLetterIndex = static_cast<size_t>(letters[neighbor] - 'A');
            for (size_t letterIndex = 0; letterIndex < 26; ++letterIndex) {
                const int32_t bonus = letterIndex == neighborLetterIndex ? 1 : 0;
                const int32_t candidate = dp[node][letterIndex] + bonus;
                if (candidate > dp[neighbor][letterIndex]) {
                    dp[neighbor][letterIndex] = candidate;
                }
            }
            --inDegree[neighbor];
            if (inDegree[neighbor] == 0) {
                queue.push_back(neighbor);
            }
        }
    }

    if (visitedCount != n) {
        return std::nullopt;  // a cycle exists -- value is unbounded
    }
    return best;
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
    const std::vector<std::string> lettersList = {"ABACA", "A", "A",
        // Multi-edge between 0 and 1, then 1->2. The duplicate (0,1) edge contributes nothing extra to the
        // *answer* (path value is still 2, from "AAB"'s two A's) but it does need to decrement inDegree[1]
        // exactly as many times as it was counted when building inDegree -- an implementation that de-dupes
        // the adjacency list while still counting in-degree per raw edge occurrence (or vice versa) returns
        // null here instead of 2.
        "AAB", "AAB"};
    const std::vector<std::vector<Edge>> edgeLists = {
        {{0, 1}, {0, 2}, {2, 3}, {3, 4}},
        {{0, 0}},  // self-edge -> infinite loop
        {},  // single isolated node
        {{0, 1}, {0, 1}, {1, 2}},
        {{0, 1}, {1, 2}, {2, 0}},  // 3-cycle -> infinite loop
    };
    const std::vector<std::optional<int32_t>> expecteds = {3, std::nullopt, 1, 2, std::nullopt};
    for (size_t i = 0; i < lettersList.size(); ++i) {
        const std::optional<int32_t> result = largestValuePath(lettersList[i], edgeLists[i]);
        check(static_cast<int>(i) + 1, result == expecteds[i],
              std::format("letters=\"{}\", edges={} | Expected: {}, Got: {}", lettersList[i], deepToString(edgeLists[i]),
                          toString(expecteds[i]), toString(result)));
    }

    return failures > 0 ? 1 : 0;
}
