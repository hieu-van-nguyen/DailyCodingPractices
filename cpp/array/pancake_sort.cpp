/*
 * Good morning! Here's your coding interview problem for today.
 *
 * Given a list, sort it using this method: reverse(lst, i, j), which
 * reverses lst from i to j
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <string>
#include <utility>
#include <vector>

/** The reversal primitive, as a pluggable operation so callers can count or inspect the calls. */
using Reverser = std::function<void(std::vector<int32_t>& lst, int32_t i, int32_t j)>;

/**
 * The one allowed primitive: reverses lst[i..j] (inclusive) in place.
 */
void reverse(std::vector<int32_t>& lst, int32_t i, int32_t j) {
    while (i < j) {
        std::swap(lst[static_cast<size_t>(i)], lst[static_cast<size_t>(j)]);
        i++;
        j--;
    }
}

std::vector<int32_t>& sortWithReverse(std::vector<int32_t>& lst, const Reverser& reverseFn);

/** Sorts using the default reverse primitive; see sortWithReverse(lst, reverseFn). */
std::vector<int32_t>& sortWithReverse(std::vector<int32_t>& lst) {
    return sortWithReverse(lst, reverse);
}

/**
 * Selection sort driven only by reversals (pancake sorting). For each position end from the back of the
 * array down to 1: find the index of the largest element in lst[0..end], reverse lst[0..index] to bring it to the
 * front, then reverse lst[0..end] to drop it into its final place at end. All mutation goes through
 * reverseFn, so a caller can count or inspect the operations. If the maximum is already in place no
 * reversals are made for that position.
 *
 * <p>Mutates lst in place and returns it (a reference to the same vector). Uses at most 2(n - 1) reversals.
 *
 * <p>Time Complexity: O(n^2)
 * <p>Space Complexity: O(1)
 */
std::vector<int32_t>& sortWithReverse(std::vector<int32_t>& lst, const Reverser& reverseFn) {
    for (auto end = static_cast<int32_t>(lst.size()) - 1; end > 0; end--) {
        int32_t maxIndex = 0;
        for (int32_t k = 1; k <= end; k++) {
            if (lst[static_cast<size_t>(k)] > lst[static_cast<size_t>(maxIndex)]) {
                maxIndex = k;
            }
        }
        if (maxIndex == end) {
            continue;
        }
        if (maxIndex != 0) {
            reverseFn(lst, 0, maxIndex);
        }
        reverseFn(lst, 0, end);
    }
    return lst;
}

// --- Test Suite ---

// Java's Arrays.toString: [1, 2, 3]
static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    out += ']';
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
    std::vector<std::vector<int32_t>> testCases = {
        {3, 1, 2},
        {5, 4, 3, 2, 1},
        {1, 2, 3, 4, 5},
        {},
        {7},
        {2, 2, 1, 1},
        {9, -3, 5, 0, -3, 12},
        {4, 3, 5, 1, 2},
    };

    int number = 0;
    for (auto& lst : testCases) {
        number++;
        const std::vector<int32_t> original = lst;
        std::vector<int32_t> sortedCopy = lst;
        std::sort(sortedCopy.begin(), sortedCopy.end());
        const std::vector<int32_t>& result = sortWithReverse(lst);
        const bool ok = &result == &lst && result == sortedCopy;
        check(number, ok, std::format("{} | Expected: {}, Got: {}", fmt(original), fmt(sortedCopy), fmt(result)));
    }

    // Every mutation must route through reverse(): a spy that records the
    // calls and applies them to a shadow array must reproduce the result.
    number++;
    std::vector<std::pair<int32_t, int32_t>> calls;
    const Reverser spy = [&calls](std::vector<int32_t>& lst, int32_t i, int32_t j) {
        calls.emplace_back(i, j);
        reverse(lst, i, j);
    };

    std::vector<int32_t> data = {4, 3, 5, 1, 2};
    sortWithReverse(data, spy);
    std::vector<int32_t> replay = {4, 3, 5, 1, 2};
    for (const auto& call : calls) {
        reverse(replay, call.first, call.second);
    }
    const auto limit = 2 * (static_cast<int32_t>(data.size()) - 1);
    const bool ok = replay == data && data == std::vector<int32_t>{1, 2, 3, 4, 5}
                    && !calls.empty() && static_cast<int32_t>(calls.size()) <= limit;
    check(number, ok, std::format("replaying only the recorded reverse() calls reproduces the sort ({} calls, limit 2(n-1)={})",
                                  calls.size(), limit));

    number++;
    calls.clear();
    std::vector<int32_t> alreadySorted = {1, 2, 3};
    sortWithReverse(alreadySorted, spy);
    check(number, calls.empty(), std::format("already-sorted input makes no reversals | Got: {} calls", calls.size()));

    return failures > 0 ? 1 : 0;
}
