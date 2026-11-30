/*
 * This problem was asked by Dropbox.
 *
 * Conway's Game of Life takes place on an infinite two-dimensional board of
 * square cells. Each cell is either dead or alive, and at each tick, the
 * following rules apply:
 *
 * Any live cell with less than two live neighbours dies.
 * Any live cell with two or three live neighbours remains living.
 * Any live cell with more than three live neighbours dies.
 * Any dead cell with exactly three live neighbours becomes a live cell.
 * A cell neighbours another cell if it is horizontally, vertically, or
 * diagonally adjacent.
 *
 * Implement Conway's Game of Life. It should be able to be initialized with
 * a starting list of live cell coordinates and the number of steps it
 * should run for. Once initialized, it should print out the board state at
 * each step. Since it's an infinite board, print out only the relevant
 * coordinates, i.e. from the top-leftmost live cell to bottom-rightmost
 * live cell.
 *
 * You can represent a live cell with an asterisk (*) and a dead cell with a
 * dot (.).
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <limits>
#include <ostream>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

/** java.util.Random: the exact 48-bit LCG so seeded streams reproduce Java's. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** A cell coordinate (row, column). Coordinates must stay well inside the int range (no overflow handling). */
struct Cell {
    int32_t row;
    int32_t col;

    bool operator==(const Cell& other) const = default;
};

struct CellHash {
    std::size_t operator()(const Cell& cell) const {
        const uint64_t packed = (static_cast<uint64_t>(static_cast<uint32_t>(cell.row)) << 32)
            | static_cast<uint64_t>(static_cast<uint32_t>(cell.col));
        return std::hash<uint64_t>{}(packed);
    }
};

using CellSet = std::unordered_set<Cell, CellHash>;

static constexpr std::array<std::array<int32_t, 2>, 8> NEIGHBOR_OFFSETS = {{
    {-1, -1}, {-1, 0}, {-1, 1},
    {0, -1}, {0, 1},
    {1, -1}, {1, 0}, {1, 1},
}};

/**
 * Sparse representation: only live cells are tracked, so the "infinite" board costs nothing when mostly dead.
 * Neighbor counts are tallied by incrementing a counter for every neighbor of every live cell -- a dead cell
 * that ends up alive next tick will show up here even though it was never itself alive this tick.
 *
 * Time Complexity: O(L), where L is the number of live cells (each has a constant 8 neighbors)
 * Space Complexity: O(L)
 */
CellSet step(const CellSet& liveCells) {
    std::unordered_map<Cell, int32_t, CellHash> neighborCounts;
    for (const Cell& cell : liveCells) {
        for (const auto& offset : NEIGHBOR_OFFSETS) {
            neighborCounts[Cell{cell.row + offset[0], cell.col + offset[1]}] += 1;
        }
    }

    CellSet nextLive;
    for (const auto& entry : neighborCounts) {
        const int32_t count = entry.second;
        if (count == 3 || (count == 2 && liveCells.contains(entry.first))) {
            nextLive.insert(entry.first);
        }
    }
    return nextLive;
}

/**
 * Renders only the bounding box from the top-leftmost to the bottom-rightmost live cell. An empty board
 * renders as an empty list of lines.
 */
std::vector<std::string> render(const CellSet& liveCells) {
    if (liveCells.empty()) {
        return {};
    }

    int32_t minR = std::numeric_limits<int32_t>::max();
    int32_t maxR = std::numeric_limits<int32_t>::min();
    int32_t minC = std::numeric_limits<int32_t>::max();
    int32_t maxC = std::numeric_limits<int32_t>::min();
    for (const Cell& cell : liveCells) {
        minR = std::min(minR, cell.row);
        maxR = std::max(maxR, cell.row);
        minC = std::min(minC, cell.col);
        maxC = std::max(maxC, cell.col);
    }

    std::vector<std::string> lines;
    for (int32_t r = minR; r <= maxR; r++) {
        std::string line;
        for (int32_t c = minC; c <= maxC; c++) {
            line += liveCells.contains(Cell{r, c}) ? '*' : '.';
        }
        lines.push_back(line);
    }
    return lines;
}

/**
 * Returns a list of board renders, one per tick, starting with the initial state (tick 0) through
 * `steps` ticks later. A non-positive `steps` yields just the initial render.
 */
template <typename Collection>
std::vector<std::vector<std::string>> simulate(const Collection& initialLiveCells, int32_t steps) {
    CellSet liveCells(initialLiveCells.begin(), initialLiveCells.end());
    std::vector<std::vector<std::string>> boards;
    boards.push_back(render(liveCells));

    for (int32_t i = 0; i < steps; i++) {
        liveCells = step(liveCells);
        boards.push_back(render(liveCells));
    }
    return boards;
}

/** Prints every board of simulate(), separated by a blank line, as the prompt asks (to the given stream). */
template <typename Collection>
void printSimulation(const Collection& initialLiveCells, int32_t steps, std::ostream& out) {
    for (const auto& board : simulate(initialLiveCells, steps)) {
        for (const std::string& line : board) {
            out << line << '\n';
        }
        out << '\n';
    }
}

/** Prints every board of simulate(), separated by a blank line, as the prompt asks. */
template <typename Collection>
void printSimulation(const Collection& initialLiveCells, int32_t steps) {
    printSimulation(initialLiveCells, steps, std::cout);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's List.toString() for a list of strings: [a, b]. */
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    return out + "]";
}

