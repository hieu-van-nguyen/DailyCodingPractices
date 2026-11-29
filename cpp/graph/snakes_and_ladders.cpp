/*
 * This problem was asked by Flipkart.
 *
 * Snakes and Ladders is a game played on a 10 x 10 board, the goal of which
 * is get from square 1 to square 100. On each turn players will roll a
 * six-sided die and move forward a number of spaces equal to the result. If
 * they land on a square that represents a snake or ladder, they will be
 * transported ahead or behind, respectively, to a new square.
 *
 * Find the smallest number of turns it takes to play snakes and ladders.
 *
 * For convenience, here are the squares representing snakes and ladders,
 * and their outcomes:
 *
 * snakes = {16: 6, 48: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78}
 * ladders = {1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100}
 *
 * Notes on the prompt: "ahead or behind, respectively" is the wrong way
 * round for its own tables (ladders go ahead, snakes go behind); the two
 * tables are simply merged here. Two rules are not stated and are options:
 *   - ladderAtStart: a player begins ON square 1, which has a ladder.
 *     By default that ladder does not apply (a ladder is taken by landing on
 *     its square after a roll), giving 7 turns. With ladderAtStart=true
 *     the player is lifted to 38 before the first roll, giving 6.
 *   - exactFinish: with true (default) a roll that would pass square 100 is
 *     not allowed; with false it simply finishes the game. On this board
 *     both rules give the same answer.
 */

#include <algorithm>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <map>
#include <optional>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace {

using Jumps = std::map<int32_t, int32_t>;

