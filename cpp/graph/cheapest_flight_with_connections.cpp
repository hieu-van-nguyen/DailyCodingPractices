/*
 * This problem was asked by Airbnb.
 *
 * You are given a huge list of airline ticket prices between different cities
 * around the world on a given day. These are all direct flights. Each element
 * in the list has the format (source_city, destination, price).
 *
 * Consider a user who is willing to take up to k connections from their origin
 * city A to their destination B. Find the cheapest fare possible for this
 * journey and print the itinerary for that journey.
 *
 * For example, our traveler wants to go from JFK to LAX with up to 3
 * connections, and our input flights are as follows:
 *
 * [
 *     ('JFK', 'ATL', 150),
 *     ('ATL', 'SFO', 400),
 *     ('ORD', 'LAX', 200),
 *     ('LAX', 'DFW', 80),
 *     ('JFK', 'HKG', 800),
 *     ('ATL', 'ORD', 90),
 *     ('JFK', 'LAX', 500),
 * ]
 *
 * Due to some improbably low flight prices, the cheapest itinerary would be
 * JFK -> ATL -> ORD -> LAX, costing $440.
 *
 * (In C++ a flight is {@code Flight{source, destination, price}}.)
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <optional>
#include <ostream>
#include <sstream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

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

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (uint64_t{1} << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

/** A direct flight (source_city, destination, price). */
struct Flight {
    std::string source;
    std::string destination;
    int64_t price;
};

/** The cheapest fare and the cities visited, origin first. */
struct Itinerary {
    int64_t price;
    std::vector<std::string> route;

    bool operator==(const Itinerary& other) const = default;
};

static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

/** Java record style: Itinerary[price=440, route=[JFK, ATL]] (or "null" for an absent result). */
static std::string fmt(const std::optional<Itinerary>& itinerary) {
    if (!itinerary) {
        return "null";
    }
    return std::format("Itinerary[price={}, route={}]", itinerary->price, fmt(itinerary->route));
}

/**
 * A journey with at most k connections uses at most k + 1 flights (connections are the stops in between).
 * That makes it a shortest path with a limit on the number of edges, solved by Bellman-Ford run for exactly
 * k + 1 rounds: after round r, best[city] is the cheapest fare to reach that city using at most r flights,
 * and each round extends every route by one more flight, reading from the PREVIOUS round's table so a route
 * never gets an extra flight within a single round. Plain Dijkstra would be wrong here: the cheapest route
 * may exceed the limit, and a pricier one with fewer flights is the correct answer. Each city remembers the
 * flight (and previous city) that produced its best fare so the itinerary can be rebuilt.
 *
 * <p>Prices must not be negative (std::invalid_argument, as for a negative k). Origin =
 * destination is a free trip of zero flights. Returns std::nullopt if the destination cannot be reached within the
 * limit. If several itineraries tie, one of them is returned. Fares are summed with overflow checking
 * (std::overflow_error, like Java's {@code Math.addExact}).
 *
 * <p>Time Complexity: O(k * F) for F flights, much better than enumerating routes
 * <p>Space Complexity: O(k * C) to keep each round's predecessors, C cities
 */
std::optional<Itinerary> cheapestItinerary(const std::vector<Flight>& flights, const std::string& origin,
                                           const std::string& destination, int32_t k) {
    if (k < 0) {
        throw std::invalid_argument("k must not be negative");
    }
    for (const Flight& flight : flights) {
        if (flight.price < 0) {
            throw std::invalid_argument("prices must not be negative");
        }
    }
    if (origin == destination) {
        return Itinerary{0, {origin}};
    }

    std::unordered_map<std::string, int64_t> best;
    best[origin] = 0;
    // history[r][city] = previous city on the best route using r + 1 flights
    std::vector<std::unordered_map<std::string, std::string>> history;
    for (int32_t round = 0; round <= k; round++) {
        std::unordered_map<std::string, int64_t> updated = best;
        std::unordered_map<std::string, std::string> cameFrom;
        for (const Flight& flight : flights) {
            const auto sourceFare = best.find(flight.source);
            if (sourceFare == best.end()) {
                continue;
            }
            int64_t candidate = 0;
            if (__builtin_add_overflow(sourceFare->second, flight.price, &candidate)) {
                throw std::overflow_error("long overflow");
            }
            const auto current = updated.find(flight.destination);
            if (current == updated.end() || candidate < current->second) {
                updated[flight.destination] = candidate;
                cameFrom[flight.destination] = flight.source;
            }
        }
        best = std::move(updated);
        history.push_back(std::move(cameFrom));
    }

    if (!best.contains(destination)) {
        return std::nullopt;
    }
    // Rebuild: walk backwards through the rounds, taking the round in which the city's fare last improved.
    std::vector<std::string> route;
    route.push_back(destination);
    std::string city = destination;
    int64_t roundIndex = static_cast<int64_t>(history.size()) - 1;
    while (city != origin) {
        while (!history[static_cast<size_t>(roundIndex)].contains(city)) {
            roundIndex--;
        }
        city = history[static_cast<size_t>(roundIndex)].at(city);
        roundIndex--;
        route.push_back(city);
    }
    std::reverse(route.begin(), route.end());
    return Itinerary{best.at(destination), std::move(route)};
}

