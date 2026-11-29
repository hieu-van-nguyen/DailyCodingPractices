/*
 * This problem was asked by Google.
 *
 * The power set of a set is the set of all its subsets. Write a function
 * that, given a set, generates its power set.
 *
 * For example, given the set {1, 2, 3}, it should return
 * {{}, {1}, {2}, {3}, {1, 2}, {1, 3}, {2, 3}, {1, 2, 3}}.
 *
 * You may also use a list or array to represent a set.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <iterator>
#include <ranges>
#include <set>
#include <string>
#include <utility>
#include <vector>

/**
 * Iterative doubling: starting from just the empty subset, each new element doubles the collection of
 * subsets built so far by adding a copy of every existing subset with that element appended. The input
 * is read in iteration order and is not modified; each subset keeps that order.
 *
 * Time Complexity: O(n * 2^n) (2^n subsets, each up to size n)
 * Space Complexity: O(n * 2^n) for the output
 */
template <std::ranges::input_range R>
static auto powerSet(const R& elements) {
    using T = std::ranges::range_value_t<R>;
    std::vector<std::vector<T>> subsets;
    subsets.emplace_back();
    for (const T& elem : elements) {
        const std::size_t size = subsets.size();
        for (std::size_t i = 0; i < size; i++) {
            std::vector<T> extended = subsets[i];
            extended.push_back(elem);
            subsets.push_back(std::move(extended));
        }
    }
    return subsets;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {{1, 2, 3}, {}, {1}};
    const std::vector<std::set<std::set<int32_t>>> expected = {
        {{}, {1}, {2}, {3}, {1, 2}, {1, 3}, {2, 3}, {1, 2, 3}},
        {{}},
        {{}, {1}},
    };
    for (std::size_t i = 0; i < inputs.size(); i++) {
        const std::vector<int32_t>& elements = inputs[i];
        const std::vector<std::vector<int32_t>> result = powerSet(elements);
        std::set<std::set<int32_t>> got;
        for (const std::vector<int32_t>& subset : result) {
            got.insert(std::set<int32_t>(subset.begin(), subset.end()));
        }
        const std::size_t expectedCount = static_cast<std::size_t>(1) << elements.size();
        const bool countOk = result.size() == expectedCount;
        check(static_cast<int>(i) + 1, got == expected[i] && countOk,
              std::format("Input: {} | Expected {} subsets, Got {}", fmt(elements), expectedCount, result.size()));
    }

    return failures > 0 ? 1 : 0;
}