/** Independent oracle: a dense padded grid (the pattern cannot grow beyond the padding in the steps tested). */
static CellSet denseSteps(const CellSet& start, int32_t steps, int32_t pad, int32_t size) {
    const std::size_t n = static_cast<std::size_t>(size + 2 * pad);
    std::vector<std::vector<bool>> grid(n, std::vector<bool>(n, false));
    for (const Cell& cell : start) {
        grid[static_cast<std::size_t>(cell.row + pad)][static_cast<std::size_t>(cell.col + pad)] = true;
    }
    const int32_t limit = static_cast<int32_t>(n);
    for (int32_t s = 0; s < steps; s++) {
        std::vector<std::vector<bool>> next(n, std::vector<bool>(n, false));
        for (int32_t r = 0; r < limit; r++) {
            for (int32_t c = 0; c < limit; c++) {
                int32_t count = 0;
                for (int32_t dr = -1; dr <= 1; dr++) {
                    for (int32_t dc = -1; dc <= 1; dc++) {
                        const int32_t rr = r + dr;
                        const int32_t cc = c + dc;
                        if ((dr != 0 || dc != 0) && rr >= 0 && rr < limit && cc >= 0 && cc < limit
                            && grid[static_cast<std::size_t>(rr)][static_cast<std::size_t>(cc)]) {
                            count++;
                        }
                    }
                }
                const bool alive = grid[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)];
                next[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)] = count == 3 || (count == 2 && alive);
            }
        }
        grid = next;
    }
    CellSet result;
    for (int32_t r = 0; r < limit; r++) {
        for (int32_t c = 0; c < limit; c++) {
            if (grid[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)]) {
                result.insert(Cell{r - pad, c - pad});
            }
        }
    }
    return result;
}

int main() {
    // Blinker: a 3-cell horizontal line oscillates with a 3-cell vertical line every other tick.
    const std::vector<Cell> blinker = {Cell{0, 0}, Cell{0, 1}, Cell{0, 2}};
    const auto boards = simulate(blinker, 2);

    const std::vector<std::string> expectedTick0 = {"***"};
    // Vertical blinker after one tick is the column through (0,1): live cells become {(-1, 1), (0, 1), (1, 1)},
    // which renders as a single-column 3-row board.
    const std::vector<std::string> expectedTick1 = {"*", "*", "*"};
    const std::vector<std::string> expectedTick2 = {"***"};  // back to horizontal (period-2 oscillator)

    check(1, boards[0] == expectedTick0, "Tick 0: " + fmt(boards[0]));
    check(2, boards[1] == expectedTick1, "Tick 1: " + fmt(boards[1]));
    check(3, boards[2] == expectedTick2, "Tick 2: " + fmt(boards[2]));

    // Single live cell dies out completely within one tick.
    const auto deadBoards = simulate(std::vector<Cell>{Cell{5, 5}}, 1);
    check(4, deadBoards[0] == std::vector<std::string>{"*"}, "Tick 0: " + fmt(deadBoards[0]));
    check(5, deadBoards[1].empty(), "Tick 1 (died out): " + fmt(deadBoards[1]));

    // Empty starting board stays empty.
    const auto emptyBoards = simulate(std::vector<Cell>{}, 1);
    check(6, emptyBoards[0].empty() && emptyBoards[1].empty(), "Empty board stays empty");

    // Extra (Java): a 2x2 block is a still life.
    const CellSet block = {Cell{0, 0}, Cell{0, 1}, Cell{1, 0}, Cell{1, 1}};
    check(7, step(block) == block, "a 2x2 block is a still life");

    // Extra (Java): a glider moves one cell down and right every 4 ticks, including through negative coordinates.
    const CellSet glider = {Cell{-3, -2}, Cell{-2, -1}, Cell{-1, -3}, Cell{-1, -2}, Cell{-1, -1}};
    CellSet moved = glider;
    for (int i = 0; i < 4; i++) {
        moved = step(moved);
    }
    CellSet expectedGlider;
    for (const Cell& cell : glider) {
        expectedGlider.insert(Cell{cell.row + 1, cell.col + 1});
    }
    check(8, moved == expectedGlider, "a glider translates by (1, 1) after 4 ticks (negative coordinates work)");

    // Extra (Java): 200 seeded random 8x8 patterns match a dense-grid simulation for 5 ticks.
    JavaRandom rng(77);
    int32_t bad = 0;
    for (int round = 0; round < 200; round++) {
        CellSet start;
        for (int32_t r = 0; r < 8; r++) {
            for (int32_t c = 0; c < 8; c++) {
                if (rng.nextDouble() < 0.4) {
                    start.insert(Cell{r, c});
                }
            }
        }
        CellSet sparse = start;
        for (int i = 0; i < 5; i++) {
            sparse = step(sparse);
        }
        if (sparse != denseSteps(start, 5, 8, 8)) {
            bad++;
        }
    }
    check(9, bad == 0, std::format("200 seeded random patterns match a dense-grid oracle over 5 ticks | Bad: {}", bad));

    // Extra (Java): the render covers exactly the bounding box of the live cells.
    const std::vector<std::string> lShape = render(CellSet{Cell{2, 3}, Cell{4, 3}, Cell{4, 5}});
    check(10, lShape == std::vector<std::string>{"*..", "...", "*.*"}, "render shows only the bounding box | Got: " + fmt(lShape));

    return failures > 0 ? 1 : 0;
}
