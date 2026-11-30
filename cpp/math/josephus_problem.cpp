/*
 * This problem was asked by Bloomberg.
 *
 * There are N prisoners standing in a circle, waiting to be executed. The
 * executions are carried out starting with the kth person, and removing
 * every successive kth person going clockwise until there is no one left.
 *
 * Given N and k, write an algorithm to determine where a prisoner should
 * stand in order to be the last survivor.
 *
 * For example, if N = 5 and k = 2, the order of executions would be
 * [2, 4, 1, 5, 3], so you should return 3.
 *
 * Bonus: Find an O(log N) solution if k = 2
 */

#include <algorithm>
#include <array>
#include <bit>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

/**
 * The Josephus recurrence. With one prisoner the survivor is position 0 (counting from 0). After the first
 * execution of a circle of m, the count restarts k places further round with m - 1 people, so the survivor
 * of m, in the numbering of the larger circle, is (survivor of m - 1 + k) mod m. Build up from m = 1 to n,
 * then add 1 for the prompt's 1-based positions. (k is reduced mod m first so the sum cannot overflow an int64.)
 *
 * Throws std::invalid_argument if n or k is below 1.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static int64_t lastSurvivor(int64_t n, int64_t k) {
    if (n < 1 || k < 1) {
        throw std::invalid_argument("n and k must be at least 1");
    }

    int64_t survivor = 0;
    for (int64_t people = 2; people <= n; ++people) {
        survivor = (survivor + k % people) % people;
    }
    return survivor + 1;
}

/**
 * Bonus: for k = 2 the answer has a closed form. Write n = 2^m + L with 2^m the highest power of two not
 * above n and 0 <= L < 2^m; the survivor is 2L + 1. Equivalently, rotate the binary digits of n left by one
 * place, moving the leading 1 to the end. (After the first L executions only 2^m people remain, and in such
 * a circle the person who started the counting always survives; that person is at position 2L + 1.)
 *
 * Throws std::invalid_argument if n is below 1.
 *
 * Time Complexity: O(log n)
 * Space Complexity: O(1)
 */
static int64_t lastSurvivorK2(int64_t n) {
    if (n < 1) {
        throw std::invalid_argument("n must be at least 1");
    }
    const int64_t highestPower = static_cast<int64_t>(std::bit_floor(static_cast<uint64_t>(n)));
    return 2 * (n - highestPower) + 1;
}

/** Independent oracle: literally simulate the circle and record who is executed, in order. */
static std::vector<int32_t> executionOrder(int32_t n, int32_t k) {
    std::vector<int32_t> people;
    for (int32_t i = 1; i <= n; ++i) {
        people.push_back(i);
    }
    std::vector<int32_t> order;
    int32_t index = 0;
    while (!people.empty()) {
        index = (index + k - 1) % static_cast<int32_t>(people.size());
        order.push_back(people[static_cast<size_t>(index)]);
        people.erase(people.begin() + index);
    }
    return order;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// List.toString() equivalent: [a, b, c]
template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

template <typename T>
static std::vector<T> firstUpTo(const std::vector<T>& values, size_t limit) {
    return std::vector<T>(values.begin(), values.begin() + static_cast<std::ptrdiff_t>(std::min(limit, values.size())));
}

int main() {
    const std::vector<int32_t> order = executionOrder(5, 2);
    check(1, order == std::vector<int32_t>{2, 4, 1, 5, 3},
          "simulated order for N=5, k=2 matches the prompt | Got: " + fmt(order));

    int64_t result = lastSurvivor(5, 2);
    check(2, result == 3, std::format("prompt example | Expected: 3, Got: {}", result));

    const std::array<std::array<int32_t, 3>, 8> testCases = {{{1, 1, 1}, {1, 7, 1}, {2, 2, 1}, {3, 2, 3}, {7, 3, 4},
                                                              {10, 2, 5}, {41, 3, 31}, {6, 1, 6}}};
    int number = 2;
    for (const auto& testCase : testCases) {
        ++number;
        const int64_t got = lastSurvivor(testCase[0], testCase[1]);
        check(number, got == testCase[2],
              std::format("N={}, k={} | Expected: {}, Got: {}", testCase[0], testCase[1], testCase[2], got));
    }

    ++number;
    std::vector<std::string> bad;
    for (int32_t n = 1; n < 40; ++n) {
        for (int32_t k = 1; k < 12; ++k) {
            const std::vector<int32_t> simulated = executionOrder(n, k);
            if (lastSurvivor(n, k) != simulated.back()) {
                bad.push_back(std::format("({}, {})", n, k));
            }
        }
    }
    check(number, bad.empty(),
          "every N in 1..39, k in 1..11 matches the last name in the simulation | Bad: " + fmt(firstUpTo(bad, 3)));

    ++number;
    std::vector<int32_t> badK2;
    for (int32_t n = 1; n < 2000; ++n) {
        if (lastSurvivorK2(n) != lastSurvivor(n, 2)) {
            badK2.push_back(n);
        }
    }
    check(number, badK2.empty(),
          "O(log N) formula for k=2 equals the linear recurrence for N in 1..1999 | Bad: " + fmt(firstUpTo(badK2, 3)));

    ++number;
    const int64_t big = 1'000'000'000'000'000'000LL;
    const int64_t bigResult = lastSurvivorK2(big);
    const int64_t highest = int64_t{1} << (63 - std::countl_zero(static_cast<uint64_t>(big)));
    check(number, bigResult == 2 * (big - highest) + 1 && 1 <= bigResult && bigResult <= big,
          std::format("N = 10^18 is instant with the closed form | Got: {}", bigResult));

    const std::array<std::array<int64_t, 2>, 2> invalid = {{{0, 2}, {5, 0}}};
    for (const auto& args2 : invalid) {
        ++number;
        bool raised = false;
        try {
            lastSurvivor(args2[0], args2[1]);
        } catch (const std::invalid_argument&) {
            raised = true;
        }
        check(number, raised, std::format("N={}, k={} raises IllegalArgumentException", args2[0], args2[1]));
    }

    return failures > 0 ? 1 : 0;
}
