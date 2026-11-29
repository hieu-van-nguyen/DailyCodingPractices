/*
 * This problem was asked by Citrix.
 *
 * You are given a circular lock with three wheels, each of which display the
 * numbers 0 through 9 in order. Each of these wheels rotate clockwise and
 * counterclockwise.
 *
 * In addition, the lock has a certain number of "dead ends", meaning that if
 * you turn the wheels to one of these combinations, the lock becomes stuck in
 * that state and cannot be opened.
 *
 * Let us consider a "move" to be a rotation of a single wheel by one digit,
 * in either direction. Given a lock initially set to 000, a target
 * combination, and a list of dead ends, write a function that returns the
 * minimum number of moves required to reach the target state, or None if this
 * is impossible.
 *
 * (In C++, "None" is represented by returning std::nullopt from minMoves.)
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <limits>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

/** java.util.Random's exact 48-bit LCG, so the seeded tests reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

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
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (uint64_t{1} << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

/** A Java String that may be null (the malformed-input tests pass null combinations). */
using NullableString = std::optional<std::string>;

// Combinations are ASCII (UTF-8 bytes): a non-ASCII digit such as U+0663 is two bytes, so it is rejected
// either way (length or non-digit), exactly as the Java version rejects it.
static void checkCode(const NullableString& code) {
    bool ok = code.has_value() && code->size() == 3;
    for (size_t i = 0; ok && i < 3; i++) {
        ok = (*code)[i] >= '0' && (*code)[i] <= '9';
    }
    if (!ok) {
        throw std::invalid_argument("a combination is three digits like '027', got " + (code ? *code : std::string("null")));
    }
}

/**
 * The six combinations one move away: each wheel up or down by one, wrapping 9 <-> 0.
 *
 * <p>Time Complexity: O(1)
 * <p>Space Complexity: O(1)
 */
std::vector<std::string> neighbours(const std::string& code) {
    std::vector<std::string> result;
    result.reserve(6);
    for (size_t wheel = 0; wheel < 3; wheel++) {
        const int32_t digit = code[wheel] - '0';
        for (int32_t step : {1, -1}) {
            std::string next = code;
            next[wheel] = static_cast<char>('0' + (digit + step + 10) % 10);
            result.push_back(std::move(next));
        }
    }
    return result;
}

/**
 * Breadth-first search over the 1000 possible combinations: each combination is a node, the six one-wheel
 * turns are its edges, dead ends are removed from the graph, and the first time the target is reached is
 * the shortest route (every move costs 1).
 *
 * <p>Combinations are strings of three digits, such as "019" (anything else, including a null, throws
 * std::invalid_argument). If the starting combination 000 is itself a dead end the lock is stuck
 * immediately, and if the target is a dead end it can never be reached: both give std::nullopt. A target of "000"
 * (that is not a dead end) takes 0 moves. Returns std::nullopt whenever dead ends wall the target off.
 *
 * <p>Time Complexity: O(1000 * 6), bounded by the size of the lock
 * <p>Space Complexity: O(1000)
 */
std::optional<int32_t> minMoves(const NullableString& target, const std::vector<NullableString>& deadEnds) {
    checkCode(target);
    std::unordered_set<std::string> dead;
    for (const NullableString& code : deadEnds) {
        checkCode(code);
        dead.insert(*code);
    }
    const std::string start = "000";
    if (dead.contains(start) || dead.contains(*target)) {
        return std::nullopt;
    }

    std::unordered_map<std::string, int32_t> distance;
    distance[start] = 0;
    std::deque<std::string> queue;
    queue.push_back(start);
    while (!queue.empty()) {
        const std::string current = queue.front();
        queue.pop_front();
        if (current == *target) {
            return distance.at(current);
        }
        for (const std::string& next : neighbours(current)) {
            if (!dead.contains(next) && !distance.contains(next)) {
                distance[next] = distance.at(current) + 1;
                queue.push_back(next);
            }
        }
    }
    return std::nullopt;
}

/** Convenience overload for non-null combinations. */
std::optional<int32_t> minMoves(const std::string& target, const std::vector<std::string>& deadEnds) {
    std::vector<NullableString> dead(deadEnds.begin(), deadEnds.end());
    return minMoves(NullableString(target), dead);
}

std::optional<int32_t> minMoves(const std::string& target) {
    return minMoves(target, std::vector<std::string>{});
}

static size_t codeIndex(const std::string& code) {
    return static_cast<size_t>((code[0] - '0') * 100 + (code[1] - '0') * 10 + (code[2] - '0'));
}

/**
 * Independent oracle: no queue. Start with every distance unknown except 000 = 0 and keep improving
 * distances along allowed edges until nothing changes (Bellman-Ford style).
 */
