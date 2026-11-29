/*
 * This problem was asked by Uber.
 *
 * A rule looks like this:
 *
 * A NE B
 *
 * This means this means point A is located northeast of point B.
 *
 * A SW C
 *
 * means that A is southwest of C.
 *
 * Given a list of rules, check if the sum of the rules validate. For
 * example:
 *
 * A N B
 * B NE C
 * C N A
 *
 * does not validate, since A cannot be both north and south of C.
 *
 * A NW B
 * A N B
 *
 * is considered valid.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <sstream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

template <typename P>
static std::string describe(const P& value) {
    std::ostringstream out;
    out << value;
    return out.str();
}

/** One rule "a direction b": point a lies in the given compass direction (N, S, E, W, NE, NW, SE, SW) of b. */
template <typename P>
struct Rule {
    P a;
    std::string direction;
    P b;

    std::string toString() const {
        return "(" + describe(a) + ", " + direction + ", " + describe(b) + ")";
    }
};

/** (dy, dx) per direction: +1 means "greater than" on that axis, -1 "less than", 0 unconstrained. */
static const std::map<std::string, std::pair<int32_t, int32_t>> DIRECTION_DELTAS = {
    {"N", {1, 0}},
    {"S", {-1, 0}},
    {"E", {0, 1}},
    {"W", {0, -1}},
    {"NE", {1, 1}},
    {"NW", {1, -1}},
    {"SE", {-1, 1}},
    {"SW", {-1, -1}},
};

/** Directed graph keeping nodes and edges in first-seen order (a LinkedHashMap of lists in Java). */
template <typename P>
struct DirectedGraph {
    std::unordered_map<P, size_t> id;
    std::vector<std::vector<size_t>> adjacency;

    size_t addNode(const P& u) {
        auto [it, inserted] = id.try_emplace(u, adjacency.size());
        if (inserted) {
            adjacency.emplace_back();
        }
        return it->second;
    }

    void addEdge(const P& u, const P& v) {
        const size_t from = addNode(u);
        const size_t to = addNode(v);
        adjacency[from].push_back(to);
    }
};

/** Colour-based depth-first cycle detection, iterative so very long chains cannot overflow the stack. */
template <typename P>
static bool hasCycle(const DirectedGraph<P>& graph) {
    constexpr int white = 0;
    constexpr int gray = 1;
    constexpr int black = 2;
    const std::vector<std::vector<size_t>>& adjacency = graph.adjacency;
    std::vector<int> color(adjacency.size(), white);
    for (size_t root = 0; root < adjacency.size(); root++) {
        if (color[root] != white) {
            continue;
        }
        // Each frame is (node, index of the next neighbour to look at): the C++ shape of a stack of iterators.
        std::vector<std::pair<size_t, size_t>> frames;
        color[root] = gray;
        frames.emplace_back(root, 0);
        while (!frames.empty()) {
            auto& [node, next] = frames.back();
            if (next < adjacency[node].size()) {
                const size_t neighbor = adjacency[node][next];
                next++;
                const int c = color[neighbor];
                if (c == gray) {
                    return true;
                }
                if (c == white) {
                    color[neighbor] = gray;
                    frames.emplace_back(neighbor, 0);
                }
            } else {
                color[node] = black;
                frames.pop_back();
            }
        }
    }
    return false;
}

/**
 * Each rule "A dir B" implies strict-inequality constraints on A and B's (unknown) coordinates along one or
 * both axes -- e.g. "N" means A.y &gt; B.y, "NE" means both A.y &gt; B.y and A.x &gt; B.x. Model each axis as its
 * own directed "greater than" graph (edge u -&gt; v means u &gt; v on that axis) and add the implied edge(s) for
 * every rule. The rules are jointly satisfiable (some assignment of coordinates exists) exactly when neither
 * graph has a cycle -- a cycle would require some point to be strictly greater than itself. An unknown
 * direction name throws NoSuchElementException (Python: KeyError).
 *
 * <p>Time Complexity: O(n + m), where n is the number of points and m the number of rules
 * <p>Space Complexity: O(n + m)
 */