/** Exact java.util.Random 48-bit LCG so that seeds reproduce Java's streams. */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & mask) {}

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
        while (true) {
            r = u % bound;
            // Java detects the rejection region through signed overflow of u - r + m; do it unsigned here.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
        }
        return r;
    }

    bool nextBoolean() {
        return next(1) != 0;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

const Jumps SNAKES = {{16, 6}, {48, 26}, {49, 11}, {56, 53}, {62, 19},
                      {64, 60}, {87, 24}, {93, 73}, {95, 75}, {98, 78}};
const Jumps LADDERS = {{1, 38}, {4, 14}, {9, 31}, {21, 42}, {28, 84},
                       {36, 44}, {51, 67}, {71, 91}, {80, 100}};

/**
 * The minimum number of turns and one list of die values that achieves it. Both are std::nullopt when the end is
 * unreachable.
 */
struct Result {
    std::optional<int32_t> turns;
    std::optional<std::vector<int32_t>> rolls;
};

Jumps merge(const Jumps& snakes, const Jumps& ladders) {
    Jumps jumps = snakes;
    for (const auto& [square, target] : ladders) {
        jumps[square] = target;   // like Python's {**snakes, **ladders}: a ladder wins on a clash
    }
    return jumps;
}

int32_t jumpOrSelf(const Jumps& jumps, int32_t square) {
    const auto it = jumps.find(square);
    return it == jumps.end() ? square : it->second;
}

/**
 * Breadth-first search over squares: every roll of 1..6 from a square is one edge, so the first time the
 * final square is reached is by the fewest turns. A square hit by a roll is replaced by its snake or ladder
 * destination (jumps are not chained: a destination is final, which cannot matter here because no
 * destination is itself a jump).
 *
 * Returns the minimum number of turns and one list of die values that achieves it, or a Result of
 * (nullopt, nullopt) if the end is unreachable (for example, a snake guarding every approach).
 *
 * Time Complexity: O(size * 6)
 * Space Complexity: O(size)
 */
Result minTurns(const Jumps& snakes, const Jumps& ladders, int32_t size, bool ladderAtStart, bool exactFinish) {
    const Jumps jumps = merge(snakes, ladders);
    const int32_t start = ladderAtStart ? jumpOrSelf(jumps, 1) : 1;

    // came_from: square -> {previous square, roll}; the start maps to nullopt.
    std::map<int32_t, std::optional<std::pair<int32_t, int32_t>>> cameFrom;
    cameFrom[start] = std::nullopt;
    std::deque<int32_t> queue;
    queue.push_back(start);
    while (!queue.empty()) {
        const int32_t square = queue.front();
        queue.pop_front();
        if (square == size) {
            std::vector<int32_t> rolls;
            int32_t current = square;
            while (cameFrom.at(current).has_value()) {
                const auto step = *cameFrom.at(current);
                current = step.first;
                rolls.push_back(step.second);
            }
            std::reverse(rolls.begin(), rolls.end());
            const auto count = static_cast<int32_t>(rolls.size());
            return Result{count, std::move(rolls)};
        }
        for (int32_t roll = 1; roll <= 6; roll++) {
            int32_t target = square + roll;
            if (target > size) {
                if (exactFinish) {
                    continue;
                }
                target = size;
            }
            target = jumpOrSelf(jumps, target);
            if (!cameFrom.contains(target)) {
                cameFrom[target] = std::make_pair(square, roll);
                queue.push_back(target);
            }
        }
    }
    return Result{std::nullopt, std::nullopt};
}

/** Prompt board, ladder not applied at the start, exact finish. */
Result minTurns() {
    return minTurns(SNAKES, LADDERS, 100, false, true);
}

Result minTurns(bool ladderAtStart, bool exactFinish) {
    return minTurns(SNAKES, LADDERS, 100, ladderAtStart, exactFinish);
}

/** Independent check: play a list of rolls from the start and return the square reached. */
int32_t replay(const std::vector<int32_t>& rolls, const Jumps& snakes, const Jumps& ladders, int32_t size,
               bool ladderAtStart, bool exactFinish) {
    const Jumps jumps = merge(snakes, ladders);
    int32_t square = ladderAtStart ? jumpOrSelf(jumps, 1) : 1;
    for (const int32_t roll : rolls) {
        int32_t target = square + roll;
        if (target > size) {
            if (exactFinish) {
                throw std::invalid_argument("overshoot");
            }
            target = size;
        }
        square = jumpOrSelf(jumps, target);
    }
    return square;
}

int32_t replay(const std::vector<int32_t>& rolls) {
    return replay(rolls, SNAKES, LADDERS, 100, false, true);
}

/**
 * Independent oracle: Bellman-Ford style. Keep a best-known turn count for every square and repeatedly
 * relax all moves until nothing improves. Returns std::nullopt if the end is never reached.
 */
std::optional<int32_t> minTurnsByRelaxation(const Jumps& snakes, const Jumps& ladders, int32_t size,
                                            bool ladderAtStart, bool exactFinish) {
    const Jumps jumps = merge(snakes, ladders);
    const int32_t start = ladderAtStart ? jumpOrSelf(jumps, 1) : 1;
    std::map<int32_t, int32_t> best;
    best[start] = 0;
    bool changed = true;
    while (changed) {
        changed = false;
        const std::vector<std::pair<int32_t, int32_t>> snapshot(best.begin(), best.end());
        for (const auto& [square, turns] : snapshot) {
            for (int32_t roll = 1; roll <= 6; roll++) {
                int32_t target = square + roll;
                if (target > size) {
                    if (exactFinish) {
                        continue;
                    }
                    target = size;
                }
                target = jumpOrSelf(jumps, target);
                const auto it = best.find(target);
                const int32_t known = it == best.end() ? INT32_MAX : it->second;
                if (known > turns + 1) {
                    best[target] = turns + 1;
                    changed = true;
                }
            }
        }
    }
    const auto it = best.find(size);
    if (it == best.end()) {
        return std::nullopt;
    }
    return it->second;
}

// --- Test Suite ---

std::string fmt(const std::optional<int32_t>& value) {
    return value ? std::to_string(*value) : "null";
}

std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

std::string fmt(const std::optional<std::vector<int32_t>>& values) {
    return values ? fmt(*values) : "null";
}

std::string fmt(const std::vector<std::optional<int32_t>>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(values[i]);
    }
    return out + "]";
}

