/*
 * This problem was asked by Pinterest.
 *
 * At a party, there is a single person who everyone knows, but who does not
 * know anyone in return (the "celebrity").
 *
 * To help figure out who this is, you have access to an O(1) method called
 * knows(a, b), which returns True if person a knows person b, else False.
 *
 * Given a list of N people and the above operation, find a way to identify
 * the celebrity in O(N) time.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <utility>
#include <vector>

/**
 * Identifies the celebrity among the people using only the {@code knows} operation.
 *
 * <p>Each call knows(a, b) rules one of the two out:
 * <ul>
 *   <li>if a knows b, a cannot be the celebrity (a celebrity knows nobody);</li>
 *   <li>if a does not know b, b cannot be the celebrity (everyone knows the celebrity).</li>
 * </ul>
 * So keep a single candidate and compare it with each next person: if the candidate knows them, the
 * candidate is out and the newcomer takes over; otherwise the newcomer is out. After N - 1 questions only
 * one person can still be the celebrity. That person is then CHECKED against everybody else (the
 * elimination only says nobody else can be it, not that this person is), costing at most 2(N - 1) more
 * questions: 3N in total, O(N).
 *
 * <p>Returns the celebrity, or std::nullopt if there is none (the prompt promises one exists, but with bad data
 * this is the honest answer). {@code knows} is any callable (const T&, const T&) -> bool (a BiPredicate).
 *
 * <p>Time Complexity: O(N) calls to knows
 * <p>Space Complexity: O(1)
 */
template <typename T, typename Knows>
std::optional<T> findCelebrity(const std::vector<T>& people, Knows&& knows) {
    if (people.empty()) {
        return std::nullopt;
    }
    T candidate = people[0];
    for (size_t i = 1; i < people.size(); i++) {
        const T& person = people[i];
        if (knows(candidate, person)) {
            candidate = person;
        }
    }
    for (const T& person : people) {
        if (!(person == candidate) && (knows(candidate, person) || !knows(person, candidate))) {
            return std::nullopt;
        }
    }
    return candidate;
}

/**
 * Independent oracle: test each person against the definition, O(N^2). Returns std::nullopt if there is none.
 */
