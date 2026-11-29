/*
 * This problem was asked by Square.
 *
 * A competitive runner would like to create a route that starts and ends at
 * his house, with the condition that the route goes entirely uphill at first,
 * and then entirely downhill.
 *
 * Given a dictionary of places of the form {location: elevation}, and a
 * dictionary mapping paths between some of these locations to their
 * corresponding distances, find the length of the shortest route satisfying
 * the condition above. Assume the runner's home is location 0.
 *
 * For example, suppose you are given the following input (in C++, a
 * std::map<int32_t, int32_t> of elevations and a std::map<Segment, int64_t> of paths,
 * where Segment(a, b) is the run from a to b):
 *
 * elevations = {0: 5, 1: 25, 2: 15, 3: 20, 4: 10}
 * paths = {
 *     (0, 1): 10,
 *     (0, 2): 8,
 *     (0, 3): 15,
 *     (1, 3): 12,
 *     (2, 4): 10,
 *     (3, 4): 5,
 *     (3, 0): 17,
 *     (4, 0): 10
 * }
 *
 * In this case, the shortest valid path would be 0 -> 2 -> 4 -> 0, with a
 * distance of 28.
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <map>
#include <optional>
#include <queue>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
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

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/** A directed path from one place to another: the run from `from` to `to`. */
struct Segment {
    int32_t from;
    int32_t to;
    auto operator<=>(const Segment&) const = default;
};

using Elevations = std::map<int32_t, int32_t>;
using Paths = std::map<Segment, int64_t>;

namespace {

struct Leg {
    int32_t to;
    int64_t length;
};

using Adjacency = std::unordered_map<int32_t, std::vector<Leg>>;

/** Math.addExact for long: throws on overflow (ArithmeticException equivalent). */
int64_t addExact(int64_t x, int64_t y) {
    int64_t result = 0;
    if (__builtin_add_overflow(x, y, &result)) {
        throw std::overflow_error("long overflow");
    }
    return result;
}

std::unordered_map<int32_t, int64_t> shortestDistances(int32_t source, const Adjacency& adjacency) {
    std::unordered_map<int32_t, int64_t> distance;
    distance[source] = 0;
    using Entry = std::pair<int64_t, int64_t>;  // (distance, node), ordered like the Java comparator
    std::priority_queue<Entry, std::vector<Entry>, std::greater<>> heap;
    heap.emplace(0, source);
    while (!heap.empty()) {
        const Entry top = heap.top();
        heap.pop();
        const int64_t d = top.first;
        const auto node = static_cast<int32_t>(top.second);
        if (d > distance.at(node)) {
            continue;
        }
        const auto legs = adjacency.find(node);
        if (legs == adjacency.end()) {
            continue;
        }
        for (const Leg& leg : legs->second) {
            const int64_t candidate = addExact(d, leg.length);
            const auto known = distance.find(leg.to);
            if (known == distance.end() || candidate < known->second) {
                distance[leg.to] = candidate;
                heap.emplace(candidate, leg.to);
            }
        }
    }
    return distance;
}

int32_t elevation(const Elevations& elevations, int32_t place) {
    const auto value = elevations.find(place);
    if (value == elevations.end()) {
        throw NoSuchElementException(std::format("no elevation for place {}", place));
    }
    return value->second;
}

}  // namespace

/**
 * A route is an uphill climb from home to a turning point t followed by a descent from t back home. The two
 * halves do not interact, so the best route through t costs
 * (shortest all-uphill path home to t) + (shortest all-downhill path t to home), and the answer is the
 * minimum over every turning point t other than home. Each half is a Dijkstra search:
 * - climb: from home, using only paths that go to a strictly higher place;
 * - descent: from home on the REVERSED downhill paths (an edge u to v that loses height becomes v to u),
 *   which gives the distance of every place's descent to home.
 * Paths are directed, Segment(a, b) meaning the run from a to b, and a path between places at the same
 * elevation is neither uphill nor downhill, so it is never used. A route needs at least one climbing leg, so
 * home itself is not a valid turning point. Places may be revisited if that is shorter (the prompt does not
 * forbid it).
 *
 * A negative path length raises std::invalid_argument; a path endpoint without an elevation
 * raises NoSuchElementException. Lengths are int64_t and sums use addExact
 * (std::overflow_error on overflow).
 *
 * Returns the length of the shortest valid route, or std::nullopt if none exists. home defaults to location 0.
 *
 * Time Complexity: O(E log V)
 * Space Complexity: O(V + E)
 */
