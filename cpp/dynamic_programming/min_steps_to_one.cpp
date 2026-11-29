/*
 * This problem was asked by PagerDuty.
 *
 * Given a positive integer N, find the smallest number of steps it will take
 * to reach 1.
 *
 * There are two kinds of permitted steps:
 *
 * You may decrement N to N - 1.
 * If a * b = N, you may decrement N to the larger of a and b.
 * For example, given 100, you can reach 1 in five steps with the following
 * route: 100 -> 10 -> 9 -> 3 -> 2 -> 1
 */

#include <algorithm>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <unordered_map>
#include <vector>

/** Java's java.util.Random 48-bit linear congruential generator (exact stream). */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            while (true) {
                r = u % bound;
                // Java: u - r + m < 0 in wrapping int arithmetic.
                const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(t) >= 0) {
                    break;
                }
                u = next(31);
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

/**
 * Dynamic programming over 1..n. steps[m] is the fewest steps to get from
 * m down to 1, with steps[1] = 0. From m the allowed moves are m - 1, and
 * for every factorisation m = a * b with 2 <= a <= b, the move to b.
 * Because every move goes to a SMALLER number, each steps[m] depends only
 * on values below m, so the table can be filled in increasing order. It
 * is done as a "push": when m is final, it improves every number
 * t = m * a (a from 2 to m) that can step down to it. Each m has at
 * most min(m, n / m) multiples to update, O(n log n) work overall.
 *
 * A factor of 1 is not a real move (it would go from m to m) and is
 * ignored. Returns the list of values visited, from n down to 1, so its
 * size minus one is the number of steps. Where several routes are
 * equally short, one of them is returned: for 100 it is
 * [100, 10, 5, 4, 2, 1], which has the same five steps as the prompt's
 * route [100, 10, 9, 3, 2, 1] (10 -> 5 and 5 -> 4 instead of 10 -> 9 and
 * 9 -> 3). n must be a positive integer, otherwise std::invalid_argument
 * (Java's IllegalArgumentException).
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
std::vector<int32_t> shortestRoute(int32_t n) {
    if (n < 1) {
        throw std::invalid_argument("n must be a positive integer");
    }
    const auto size = static_cast<size_t>(n) + 1;
    std::vector<int32_t> steps(size, std::numeric_limits<int32_t>::max());
    std::vector<int32_t> nextValue(size, 0);
    steps[1] = 0;
    for (int32_t m = 1; m <= n; m++) {
        const auto mi = static_cast<size_t>(m);
        if (m > 1 && steps[mi - 1] + 1 < steps[mi]) {
            steps[mi] = steps[mi - 1] + 1;
            nextValue[mi] = m - 1;
        }
        for (int64_t a = 2; a <= m && static_cast<int64_t>(m) * a <= n; a++) {
            const auto target = static_cast<size_t>(static_cast<int64_t>(m) * a);
            if (steps[mi] + 1 < steps[target]) {
                steps[target] = steps[mi] + 1;
                nextValue[target] = m;
            }
        }
    }
    std::vector<int32_t> route;
    route.push_back(n);
    while (route.back() != 1) {
        route.push_back(nextValue[static_cast<size_t>(route.back())]);
    }
    return route;
}

/**
 * The number of steps the prompt asks for.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
int32_t minStepsToOne(int32_t n) {
    return static_cast<int32_t>(shortestRoute(n).size()) - 1;
}

/** Independent oracle: breadth-first search from n over the moves, looking at every divisor pair. */
int32_t minStepsByBfs(int32_t n) {
    std::unordered_map<int32_t, int32_t> distance;
    distance[n] = 0;
    std::deque<int32_t> queue;
    queue.push_back(n);
    while (!queue.empty()) {
        const int32_t current = queue.front();
        queue.pop_front();
        if (current == 1) {
            return distance.at(1);
        }
        std::vector<int32_t> moves;
        if (current > 1) {
            moves.push_back(current - 1);
        }
        for (int32_t a = 2; static_cast<int64_t>(a) * a <= current; a++) {
            if (current % a == 0) {
                moves.push_back(std::max(a, current / a));
            }
        }
        for (const int32_t next : moves) {
            if (!distance.contains(next)) {
                distance[next] = distance.at(current) + 1;
                queue.push_back(next);
            }
        }
    }
    return distance.at(1);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Formats a vector the way Java prints a List: [1, 2, 3]. */
template <class T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        if constexpr (std::is_arithmetic_v<T>) {
            out += std::to_string(v[i]);
        } else {
            out += fmt(v[i]);
        }
    }
    return out + "]";
}

