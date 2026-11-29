/*
 * This problem was asked by Twitter.
 *
 * A classroom consists of N students, whose friendships can be represented in
 * an adjacency list. For example, the following descibes a situation where 0
 * is friends with 1 and 2, 3 is friends with 6, and so on.
 *
 * {0: [1, 2],
 *  1: [0, 5],
 *  2: [0],
 *  3: [6],
 *  4: [],
 *  5: [1],
 *  6: [3]}
 *
 * Each student can be placed in a friend group, which can be defined as the
 * transitive closure of that student's friendship relations. In other words,
 * this is the smallest set such that no student in the group has any friends
 * outside this group. For the example above, the friend groups would be {0,
 * 1, 2, 5}, {3, 6}, {4}.
 *
 * Given a friendship list such as the one above, determine the number of
 * friend groups in the class.
 *
 * (In C++ the adjacency list is a std::map from student to a collection of friends.)
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <vector>

// Formats values the way Java's toString does: [1, 2, 3] for lists and sets, {k=v} for maps, null for nullopt.
template <typename T>
struct IsOptional : std::false_type {};
template <typename T>
struct IsOptional<std::optional<T>> : std::true_type {};

template <typename T>
static std::string fmt(const T& value) {
    if constexpr (std::is_same_v<T, std::string>) {
        return value;
    } else if constexpr (std::is_arithmetic_v<T>) {
        return std::to_string(value);
    } else if constexpr (IsOptional<T>::value) {
        return value ? fmt(*value) : std::string("null");
    } else if constexpr (requires { typename T::mapped_type; }) {
        std::string out = "{";
        bool first = true;
        for (const auto& entry : value) {
            out += (first ? "" : ", ") + fmt(entry.first) + "=" + fmt(entry.second);
            first = false;
        }
        return out + "}";
    } else {
        std::string out = "[";
        bool first = true;
        for (const auto& element : value) {
            out += (first ? "" : ", ") + fmt(element);
            first = false;
        }
        return out + "]";
    }
}

/**
 * The groups are the connected components of the friendship graph, found with an iterative depth-first search
 * from each student not yet placed. Friendship is treated as mutual even if only one side lists it (a student who
 * appears only inside someone else's list is still a student and is included).
 *
 * Returns a list of sets, ordered by their smallest member.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
template <typename T, typename Friends>
std::vector<std::set<T>> friendGroups(const std::map<T, Friends>& friendships) {
    std::map<T, std::set<T>> neighbours;
    for (const auto& entry : friendships) {
        const T& student = entry.first;
        neighbours[student];
        for (const T& friendOfStudent : entry.second) {
            neighbours[friendOfStudent];
            neighbours[student].insert(friendOfStudent);
            neighbours[friendOfStudent].insert(student);
        }
    }

    std::vector<std::set<T>> groups;
    std::set<T> placed;
    for (const auto& entry : neighbours) {  // std::map: sorted order
        const T& start = entry.first;
        if (placed.contains(start)) {
            continue;
        }
        std::set<T> group;
        group.insert(start);
        std::vector<T> stack;
        stack.push_back(start);
        placed.insert(start);
        while (!stack.empty()) {
            const T current = stack.back();
            stack.pop_back();
            for (const T& friendOfCurrent : neighbours.at(current)) {
                if (placed.insert(friendOfCurrent).second) {
                    group.insert(friendOfCurrent);
                    stack.push_back(friendOfCurrent);
                }
            }
        }
        groups.push_back(group);
    }
    return groups;
}

/** The number the prompt asks for. */
template <typename T, typename Friends>
int32_t countFriendGroups(const std::map<T, Friends>& friendships) {
    return static_cast<int32_t>(friendGroups(friendships).size());
}

