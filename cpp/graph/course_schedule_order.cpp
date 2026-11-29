/*
 * This problem was asked by Airbnb.
 *
 * We're given a hashmap associating each courseId key with a list of
 * courseIds values, which represents that the prerequisites of courseId
 * are courseIds. Return a sorted ordering of courses such that we can
 * finish all courses.
 *
 * Return null if there is no such ordering.
 *
 * For example, given {'CSC300': ['CSC100', 'CSC200'], 'CSC200': ['CSC100'],
 * 'CSC100': []}, should return ['CSC100', 'CSC200', 'CSC300'].
 *
 * (The prompt's own expected output has a typo -- 'CSCS300' -- corrected
 * to 'CSC300' here to match the actual course id used in the input.)
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <optional>
#include <sstream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/** Ordered map {course: prerequisites} (a LinkedHashMap in Java), kept as insertion-ordered pairs. */
template <typename C>
using Prerequisites = std::vector<std::pair<C, std::vector<C>>>;

template <typename C>
static std::string describe(const C& value) {
    std::ostringstream out;
    out << value;
    return out.str();
}

/**
 * Kahn's algorithm: in-degree here means "number of prerequisites not yet scheduled." Courses with no
 * remaining prerequisites can be taken first; taking a course lets every course that depended on it move
 * one step closer to having zero remaining prerequisites. Repeatedly peel off zero-in-degree courses until
 * none remain. If every course gets scheduled, that order is valid; if some are left over, a cycle exists
 * and no valid order is possible (std::nullopt is returned).
 *
 * <p>A prerequisite that is not itself a key of the map throws NoSuchElementException (the Python
 * version raises KeyError). Courses are processed in the map's iteration order (here the order of the
 * pairs), so the result is deterministic.
 *
 * <p>Time Complexity: O(V + E)
 * <p>Space Complexity: O(V + E)
 */
template <typename C>
std::optional<std::vector<C>> findOrder(const Prerequisites<C>& prerequisites) {
    std::unordered_map<C, size_t> id;
    std::vector<int32_t> inDegree;
    std::vector<std::vector<size_t>> dependents;
    for (const auto& entry : prerequisites) {
        id[entry.first] = inDegree.size();
        inDegree.push_back(static_cast<int32_t>(entry.second.size()));
        dependents.emplace_back();
    }
    for (size_t course = 0; course < prerequisites.size(); course++) {
        for (const C& prereq : prerequisites[course].second) {
            const auto it = id.find(prereq);
            if (it == id.end()) {
                throw NoSuchElementException("unknown prerequisite: " + describe(prereq));
            }
            dependents[it->second].push_back(course);
        }
    }

    std::deque<size_t> queue;
    for (size_t course = 0; course < inDegree.size(); course++) {
        if (inDegree[course] == 0) {
            queue.push_back(course);
        }
    }
    std::vector<C> order;

    while (!queue.empty()) {
        const size_t course = queue.front();
        queue.pop_front();
        order.push_back(prerequisites[course].first);
        for (size_t dependent : dependents[course]) {
            inDegree[dependent]--;
            if (inDegree[dependent] == 0) {
                queue.push_back(dependent);
            }
        }
    }

    if (order.size() != prerequisites.size()) {
        return std::nullopt;
    }
    return order;
}

/** A valid order just needs every prerequisite to appear before its course. */
template <typename C>
bool isValidOrder(const std::optional<std::vector<C>>& order, const Prerequisites<C>& prerequisites) {
    if (!order) {
        return false;
    }
    std::unordered_map<C, size_t> position;
    for (size_t i = 0; i < order->size(); i++) {
        position[(*order)[i]] = i;
    }
    for (const auto& entry : prerequisites) {
        for (const C& prereq : entry.second) {
            const auto prereqPosition = position.find(prereq);
            const auto coursePosition = position.find(entry.first);
            if (prereqPosition == position.end() || coursePosition == position.end()) {
                throw std::runtime_error("NullPointerException: course missing from the order");
            }
            if (prereqPosition->second >= coursePosition->second) {
                return false;
            }
        }
    }
    return true;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java-style list text: [a, b, c], or "null" for an absent result. */
static std::string fmt(const std::optional<std::vector<std::string>>& values) {
    if (!values) {
        return "null";
    }
    std::string out = "[";
    for (size_t i = 0; i < values->size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += (*values)[i];
    }
    return out + "]";
}

int main() {
    using Courses = Prerequisites<std::string>;
    using Names = std::vector<std::string>;

    const Courses prereqs1 = {{"CSC300", {"CSC100", "CSC200"}}, {"CSC200", {"CSC100"}}, {"CSC100", {}}};
    const std::optional<Names> result1 = findOrder(prereqs1);
    check(1, isValidOrder(result1, prereqs1) && result1->size() == 3, "Prompt example | Got: " + fmt(result1));

    const Courses prereqs2 = {{"A", {"B"}}, {"B", {"C"}}, {"C", {"A"}}};
    const std::optional<Names> result2 = findOrder(prereqs2);
    check(2, !result2.has_value(), "Cycle detected | Expected: None, Got: " + fmt(result2));

    const Courses prereqs3 = {{"X", {}}, {"Y", {}}, {"Z", {}}};
    const std::optional<Names> result3 = findOrder(prereqs3);
    std::optional<Names> sorted3 = result3;
    if (sorted3) {
        std::stable_sort(sorted3->begin(), sorted3->end());
    }
    check(3, isValidOrder(result3, prereqs3) && sorted3 == std::optional<Names>(Names{"X", "Y", "Z"}),
          "No prerequisites | Got: " + fmt(result3));

    const Courses prereqs4 = {{"A", {}}};
    const std::optional<Names> result4 = findOrder(prereqs4);
    check(4, result4 == std::optional<Names>(Names{"A"}), "Single course | Expected: [A], Got: " + fmt(result4));

    const std::optional<Names> result5 = findOrder(Courses{});
    check(5, result5.has_value() && result5->empty(), "No courses | Expected: [], Got: " + fmt(result5));

    // Extra Java-side checks.
    check(6, result1 == std::optional<Names>(Names{"CSC100", "CSC200", "CSC300"}),
          "Prompt example gives exactly ['CSC100', 'CSC200', 'CSC300'] | Got: " + fmt(result1));

    bool threw = false;
    try {
        const Courses unknown = {{"A", {"B"}}};
        findOrder(unknown);
    } catch (const NoSuchElementException&) {
        threw = true;
    }
    check(7, threw, "a prerequisite that is not a key of the map throws NoSuchElementException");

    Prerequisites<int32_t> chain;
    chain.reserve(100000);
    for (int32_t i = 0; i < 100000; i++) {
        chain.emplace_back(i, i == 0 ? std::vector<int32_t>{} : std::vector<int32_t>{i - 1});
    }
    const std::optional<std::vector<int32_t>> chainOrder = findOrder(chain);
    check(8, chainOrder.has_value() && isValidOrder(chainOrder, chain) && chainOrder->size() == 100000,
          "a 100000-course prerequisite chain is ordered without recursion");

    return failures > 0 ? 1 : 0;
}