template <typename P>
bool rulesAreValid(const std::vector<Rule<P>>& rules) {
    DirectedGraph<P> yGraph;
    DirectedGraph<P> xGraph;

    for (const Rule<P>& rule : rules) {
        const auto found = DIRECTION_DELTAS.find(rule.direction);
        if (found == DIRECTION_DELTAS.end()) {
            throw NoSuchElementException("unknown direction: " + rule.direction);
        }
        const P& a = rule.a;
        const P& b = rule.b;
        const int32_t dy = found->second.first;
        const int32_t dx = found->second.second;
        if (dy == 1) {
            yGraph.addEdge(a, b);
        } else if (dy == -1) {
            yGraph.addEdge(b, a);
        } else {
            yGraph.addNode(a);
            yGraph.addNode(b);
        }

        if (dx == 1) {
            xGraph.addEdge(a, b);
        } else if (dx == -1) {
            xGraph.addEdge(b, a);
        } else {
            xGraph.addNode(a);
            xGraph.addNode(b);
        }
    }

    return !hasCycle(yGraph) && !hasCycle(xGraph);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

using StringRule = Rule<std::string>;

static StringRule r(const std::string& a, const std::string& direction, const std::string& b) {
    return StringRule{a, direction, b};
}

/** Java-style list text: [(A, N, B), (B, NE, C)]. */
static std::string fmt(const std::vector<StringRule>& rules) {
    std::string out = "[";
    for (size_t i = 0; i < rules.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += rules[i].toString();
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<StringRule>> ruleSets = {
        {r("A", "N", "B"), r("B", "NE", "C"), r("C", "N", "A")},
        {r("A", "NW", "B"), r("A", "N", "B")},
        {r("A", "N", "B"), r("A", "N", "B")},        // duplicate rule, no contradiction
        {r("A", "N", "B"), r("B", "N", "A")},        // direct 2-cycle: A>B and B>A on the y-axis
        {r("A", "E", "B"), r("B", "E", "C")},        // transitive chain, no contradiction
        {},                                          // no rules at all
    };
    const std::vector<bool> expected = {false, true, true, false, true, true};
    for (size_t i = 0; i < ruleSets.size(); i++) {
        const bool result = rulesAreValid(ruleSets[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("rules={} | Expected: {}, Got: {}", fmt(ruleSets[i]), expected[i], result));
    }

    // Extra Java-side checks.
    int number = static_cast<int>(ruleSets.size());

    number++;
    check(number,
          rulesAreValid<std::string>({r("A", "N", "B"), r("B", "E", "A")})
              && !rulesAreValid<std::string>({r("A", "NE", "B"), r("B", "NW", "A")}),
          "the two axes are independent: A N B + B E A is fine, A NE B + B NW A contradicts on the y-axis");

    number++;
    check(number,
          !rulesAreValid<std::string>({r("A", "N", "A")})
              && !rulesAreValid<std::string>({r("A", "SW", "B"), r("B", "SW", "A")}),
          "a point north of itself, and mutual southwest rules, are contradictions");

    number++;
    bool threw = false;
    try {
        rulesAreValid<std::string>({r("A", "UP", "B")});
    } catch (const NoSuchElementException&) {
        threw = true;
    }
    check(number, threw, "an unknown direction name throws NoSuchElementException");

    number++;
    std::vector<Rule<int32_t>> chain;
    chain.reserve(100001);
    for (int32_t i = 0; i < 100000; i++) {
        chain.push_back(Rule<int32_t>{i, "N", i + 1});
    }
    const bool chainValid = rulesAreValid(chain);
    chain.push_back(Rule<int32_t>{100000, "N", 0});
    check(number, chainValid && !rulesAreValid(chain),
          "a 100000-rule chain is valid, and closing it into a ring is not (no recursion)");

    return failures > 0 ? 1 : 0;
}
