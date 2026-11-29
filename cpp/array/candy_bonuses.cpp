/*
 * This problem was asked by Atlassian.
 *
 * MegaCorp wants to give bonuses to its employees based on how many lines of
 * codes they have written. They would like to give the smallest positive
 * amount to each worker consistent with the constraint that if a developer
 * has written more lines of code than their neighbor, they should receive
 * more money.
 *
 * Given an array representing a line of seats of employees at MegaCorp,
 * determine how much each one should get paid.
 *
 * For example, given [10, 40, 200, 1000, 60, 30], you should return
 * [1, 2, 3, 4, 2, 1].
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/**
 * Returns the smallest positive pay for each worker such that anyone who wrote more lines than a neighbour
 * is paid more than that neighbour.
 *
 * <p>Two sweeps, one for each neighbour. Start everyone at 1 (the smallest positive amount). Left to
 * right: whoever wrote more than the person on their left gets one more than that person. Right to left:
 * whoever wrote more than the person on their right must also get more than that person, so take the
 * larger of the current amount and one more than the right neighbour's. Each sweep only raises amounts,
 * and only when a constraint demands it, so the result is the pointwise minimum satisfying everything.
 * Equal neighbours impose no constraint.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(n)
 */
std::vector<int32_t> bonuses(const std::vector<int32_t>& linesOfCode) {
    const size_t n = linesOfCode.size();
    std::vector<int32_t> pay(n, 1);
    for (size_t i = 1; i < n; i++) {
        if (linesOfCode[i] > linesOfCode[i - 1]) {
            pay[i] = pay[i - 1] + 1;
        }
    }
    for (size_t i = n; i-- > 1;) {
        if (linesOfCode[i - 1] > linesOfCode[i]) {
            pay[i - 1] = std::max(pay[i - 1], pay[i] + 1);
        }
    }
    return pay;
}

/**
 * Independent oracle: start at 1 and keep fixing violated neighbour constraints until none remain.
 */
std::vector<int32_t> bonusesByRelaxation(const std::vector<int32_t>& linesOfCode) {
    const size_t n = linesOfCode.size();
    std::vector<int32_t> pay(n, 1);
    bool changed = true;
    while (changed) {
        changed = false;
        for (size_t i = 0; i < n; i++) {
            // neighbours i - 1 and i + 1 (size_t wrap-around makes i - 1 huge when i == 0, so it is skipped)
            for (const size_t j : {i - 1, i + 1}) {
                if (j < n && linesOfCode[i] > linesOfCode[j] && pay[i] <= pay[j]) {
                    pay[i] = pay[j] + 1;
                    changed = true;
                }
            }
        }
    }
    return pay;
}

// --- Test Suite ---

// Deterministic generator (splitmix64) standing in for java.util.Random; the numeric stream differs from Java.
class Random {
public:
    explicit Random(uint64_t seed) : state_(seed) {}

    uint64_t next64() {
        state_ += 0x9E3779B97F4A7C15ULL;
        uint64_t z = state_;
        z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ULL;
        z = (z ^ (z >> 27)) * 0x94D049BB133111EBULL;
        return z ^ (z >> 31);
    }

    // Uniform in [0, bound) by rejection sampling.
    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        const auto b = static_cast<uint64_t>(bound);
        const uint64_t limit = (UINT64_MAX / b) * b;
        uint64_t r = next64();
        while (r >= limit) {
            r = next64();
        }
        return static_cast<int32_t>(r % b);
    }

    // Uniform in [0, 1).
    double nextDouble() {
        return static_cast<double>(next64() >> 11) * 0x1.0p-53;
    }

private:
    uint64_t state_;
};

// Formats a vector like Java's List.toString / Arrays.toString: [1, 2, 3].
template <typename T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
    }
    out += "]";
    return out;
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    using Ints = std::vector<int32_t>;
    const std::vector<std::pair<Ints, Ints>> testCases{
        {{10, 40, 200, 1000, 60, 30}, {1, 2, 3, 4, 2, 1}},
        {{}, {}},
        {{5}, {1}},
        {{1, 2, 3, 4}, {1, 2, 3, 4}},
        {{4, 3, 2, 1}, {4, 3, 2, 1}},
        {{5, 5, 5}, {1, 1, 1}},                 // equal neighbours: no constraint
        {{1, 3, 2, 2, 1}, {1, 2, 1, 2, 1}},
        {{1, 2, 2}, {1, 2, 1}},
        {{3, 1, 2, 1, 3}, {2, 1, 2, 1, 2}},
        {{1, 3, 4, 5, 2}, {1, 2, 3, 4, 1}},
    };

    int testNumber = 0;
    for (const auto& testCase : testCases) {
        testNumber++;
        const Ints result = bonuses(testCase.first);
        check(testNumber, result == testCase.second, "lines=" + fmt(testCase.first)
              + " | Expected: " + fmt(testCase.second) + ", Got: " + fmt(result));
    }

    testNumber++;
    Random rng(93);
    int bad = 0;
    std::string firstBad;
    for (int round = 0; round < 500; round++) {
        Ints lines(static_cast<size_t>(rng.nextInt(13)));
        for (size_t i = 0; i < lines.size(); i++) {
            lines[i] = rng.nextInt(7);
        }
        const Ints result = bonuses(lines);
        bool valid = true;
        for (const int32_t p : result) {
            if (p < 1) {
                valid = false;
            }
        }
        for (size_t i = 0; i + 1 < lines.size(); i++) {
            if (lines[i] > lines[i + 1]) {
                valid = valid && result[i] > result[i + 1];
            } else if (lines[i] < lines[i + 1]) {
                valid = valid && result[i] < result[i + 1];
            }
        }
        if (result != bonusesByRelaxation(lines) || !valid) {
            if (bad == 0) {
                firstBad = fmt(lines);
            }
            bad++;
        }
    }
    check(testNumber, bad == 0,
          "500 seeded random lines: every constraint holds and the amounts equal the relaxation oracle's minimum | Bad: "
          + (bad == 0 ? std::string("[]") : firstBad));

    return failures > 0 ? 1 : 0;
}
