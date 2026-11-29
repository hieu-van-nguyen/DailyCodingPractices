/*
 * This problem was asked by MongoDB.
 *
 * Given a list of elements, find the majority element, which appears more
 * than half the time (> floor(len(lst) / 2.0)).
 *
 * You can assume that such element exists.
 *
 * For example, given [1, 2, 1, 1, 3, 4, 0], return 1.
 *
 * Erratum: the prompt's own example has no majority element under its own
 * definition -- 1 appears 3 times in 7 elements, and 3 is not > floor(7 /
 * 2) = 3. It is the most frequent element (a plurality), which is why the
 * expected answer is 1. Two functions are provided: `most_frequent`
 * reproduces the prompt's example (and equals the majority element
 * whenever one exists), and `majority_element` is the O(1)-space
 * Boyer-Moore solution for inputs that really do have a majority.
 * (In this C++ port the two functions are mostFrequent and majorityElement;
 * where the Java original returns null they return std::nullopt.)
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <type_traits>
#include <unordered_map>
#include <vector>

/**
 * The element with the highest count. When a true majority exists this is that element; on the prompt's
 * example (no strict majority) it still returns the intended answer, 1. Ties go to the element that appears
 * first in the list. Returns std::nullopt for an empty list.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(k), where k is the number of distinct elements
 */
template <typename T>
static std::optional<T> mostFrequent(const std::vector<T>& lst) {
    if (lst.empty()) {
        return std::nullopt;
    }
    std::unordered_map<T, int32_t> counts;
    int32_t top = 0;
    for (const T& item : lst) {
        top = std::max(top, ++counts[item]);
    }
    for (const T& item : lst) {
        if (counts.at(item) == top) {
            return item;
        }
    }
    return std::nullopt;  // unreachable: some element always has the top count
}

/**
 * Boyer-Moore voting. Keep a candidate and a counter: a matching element increments the counter, a different
 * one decrements it, and when the counter hits zero the next element becomes the candidate. Every decrement
 * cancels one occurrence of the candidate against one occurrence of something else; since a strict majority
 * outnumbers all other elements combined, it is the one left standing.
 *
 * <p>Only valid when a strict majority really exists, as the prompt promises; no verification pass is made,
 * so on input without one the result is just whatever candidate survives. (That is exactly why it cannot be
 * used on the prompt's example -- see the erratum above.) Returns std::nullopt for an empty list.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1)
 */
template <typename T>
static std::optional<T> majorityElement(const std::vector<T>& lst) {
    std::optional<T> candidate;
    int32_t count = 0;
    for (const T& item : lst) {
        if (count == 0) {
            candidate = item;
        }
        count += (candidate.has_value() && item == *candidate) ? 1 : -1;
    }
    return candidate;
}

// --- Test Suite ---

// Formats like Java's List.toString: [1, 2, 3].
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

// Formats an optional like a Java reference: the value, or null.
template <typename T>
static std::string fmt(const std::optional<T>& value) {
    return value.has_value() ? std::format("{}", *value) : std::string("null");
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

template <typename T>
static void checkMajority(int number, const std::vector<T>& lst, const std::type_identity_t<T>& expected) {
    const std::vector<T> snapshot = lst;
    const std::optional<T> boyerMoore = majorityElement(lst);
    const std::optional<T> frequent = mostFrequent(lst);
    const bool ok = boyerMoore == expected && frequent == expected && lst == snapshot;
    check(number, ok,
          "lst=" + fmt(lst) + " | Expected: " + fmt(std::optional<T>(expected)) + ", Boyer-Moore: " + fmt(boyerMoore)
              + ", mostFrequent: " + fmt(frequent));
}

int main() {
    using Ints = std::vector<int32_t>;
    using Strings = std::vector<std::string>;

    const Ints promptExample = {1, 2, 1, 1, 3, 4, 0};
    const std::optional<int32_t> result = mostFrequent(promptExample);
    check(1, result == 1, "mostFrequent on the prompt's example | Expected: 1, Got: " + fmt(result));

    // Inputs that genuinely have a strict majority: both functions must agree.
    int testNumber = 1;
    checkMajority(++testNumber, Ints{5}, 5);
    checkMajority(++testNumber, Ints{2, 2}, 2);
    checkMajority(++testNumber, Ints{3, 3, 4}, 3);
    checkMajority(++testNumber, Ints{4, 3, 3}, 3);                          // majority at the end
    checkMajority(++testNumber, Ints{1, 2, 2, 1, 1}, 1);                    // candidate flips before settling
    checkMajority(++testNumber, Strings{"a", "b", "a", "c", "a"}, "a");     // non-numeric elements
    checkMajority(++testNumber, Ints{7, 7, 7, 7}, 7);
    checkMajority(++testNumber, Ints{1, 2, 3, 3, 3, 3, 2, 1, 3}, 3);
    checkMajority(++testNumber, Ints{0, 0, 1, 1, 0}, 0);                    // zero as the majority

    testNumber++;
    check(testNumber, !mostFrequent(Ints{}).has_value(), "mostFrequent on an empty list | Expected: null");

    return failures > 0 ? 1 : 0;
}
