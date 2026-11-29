/*
 * This problem was asked by Samsung.
 *
 * A group of houses is connected to the main water plant by means of a set of
 * pipes. A house can either be connected by a set of pipes extending directly
 * to the plant, or indirectly by a pipe to a nearby house which is otherwise
 * connected.
 *
 * For example, here is a possible configuration, where A, B, and C are
 * houses, and arrows represent pipes:
 *
 * A <--> B <--> C <--> plant
 *
 * Each pipe has an associated cost, which the utility company would like to
 * minimize. Given an undirected graph of pipe connections, return the lowest
 * cost configuration of pipes such that each house has access to water.
 *
 * In the following setup, for example, we can remove all but the pipes from
 * plant to A, plant to B, and B to C, for a total cost of 16.
 *
 * pipes = {
 *     'plant': {'A': 1, 'B': 5, 'C': 20},
 *     'A': {'C': 15},
 *     'B': {'C': 10},
 *     'C': {}
 * }
 *
 * (In C++ the pipes are a std::map<std::string, std::map<std::string, int32_t>> with the same shape.)
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <optional>
#include <queue>
#include <set>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <vector>

// Maps stand in for Java's LinkedHashMap: no observable result depends on insertion order here (heap ties are
// broken by the places' names, and the oracle only takes a minimum), so ordered std::map/std::set are used.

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

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

}  // namespace

/** One chosen pipe between two places. */
template <typename T>
struct Pipe {
    T a;
    T b;
    int32_t cost;
};

/** Total cost and the chosen pipes (Python's (total cost, list of (a, b, cost)) tuple). */
template <typename T>
struct Result {
    int64_t cost;
    std::vector<Pipe<T>> chosen;
};

namespace {

/** Heap entry ordered by (cost, repr(a), repr(b)). */
template <typename T>
struct Candidate {
    int32_t cost;
    T a;
    T b;
    std::string aName;
    std::string bName;

    Candidate(int32_t costIn, const T& aIn, const T& bIn)
        : cost(costIn), a(aIn), b(bIn), aName(std::format("{}", aIn)), bName(std::format("{}", bIn)) {}

    // Reversed so std::priority_queue (a max-heap) pops the smallest candidate first, like Java's PriorityQueue.
    bool operator<(const Candidate& o) const {
        if (cost != o.cost) {
            return cost > o.cost;
        }
        if (aName != o.aName) {
            return aName > o.aName;
        }
        return bName > o.bName;
    }
};

}  // namespace

/**
 * Every house must be connected, directly or through other houses, to the plant using the cheapest possible set
 * of pipes: a minimum spanning tree of the pipe graph (a cheapest connected set never contains a cycle, since
 * any pipe on a cycle could be dropped). Prim's algorithm grows it from the plant: keep a min-heap of pipes
 * leaving the connected part, and repeatedly add the cheapest pipe that reaches a new house.
 *
 * `pipes` is {place: {other place: cost}}; each pipe is undirected, so it may be listed from either end
 * or both (if the two listings disagree, the cheaper one is used). Houses that only appear as someone's
 * neighbour are included. Costs must not be negative. Heap ties are broken by the places' string forms
 * (Python's repr), which keeps the result deterministic.
 *
 * Returns the total cost (an int64_t) and the chosen pipes. Throws std::invalid_argument if
 * `plant` is not in the graph, a cost is negative, or some house cannot be reached from the plant.
 *
 * Time Complexity: O(E log V)
 * Space Complexity: O(V + E)
 */
template <typename T>
Result<T> minCostPipes(const std::map<T, std::map<T, int32_t>>& pipes, const std::type_identity_t<T>& plant) {
    std::map<T, std::map<T, int32_t>> adjacency;
    for (const auto& [a, neighbours] : pipes) {
        adjacency.try_emplace(a);
        for (const auto& [b, cost] : neighbours) {
            if (cost < 0) {
                throw std::invalid_argument("pipe costs must not be negative");
            }
            adjacency.try_emplace(b);
            for (const auto& [from, to] : {std::pair<const T&, const T&>(a, b), std::pair<const T&, const T&>(b, a)}) {
                auto [it, inserted] = adjacency[from].try_emplace(to, cost);
                if (!inserted) {
                    it->second = std::min(it->second, cost);
                }
            }
        }
    }
    if (adjacency.find(plant) == adjacency.end()) {
        throw std::invalid_argument(std::format("'{}' is not in the pipe graph", plant));
    }

    std::set<T> connected;
    connected.insert(plant);
    std::priority_queue<Candidate<T>> heap;
    for (const auto& [place, cost] : adjacency.at(plant)) {
        heap.emplace(cost, plant, place);
    }
    std::vector<Pipe<T>> chosen;
    int64_t total = 0;
    while (!heap.empty() && connected.size() < adjacency.size()) {
        const Candidate<T> best = heap.top();
        heap.pop();
        if (connected.count(best.b) != 0) {
            continue;
        }
        connected.insert(best.b);
        chosen.push_back(Pipe<T>{best.a, best.b, best.cost});
        total += best.cost;
        for (const auto& [place, cost] : adjacency.at(best.b)) {
            if (connected.count(place) == 0) {
                heap.emplace(cost, best.b, place);
            }
        }
    }

    if (connected.size() < adjacency.size()) {
        std::set<std::string> missing;
        for (const auto& entry : adjacency) {
            if (connected.count(entry.first) == 0) {
                missing.insert(std::format("'{}'", entry.first));
            }
        }
        std::string list = "[";
        for (const std::string& name : missing) {
            if (list.size() > 1) {
                list += ", ";
            }
            list += name;
        }
        throw std::invalid_argument("houses " + list + "] cannot be reached from the plant");
    }
    return Result<T>{total, chosen};
}