std::optional<int64_t> shortestUphillDownhillRoute(const Elevations& elevations, const Paths& paths,
                                                   int32_t home = 0) {
    Adjacency uphill;
    Adjacency downhillReversed;
    for (const auto& entry : paths) {
        const int32_t a = entry.first.from;
        const int32_t b = entry.first.to;
        const int64_t length = entry.second;
        if (length < 0) {
            throw std::invalid_argument("path lengths must not be negative");
        }
        const int32_t elevationB = elevation(elevations, b);
        const int32_t elevationA = elevation(elevations, a);
        if (elevationB > elevationA) {
            uphill[a].push_back(Leg{b, length});
        } else if (elevationB < elevationA) {
            downhillReversed[b].push_back(Leg{a, length});
        }
    }

    const auto climb = shortestDistances(home, uphill);
    const auto descent = shortestDistances(home, downhillReversed);
    std::optional<int64_t> best;
    for (const auto& entry : climb) {
        const int32_t t = entry.first;
        const auto down = descent.find(t);
        if (t != home && down != descent.end()) {
            const int64_t total = addExact(entry.second, down->second);
            if (!best.has_value() || total < *best) {
                best = total;
            }
        }
    }
    return best;
}

namespace {

void walk(const Elevations& elevations, const Adjacency& outgoing, int32_t home, int32_t place,
          int64_t travelled, bool climbing, int32_t edges, std::optional<int64_t>& best) {
    if (!climbing && place == home && edges > 0) {
        if (!best.has_value() || travelled < *best) {
            best = travelled;
        }
        return;
    }
    const auto legs = outgoing.find(place);
    if (legs == outgoing.end()) {
        return;
    }
    for (const Leg& leg : legs->second) {
        const int32_t here = elevation(elevations, place);
        const int32_t there = elevation(elevations, leg.to);
        if (there > here && climbing) {
            walk(elevations, outgoing, home, leg.to, travelled + leg.length, true, edges + 1, best);
        } else if (there < here && edges > 0) {
            walk(elevations, outgoing, home, leg.to, travelled + leg.length, false, edges + 1, best);
        }
    }
}

}  // namespace

/**
 * Independent oracle: depth-first enumeration of every walk that climbs and then descends, recording each
 * arrival back home. Elevation strictly changes along every step of a phase, so each walk is finite.
 */