/** Java's list.subList(0, min(count, size)). */
template <class T>
static std::vector<T> head(const std::vector<T>& v, size_t count) {
    return std::vector<T>(v.begin(), v.begin() + static_cast<std::ptrdiff_t>(std::min(count, v.size())));
}

/** True if every consecutive pair of the route is a permitted step and the route ends at 1. */
static bool legal(const std::vector<int32_t>& route) {
    for (size_t i = 0; i + 1 < route.size(); i++) {
        const int32_t x = route[i];
        const int32_t y = route[i + 1];
        bool byFactor = false;
        for (int32_t a = 2; a < x; a++) {
            if (x % a == 0 && std::max(a, x / a) == y) {
                byFactor = true;
                break;
            }
        }
        if (y != x - 1 && !byFactor) {
            return false;
        }
    }
    return route.back() == 1;
}

int main() {
    std::vector<int32_t> route = shortestRoute(100);
    check(1, route == std::vector<int32_t>{100, 10, 5, 4, 2, 1},
          "prompt example: 100 reaches 1 in five steps (a different route from the prompt's, equally short) | Got: " +
              fmt(route));

    check(2, legal(route) && route[0] == 100, "the route returned uses only permitted steps");
    check(3, legal({100, 10, 9, 3, 2, 1}) && !legal({100, 50, 1}),
          "sanity check of the legality test itself (the prompt's route is legal; 100 -> 50 -> 1 is not)");

    const std::vector<std::vector<int32_t>> testCases = {{1, 0}, {2, 1}, {3, 2}, {4, 2}, {5, 3},
                                                         {6, 3}, {9, 3}, {10, 4}, {100, 5}};
    int testNumber = 3;
    for (const auto& tc : testCases) {
        testNumber++;
        const int32_t result = minStepsToOne(tc[0]);
        const int32_t bfs = minStepsByBfs(tc[0]);
        check(testNumber, result == tc[1] && tc[1] == bfs,
              std::format("N={} | Expected: {}, Got: {}, BFS: {}", tc[0], tc[1], result, bfs));
    }

    testNumber++;
    std::vector<int32_t> bad;
    for (int32_t n = 1; n <= 800; n++) {
        if (minStepsToOne(n) != minStepsByBfs(n) || !legal(shortestRoute(n))) {
            bad.push_back(n);
        }
    }
    check(testNumber, bad.empty(),
          "every N from 1 to 800 matches breadth-first search and gives a legal route | Bad: " + fmt(head(bad, 3)));

    testNumber++;
    JavaRandom rng(133);
    bad.clear();
    for (int i = 0; i < 40; i++) {
        const int32_t n = 801 + rng.nextInt(20000 - 801 + 1);
        if (minStepsToOne(n) != minStepsByBfs(n)) {
            bad.push_back(n);
        }
    }
    check(testNumber, bad.empty(),
          "40 seeded random N up to 20000 match breadth-first search | Bad: " + fmt(head(bad, 3)));

    testNumber++;
    route = shortestRoute(200000);
    check(testNumber, legal(route) && static_cast<int32_t>(route.size()) - 1 == minStepsByBfs(200000),
          std::format("N = 200000: {} steps, legal, and equal to the BFS answer", route.size() - 1));

    testNumber++;
    // Python also rejects 2.5 and "7"; those wrong types cannot be expressed in C++, so extreme ints stand in.
    std::vector<int32_t> accepted;
    for (const int32_t badInput : {0, -4, std::numeric_limits<int32_t>::min()}) {
        try {
            shortestRoute(badInput);
            accepted.push_back(badInput);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(testNumber, accepted.empty(),
          "zero and negative input raise IllegalArgumentException | Accepted: " + fmt(accepted));

    return failures > 0 ? 1 : 0;
}