bool turnsIs(const Result& r, int32_t expected) {
    return r.turns.has_value() && *r.turns == expected;
}

}  // namespace

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const Jumps none;

    const Result base = minTurns();
    check(1, turnsIs(base, 7),
          "prompt board, player starts on square 1 without taking its ladder | Expected: 7, Got: " + fmt(base.turns));

    check(2,
          base.turns.has_value() && base.rolls.has_value() && *base.turns == static_cast<int32_t>(base.rolls->size())
              && replay(*base.rolls) == 100,
          "the returned rolls, replayed by independent code, finish on square 100 | Rolls: " + fmt(base.rolls));

    const Result lifted = minTurns(true, true);
    check(3, turnsIs(lifted, 6) && lifted.rolls && replay(*lifted.rolls, SNAKES, LADDERS, 100, true, true) == 100,
          "with the ladder on square 1 applied at the start | Expected: 6, Got: " + fmt(lifted.turns));

    const Result freeFinish = minTurns(false, false);
    check(4, turnsIs(freeFinish, 7),
          "letting an overshoot finish the game does not change the answer | Got: " + fmt(freeFinish.turns));

    std::vector<std::optional<int32_t>> oracle;
    std::vector<std::optional<int32_t>> solver;
    for (const bool ladderAtStart : {false, true}) {
        for (const bool exact : {true, false}) {
            oracle.push_back(minTurnsByRelaxation(SNAKES, LADDERS, 100, ladderAtStart, exact));
            solver.push_back(minTurns(ladderAtStart, exact).turns);
        }
    }
    const std::vector<std::optional<int32_t>> wanted = {7, 7, 6, 6};
    check(5, oracle == solver && solver == wanted,
          "BFS equals the relaxation oracle under all four rule combinations | Got: " + fmt(solver) + " vs "
              + fmt(oracle));

    const Result empty = minTurns(none, none, 100, false, true);
    check(6, turnsIs(empty, 17) && empty.rolls && replay(*empty.rolls, none, none, 100, false, true) == 100,
          "empty board from square 1: ceil(99 / 6) = 17 turns | Got: " + fmt(empty.turns));

    // Every approach to square 10 is a snake back to 1: unreachable.
    Jumps blocked;
    for (int32_t s = 5; s <= 10; s++) {
        blocked[s] = 1;
    }
    const Result wall = minTurns(blocked, none, 10, false, true);
    check(7, !wall.turns.has_value() && !wall.rolls.has_value(),
          "a wall of snakes makes the end unreachable | Got: " + fmt(wall.turns));

    const Result tiny = minTurns(none, Jumps{{2, 10}}, 10, false, true);
    check(8, turnsIs(tiny, 1) && tiny.rolls && *tiny.rolls == std::vector<int32_t>{1},
          "a ladder shortens a tiny board: roll 1 lands on square 2, which lifts to the end | Got: " + fmt(tiny.turns)
              + ", " + fmt(tiny.rolls));

    Random rng(48);
    int bad = 0;
    for (int round = 0; round < 200; round++) {
        const int32_t size = 7 + rng.nextInt(24);
        Jumps jumps;
        const int32_t count = rng.nextInt(7);
        for (int32_t k = 0; k < count; k++) {
            const int32_t a = 2 + rng.nextInt(size - 2);
            int32_t b = 2 + rng.nextInt(size - 3);
            if (b >= a) {
                b++;   // two distinct squares from 2..size-1, like Python's rng.sample
            }
            jumps[a] = b;
        }
        const bool startLift = rng.nextBoolean();
        const bool exact = rng.nextBoolean();
        const Result r = minTurns(jumps, none, size, startLift, exact);
        const std::optional<int32_t> expected = minTurnsByRelaxation(jumps, none, size, startLift, exact);
        const bool valid = !r.turns.has_value()
                           || (r.rolls && replay(*r.rolls, jumps, none, size, startLift, exact) == size);
        if (r.turns != expected || !valid) {
            bad++;
        }
    }
    check(9, bad == 0, std::format("200 seeded random boards: same minimum as the relaxation oracle and a valid roll list | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
