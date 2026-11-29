/*
 * This problem was asked by Google.
 *
 * You are writing an AI for a 2D map game. You are somewhere in a 2D grid, and there are coins strewn about over the map.
 *
 * Given the position of all the coins and your current position, find the closest coin to you in terms of Manhattan distance. That is, you can move around up, down, left, and right, but not diagonally. If there are multiple possible closest coins, return any of them.
 *
 * For example, given the following map, where you are x, coins are o, and empty spaces are . (top left is 0, 0):
 *
 * ---------------------
 * | . | . | x | . | o |
 * ---------------------
 * | o | . | . | . | . |
 * ---------------------
 * | o | . | . | . | o |
 * ---------------------
 * | . | . | o | . | . |
 * ---------------------
 * return (0, 4), since that coin is closest. This map would be represented in our question as:
 *
 * Our position: (0, 2)
 * Coins: [(0, 4), (1, 0), (2, 0), (3, 2)]
 *
 * (In C++ a position or coin is a std::array<int32_t, 2> {row, column}.)
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <cstdlib>
#include <deque>
#include <format>
#include <iostream>
#include <limits>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

using Point = std::array<int32_t, 2>;

/**
 * One pass computing |row difference| + |column difference| to every coin and keeping the smallest. With no
 * obstacles on the map the walking distance up, down, left and right equals the Manhattan distance, so
 * nothing more is needed. Ties go to the coin that appears first in the array (the prompt allows any).
 * Returns std::nullopt when there are no coins. Distances are computed in int64_t arithmetic, so extreme
 * int32_t coordinates cannot overflow.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1)
 */
std::optional<Point> closestCoin(const Point& position, const std::vector<Point>& coins) {
    std::optional<Point> best;
    int64_t bestDistance = 0;
    for (const Point& coin : coins) {
        const int64_t distance = std::abs(static_cast<int64_t>(coin[0]) - position[0])
                                 + std::abs(static_cast<int64_t>(coin[1]) - position[1]);
        if (!best.has_value() || distance < bestDistance) {
            best = coin;
            bestDistance = distance;
        }
    }
    return best;
}

/**
 * Independent oracle: breadth-first search over a size x size open grid using only up/down/left/right steps.
 * Returns the number of steps, or -1 (Python's None) when the target is not reachable.
 */
int32_t walkingDistance(const Point& start, const Point& target, int32_t size) {
    const size_t n = static_cast<size_t>(size);
    std::vector<std::vector<int32_t>> dist(n, std::vector<int32_t>(n, -1));
    dist[static_cast<size_t>(start[0])][static_cast<size_t>(start[1])] = 0;
    std::deque<Point> queue;
    queue.push_back(start);
    const std::array<Point, 4> steps = {{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}};
    while (!queue.empty()) {
        const Point cell = queue.front();
        queue.pop_front();
        if (cell[0] == target[0] && cell[1] == target[1]) {
            return dist[static_cast<size_t>(cell[0])][static_cast<size_t>(cell[1])];
        }
        for (const Point& step : steps) {
            const int32_t row = cell[0] + step[0];
            const int32_t col = cell[1] + step[1];
            if (row >= 0 && row < size && col >= 0 && col < size
                && dist[static_cast<size_t>(row)][static_cast<size_t>(col)] < 0) {
                dist[static_cast<size_t>(row)][static_cast<size_t>(col)] =
                    dist[static_cast<size_t>(cell[0])][static_cast<size_t>(cell[1])] + 1;
                queue.push_back(Point{row, col});
            }
        }
    }
    return -1;
}

// --- Test Suite ---

// Java's java.util.Random (48-bit LCG), so the seeded streams match the Java tests exactly.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        if ((bound & -bound) == bound) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(next(31))) >> 31);
        }
        int32_t bits = 0;
        int32_t val = 0;
        do {
            bits = next(31);
            val = bits % bound;
        } while (static_cast<int32_t>(static_cast<uint32_t>(bits - val) + static_cast<uint32_t>(bound - 1)) < 0);
        return val;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string show(const std::optional<Point>& point) {
    return point.has_value() ? std::format("({}, {})", (*point)[0], (*point)[1]) : "null";
}