std::optional<int64_t> shortestUphillDownhillRouteByEnumeration(const Elevations& elevations, const Paths& paths,
                                                                int32_t home = 0) {
    Adjacency outgoing;
    for (const auto& entry : paths) {
        outgoing[entry.first.from].push_back(Leg{entry.first.to, entry.second});
    }
    std::optional<int64_t> best;
    walk(elevations, outgoing, home, home, 0, true, 0, best);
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

/** Java Long toString / null. */
static std::string fmt(const std::optional<int64_t>& value) {
    return value.has_value() ? std::to_string(*value) : std::string("null");
}

/** Elevations of places 0, 1, 2, ... in order. */
template <typename... Ts>
static Elevations elev(Ts... values) {
    Elevations map;
    int32_t i = 0;
    ((map[i++] = static_cast<int32_t>(values)), ...);
    return map;
}

using Triple = std::array<int64_t, 3>;

/** Paths from triples {from, to, length}. */
template <typename... Ts>
static Paths paths(Ts... triples) {
    Paths map;
    for (const Triple& t : std::initializer_list<Triple>{triples...}) {
        map[Segment{static_cast<int32_t>(t[0]), static_cast<int32_t>(t[1])}] = t[2];
    }
    return map;
}

static Triple p(int64_t from, int64_t to, int64_t length) {
    return Triple{from, to, length};
}

int main() {
    const Elevations elevations = elev(5, 25, 15, 20, 10);
    const Paths prompt = paths(p(0, 1, 10), p(0, 2, 8), p(0, 3, 15), p(1, 3, 12), p(2, 4, 10), p(3, 4, 5),
                               p(3, 0, 17), p(4, 0, 10));
    std::optional<int64_t> result = shortestUphillDownhillRoute(elevations, prompt);
    check(1, result == std::optional<int64_t>(28),
          std::format("prompt example: 0 -> 2 -> 4 -> 0 | Expected: 28, Got: {}", fmt(result)));

    result = shortestUphillDownhillRoute(elevations, paths(p(0, 1, 10), p(1, 3, 12), p(3, 0, 17)));
    check(2, result == std::optional<int64_t>(39),
          std::format("only the route 0 -> 1 -> 3 -> 0 (up, down, down) exists | Expected: 39, Got: {}", fmt(result)));

    result = shortestUphillDownhillRoute(elev(5, 9), paths(p(0, 1, 4), p(1, 0, 6)));
    check(3, result == std::optional<int64_t>(10), std::format("up to one place and straight back | Got: {}", fmt(result)));

    result = shortestUphillDownhillRoute(elev(5, 9), paths(p(0, 1, 4)));
    check(4, !result.has_value(), std::format("no way back | Got: {}", fmt(result)));

    result = shortestUphillDownhillRoute(elev(5, 9), paths(p(1, 0, 4)));
    check(5, !result.has_value(), std::format("no way up | Got: {}", fmt(result)));

    result = shortestUphillDownhillRoute(elev(5, 5), paths(p(0, 1, 1), p(1, 0, 1)));
    check(6, !result.has_value(),
          std::format("paths between equal elevations are neither up nor down | Got: {}", fmt(result)));

    result = shortestUphillDownhillRoute(elev(5), paths());
    check(7, !result.has_value(), std::format("home alone: no route (a route needs a climb) | Got: {}", fmt(result)));

    // Up 0 -> 1 -> 2 (cost 1 + 1), down 2 -> 0 directly (cost 10) = 12; or turn at 1: up 1, down 1 -> 0 (cost 3) = 4.
    result = shortestUphillDownhillRoute(elev(0, 5, 9), paths(p(0, 1, 1), p(1, 2, 1), p(2, 0, 10), p(1, 0, 3)));
    check(8, result == std::optional<int64_t>(4),
          std::format("the best turning point is not the highest place | Got: {}", fmt(result)));

    // The climb and the descent may pass through the same middle place.
    result = shortestUphillDownhillRoute(elev(0, 5, 9), paths(p(0, 1, 1), p(1, 2, 1), p(2, 1, 1), p(1, 0, 1)));
    check(9, result == std::optional<int64_t>(2), std::format("up 0 -> 1 and straight back down | Got: {}", fmt(result)));

    bool raised = false;
    try {
        shortestUphillDownhillRoute(elev(1, 2), paths(p(0, 1, -1)));
    } catch (const std::invalid_argument&) {
        raised = true;
    }
    check(10, raised, "a negative path length raises IllegalArgumentException");

    JavaRandom rng(114);
    int bad = 0;
    int found = 0;
    int missing = 0;
    for (int round = 0; round < 1500; ++round) {
        const int32_t n = 1 + rng.nextInt(7);
        Elevations randomElevations;
        for (int32_t i = 0; i < n; ++i) {
            randomElevations[i] = rng.nextInt(7);
        }
        Paths data;
        const int32_t count = rng.nextInt(15);
        for (int32_t i = 0; i < count; ++i) {
            const int32_t a = rng.nextInt(n);
            const int32_t b = rng.nextInt(n);
            if (a != b) {
                data[Segment{a, b}] = static_cast<int64_t>(1 + rng.nextInt(9));
            }
        }
        const std::optional<int64_t> fast = shortestUphillDownhillRoute(randomElevations, data);
        if (fast.has_value()) {
            ++found;
        } else {
            ++missing;
        }
        const std::optional<int64_t> oracle = shortestUphillDownhillRouteByEnumeration(randomElevations, data);
        if (fast != oracle) {
            ++bad;
        }
    }
    check(11, bad == 0 && found > 100 && missing > 100,
          std::format("1500 seeded random maps match enumerating every up-then-down walk ({} with a route, {} without) "
                      "| Bad: {}",
                      found, missing, bad));

    return failures > 0 ? 1 : 0;
}