template <typename T, typename Knows>
std::optional<T> findCelebrityByCheckingEveryone(const std::vector<T>& people, Knows&& knows) {
    for (const T& c : people) {
        bool celebrity = true;
        for (const T& p : people) {
            if (!(p == c || (knows(p, c) && !knows(c, p)))) {
                celebrity = false;
                break;
            }
        }
        if (celebrity) {
            return c;
        }
    }
    return std::nullopt;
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

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static int64_t pair(int32_t a, int32_t b) {
    return static_cast<int64_t>((static_cast<uint64_t>(static_cast<uint32_t>(a)) << 32) | static_cast<uint32_t>(b));
}

/** A party of people 0..n-1 with a set of (a knows b) pairs; counts the calls made to knows. */
struct Party {
    std::vector<int32_t> people;
    std::unordered_set<int64_t> acquaintances;
    int32_t calls = 0;

    Party(std::vector<int32_t> peopleIn, std::unordered_set<int64_t> acquaintancesIn)
        : people(std::move(peopleIn)), acquaintances(std::move(acquaintancesIn)) {}

    bool knows(int32_t a, int32_t b) {
        calls++;
        return acquaintances.contains(pair(a, b));
    }
};

/**
 * Everyone knows the celebrity (if any), who knows nobody, plus random other acquaintances (only when
 * rng is non-null).
 */
static Party makeParty(int32_t n, std::optional<int32_t> celebrity, Random* rng) {
    std::vector<int32_t> people;
    for (int32_t i = 0; i < n; i++) {
        people.push_back(i);
    }
    std::unordered_set<int64_t> acquaintances;
    for (const int32_t a : people) {
        for (const int32_t b : people) {
            if (a != b && rng != nullptr && rng->nextDouble() < 0.5) {
                acquaintances.insert(pair(a, b));
            }
        }
    }
    if (celebrity.has_value()) {
        std::unordered_set<int64_t> kept;
        for (const int64_t entry : acquaintances) {
            if (static_cast<int32_t>(entry >> 32) != *celebrity) {
                kept.insert(entry);
            }
        }
        acquaintances = kept;
        for (const int32_t p : people) {
            if (p != *celebrity) {
                acquaintances.insert(pair(p, *celebrity));
            }
        }
    }
    return Party(people, acquaintances);
}

static std::string optStr(const std::optional<int32_t>& v) {
    return v.has_value() ? std::to_string(*v) : std::string("null");
}

int main() {
    Random rng(142);

    Party party = makeParty(5, 3, &rng);
    auto knowsParty = [&party](int32_t a, int32_t b) { return party.knows(a, b); };
    check(1, findCelebrity(party.people, knowsParty) == 3, "a party of five with celebrity 3");

    check(2, !findCelebrity(std::vector<int32_t>{}, [](int32_t, int32_t) { return true; }).has_value(), "nobody at the party");
    check(3, findCelebrity(std::vector<std::string>{"solo"}, [](const std::string&, const std::string&) { return false; })
                 == std::string("solo"),
          "a single person is vacuously the celebrity");

    party = makeParty(4, std::nullopt, nullptr);
    check(4, !findCelebrity(party.people, knowsParty).has_value(), "nobody knows anybody: no celebrity");

    // everyone knows 2, but 2 also knows 0
    party = Party({0, 1, 2}, {pair(0, 2), pair(1, 2), pair(2, 0)});
    check(5, !findCelebrity(party.people, knowsParty).has_value(),
          "someone everyone knows who also knows somebody is not a celebrity");

    int bad = 0;
    std::string firstBad = "[]";
    int withCelebrity = 0;
    int without = 0;
    for (int round = 0; round < 1500; round++) {
        const int32_t n = 1 + rng.nextInt(8);
        const int32_t pick = rng.nextInt(n + 1);                          // 0 = no celebrity, otherwise person pick - 1
        const std::optional<int32_t> celebrity = pick == 0 ? std::nullopt : std::optional<int32_t>(pick - 1);
        party = makeParty(n, celebrity, &rng);
        const std::optional<int32_t> result = findCelebrity(party.people, knowsParty);
        Party fresh(party.people, party.acquaintances);
        const std::optional<int32_t> want = findCelebrityByCheckingEveryone(
            fresh.people, [&fresh](int32_t a, int32_t b) { return fresh.knows(a, b); });
        if (want.has_value()) {
            withCelebrity++;
        } else {
            without++;
        }
        if (result != want || party.calls > 3 * n) {
            if (bad == 0) {
                firstBad = "(" + std::to_string(n) + ", " + optStr(celebrity) + ")";
            }
            bad++;
        }
    }
    const bool ok = bad == 0 && withCelebrity > 200 && without > 100;
    check(6, ok, "1500 seeded random parties match the O(N^2) definition check, each using at most 3N calls to knows ("
                     + std::to_string(withCelebrity) + " with a celebrity, " + std::to_string(without)
                     + " without) | Bad: " + firstBad);

    const int32_t n = 100000;
    std::vector<int32_t> everyone;
    std::unordered_set<int64_t> knownPairs;
    for (int32_t p = 0; p < n; p++) {
        everyone.push_back(p);
        if (p != n - 7) {
            knownPairs.insert(pair(p, n - 7));
        }
    }
    Party big(everyone, knownPairs);
    const std::optional<int32_t> result = findCelebrity(big.people, [&big](int32_t a, int32_t b) { return big.knows(a, b); });
    check(7, result.has_value() && *result == n - 7 && big.calls <= 3 * n,
          std::format("{} people: found with {} calls to knows (3N = {})", n, big.calls, 3 * n));

    return failures > 0 ? 1 : 0;
}