/** Prints the cheapest itinerary and fare to the given stream, one line terminated by "\n". */
void printItinerary(const std::vector<Flight>& flights, const std::string& origin, const std::string& destination,
                    int32_t k, std::ostream& out) {
    const std::optional<Itinerary> result = cheapestItinerary(flights, origin, destination, k);
    if (!result) {
        out << "No journey from " << origin << " to " << destination << " with at most " << k << " connections\n";
    } else {
        std::string joined;
        for (size_t i = 0; i < result->route.size(); i++) {
            if (i > 0) {
                joined += " -> ";
            }
            joined += result->route[i];
        }
        out << joined << ", costing $" << result->price << "\n";
    }
}

/** Prints the cheapest itinerary and fare, as the prompt asks (to standard output). */
void printItinerary(const std::vector<Flight>& flights, const std::string& origin, const std::string& destination,
                    int32_t k) {
    printItinerary(flights, origin, destination, k, std::cout);
}

using OutgoingMap = std::unordered_map<std::string, std::vector<Flight>>;

static void walk(const OutgoingMap& outgoing, const std::string& destination, int32_t k, const std::string& city,
                 int64_t spent, int32_t flightsUsed, std::optional<int64_t>& best) {
    if (city == destination) {
        if (!best || spent < *best) {
            best = spent;
        }
        return;
    }
    if (flightsUsed == k + 1) {
        return;
    }
    const auto it = outgoing.find(city);
    if (it == outgoing.end()) {
        return;
    }
    for (const Flight& flight : it->second) {
        walk(outgoing, destination, k, flight.destination, spent + flight.price, flightsUsed + 1, best);
    }
}

/**
 * Independent oracle: depth-first search over every walk of at most k + 1 flights. Returns the cheapest fare,
 * or std::nullopt when the destination cannot be reached.
 */
