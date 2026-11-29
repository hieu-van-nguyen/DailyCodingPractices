/*
 * This problem was asked by Twitter.
 *
 * A teacher must divide a class of students into two teams to play dodgeball.
 * Unfortunately, not all the kids get along, and several refuse to be put on
 * the same team as that of their enemies.
 *
 * Given an adjacency list of students and their enemies, write an algorithm
 * that finds a satisfactory pair of teams, or returns False if none exists.
 *
 * For example, given the following enemy graph you should return the teams
 * {0, 1, 4, 5} and {2, 3}.
 *
 * students = {
 *     0: [3],
 *     1: [2],
 *     2: [1, 4],
 *     3: [0, 4, 5],
 *     4: [2, 3],
 *     5: [3]
 * }
 *
 * On the other hand, given the input below, you should return False.
 *
 * students = {
 *     0: [3],
 *     1: [2],
 *     2: [1, 3, 4],
 *     3: [0, 2, 4, 5],
 *     4: [2, 3],
 *     5: [3]
 * }
 *
 * (In C++ the students are a std::map from each student to the std::vector of their enemies, and "False" is
 * represented by returning std::nullopt from splitIntoTeams.)
 */

#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <map>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <utility>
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
    } else if constexpr (std::is_same_v<T, bool>) {
        return value ? "true" : "false";
    } else if constexpr (std::is_arithmetic_v<T>) {
        return std::to_string(value);
    } else if constexpr (IsOptional<T>::value) {
        return value ? fmt(*value) : std::string("null");
    } else if constexpr (requires { value.toString(); }) {
        return value.toString();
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

/** The two teams of a valid split (Java record Teams). */
template <typename T>
struct Teams {
    std::set<T> teamA;
    std::set<T> teamB;

    bool operator==(const Teams&) const = default;

    std::string toString() const {
        return "(" + fmt(teamA) + ", " + fmt(teamB) + ")";
    }
};

/**
 * Two teams with no enemies inside a team exist exactly when the enemy graph is bipartite. Colour it with a
 * breadth-first search: put the first student of each connected group on team A, every enemy of a team-A
 * student on team B and vice versa; if some enemy turns out to be on the same team already, there is an odd
 * cycle and no valid split.
 *
 * Enmity is treated as mutual even if only one side lists the other (a student who appears only inside
 * someone's list is included). Groups are started from the smallest student first, and the first student of
 * each group goes to team A, so the result is deterministic; for the prompt's first graph it is
 * ({0, 1, 4, 5}, {2, 3}). A student listed as their own enemy can never satisfy the condition: nullopt. A
 * student with no enemies is placed on team A. An empty class gives two empty teams.
 *
 * Returns the two teams (sorted sets), or std::nullopt when no split exists.
 *
 * Time Complexity: O(V + E)
 * Space Complexity: O(V + E)
 */
template <typename T>
std::optional<Teams<T>> splitIntoTeams(const std::map<T, std::vector<T>>& students) {
    std::map<T, std::set<T>> enemies;
    for (const auto& entry : students) {
        const T& student = entry.first;
        enemies[student];
        for (const T& enemy : entry.second) {
            enemies[enemy];
            enemies[student].insert(enemy);
            enemies[enemy].insert(student);
        }
    }

    std::map<T, int32_t> team;  // Java HashMap; only lookups, so an ordered map is equivalent
    for (const auto& entry : enemies) {
        const T& start = entry.first;
        if (team.contains(start)) {
            continue;
        }
        team[start] = 0;
        std::deque<T> queue;
        queue.push_back(start);
        while (!queue.empty()) {
            T current = queue.front();
            queue.pop_front();
            const int32_t currentSide = team.at(current);
            for (const T& enemy : enemies.at(current)) {
                auto found = team.find(enemy);
                if (found == team.end()) {
                    team[enemy] = 1 - currentSide;
                    queue.push_back(enemy);
                } else if (found->second == currentSide) {
                    return std::nullopt;
                }
            }
        }
    }
    Teams<T> teams;
    for (const auto& entry : team) {
        (entry.second == 0 ? teams.teamA : teams.teamB).insert(entry.first);
    }
    return teams;
}

template <typename T>
static std::set<T> everyone(const std::map<T, std::vector<T>>& students) {
    std::set<T> names;
    for (const auto& entry : students) {
        names.insert(entry.first);
        names.insert(entry.second.begin(), entry.second.end());
    }
    return names;
}

/** Independent oracle: try every assignment of students to two teams. */
template <typename T>
bool teamsExistByBruteForce(const std::map<T, std::vector<T>>& students) {
    std::vector<T> names;
    for (const T& name : everyone(students)) {
        names.push_back(name);
    }
    std::map<T, size_t> index;
    for (size_t i = 0; i < names.size(); i++) {
        index[names[i]] = i;
    }
    std::vector<std::pair<size_t, size_t>> pairs;
    for (const auto& entry : students) {
        for (const T& enemy : entry.second) {
            pairs.emplace_back(index.at(entry.first), index.at(enemy));
        }
    }
    for (uint64_t mask = 0; mask < (uint64_t{1} << names.size()); mask++) {
        bool ok = true;
        for (const auto& pair : pairs) {
            if (((mask >> pair.first) & 1) == ((mask >> pair.second) & 1)) {
                ok = false;
                break;
            }
        }
        if (ok) {
            return true;
        }
    }
    return false;
}

/** True if the teams partition every student and no enemy pair shares a team. */
template <typename T>
bool isValidSplit(const std::map<T, std::vector<T>>& students, const Teams<T>& teams) {
    const std::set<T>& teamA = teams.teamA;
    const std::set<T>& teamB = teams.teamB;
    const std::set<T> all = everyone(students);
    for (const T& s : teamA) {
        if (teamB.contains(s)) {
            return false;
        }
    }
    std::set<T> unionSet(teamA);
    unionSet.insert(teamB.begin(), teamB.end());
    if (unionSet != all) {
        return false;
    }
    for (const auto& entry : students) {
        for (const T& e : entry.second) {
            const T& s = entry.first;
            if ((teamA.contains(s) && teamA.contains(e)) || (teamB.contains(s) && teamB.contains(e))) {
                return false;
            }
        }
    }
    return true;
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

static std::map<int32_t, std::vector<int32_t>> graph(const std::vector<std::vector<int32_t>>& adjacency) {
    std::map<int32_t, std::vector<int32_t>> g;  // keys are inserted 0, 1, 2, ... so order matches LinkedHashMap
    for (size_t i = 0; i < adjacency.size(); i++) {
        g[static_cast<int32_t>(i)] = adjacency[i];
    }
    return g;
}

int main() {
    using Graph = std::map<int32_t, std::vector<int32_t>>;

    Graph students = graph({{3}, {2}, {1, 4}, {0, 4, 5}, {2, 3}, {3}});
    std::optional<Teams<int32_t>> result = splitIntoTeams(students);
    check(1, result == Teams<int32_t>{{0, 1, 4, 5}, {2, 3}},
          std::format("prompt example | Expected: ({{0, 1, 4, 5}}, {{2, 3}}), Got: {}", fmt(result)));

    Graph impossible = graph({{3}, {2}, {1, 3, 4}, {0, 2, 4, 5}, {2, 3}, {3}});
    result = splitIntoTeams(impossible);
    check(2, !result.has_value(),
          std::format("prompt example with the 2-3-4 triangle | Expected: False, Got: {}", fmt(result)));

    result = splitIntoTeams(Graph{});
    check(3, result == Teams<int32_t>{{}, {}}, std::format("empty class | Got: {}", fmt(result)));

    result = splitIntoTeams(graph({{}, {}, {}}));
    check(4, result == Teams<int32_t>{{0, 1, 2}, {}},
          std::format("nobody has enemies: all on team A | Got: {}", fmt(result)));

    Graph oneWay;
    oneWay[0] = {1};
    result = splitIntoTeams(oneWay);
    check(5, result == Teams<int32_t>{{0}, {1}},
          std::format("an enemy listed one way only still separates them | Got: {}", fmt(result)));

    Graph self;
    self[0] = {0};
    result = splitIntoTeams(self);
    check(6, !result.has_value(),
          std::format("a student who is their own enemy cannot be placed | Got: {}", fmt(result)));

    result = splitIntoTeams(graph({{1}, {2}, {3}, {0}}));
    check(7, result == Teams<int32_t>{{0, 2}, {1, 3}}, std::format("an even cycle splits | Got: {}", fmt(result)));

    result = splitIntoTeams(graph({{1}, {2}, {0}}));
    check(8, !result.has_value(), std::format("an odd cycle cannot | Got: {}", fmt(result)));

    std::map<std::string, std::vector<std::string>> named;
    named["ann"] = {"bob"};
    named["cy"] = {"dee"};
    named["dee"] = {"eve"};
    std::optional<Teams<std::string>> namedResult = splitIntoTeams(named);
    Teams<std::string> expectedNamed;
    expectedNamed.teamA = {"ann", "cy", "eve"};
    expectedNamed.teamB = {"bob", "dee"};
    check(9, namedResult == expectedNamed,
          std::format("two separate groups, string names | Got: {}", fmt(namedResult)));

    JavaRandom rng(112);
    std::vector<Graph> bad;
    int32_t possible = 0;
    int32_t impossibleCount = 0;
    for (int round = 0; round < 1000; round++) {
        const int32_t n = rng.nextInt(9);
        Graph data;
        for (int32_t i = 0; i < n; i++) {
            std::vector<int32_t> listed;
            const int32_t count = rng.nextInt(3);
            for (int32_t k = 0; k < count; k++) {
                listed.push_back(rng.nextInt(n));
            }
            data[i] = listed;
        }
        std::optional<Teams<int32_t>> split = splitIntoTeams(data);
        const bool exists = teamsExistByBruteForce(data);
        if (exists) {
            possible++;
        } else {
            impossibleCount++;
        }
        if (split.has_value() != exists || (split.has_value() && !isValidSplit(data, *split))) {
            bad.push_back(data);
        }
    }
    const bool ok = bad.empty() && possible > 100 && impossibleCount > 100;
    check(10, ok,
          std::format("1000 seeded random classes: a split is found exactly when one exists, and it is valid ({} possible, "
                      "{} not) | Bad: {}",
                      possible, impossibleCount, bad.empty() ? std::string("[]") : fmt(bad.front())));

    return failures > 0 ? 1 : 0;
}
