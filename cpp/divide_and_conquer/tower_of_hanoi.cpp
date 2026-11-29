/*
 * The Tower of Hanoi is a puzzle game with three rods and n disks, each a
 * different size.
 *
 * All the disks start off on the first rod in a stack. They are ordered by
 * size, with the largest disk on the bottom and the smallest one at the
 * top.
 *
 * The goal of this puzzle is to move all the disks from the first rod to
 * the last rod while following these rules:
 *
 * - You can only move one disk at a time.
 * - A move consists of taking the uppermost disk from one of the stacks
 *   and placing it on top of another stack.
 * - You cannot place a larger disk on top of a smaller disk.
 *
 * Write a function that prints out all the steps necessary to complete the
 * Tower of Hanoi. You should assume that the rods are numbered, with the
 * first rod being 1, the second (auxiliary) rod being 2, and the last
 * (goal) rod being 3.
 *
 * For example, with n = 3, we can do this in 7 moves:
 *
 * Move 1 to 3
 * Move 1 to 2
 * Move 3 to 2
 * Move 1 to 3
 * Move 2 to 1
 * Move 2 to 3
 * Move 1 to 3
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

/** One move: take the top disk of fromRod and put it on toRod. */
using Move = std::array<int32_t, 2>;

namespace {

void collect(int32_t n, int32_t source, int32_t auxiliary, int32_t target, std::vector<Move>& moves) {
    if (n == 0) {
        return;
    }
    collect(n - 1, source, target, auxiliary, moves);
    moves.push_back({source, target});
    collect(n - 1, auxiliary, source, target, moves);
}

}  // namespace

/**
 * Divide and conquer: to move n disks from source to target, first move the top n - 1 disks out of the way
 * onto the auxiliary rod, move the largest disk straight to the target, then move the n - 1 disks from the
 * auxiliary rod onto the target. Each level makes two recursive calls, so the total is 2^n - 1 moves, which
 * is the proven minimum.
 *
 * Returns the moves as {fromRod, toRod} pairs. Throws std::invalid_argument if n is negative.
 * The move list holds 2^n - 1 entries, so n is limited by memory (n up to about 25 is comfortable).
 *
 * Time Complexity: O(2^n)
 * Space Complexity: O(n) recursion depth (plus the output)
 */
std::vector<Move> hanoiMoves(int32_t n, int32_t source, int32_t auxiliary, int32_t target) {
    if (n < 0) {
        throw std::invalid_argument("n must be non-negative");
    }
    std::vector<Move> moves;
    collect(n, source, auxiliary, target, moves);
    return moves;
}

/** Moves n disks from rod 1 to rod 3 using rod 2 as the auxiliary rod; each move is {fromRod, toRod}. */
std::vector<Move> hanoiMoves(int32_t n) {
    return hanoiMoves(n, 1, 2, 3);
}

/** Writes one line "Move X to Y" per step to the given stream. */
void printHanoi(int32_t n, std::ostream& out) {
    for (const Move& move : hanoiMoves(n)) {
        out << "Move " << move[0] << " to " << move[1] << '\n';
    }
}

/** Prints one line "Move X to Y" per step to standard output. */
void printHanoi(int32_t n) {
    printHanoi(n, std::cout);
}

/**
 * Independent check: replay the moves on real stacks (rods 1..3, disks 1..n with the largest at the bottom)
 * and verify every rule, ending with all disks on rod 3.
 */
bool isValidSolution(int32_t n, const std::vector<Move>& moves) {
    // rods[1..3]; the back of each deque is the top of the stack.
    std::array<std::deque<int32_t>, 4> rods;
    for (int32_t disk = n; disk >= 1; --disk) {
        rods[1].push_back(disk);
    }
    for (const Move& move : moves) {
        if (move[0] < 1 || move[0] > 3 || move[1] < 1 || move[1] > 3) {
            return false;
        }
        std::deque<int32_t>& from = rods[static_cast<size_t>(move[0])];
        std::deque<int32_t>& to = rods[static_cast<size_t>(move[1])];
        if (from.empty()) {
            return false;
        }
        const int32_t disk = from.back();
        if (!to.empty() && to.back() < disk) {
            return false;
        }
        to.push_back(disk);
        from.pop_back();
    }
    if (!rods[1].empty() || !rods[2].empty() || rods[3].size() != static_cast<size_t>(n)) {
        return false;
    }
    int32_t expectedTop = 1;
    for (auto it = rods[3].rbegin(); it != rods[3].rend(); ++it) {  // iterate from the top of the stack downwards
        if (*it != expectedTop++) {
            return false;
        }
    }
    return true;
}

// --- Test Suite ---

namespace {

std::string show(const std::vector<Move>& moves) {
    std::string out = "[";
    for (size_t i = 0; i < moves.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("({}, {})", moves[i][0], moves[i][1]);
    }
    return out + "]";
}

bool sameMoves(const std::vector<Move>& actual, const std::vector<Move>& expected) {
    return actual == expected;
}

std::string escapeNewlines(const std::string& s) {
    std::string out;
    for (const char c : s) {
        if (c == '\n') {
            out += "\\n";
        } else {
            out += c;
        }
    }
    return out;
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
    const std::vector<Move> expected3 = {{1, 3}, {1, 2}, {3, 2}, {1, 3}, {2, 1}, {2, 3}, {1, 3}};
    std::vector<Move> result = hanoiMoves(3);
    check(1, sameMoves(result, expected3), "n=3 matches the prompt | Got: " + show(result));

    result = hanoiMoves(1);
    check(2, sameMoves(result, {{1, 3}}), "n=1 | Expected: [(1, 3)], Got: " + show(result));

    result = hanoiMoves(0);
    check(3, result.empty(), "n=0 | Expected: [], Got: " + show(result));

    const size_t count = hanoiMoves(10).size();
    check(4, count == 1023, std::format("n=10 needs 2^10 - 1 moves | Expected: 1023, Got: {}", count));

    std::ostringstream buffer;
    printHanoi(3, buffer);
    const std::string printed = buffer.str();
    const std::string expectedText = "Move 1 to 3\nMove 1 to 2\nMove 3 to 2\nMove 1 to 3\nMove 2 to 1\nMove 2 to 3\nMove 1 to 3\n";
    check(5, printed == expectedText, "printed output matches the prompt | Got: " + escapeNewlines(printed));

    const bool valid = isValidSolution(5, hanoiMoves(5));
    check(6, valid, "n=5 replayed on real stacks follows every rule and ends on rod 3");

    bool countsOk = true;
    for (int32_t i = 1; i < 9; ++i) {
        countsOk = countsOk && hanoiMoves(i).size() == (size_t{1} << i) - 1;
    }
    check(7, countsOk, "move count is 2^n - 1 for n = 1..8");

    bool threw = false;
    try {
        hanoiMoves(-1);
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(8, threw, "n=-1 raises IllegalArgumentException");

    // Java-only: the rods can be renamed; the replay oracle also rejects a corrupted solution.
    const std::vector<Move> renamed = hanoiMoves(2, 3, 2, 1);
    const bool renamedOk = sameMoves(renamed, {{3, 2}, {3, 1}, {2, 1}});
    std::vector<Move> broken = hanoiMoves(3);
    const Move first = broken[0];
    broken[0] = {first[1], first[0]};  // moves from the empty rod 3
    check(9, renamedOk && !isValidSolution(3, broken) && !isValidSolution(3, hanoiMoves(2)),
          "custom rod numbering works and the replay check rejects corrupted or incomplete solutions");

    return failures > 0 ? 1 : 0;
}