std::optional<int64_t> cheapestFareByEnumeration(const std::vector<Flight>& flights, const std::string& origin,
                                                 const std::string& destination, int32_t k) {
    if (origin == destination) {
        return 0;
    }
    OutgoingMap outgoing;
    for (const Flight& flight : flights) {
        outgoing[flight.source].push_back(flight);
    }
    std::optional<int64_t> best;
    walk(outgoing, destination, k, origin, 0, 0, best);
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

static Flight f(const std::string& source, const std::string& destination, int64_t price) {
    return Flight{source, destination, price};
}

static bool isItinerary(const std::optional<Itinerary>& actual, int64_t price, const std::vector<std::string>& route) {
    return actual.has_value() && *actual == Itinerary{price, route};
}

int main() {
    const std::vector<Flight> flights = {f("JFK", "ATL", 150), f("ATL", "SFO", 400), f("ORD", "LAX", 200),
                                         f("LAX", "DFW", 80), f("JFK", "HKG", 800), f("ATL", "ORD", 90),
                                         f("JFK", "LAX", 500)};
    std::optional<Itinerary> result = cheapestItinerary(flights, "JFK", "LAX", 3);
    check(1, isItinerary(result, 440, {"JFK", "ATL", "ORD", "LAX"}),
          "prompt example | Expected: 440 [JFK, ATL, ORD, LAX], Got: " + fmt(result));

    result = cheapestItinerary(flights, "JFK", "LAX", 1);
    check(2, isItinerary(result, 500, {"JFK", "LAX"}),
          "with only one connection allowed the 2-connection route is out, leaving the direct flight | Got: " + fmt(result));

    result = cheapestItinerary(flights, "JFK", "LAX", 0);
    check(3, isItinerary(result, 500, {"JFK", "LAX"}), "no connections: the direct flight | Got: " + fmt(result));

    check(4, isItinerary(cheapestItinerary(flights, "JFK", "DFW", 1), 580, {"JFK", "LAX", "DFW"})
                 && isItinerary(cheapestItinerary(flights, "JFK", "DFW", 3), 520, {"JFK", "ATL", "ORD", "LAX", "DFW"}),
          "the limit changes the answer: 580 via one connection, 520 with three");
    check(5, !cheapestItinerary(flights, "DFW", "JFK", 5) && !cheapestItinerary(flights, "JFK", "XXX", 5),
          "no route (wrong direction, unknown city)");
    check(6, isItinerary(cheapestItinerary(flights, "JFK", "JFK", 0), 0, {"JFK"}), "already there");

    std::ostringstream capture;
    printItinerary(flights, "JFK", "LAX", 3, capture);
    printItinerary(flights, "LAX", "JFK", 3, capture);
    const std::string printed = capture.str();
    std::string escaped;
    for (char ch : printed) {
        if (ch == '\n') {
            escaped += "\\n";
        } else {
            escaped += ch;
        }
    }
    check(7, printed == "JFK -> ATL -> ORD -> LAX, costing $440\nNo journey from LAX to JFK with at most 3 connections\n",
          "the itinerary is printed in the prompt's style | Got: \"" + escaped + "\"");

    int errors = 0;
    try {
        cheapestItinerary(flights, "JFK", "LAX", -1);
        errors++;
    } catch (const std::invalid_argument&) {
        // expected
    }
    try {
        cheapestItinerary({f("A", "B", -5)}, "A", "B", 1);
        errors++;
    } catch (const std::invalid_argument&) {
        // expected
    }
    check(8, errors == 0, "negative k or negative prices raise IllegalArgumentException");

    JavaRandom rng(153);
    int bad = 0;
    int reachable = 0;
    int unreachable = 0;
    for (int round = 0; round < 1500; round++) {
        const int32_t cityCount = rng.nextInt(5) + 2;
        std::vector<std::string> cities;
        for (int32_t i = 0; i < cityCount; i++) {
            cities.push_back(std::string(1, static_cast<char>(65 + i)));
        }
        std::vector<Flight> data;
        const int32_t flightCount = rng.nextInt(13);
        for (int32_t i = 0; i < flightCount; i++) {
            const std::string& from = cities[static_cast<size_t>(rng.nextInt(cityCount))];
            const std::string& to = cities[static_cast<size_t>(rng.nextInt(cityCount))];
            data.push_back(f(from, to, rng.nextInt(21)));
        }
        const std::string origin = cities[static_cast<size_t>(rng.nextInt(cityCount))];
        const std::string destination = cities[static_cast<size_t>(rng.nextInt(cityCount))];
        const int32_t k = rng.nextInt(5);
        const std::optional<Itinerary> found = cheapestItinerary(data, origin, destination, k);
        const std::optional<int64_t> expected = cheapestFareByEnumeration(data, origin, destination, k);
        if (expected) {
            reachable++;
        } else {
            unreachable++;
        }
        bool valid = true;
        if (found) {
            const std::vector<std::string>& route = found->route;
            int64_t total = 0;
            bool realLegs = true;
            for (size_t i = 0; i + 1 < route.size(); i++) {
                int64_t cheapest = std::numeric_limits<int64_t>::max();
                for (const Flight& fl : data) {
                    if (fl.source == route[i] && fl.destination == route[i + 1]) {
                        cheapest = std::min(cheapest, fl.price);
                    }
                }
                if (cheapest == std::numeric_limits<int64_t>::max()) {
                    realLegs = false;
                } else {
                    total += cheapest;
                }
            }
            valid = route.front() == origin && route.back() == destination
                    && static_cast<int64_t>(route.size()) - 1 <= static_cast<int64_t>(k) + 1 && realLegs
                    && total == found->price;
        }
        std::optional<int64_t> foundPrice;
        if (found) {
            foundPrice = found->price;
        }
        if (foundPrice != expected || !valid) {
            bad++;
        }
    }
    const bool ok = bad == 0 && reachable > 200 && unreachable > 100;
    check(9, ok,
          std::format("1500 seeded random networks: the fare equals the exhaustive search, and the itinerary is made of real "
                      "flights within the limit that add up to it ({} reachable, {} not) | Bad: {}",
                      reachable, unreachable, bad));

    return failures > 0 ? 1 : 0;
}
