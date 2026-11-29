/*
 * This problem was asked by Spotify.
 *
 * You are the technical director of WSPT radio, serving listeners nationwide.
 * For simplicity's sake we can consider each listener to live along a
 * horizontal line stretching from 0 (west) to 1000 (east).
 *
 * Given a list of N listeners, and a list of M radio towers, each placed at
 * various locations along this line, determine what the minimum broadcast
 * range would have to be in order for each listener's home to be covered.
 *
 * For example, suppose listeners = [1, 5, 11, 20], and towers = [4, 8, 15]. In
 * this case the minimum range would be 5, since that would be required for
 * the tower at position 15 to reach the listener at position 20
 */

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/** Java's java.util.Random 48-bit LCG, so the seeded streams match the Java file exactly. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r;
                 static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound)
                                      + static_cast<uint32_t>(m)) < 0;
                 u = next(31)) {
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

/** Index of the first element of the sorted array that is not less than value (the array length if none). */
static size_t bisectLeft(const std::vector<int64_t>& ordered, int64_t value) {
    size_t low = 0;
    size_t high = ordered.size();
    while (low < high) {
        size_t mid = low + (high - low) / 2;
        if (ordered[mid] < value) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }
    return low;
}

/**
 * Every tower has the same range R, so a listener is covered exactly when their NEAREST tower is within R.
 * The smallest R that covers everyone is therefore the largest "distance to the nearest tower" over all
 * listeners. Sort the towers once; for each listener a binary search finds the two towers on either side of
 * them (the nearest tower must be one of those two).
 *
 * No listeners need no range (0). Listeners with no towers at all cannot be covered by any range:
 * std::invalid_argument (Java's IllegalArgumentException). The inputs are not modified. Positions may be
 * integers (this overload) or doubles (see the std::vector<double> overload); the 0..1000 limit in the
 * prompt is not enforced.
 *
 * Time Complexity: O((N + M) log M)
 * Space Complexity: O(M)
 */
static int64_t minimumRange(const std::vector<int64_t>& listeners, const std::vector<int64_t>& towers) {
    if (listeners.empty()) {
        return 0;
    }
    if (towers.empty()) {
        throw std::invalid_argument("there are no towers to cover the listeners");
    }
    std::vector<int64_t> ordered = towers;
    std::sort(ordered.begin(), ordered.end());
    int64_t farthest = 0;
    for (int64_t listener : listeners) {
        const int64_t index = static_cast<int64_t>(bisectLeft(ordered, listener));
        int64_t nearest = std::numeric_limits<int64_t>::max();
        for (int64_t j = index - 1; j <= index; j++) {
            if (0 <= j && j < static_cast<int64_t>(ordered.size())) {
                nearest = std::min(nearest, std::abs(listener - ordered[static_cast<size_t>(j)]));
            }
        }
        farthest = std::max(farthest, nearest);
    }
    return farthest;
}

/** Same algorithm for floating-point positions. */
static double minimumRange(const std::vector<double>& listeners, const std::vector<double>& towers) {
    if (listeners.empty()) {
        return 0;
    }
    if (towers.empty()) {
        throw std::invalid_argument("there are no towers to cover the listeners");
    }
    std::vector<double> ordered = towers;
    std::sort(ordered.begin(), ordered.end());
    double farthest = 0;
    for (double listener : listeners) {
        size_t low = 0;
        size_t high = ordered.size();
        while (low < high) {
            size_t mid = low + (high - low) / 2;
            if (ordered[mid] < listener) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        double nearest = std::numeric_limits<double>::infinity();
        for (int64_t j = static_cast<int64_t>(low) - 1; j <= static_cast<int64_t>(low); j++) {
            if (0 <= j && j < static_cast<int64_t>(ordered.size())) {
                nearest = std::min(nearest, std::fabs(listener - ordered[static_cast<size_t>(j)]));
            }
        }
        farthest = std::max(farthest, nearest);
    }
    return farthest;
}

static bool covered(const std::vector<int64_t>& listeners, const std::vector<int64_t>& towers, int64_t radius) {
    for (int64_t listener : listeners) {
        bool any = false;
        for (int64_t tower : towers) {
            if (std::abs(listener - tower) <= radius) {
                any = true;
                break;
            }
        }
        if (!any) {
            return false;
        }
    }
    return true;
}

/**
 * Independent oracle: binary search on the range itself. "Everyone is covered with range R" is false for
 * small R and true for large R, so find the smallest integer R for which it is true. (Integer positions
 * only; the towers must not be empty unless there are no listeners.)
 */
static int64_t minimumRangeBySearchOnAnswer(const std::vector<int64_t>& listeners,
                                            const std::vector<int64_t>& towers) {
    if (listeners.empty()) {
        return 0;
    }
    int64_t maxPosition = std::numeric_limits<int64_t>::min();
    int64_t minPosition = std::numeric_limits<int64_t>::max();
    for (int64_t v : listeners) {
        maxPosition = std::max(maxPosition, v);
        minPosition = std::min(minPosition, v);
    }
    for (int64_t v : towers) {
        maxPosition = std::max(maxPosition, v);
        minPosition = std::min(minPosition, v);
    }
    int64_t low = 0;
    int64_t high = maxPosition - minPosition;
    while (low < high) {
        int64_t mid = low + (high - low) / 2;
        if (covered(listeners, towers, mid)) {
            high = mid;
        } else {
            low = mid + 1;
        }
    }
    return low;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString for long arrays. */
static std::string fmt(const std::vector<int64_t>& v) {
    std::string s = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            s += ", ";
        }
        s += std::to_string(v[i]);
    }
    return s + "]";
}