/** Independent oracle: Warshall's transitive closure on a boolean matrix; a group is a set of mutually reachable students. */
template <typename T, typename Friends>
std::vector<std::set<T>> friendGroupsByClosure(const std::map<T, Friends>& friendships) {
    std::set<T> studentSet;
    for (const auto& entry : friendships) {
        studentSet.insert(entry.first);
        studentSet.insert(entry.second.begin(), entry.second.end());
    }
    const std::vector<T> students(studentSet.begin(), studentSet.end());
    std::map<T, size_t> index;
    for (size_t i = 0; i < students.size(); i++) {
        index[students[i]] = i;
    }
    const size_t n = students.size();
    std::vector<std::vector<bool>> reach(n, std::vector<bool>(n, false));
    for (size_t i = 0; i < n; i++) {
        reach[i][i] = true;
    }
    for (const auto& entry : friendships) {
        for (const T& f : entry.second) {
            const size_t s = index.at(entry.first);
            const size_t t = index.at(f);
            reach[s][t] = true;
            reach[t][s] = true;
        }
    }
    for (size_t k = 0; k < n; k++) {
        for (size_t i = 0; i < n; i++) {
            if (reach[i][k]) {
                for (size_t j = 0; j < n; j++) {
                    if (reach[k][j]) {
                        reach[i][j] = true;
                    }
                }
            }
        }
    }
    std::set<std::set<T>> distinct;
    for (size_t i = 0; i < n; i++) {
        std::set<T> group;
        for (size_t j = 0; j < n; j++) {
            if (reach[i][j]) {
                group.insert(students[j]);
            }
        }
        distinct.insert(group);
    }
    std::vector<std::set<T>> groups(distinct.begin(), distinct.end());
    std::stable_sort(groups.begin(), groups.end(),
                     [](const std::set<T>& x, const std::set<T>& y) { return *x.begin() < *y.begin(); });
    return groups;
}

// --- Test Suite ---

// Java's Random: the exact 48-bit LCG, so the seeded streams match the Java original.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        int32_t u = r;
        r = u % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) < 0) {
            u = next(31);
            r = u % bound;
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    using Classroom = std::map<int32_t, std::vector<int32_t>>;
    using Groups = std::vector<std::set<int32_t>>;

    // std::map iterates in key order; the Java LinkedHashMap/HashMap order never influences the result.
    Classroom classroom;
    classroom[0] = {1, 2};
    classroom[1] = {0, 5};
    classroom[2] = {0};
    classroom[3] = {6};
    classroom[4] = {};
    classroom[5] = {1};
    classroom[6] = {3};
    Groups result = friendGroups(classroom);
    check(1, result == Groups{{0, 1, 2, 5}, {3, 6}, {4}},
          std::format("prompt example | Expected: [{{0, 1, 2, 5}}, {{3, 6}}, {{4}}], Got: {}", fmt(result)));
    check(2, countFriendGroups(classroom) == 3, "the prompt example has 3 groups");

    const Classroom empty;
    check(3, friendGroups(empty).empty() && countFriendGroups(empty) == 0, "empty class");

    Classroom alone;
    alone[0] = {};
    alone[1] = {};
    alone[2] = {};
    check(4, countFriendGroups(alone) == 3, "nobody has friends: every student is alone");

    Classroom smallChain;
    smallChain[0] = {1};
    smallChain[1] = {2};
    smallChain[2] = {3};
    smallChain[3] = {4};
    smallChain[4] = {};
    check(5, countFriendGroups(smallChain) == 1, "a chain, each friendship listed one way only");

    Classroom onlyFriend;
    onlyFriend[0] = {9};
    result = friendGroups(onlyFriend);
    check(6, result == Groups{{0, 9}},
          std::format("a student who appears only as someone's friend is included | Got: {}", fmt(result)));

    std::map<std::string, std::vector<std::string>> names;
    names["a"] = {"b"};
    names["b"] = {"a"};
    names["c"] = {"c"};
    const std::vector<std::set<std::string>> named = friendGroups(names);
    std::vector<std::set<std::string>> expectedNamed(2);
    expectedNamed[0] = {"a", "b"};
    expectedNamed[1] = {"c"};
    check(7, named == expectedNamed,
          std::format("string names, and a student listed as their own friend | Got: {}", fmt(named)));

    JavaRandom rng(102);
    std::optional<Classroom> firstBad;
    int32_t bad = 0;
    for (int round = 0; round < 500; round++) {
        const int32_t n = rng.nextInt(10);
        Classroom friendships;
        for (int32_t i = 0; i < n; i++) {
            std::vector<int32_t> friends;
            const int32_t count = rng.nextInt(3);
            for (int32_t k = 0; k < count; k++) {
                friends.push_back(rng.nextInt(n));
            }
            friendships[i] = friends;
        }
        if (friendGroups(friendships) != friendGroupsByClosure(friendships)) {
            bad++;
            if (!firstBad.has_value()) {
                firstBad = friendships;
            }
        }
    }
    check(8, bad == 0, std::format("500 seeded random classes match the transitive-closure oracle | Bad: {}", fmt(firstBad)));

    Classroom chain;
    for (int32_t i = 0; i < 50000; i++) {
        chain[i] = std::vector<int32_t>{i + 1};
    }
    check(9, countFriendGroups(chain) == 1, "a 50000-student chain (no recursion)");

    return failures > 0 ? 1 : 0;
}
