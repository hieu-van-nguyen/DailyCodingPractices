/*
 * This problem was asked by Flipkart.
 *
 * Starting from 0 on a number line, you would like to make a series of jumps that lead to the integer N.
 *
 * On the ith jump, you may move exactly i places to the left or right.
 *
 * Find a path with the fewest number of jumps required to get from 0 to N.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

/**
 * Returns the signed jumps, e.g. [+1, +2, -3, +4] (jump i has size i and a direction), of a shortest path
 * from 0 to n.
 * 1. Reaching the distance |n| in k jumps, all to the right, covers 1 + 2 + ... + k = k(k+1)/2. Flipping
 *    the direction of jump j changes the total by 2j, so with k jumps the reachable totals are exactly the
 *    values k(k+1)/2 - 2 * (a subset sum of 1..k), which means: at least |n|, and with the same parity as |n|.
 * 2. So take the smallest k with k(k+1)/2 >= |n| and (k(k+1)/2 - |n|) even. This needs at most two more
 *    jumps than the first k that reaches |n|, and no smaller k can work (fewer jumps cannot reach |n| at all,
 *    and a k with the wrong parity cannot hit it exactly).
 * 3. The excess d = (k(k+1)/2 - |n|) / 2 must be formed as a subset of 1..k to flip: go from k down, taking
 *    j whenever j <= what is still needed. For consecutive integers this greedy always lands exactly on d
 *    (every value from 0 to the full sum is a subset sum).
 *
 * A negative n is the mirror image (all directions reversed); n = 0 needs no jumps. INT64_MIN is
 * rejected with std::invalid_argument (its absolute value does not fit in an int64_t; the Python
 * "n must be an integer" type check has no C++ counterpart). The returned path has about sqrt(2|n|)
 * entries, so |n| must be small enough for that vector to fit in memory.
 *
 * Time Complexity: O(sqrt(|n|))
 * Space Complexity: O(sqrt(|n|)) for the path
 */
static std::vector<int64_t> minJumpPath(int64_t n) {
    if (n == std::numeric_limits<int64_t>::min()) {
        throw std::invalid_argument("n must be an integer with a representable absolute value");
    }
    const int64_t target = n < 0 ? -n : n;
    int64_t k = 0;
    int64_t total = 0;
    while (total < target || (total - target) % 2 != 0) {
        k++;
        total += k;
    }
    int64_t flip = (total - target) / 2;
    std::vector<int64_t> jumps(static_cast<std::size_t>(k));   // jumps[i] is jump number i + 1
    for (int64_t size = k; size >= 1; size--) {
        if (size <= flip) {
            flip -= size;
            jumps[static_cast<std::size_t>(size - 1)] = -size;
        } else {
            jumps[static_cast<std::size_t>(size - 1)] = size;
        }
    }
    if (n < 0) {
        for (int64_t& jump : jumps) {
            jump = -jump;
        }
    }
    return jumps;
}

/** Independent oracle: breadth-first over the set of reachable positions after 1, 2, 3, ... jumps. */
static int32_t minJumpCountByBfs(int64_t n) {
    std::unordered_set<int64_t> positions;
    positions.insert(0);
    int32_t jumps = 0;
    while (!positions.contains(n)) {
        jumps++;
        std::unordered_set<int64_t> next;
        for (const int64_t p : positions) {
            next.insert(p + jumps);
            next.insert(p - jumps);
        }
        positions = std::move(next);
    }
    return jumps;
}

static bool isValidPath(const std::vector<int64_t>& path, int64_t n) {
    int64_t sum = 0;
    for (std::size_t i = 0; i < path.size(); i++) {
        const int64_t magnitude = path[i] < 0 ? -path[i] : path[i];
        if (magnitude != static_cast<int64_t>(i) + 1) {
            return false;
        }
        sum += path[i];
    }
    return sum == n;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java-style list text: [1, 2, 3]. */
static std::string fmt(const std::vector<int64_t>& list) {
    std::string out = "[";
    for (std::size_t i = 0; i < list.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(list[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<int64_t>> testCases = {{0, 0}, {1, 1}, {2, 3}, {3, 2}, {4, 3}, {5, 5}, {6, 3},
                                                         {7, 5}, {8, 4}, {9, 5}, {10, 4}, {-3, 2}, {-7, 5}};
    int number = 0;
    for (const auto& testCase : testCases) {
        number++;
        const int64_t n = testCase[0];
        const std::vector<int64_t> path = minJumpPath(n);
        const bool valid = isValidPath(path, n);
        const int64_t pathLength = static_cast<int64_t>(path.size());
        check(number, pathLength == testCase[1] && pathLength == minJumpCountByBfs(n < 0 ? -n : n) && valid,
              "N=" + std::to_string(n) + " | Expected " + std::to_string(testCase[1]) + " jumps, Got: " + fmt(path));
    }

    number++;
    std::vector<int64_t> bad;
    for (int64_t n = -120; n <= 120; n++) {
        const std::vector<int64_t> path = minJumpPath(n);
        if (!isValidPath(path, n) || static_cast<int64_t>(path.size()) != minJumpCountByBfs(n < 0 ? -n : n)) {
            bad.push_back(n);
        }
    }
    check(number, bad.empty(),
          "every N from -120 to 120: a valid path (jump i has size i, total is N) with the "
          "fewest jumps found by breadth-first search | Bad: " +
              fmt(std::vector<int64_t>(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(5, bad.size())))));

    number++;
    const int64_t big = 1'000'000'000'000LL + 7;
    const std::vector<int64_t> bigPath = minJumpPath(big);
    check(number, isValidPath(bigPath, big) && bigPath.size() < 1'500'000,
          "N = 10^12 + 7 in O(sqrt N) steps: " + std::to_string(bigPath.size()) + " jumps, valid");

    // Python checks that non-integers (2.5, "3", None, True) raise ValueError; the C++ type system rules those
    // out, so the nearest meaningful check is the one unrepresentable int64_t value.
    number++;
    bool raised = false;
    try {
        minJumpPath(std::numeric_limits<int64_t>::min());
    } catch (const std::invalid_argument&) {
        raised = true;
    }
    check(number, raised, "Long.MIN_VALUE (absolute value not representable) raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