/** Convenience overload with the default plant name "plant". */
static Result<std::string> minCostPipes(const std::map<std::string, std::map<std::string, int32_t>>& pipes) {
    return minCostPipes(pipes, std::string("plant"));
}

/**
 * Independent oracle: try every subset of pipes and keep the cheapest one that connects everything. Returns
 * std::nullopt if no subset connects every place to the plant.
 */
template <typename T>
std::optional<int64_t> minCostPipesBruteForce(const std::map<T, std::map<T, int32_t>>& pipes, const std::type_identity_t<T>& plant) {
    std::map<std::set<T>, int32_t> edges;
    for (const auto& [a, neighbours] : pipes) {
        for (const auto& [b, cost] : neighbours) {
            auto [it, inserted] = edges.try_emplace(std::set<T>{a, b}, cost);
            if (!inserted) {
                it->second = std::min(it->second, cost);
            }
        }
    }
    std::set<T> nodes;
    nodes.insert(plant);
    for (const auto& [a, neighbours] : pipes) {
        nodes.insert(a);
        for (const auto& entry : neighbours) {
            nodes.insert(entry.first);
        }
    }
    const std::vector<std::pair<std::set<T>, int32_t>> edgeList(edges.begin(), edges.end());
    std::optional<int64_t> best;
    for (uint32_t mask = 0; mask < (uint32_t{1} << edgeList.size()); ++mask) {
        std::vector<const std::set<T>*> picked;
        int64_t cost = 0;
        for (size_t i = 0; i < edgeList.size(); ++i) {
            if (((mask >> i) & 1U) == 1U) {
                picked.push_back(&edgeList[i].first);
                cost += edgeList[i].second;
            }
        }
        if (best && cost >= *best) {
            continue;
        }
        std::set<T> reached;
        reached.insert(plant);
        std::vector<T> frontier;
        frontier.push_back(plant);
        while (!frontier.empty()) {
            const T here = frontier.back();
            frontier.pop_back();
            for (const std::set<T>* key : picked) {
                if (key->count(here) != 0) {
                    T there = here;
                    for (const T& x : *key) {
                        if (!(x == here)) {
                            there = x;
                        }
                    }
                    if (reached.insert(there).second) {
                        frontier.push_back(there);
                    }
                }
            }
        }
        if (std::includes(reached.begin(), reached.end(), nodes.begin(), nodes.end())) {
            best = cost;
        }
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

using Node = std::map<std::string, int32_t>;
using Pipes = std::map<std::string, Node>;

static std::set<std::set<std::string>> pairSet(const std::vector<Pipe<std::string>>& chosen) {
    std::set<std::set<std::string>> result;
    for (const Pipe<std::string>& p : chosen) {
        result.insert(std::set<std::string>{p.a, p.b});
    }
    return result;
}

// Java's toString forms: record Pipe[a=plant, b=A, cost=1], list [x, y], map {k=v}, null.
static std::string fmt(const std::vector<Pipe<std::string>>& chosen) {
    std::string out = "[";
    for (size_t i = 0; i < chosen.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("Pipe[a={}, b={}, cost={}]", chosen[i].a, chosen[i].b, chosen[i].cost);
    }
    return out + "]";
}

static std::string fmt(const std::vector<std::string>& names) {
    std::string out = "[";
    for (size_t i = 0; i < names.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += names[i];
    }
    return out + "]";
}

static std::string fmt(const std::optional<Pipes>& data) {
    if (!data) {
        return "null";
    }
    std::string out = "{";
    bool firstPlace = true;
    for (const auto& [place, node] : *data) {
        if (!firstPlace) {
            out += ", ";
        }
        firstPlace = false;
        out += place + "={";
        bool firstPipe = true;
        for (const auto& [other, cost] : node) {
            if (!firstPipe) {
                out += ", ";
            }
            firstPipe = false;
            out += std::format("{}={}", other, cost);
        }
        out += "}";
    }
    return out + "}";
}

int main() {
    Pipes pipes;
    pipes["plant"] = Node{{"A", 1}, {"B", 5}, {"C", 20}};
    pipes["A"] = Node{{"C", 15}};
    pipes["B"] = Node{{"C", 10}};
    pipes["C"] = Node{};
    Result<std::string> r = minCostPipes(pipes);
    check(1, r.cost == 16, std::format("prompt example | Expected: 16, Got: {}", r.cost));
    const std::set<std::set<std::string>> promptPairs = {
        {"plant", "A"}, {"plant", "B"}, {"B", "C"}};
    check(2, pairSet(r.chosen) == promptPairs,
          "the pipes kept are plant-A, plant-B and B-C | Got: " + fmt(r.chosen));

    Pipes g;
    g["plant"] = Node{};
    r = minCostPipes(g);
    check(3, r.cost == 0 && r.chosen.empty(), "no houses: nothing to lay");

    g = Pipes{};
    g["plant"] = Node{{"A", 4}};
    check(4, minCostPipes(g).cost == 4, std::format("one house | Got: {}", minCostPipes(g).cost));

    g = Pipes{};
    g["plant"] = Node{{"A", 3}};
    g["B"] = Node{{"A", 2}};
    check(5, minCostPipes(g).cost == 5, std::format("pipes may be listed from the house's side | Got: {}", minCostPipes(g).cost));

    g = Pipes{};
    g["plant"] = Node{{"A", 3}};
    g["A"] = Node{{"plant", 7}};
    check(6, minCostPipes(g).cost == 3,
          std::format("a pipe listed twice with different costs uses the cheaper | Got: {}", minCostPipes(g).cost));

    g = Pipes{};
    g["plant"] = Node{{"A", 0}, {"B", 0}};
    g["A"] = Node{{"B", 0}};
    check(7, minCostPipes(g).cost == 0, std::format("free pipes | Got: {}", minCostPipes(g).cost));

    g = Pipes{};
    g["p"] = Node{{"A", 1}, {"B", 1}, {"C", 1}};
    g["A"] = Node{{"B", 1}};
    g["B"] = Node{{"C", 1}};
    r = minCostPipes(g, "p");
    check(8, r.cost == 3 && r.chosen.size() == 3, std::format("a different plant name, with ties | Got: {}", r.cost));

    std::vector<std::string> errors;
    Pipes unreachable;
    unreachable["plant"] = Node{{"A", 1}};
    unreachable["B"] = Node{{"C", 1}};
    Pipes noPlant;
    noPlant["A"] = Node{{"B", 1}};
    Pipes negative;
    negative["plant"] = Node{{"A", -1}};
    const std::vector<std::string> errorNames = {"house not reachable", "no plant", "negative cost"};
    const std::vector<Pipes> errorData = {unreachable, noPlant, negative};
    for (size_t i = 0; i < errorData.size(); ++i) {
        try {
            minCostPipes(errorData[i], "plant");
            errors.push_back(errorNames[i]);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(9, errors.empty(),
          "unreachable houses, a missing plant and negative costs raise IllegalArgumentException | Accepted: " + fmt(errors));

    JavaRandom rng(116);
    int bad = 0;
    int checked = 0;
    std::optional<Pipes> firstBad;
    for (int round = 0; round < 500; ++round) {
        std::vector<std::string> names;
        names.push_back("plant");
        const int32_t houses = rng.nextInt(6);
        for (int32_t i = 0; i < houses; ++i) {
            names.push_back(std::string(1, static_cast<char>(65 + i)));
        }
        Pipes data;
        for (const std::string& name : names) {
            data[name] = Node{};
        }
        const int32_t pipeCount = rng.nextInt(10);
        for (int32_t k = 0; k < pipeCount; ++k) {
            if (names.size() > 1) {
                const int32_t ai = rng.nextInt(static_cast<int32_t>(names.size()));
                int32_t bi = rng.nextInt(static_cast<int32_t>(names.size()) - 1);
                if (bi >= ai) {
                    ++bi;
                }
                data[names[static_cast<size_t>(ai)]][names[static_cast<size_t>(bi)]] = rng.nextInt(10);
            }
        }
        const std::optional<int64_t> expected = minCostPipesBruteForce(data, "plant");
        std::optional<int64_t> cost;
        std::vector<Pipe<std::string>> chosen;
        try {
            const Result<std::string> got = minCostPipes(data);
            cost = got.cost;
            chosen = got.chosen;
        } catch (const std::invalid_argument&) {
            cost = std::nullopt;
        }
        if (cost) {
            ++checked;
        }
        bool mismatch = cost != expected;
        if (!mismatch && cost) {
            int64_t sum = 0;
            for (const Pipe<std::string>& p : chosen) {
                sum += p.cost;
            }
            mismatch = chosen.size() != names.size() - 1 || sum != *cost;
        }
        if (mismatch) {
            ++bad;
            if (!firstBad) {
                firstBad = data;
            }
        }
    }
    check(10, bad == 0 && checked > 100,
          std::format("500 seeded random networks match trying every subset of pipes, including which are "
                      "disconnected ({} connected) | Bad: {}",
                      checked, fmt(firstBad)));

    return failures > 0 ? 1 : 0;
}