std::optional<int32_t> minMovesByRelaxation(const std::string& target, const std::vector<std::string>& deadEnds) {
    const std::unordered_set<std::string> dead(deadEnds.begin(), deadEnds.end());
    if (dead.contains("000") || dead.contains(target)) {
        return std::nullopt;
    }
    const int32_t infinity = std::numeric_limits<int32_t>::max();
    // Codes in ascending order (the insertion order of Java's LinkedHashMap); absent = dead end.
    std::array<int32_t, 1000> distance{};
    std::array<bool, 1000> present{};
    std::vector<std::string> codes;
    for (int32_t i = 0; i < 1000; i++) {
        std::string code = std::format("{:03d}", i);
        if (!dead.contains(code)) {
            distance[static_cast<size_t>(i)] = infinity;
            present[static_cast<size_t>(i)] = true;
            codes.push_back(std::move(code));
        }
    }
    distance[0] = 0;
    present[0] = true;
    bool changed = true;
    while (changed) {
        changed = false;
        for (const std::string& code : codes) {
            const int32_t here = distance[codeIndex(code)];
            if (here == infinity) {
                continue;
            }
            for (const std::string& next : neighbours(code)) {
                const size_t n = codeIndex(next);
                if (present[n] && here + 1 < distance[n]) {
                    distance[n] = here + 1;
                    changed = true;
                }
            }
        }
    }
    const int32_t result = distance[codeIndex(target)];
    if (result == infinity) {
        return std::nullopt;
    }
    return result;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java-style list text: [a, b, c]. */
static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

/** Java's Integer toString, with null for an absent value. */
static std::string fmt(const std::optional<int32_t>& value) {
    return value ? std::to_string(*value) : std::string("null");
}

struct Case {
    std::string target;
    std::vector<std::string> dead;
    std::optional<int32_t> expected;
};

struct Malformed {
    NullableString target;
    std::vector<NullableString> dead;
};

int main() {
    const std::vector<Case> cases = {
        {"000", {}, 0},
        {"001", {}, 1},
        {"009", {}, 1},                   // the wheels wrap around: 0 -> 9 is one move
        {"202", {}, 4},
        {"555", {}, 15},
        {"019", {}, 2},                   // 0 + 1 + 1: the 9 is one turn back from 0
        {"002", {"001"}, 4},              // 000 -> 010 -> 011 -> 012 -> 002 goes around the dead end
        {"001", {"001"}, std::nullopt},   // the target itself is a dead end
        {"123", {"000"}, std::nullopt},   // stuck from the start
        {"001", {"010", "100", "900", "090", "009", "001"}, std::nullopt},
    };
    int number = 0;
    for (const Case& c : cases) {
        number++;
        const std::optional<int32_t> result = minMoves(c.target, c.dead);
        const std::optional<int32_t> oracle = minMovesByRelaxation(c.target, c.dead);
        check(number, result == c.expected && c.expected == oracle,
              std::format("target={}, dead ends={} | Expected: {}, Got: {}, relaxation: {}", c.target, fmt(c.dead),
                          fmt(c.expected), fmt(result), fmt(oracle)));
    }

    number++;
    const std::vector<std::string> walled = neighbours("555");
    check(number, !minMoves("555", walled).has_value(),
          "all six neighbours of the target are dead: it is walled off | Expected: None");

    number++;
    std::vector<std::string> bad;
    for (int32_t i = 0; i < 1000; i++) {
        const std::string t = std::format("{:03d}", i);
        int32_t expectedMoves = 0;
        for (size_t k = 0; k < 3; k++) {
            const int32_t d = t[k] - '0';
            expectedMoves += std::min(d, 10 - d);
        }
        const std::optional<int32_t> got = minMoves(t);
        if (!got || *got != expectedMoves) {
            bad.push_back(t);
        }
    }
    check(number, bad.empty(),
          "without dead ends every target takes the sum of the wheel distances (each at most 5) | Bad: "
              + fmt(std::vector<std::string>(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(3, bad.size())))));

    number++;
    std::vector<std::string> accepted;
    const std::vector<Malformed> malformed = {
        {NullableString("12"), {}},
        {NullableString("abc"), {}},
        {NullableString("1234"), {}},
        {NullableString("001"), {NullableString("12")}},
        {std::nullopt, {}},
        {NullableString("001"), {std::nullopt}},
        {NullableString("00\u0663"), {}},
    };
    for (const Malformed& m : malformed) {
        try {
            minMoves(m.target, m.dead);
            accepted.push_back(m.target ? *m.target : std::string("null"));
        } catch (const std::invalid_argument&) {
            // rejected as required
        }
    }
    check(number, accepted.empty(),
          "malformed combinations (wrong length, non-digits, null, non-ASCII digit) raise IllegalArgumentException | Accepted: "
              + fmt(accepted));

    number++;
    JavaRandom rng(126);
    std::vector<std::string> badRandom;
    int unreachable = 0;
    int reachable = 0;
    for (int round = 0; round < 40; round++) {
        std::vector<std::string> dead;
        const int32_t count = rng.nextInt(301);
        for (int32_t i = 0; i < count; i++) {
            dead.push_back(std::format("{:03d}", rng.nextInt(1000)));
        }
        const std::string target = std::format("{:03d}", rng.nextInt(1000));
        const std::optional<int32_t> result = minMoves(target, dead);
        if (!result) {
            unreachable++;
        } else {
            reachable++;
        }
        if (result != minMovesByRelaxation(target, dead)) {
            badRandom.push_back(target);
        }
    }
    const bool ok = badRandom.empty() && reachable > 5 && unreachable > 2;
    check(number, ok,
          std::format("40 seeded random locks with up to 300 dead ends match the relaxation oracle ({} reachable, {} impossible) | Bad: {}",
                      reachable, unreachable, fmt(badRandom)));

    return failures > 0 ? 1 : 0;
}
