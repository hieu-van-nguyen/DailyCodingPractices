/*
 * This problem was asked by Google.
 *
 * You are given an M by N matrix consisting of booleans that represents a
 * board. Each True boolean represents a wall. Each False boolean represents
 * a tile you can walk on.
 *
 * Given this matrix, a start coordinate, and an end coordinate, return the
 * minimum number of steps required to reach the end coordinate from the
 * start. If there is no possible path, then return null. You can move up,
 * left, down, and right. You cannot move through walls. You cannot wrap
 * around the edges of the board.
 *
 * For example, given the following board:
 *
 * [[f, f, f, f],
 *  [t, t, f, t],
 *  [f, f, f, f],
 *  [f, f, f, f]]
 *
 * and start = (3, 0) (bottom left) and end = (0, 0) (top left), the minimum
 * number of steps required to reach the end is 7, since we would need to go
 * through (1, 2) because there is a wall everywhere else on the second row.
 *
 * (C++: the board is a std::vector<std::vector<bool>> where true is a wall; coordinates are
 * std::vector<int32_t>{row, col}; null is std::nullopt.)
 */

#include <array>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

using Board = std::vector<std::vector<bool>>;
using Coord = std::vector<int32_t>;

static constexpr std::array<std::array<int32_t, 2>, 4> MOVES = {{{-1, 0}, {1, 0}, {0, -1}, {0, 1}}};

static bool inBounds(int32_t rows, int32_t cols, int32_t r, int32_t c) {
    return 0 <= r && r < rows && 0 <= c && c < cols;
}

/**
 * Plain BFS over the grid graph: every edge (move to an adjacent, in-bounds, non-wall tile) has weight 1, so
 * the first time BFS reaches `end` it has done so in the fewest possible steps.
 *
 * Coordinates are {row, col}, matching the board's own indexing. Returns std::nullopt when there is no path,
 * the board is empty, a coordinate is out of bounds, or the start or end is a wall. A coordinate that is not a
 * pair throws std::invalid_argument.
 *
 * Time Complexity: O(M * N)
 * Space Complexity: O(M * N)
 */
static std::optional<int32_t> shortestPath(const Board& board, const Coord& start, const Coord& end) {
    if (start.size() != 2 || end.size() != 2) {
        throw std::invalid_argument("coordinates must be {row, col}");
    }
    if (board.empty() || board[0].empty()) {
        return std::nullopt;
    }

    const int32_t rows = static_cast<int32_t>(board.size());
    const int32_t cols = static_cast<int32_t>(board[0].size());
    const int32_t sr = start[0];
    const int32_t sc = start[1];
    const int32_t er = end[0];
    const int32_t ec = end[1];

    if (!inBounds(rows, cols, sr, sc) || !inBounds(rows, cols, er, ec)) {
        return std::nullopt;
    }
    if (board[static_cast<size_t>(sr)][static_cast<size_t>(sc)] ||
        board[static_cast<size_t>(er)][static_cast<size_t>(ec)]) {
        return std::nullopt;
    }
    if (sr == er && sc == ec) {
        return 0;
    }

    std::vector<std::vector<bool>> visited(static_cast<size_t>(rows),
                                           std::vector<bool>(static_cast<size_t>(cols), false));
    visited[static_cast<size_t>(sr)][static_cast<size_t>(sc)] = true;
    std::deque<std::array<int32_t, 3>> queue;
    queue.push_back({sr, sc, 0});

    while (!queue.empty()) {
        const std::array<int32_t, 3> current = queue.front();
        queue.pop_front();
        for (const auto& move : MOVES) {
            const int32_t nr = current[0] + move[0];
            const int32_t nc = current[1] + move[1];
            if (inBounds(rows, cols, nr, nc) && !visited[static_cast<size_t>(nr)][static_cast<size_t>(nc)] &&
                !board[static_cast<size_t>(nr)][static_cast<size_t>(nc)]) {
                if (nr == er && nc == ec) {
                    return current[2] + 1;
                }
                visited[static_cast<size_t>(nr)][static_cast<size_t>(nc)] = true;
                queue.push_back({nr, nc, current[2] + 1});
            }
        }
    }
    return std::nullopt;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString for an int array: [3, 0]. */
static std::string fmt(const Coord& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

/** Java's Integer-or-null printing. */
static std::string fmt(const std::optional<int32_t>& value) {
    return value ? std::to_string(*value) : "null";
}

int main() {
    const bool f = false;
    const bool t = true;

    const Board board = {
        {f, f, f, f},
        {t, t, f, t},
        {f, f, f, f},
        {f, f, f, f},
    };

    const std::vector<Board> boards = {board, board, {{f}}, {{f, t}, {t, f}}, board};
    const std::vector<Coord> starts = {{3, 0}, {0, 0}, {0, 0}, {0, 0}, {3, 0}};
    const std::vector<Coord> ends = {{0, 0}, {0, 0}, {0, 0}, {1, 1}, {0, 3}};
    const std::vector<std::optional<int32_t>> expecteds = {7, 0, 0, std::nullopt, 6};
    const std::vector<std::string> notes = {"", "  start == end", "  single tile",
                                            "  fully blocked, no path exists",
                                            "  detour around the row-1 wall, then along row 0"};

    int number = 0;
    for (size_t i = 0; i < boards.size(); ++i) {
        ++number;
        const std::optional<int32_t> result = shortestPath(boards[i], starts[i], ends[i]);
        const bool ok = result == expecteds[i];
        check(number, ok,
              "start=" + fmt(starts[i]) + ", end=" + fmt(ends[i]) + " | Expected: " + fmt(expecteds[i]) +
                  ", Got: " + fmt(result) + notes[i]);
    }

    // Extras for the validation paths the Python code also has.
    ++number;
    check(number,
          !shortestPath(Board{}, {0, 0}, {0, 0}).has_value() && !shortestPath(board, {-1, 0}, {0, 0}).has_value() &&
              !shortestPath(board, {0, 0}, {4, 0}).has_value() && !shortestPath(board, {1, 0}, {0, 0}).has_value() &&
              !shortestPath(board, {0, 0}, {1, 1}).has_value(),
          "empty board, out-of-bounds coordinates and wall start/end all give null");

    ++number;
    const Board open(500, std::vector<bool>(500, false));
    const std::optional<int32_t> far = shortestPath(open, {0, 0}, {499, 499});
    check(number, far.has_value() && *far == 998,
          std::format("a 500 x 500 open board needs 998 steps corner to corner | Got: {}", fmt(far)));

    return failures > 0 ? 1 : 0;
}
