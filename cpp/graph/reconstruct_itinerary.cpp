/*
 * This problem was asked by Facebook.
 *
 * Given an unordered list of flights taken by someone, each represented as
 * (origin, destination) pairs, and a starting airport, compute the
 * person's itinerary. If no such itinerary exists, return null. If there
 * are multiple possible itineraries, return the lexicographically smallest
 * one. All flights must be used in the itinerary.
 *
 * For example, given the list of flights
 * [('SFO', 'HKO'), ('YYZ', 'SFO'), ('YUL', 'YYZ'), ('HKO', 'ORD')] and
 * starting airport 'YUL', you should return the list
 * ['YUL', 'YYZ', 'SFO', 'HKO', 'ORD'].
 *
 * Given the list of flights [('SFO', 'COM'), ('COM', 'YYZ')] and starting
 * airport 'COM', you should return null.
 *
 * Given the list of flights
 * [('A', 'B'), ('A', 'C'), ('B', 'C'), ('C', 'A')] and starting airport
 * 'A', you should return the list ['A', 'B', 'C', 'A', 'C'] even though
 * ['A', 'C', 'A', 'B', 'C'] is also a valid itinerary. However, the first
 * one is lexicographically smaller.
 *
 * (C++: each flight is a Flight{origin, destination}; null is std::nullopt.)
 */

#include <format>
#include <functional>
#include <iostream>
#include <optional>
#include <queue>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

struct Flight {
    std::string origin;
    std::string destination;
};

/** Java's List.toString: [a, b, c]. */
static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

static std::string fmt(const std::optional<std::vector<std::string>>& route) {
    return route ? fmt(*route) : "null";
}

/** Java's Arrays.deepToString for a String[][]: [[a, b], [c, d]]. */
static std::string fmt(const std::vector<Flight>& flights) {
    std::string out = "[";
    for (size_t i = 0; i < flights.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += "[" + flights[i].origin + ", " + flights[i].destination + "]";
    }
    return out + "]";
}

/**
 * This is an Eulerian-path problem: use every edge (flight) exactly once. Hierholzer's algorithm builds such
 * a path by repeatedly following unused edges until stuck, then backtracking; a node is appended to the route
 * only once it has no unused outgoing edges left, which -- after reversing -- produces a valid Eulerian path.
 * Using a min-heap of destinations per airport (instead of a plain list) makes the algorithm always explore
 * the lexicographically smallest next hop first, which yields the lexicographically smallest overall route
 * among all valid Eulerian paths. The walk uses an explicit stack, so very long itineraries do not overflow
 * the call stack.
 *
 * Returns std::nullopt if no itinerary uses every flight.
 *
 * Time Complexity: O(E log E), where E is the number of flights
 * Space Complexity: O(E)
 */
static std::optional<std::vector<std::string>> findItinerary(const std::vector<Flight>& flights,
                                                             const std::string& start) {
    using MinHeap = std::priority_queue<std::string, std::vector<std::string>, std::greater<>>;
    std::unordered_map<std::string, MinHeap> graph;
    for (const Flight& flight : flights) {
        graph[flight.origin].push(flight.destination);
    }

    std::vector<std::string> route;
    std::vector<std::string> stack;
    stack.push_back(start);
    while (!stack.empty()) {
        const auto found = graph.find(stack.back());
        if (found != graph.end() && !found->second.empty()) {
            std::string next = found->second.top();
            found->second.pop();
            stack.push_back(std::move(next));
        } else {
            route.push_back(std::move(stack.back()));
            stack.pop_back();
        }
    }
    std::vector<std::string> reversed(route.rbegin(), route.rend());

    if (reversed.size() != flights.size() + 1) {
        return std::nullopt;
    }
    return reversed;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static Flight f(const std::string& origin, const std::string& destination) {
    return Flight{origin, destination};
}

int main() {
    using Route = std::optional<std::vector<std::string>>;
    const std::vector<std::vector<Flight>> flightLists = {
        {f("SFO", "HKO"), f("YYZ", "SFO"), f("YUL", "YYZ"), f("HKO", "ORD")},
        {f("SFO", "COM"), f("COM", "YYZ")},
        {f("A", "B"), f("A", "C"), f("B", "C"), f("C", "A")},
        {},  // no flights at all -- itinerary is just the start
    };
    const std::vector<std::string> starts = {"YUL", "COM", "A", "X"};
    const std::vector<Route> expecteds = {
        std::vector<std::string>{"YUL", "YYZ", "SFO", "HKO", "ORD"},
        std::nullopt,
        std::vector<std::string>{"A", "B", "C", "A", "C"},
        std::vector<std::string>{"X"},
    };

    int number = 0;
    for (size_t i = 0; i < flightLists.size(); ++i) {
        ++number;
        const Route result = findItinerary(flightLists[i], starts[i]);
        const bool ok = result == expecteds[i];
        check(number, ok,
              "flights=" + fmt(flightLists[i]) + ", start=" + starts[i] + " | Expected: " + fmt(expecteds[i]) +
                  ", Got: " + fmt(result));
    }

    // Extra: a 100000-flight chain (deep for a recursive solution) and a 100000-flight out-and-back route.
    ++number;
    std::vector<Flight> chain;
    chain.reserve(100000);
    for (int i = 0; i < 100000; ++i) {
        chain.push_back(f("N" + std::to_string(i), "N" + std::to_string(i + 1)));
    }
    const Route chainRoute = findItinerary(chain, "N0");
    check(number, chainRoute.has_value() && chainRoute->size() == 100001 && (*chainRoute)[100000] == "N100000",
          "a 100000-flight chain is handled without recursion");

    ++number;
    const Route roundTrip = findItinerary({f("A", "B"), f("B", "A")}, "A");
    const Route disconnected = findItinerary({f("A", "B"), f("C", "D")}, "A");
    check(number, roundTrip == Route(std::vector<std::string>{"A", "B", "A"}) && !disconnected.has_value(),
          "a round trip works; flights that cannot all be used (disconnected) give null");

    return failures > 0 ? 1 : 0;
}