int main() {
    std::optional<Point> result = closestCoin({0, 2}, {{0, 4}, {1, 0}, {2, 0}, {3, 2}});
    check(1, result == std::optional<Point>(Point{0, 4}), "prompt example | Expected: (0, 4), Got: " + show(result));

    const std::vector<Point> positions = {{0, 0}, {0, 0}, {2, 2}, {0, 0}, {0, 0}, {5, 5}, {0, 0}};
    const std::vector<std::vector<Point>> coinSets = {
        {},
        {{5, 5}},
        {{2, 2}, {0, 0}},                       // standing on a coin
        {{3, 0}, {0, 2}, {1, 0}},
        {{0, 3}, {3, 0}},                       // tie: the first one listed
        {{0, 5}, {5, 0}, {9, 9}, {6, 6}},
        {{-1, -1}, {4, 4}},                     // negative coordinates are fine
    };
    const std::vector<std::optional<Point>> expecteds = {
        std::nullopt, Point{5, 5}, Point{2, 2}, Point{1, 0}, Point{0, 3}, Point{6, 6}, Point{-1, -1},
    };
    int number = 1;
    for (size_t i = 0; i < positions.size(); i++) {
        number++;
        result = closestCoin(positions[i], coinSets[i]);
        check(number, result == expecteds[i],
              std::format("from {}, {} coins | Expected: {}, Got: {}", show(positions[i]), coinSets[i].size(),
                          show(expecteds[i]), show(result)));
    }

    number++;
    JavaRandom rng(182);
    int bad = 0;
    for (int round = 0; round < 500; round++) {
        const int32_t size = rng.nextInt(8) + 2;
        std::vector<int32_t> cells;                    // insertion-ordered set (Java LinkedHashSet)
        std::set<int32_t> seen;
        const int32_t count = rng.nextInt(8) + 1;
        for (int32_t i = 0; i < count; i++) {
            const int32_t cellRow = rng.nextInt(size);
            const int32_t cellCol = rng.nextInt(size);
            const int32_t cell = cellRow * size + cellCol;
            if (seen.insert(cell).second) {
                cells.push_back(cell);
            }
        }
        std::vector<Point> coins;
        for (int32_t cell : cells) {
            coins.push_back(Point{cell / size, cell % size});
        }
        const int32_t positionRow = rng.nextInt(size);
        const int32_t positionCol = rng.nextInt(size);
        const Point position = {positionRow, positionCol};
        const std::optional<Point> found = closestCoin(position, coins);
        int32_t best = std::numeric_limits<int32_t>::max();
        for (const Point& coin : coins) {
            best = std::min(best, walkingDistance(position, coin, size));
        }
        bool isCoin = false;
        for (const Point& coin : coins) {
            isCoin |= found == std::optional<Point>(coin);
        }
        if (!isCoin || walkingDistance(position, *found, size) != best) {
            bad++;
        }
    }
    check(number, bad == 0,
          std::format("500 seeded random maps: the coin returned is a coin at the true walking distance minimum "
                      "(checked by breadth-first search) | Bad: {}", bad));

    number++;
    std::vector<Point> many(200000);
    for (size_t i = 1; i <= many.size(); i++) {
        many[i - 1] = Point{static_cast<int32_t>(i), -static_cast<int32_t>(i)};
    }
    check(number, closestCoin({0, 0}, many) == std::optional<Point>(Point{1, -1}), "200000 coins in a single pass");

    number++;
    constexpr int32_t kMin = std::numeric_limits<int32_t>::min();
    constexpr int32_t kMax = std::numeric_limits<int32_t>::max();
    result = closestCoin({kMin, kMin}, {{kMax, kMax}, {0, 0}});
    check(number, result == std::optional<Point>(Point{0, 0}),
          "extreme int coordinates: distances are computed as longs without overflow | Got: " + show(result));

    return failures > 0 ? 1 : 0;
}