/** Java's Double.toString for the plain values used here (1.0, 2.5, ...). */
static std::string javaDouble(double d) {
    std::string s = std::format("{}", d);
    if (s.find_first_of(".en") == std::string::npos) {
        s += ".0";
    }
    return s;
}

/** Java's Arrays.toString for double arrays. */
static std::string fmt(const std::vector<double>& v) {
    std::string s = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            s += ", ";
        }
        s += javaDouble(v[i]);
    }
    return s + "]";
}

int main() {
    int64_t result = minimumRange(std::vector<int64_t>{1, 5, 11, 20}, std::vector<int64_t>{4, 8, 15});
    check(1, result == 5,
          std::format("prompt example: the listener at 20 is 5 from the tower at 15 | Expected: 5, Got: {}", result));

    const std::vector<std::pair<std::vector<int64_t>, std::vector<int64_t>>> inputs = {
        {{}, {4}},
        {{7}, {7}},
        {{7}, {3, 100}},
        {{0, 1000}, {500}},
        {{10}, {4, 12}},
        {{1, 2, 3}, {2}},
        {{5, 5, 5}, {1, 9}},
        {{0, 10, 20, 30}, {0, 10, 20, 30}},
    };
    const std::vector<int64_t> expecteds = {0, 0, 4, 500, 2, 1, 4, 0};
    int testNumber = 1;
    for (size_t i = 0; i < inputs.size(); i++) {
        testNumber++;
        int64_t r = minimumRange(inputs[i].first, inputs[i].second);
        check(testNumber, r == expecteds[i],
              std::format("listeners={}, towers={} | Expected: {}, Got: {}", fmt(inputs[i].first),
                          fmt(inputs[i].second), expecteds[i], r));
    }

    testNumber++;
    const std::vector<double> floatListeners = {2.5};
    const std::vector<double> floatTowers = {1, 4};
    double floatResult = minimumRange(floatListeners, floatTowers);
    check(testNumber, floatResult == 1.5,
          std::format("listeners={}, towers={} (floating-point positions) | Expected: 1.5, Got: {}",
                      fmt(floatListeners), fmt(floatTowers), javaDouble(floatResult)));

    testNumber++;
    bool threw;
    try {
        minimumRange(std::vector<int64_t>{1, 2}, std::vector<int64_t>{});
        threw = false;
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(testNumber, threw, "listeners but no towers throws IllegalArgumentException");

    testNumber++;
    const std::vector<int64_t> listeners = {11, 1, 20, 5};
    const std::vector<int64_t> towers = {15, 4, 8};
    minimumRange(listeners, towers);
    check(testNumber, listeners == std::vector<int64_t>{11, 1, 20, 5} && towers == std::vector<int64_t>{15, 4, 8},
          "the input arrays are not reordered");

    testNumber++;
    JavaRandom rng(127);
    int bad = 0;
    for (int round = 0; round < 1000; round++) {
        std::vector<int64_t> ls(static_cast<size_t>(rng.nextInt(13)));
        for (size_t i = 0; i < ls.size(); i++) {
            ls[i] = rng.nextInt(1001);
        }
        std::vector<int64_t> ts(static_cast<size_t>(1 + rng.nextInt(6)));
        for (size_t i = 0; i < ts.size(); i++) {
            ts[i] = rng.nextInt(1001);
        }
        int64_t brute = 0;
        for (int64_t l : ls) {
            int64_t nearest = std::numeric_limits<int64_t>::max();
            for (int64_t t : ts) {
                nearest = std::min(nearest, std::abs(l - t));
            }
            brute = std::max(brute, nearest);
        }
        int64_t r = minimumRange(ls, ts);
        if (r != brute || r != minimumRangeBySearchOnAnswer(ls, ts)) {
            bad++;
        }
    }
    check(testNumber, bad == 0,
          std::format("1000 seeded random layouts match both the brute-force nearest tower and a "
                      "binary search on the range | Bad: {}", bad));

    testNumber++;
    std::vector<int64_t> bigListeners(100'000);
    for (size_t i = 0; i < bigListeners.size(); i++) {
        bigListeners[i] = rng.nextInt(1'000'000'001);
    }
    std::vector<int64_t> bigTowers(50'000);
    for (size_t i = 0; i < bigTowers.size(); i++) {
        bigTowers[i] = rng.nextInt(1'000'000'001);
    }
    int64_t bigResult = minimumRange(bigListeners, bigTowers);
    // Every listener must be covered by the returned range, and some listener must need exactly it.
    std::vector<int64_t> sortedTowers = bigTowers;
    std::sort(sortedTowers.begin(), sortedTowers.end());
    int64_t maxDistance = 0;
    int needingExactly = 0;
    std::vector<int64_t> distances(bigListeners.size());
    for (size_t i = 0; i < bigListeners.size(); i++) {
        size_t at = bisectLeft(sortedTowers, bigListeners[i]);
        int64_t below = std::abs(bigListeners[i] - sortedTowers[at == 0 ? 0 : at - 1]);
        int64_t above = std::abs(bigListeners[i] - sortedTowers[std::min(sortedTowers.size() - 1, at)]);
        distances[i] = std::min(below, above);
        maxDistance = std::max(maxDistance, distances[i]);
    }
    for (int64_t d : distances) {
        if (d == bigResult) {
            needingExactly++;
        }
    }
    check(testNumber, bigResult == maxDistance && needingExactly >= 1,
          std::format("100000 listeners and 50000 towers (range {})", bigResult));

    return failures > 0 ? 1 : 0;
}
