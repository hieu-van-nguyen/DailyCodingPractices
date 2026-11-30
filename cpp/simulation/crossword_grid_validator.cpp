/*
 * This problem was asked by Palantir.
 *
 * A typical American-style crossword puzzle grid is an N x N matrix with
 * black and white squares, which obeys the following rules:
 *
 * Every white square must be part of an "across" word and a "down" word.
 * No word can be fewer than three letters long.
 * Every white square must be reachable from every other white square.
 * The grid is rotationally symmetric (for example, the colors of the top left
 * and bottom right squares must match).
 * Write a program to determine whether a given matrix qualifies as a
 * crossword grid.
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <variant>
#include <vector>

/** java.util.Random: the exact 48-bit LCG so seeded streams reproduce Java's. */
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
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        } else {
            int32_t u = r;
            while (true) {
                r = u % bound;
                if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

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

static constexpr char BLACK = '#';

/** A cell of any type (Java Object): a string, an int or a char. */
using GridCell = std::variant<std::string, int32_t, char>;

/** white[r][c] is true for a white square. */
using WhiteGrid = std::vector<std::vector<bool>>;

// --- adapters: BLACK ('#') is a black square and anything else is a white one ---

template <typename IsBlack>
static WhiteGrid whiteFrom(std::size_t n, const std::vector<std::size_t>& rowLengths, IsBlack isBlack) {
    for (std::size_t length : rowLengths) {
        if (length != n) {
            throw std::invalid_argument("the grid must be square");
        }
    }
    WhiteGrid white(n, std::vector<bool>(n, false));
    for (std::size_t r = 0; r < n; r++) {
        for (std::size_t c = 0; c < n; c++) {
            white[r][c] = !isBlack(r, c);
        }
    }
    return white;
}

static WhiteGrid toWhite(const std::vector<std::string>& grid) {
    std::vector<std::size_t> lengths(grid.size());
    for (std::size_t i = 0; i < grid.size(); i++) {
        lengths[i] = grid[i].size();
    }
    return whiteFrom(grid.size(), lengths, [&grid](std::size_t r, std::size_t c) { return grid[r][c] == BLACK; });
}

static WhiteGrid toWhite(const std::vector<std::vector<char>>& grid) {
    std::vector<std::size_t> lengths(grid.size());
    for (std::size_t i = 0; i < grid.size(); i++) {
        lengths[i] = grid[i].size();
    }
    return whiteFrom(grid.size(), lengths, [&grid](std::size_t r, std::size_t c) { return grid[r][c] == BLACK; });
}

static WhiteGrid toWhite(const std::vector<std::vector<GridCell>>& grid) {
    std::vector<std::size_t> lengths(grid.size());
    for (std::size_t i = 0; i < grid.size(); i++) {
        lengths[i] = grid[i].size();
    }
    return whiteFrom(grid.size(), lengths, [&grid](std::size_t r, std::size_t c) {
        const GridCell& cell = grid[r][c];
        if (const auto* text = std::get_if<std::string>(&cell)) {
            if (*text == "#") {
                return true;
            }
        }
        if (const auto* letter = std::get_if<char>(&cell)) {
            return *letter == BLACK;
        }
        return false;
    });
}

/**
 * The grid is N strings of N cells; BLACK ('#') is a black square and anything else is a white one. The four
 * rules become:
 * <ol>
 * <li>Across and down words: a white square's across word is the run of white squares around it in its row, its
 * down word the run in its column, and each must be 3 or more squares long. A run of 1 is not a word (the
 * square would lack an across or a down word entirely) and a run of 2 is a word that is too short. So every
 * white square must sit in a horizontal run AND a vertical run of length at least 3, which covers the first two
 * rules together.</li>
 * <li>Connectivity: a flood fill from any white square must reach all the white squares (moving up, down,
 * left, right).</li>
 * <li>Rotational symmetry: cell (r, c) and cell (N-1-r, N-1-c) have the same colour, a 180 degree turn.</li>
 * </ol>
 * A grid that is not square throws std::invalid_argument. An empty grid has no squares to violate
 * any rule and is valid; an all-black grid has no white squares and is valid too (there is nothing to connect
 * or fill).
 *
 * Time Complexity: O(N^2)
 * Space Complexity: O(N^2)
 */
static bool isValidCrossword(const WhiteGrid& white) {
    const std::size_t n = white.size();

    for (std::size_t r = 0; r < n; r++) {                               // rule 4: 180 degree symmetry
        for (std::size_t c = 0; c < n; c++) {
            if (white[r][c] != white[n - 1 - r][n - 1 - c]) {
                return false;
            }
        }
    }

    std::vector<std::vector<int32_t>> across(n, std::vector<int32_t>(n, 0));   // length of the run each cell belongs to
    std::vector<std::vector<int32_t>> down(n, std::vector<int32_t>(n, 0));
    for (std::size_t r = 0; r < n; r++) {
        std::size_t c = 0;
        while (c < n) {
            if (!white[r][c]) {
                c++;
                continue;
            }
            std::size_t end = c;
            while (end < n && white[r][end]) {
                end++;
            }
            for (std::size_t k = c; k < end; k++) {
                across[r][k] = static_cast<int32_t>(end - c);
            }
            c = end;
        }
    }
    for (std::size_t c = 0; c < n; c++) {
        std::size_t r = 0;
        while (r < n) {
            if (!white[r][c]) {
                r++;
                continue;
            }
            std::size_t end = r;
            while (end < n && white[end][c]) {
                end++;
            }
            for (std::size_t k = r; k < end; k++) {
                down[k][c] = static_cast<int32_t>(end - r);
            }
            r = end;
        }
    }
    int32_t whiteCount = 0;
    bool haveFirst = false;
    std::size_t first = 0;
    for (std::size_t r = 0; r < n; r++) {
        for (std::size_t c = 0; c < n; c++) {
            if (white[r][c]) {
                if (across[r][c] < 3 || down[r][c] < 3) {               // rules 1 and 2
                    return false;
                }
                if (!haveFirst) {
                    first = r * n + c;
                    haveFirst = true;
                }
                whiteCount++;
            }
        }
    }

    if (whiteCount > 0) {                                               // rule 3: connected
        std::vector<std::vector<bool>> seen(n, std::vector<bool>(n, false));
        std::deque<std::pair<std::size_t, std::size_t>> queue;
        seen[first / n][first % n] = true;
        queue.emplace_back(first / n, first % n);
        int32_t reached = 1;
        const std::array<std::pair<int32_t, int32_t>, 4> steps{{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}};
        const int32_t size = static_cast<int32_t>(n);
        while (!queue.empty()) {
            const auto cell = queue.front();
            queue.pop_front();
            for (const auto& [dr, dc] : steps) {
                const int32_t nr = static_cast<int32_t>(cell.first) + dr;
                const int32_t nc = static_cast<int32_t>(cell.second) + dc;
                if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
                    const auto ur = static_cast<std::size_t>(nr);
                    const auto uc = static_cast<std::size_t>(nc);
                    if (white[ur][uc] && !seen[ur][uc]) {
                        seen[ur][uc] = true;
                        reached++;
                        queue.emplace_back(ur, uc);
                    }
                }
            }
        }
        if (reached != whiteCount) {
            return false;
        }
    }
    return true;
}

bool isValidCrossword(const std::vector<std::string>& grid) {
    return isValidCrossword(toWhite(grid));
}

bool isValidCrossword(const std::vector<std::vector<char>>& grid) {
    return isValidCrossword(toWhite(grid));
}

/** Cells of any type: only the string "#" or the character '#' is black, so letters or numbers are white. */
bool isValidCrossword(const std::vector<std::vector<GridCell>>& grid) {
    return isValidCrossword(toWhite(grid));
}

/** Each slot is {lineIndex, startPosition, length}: a maximal run of non-black characters in a line. */
struct Slot {
    std::size_t line;
    std::size_t position;
    std::size_t length;
};

static std::vector<Slot> slots(const std::vector<std::string>& lines) {
    std::vector<Slot> found;
    for (std::size_t index = 0; index < lines.size(); index++) {
        std::size_t position = 0;
        std::size_t start = 0;
        const std::string& line = lines[index];
        // split on BLACK keeping trailing empty pieces (Java split with limit -1)
        while (true) {
            const std::size_t hash = line.find(BLACK, start);
            const std::string piece = line.substr(start, hash == std::string::npos ? std::string::npos : hash - start);
            if (!piece.empty()) {
                found.push_back({index, position, piece.size()});
            }
            position += piece.size() + 1;
            if (hash == std::string::npos) {
                break;
            }
            start = hash + 1;
        }
    }
    return found;
}

/**
 * Independent oracle: extract the actual words (maximal runs of white squares, found by splitting each row and
 * column string on black squares), and check the rules on those words and on the cells.
 */
static bool isValidCrosswordByWords(const WhiteGrid& whiteCells) {
    const std::size_t n = whiteCells.size();
    std::vector<std::string> rows(n);
    std::vector<std::string> cols(n);
    for (std::size_t r = 0; r < n; r++) {
        std::string sb;
        for (std::size_t c = 0; c < n; c++) {
            sb += whiteCells[r][c] ? '.' : BLACK;
        }
        rows[r] = sb;
    }
    for (std::size_t c = 0; c < n; c++) {
        std::string sb;
        for (std::size_t r = 0; r < n; r++) {
            sb += rows[r][c];
        }
        cols[c] = sb;
    }

    const std::vector<Slot> across = slots(rows);
    const std::vector<Slot> down = slots(cols);
    for (const std::vector<Slot>* list : {&across, &down}) {
        for (const Slot& slot : *list) {
            if (slot.length < 3) {
                return false;
            }
        }
    }
    std::set<std::size_t> coveredAcross;
    for (const Slot& slot : across) {
        for (std::size_t c = slot.position; c < slot.position + slot.length; c++) {
            coveredAcross.insert(slot.line * n + c);
        }
    }
    std::set<std::size_t> coveredDown;
    for (const Slot& slot : down) {
        for (std::size_t r = slot.position; r < slot.position + slot.length; r++) {
            coveredDown.insert(r * n + slot.line);
        }
    }
    std::set<std::size_t> white;
    for (std::size_t r = 0; r < n; r++) {
        for (std::size_t c = 0; c < n; c++) {
            if (rows[r][c] == '.') {
                white.insert(r * n + c);
            }
        }
    }
    if (white != coveredAcross || white != coveredDown) {
        return false;
    }
    for (std::size_t r = 0; r < n; r++) {
        for (std::size_t c = 0; c < n; c++) {
            if ((rows[r][c] == '.') != (rows[n - 1 - r][n - 1 - c] == '.')) {
                return false;
            }
        }
    }
    if (!white.empty()) {                                               // connectivity by repeatedly growing a region
        std::set<std::size_t> region;
        region.insert(*white.begin());
        bool grew = true;
        const int32_t size = static_cast<int32_t>(n);
        while (grew) {
            grew = false;
            const std::vector<std::size_t> snapshot(region.begin(), region.end());
            for (std::size_t cell : snapshot) {
                const int32_t r = static_cast<int32_t>(cell / n);
                const int32_t c = static_cast<int32_t>(cell % n);
                const std::array<std::pair<int32_t, int32_t>, 4> neighbours{{{r + 1, c}, {r - 1, c}, {r, c + 1}, {r, c - 1}}};
                for (const auto& [nr, nc] : neighbours) {
                    if (nr < 0 || nr >= size || nc < 0 || nc >= size) {
                        continue;
                    }
                    const std::size_t code = static_cast<std::size_t>(nr) * n + static_cast<std::size_t>(nc);
                    if (white.contains(code) && !region.contains(code)) {
                        region.insert(code);
                        grew = true;
                    }
                }
            }
        }
        if (region != white) {
            return false;
        }
    }
    return true;
}

bool isValidCrosswordByWords(const std::vector<std::string>& grid) {
    return isValidCrosswordByWords(toWhite(grid));
}

bool isValidCrosswordByWords(const std::vector<std::vector<char>>& grid) {
    return isValidCrosswordByWords(toWhite(grid));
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

static std::vector<std::string> repeat(const std::string& row, std::size_t times) {
    return std::vector<std::string>(times, row);
}

struct CrosswordCase {
    std::string description;
    std::vector<std::string> grid;
    bool expected;
};

int main() {
    const std::vector<CrosswordCase> testCases = {
        {"empty grid", {}, true},
        {"a single black square", {"#"}, true},
        {"a single white square (a word of length 1)", {"."}, false},
        {"3 x 3 all white", {"...", "...", "..."}, true},
        {"5 x 5 all white", repeat(".....", 5), true},
        {"2 x 2 all white (words of length 2)", {"..", ".."}, false},
        {"5 x 5 with a black centre: runs of length 2", {".....", ".....", "..#..", ".....", "....."}, false},
        {"5 x 5 with all four corners black: symmetric, every run has 3 squares",
            {"#...#", ".....", ".....", ".....", "#...#"}, true},
        {"a symmetric 7 x 7 pattern with black squares",
            {"...#...", ".......", ".......", "##...##", ".......", ".......", "...#..."}, true},
        {"a white square isolated in a black wall has runs of length 1",
            {"...#...", "...#...", "...#...", "###.###", "...#...", "...#...", "...#..."}, false},
        {"not symmetric", {"#....", ".....", ".....", ".....", "....."}, false},
        {"four 3 x 3 blocks cut apart by a black cross: symmetric, all runs are 3 long, but not connected",
            {"...#...", "...#...", "...#...", "#######", "...#...", "...#...", "...#..."}, false},
        {"all black 3 x 3", {"###", "###", "###"}, true},
        {"a column of black squares making two 3-wide blocks, 7 x 7 split", repeat(".#.#.#.", 7), false},
    };
    int number = 0;
    for (const CrosswordCase& testCase : testCases) {
        number++;
        const bool expected = testCase.expected;
        const bool result = isValidCrossword(testCase.grid);
        const bool oracle = isValidCrosswordByWords(testCase.grid);
        check(number, result == expected && oracle == expected,
            std::format("{} | Expected: {}, Got: {}, word-extraction oracle: {}", testCase.description, expected, result, oracle));
    }

    number++;
    std::vector<std::string> errors;
    const std::vector<std::vector<std::string>> nonSquare = {{"...", ".."}, {"....", "....", "...."}};
    for (const auto& bad : nonSquare) {
        try {
            isValidCrossword(bad);
            errors.push_back(fmt(bad));
        } catch (const std::invalid_argument&) {
            // rejected as required
        }
    }
    check(number, errors.empty(), "non-square grids raise IllegalArgumentException");

    number++;
    std::vector<std::vector<GridCell>> letters;
    for (const char* row : {"abc", "def", "ghi"}) {
        std::vector<GridCell> cells;
        for (const char* p = row; *p != '\0'; ++p) {
            cells.emplace_back(std::string(1, *p));
        }
        letters.push_back(cells);
    }
    const std::vector<std::vector<GridCell>> numbers(
        3, std::vector<GridCell>(3, GridCell{std::in_place_type<int32_t>, 0}));
    check(number, isValidCrossword(letters) && isValidCrossword(numbers),
        "any non-'#' cell is white, so letters or numbers work too");

    number++;
    JavaRandom rng(157);
    std::vector<std::string> badGrids;
    int32_t validCount = 0;
    int32_t invalidCount = 0;
    for (int round = 0; round < 4000; round++) {
        const std::size_t n = static_cast<std::size_t>(1 + rng.nextInt(8));
        std::vector<std::vector<char>> grid(n, std::vector<char>(n, '.'));
        for (std::size_t r = 0; r < n; r++) {
            for (std::size_t c = 0; c < n; c++) {
                grid[r][c] = rng.nextDouble() < 0.15 ? BLACK : '.';
            }
        }
        if (rng.nextDouble() < 0.8) {                                    // make it symmetric most of the time
            for (std::size_t r = 0; r < n; r++) {
                for (std::size_t c = 0; c < n; c++) {
                    grid[n - 1 - r][n - 1 - c] = grid[r][c];
                }
            }
        }
        const bool result = isValidCrossword(grid);
        if (result) {
            validCount++;
        } else {
            invalidCount++;
        }
        if (result != isValidCrosswordByWords(grid)) {
            std::vector<std::string> rows;
            for (const auto& row : grid) {
                rows.emplace_back(row.begin(), row.end());
            }
            badGrids.push_back(fmt(rows));
        }
    }
    const bool ok = badGrids.empty() && validCount > 100 && invalidCount > 100;
    check(number, ok,
        std::format("4000 seeded random grids match the word-extraction oracle ({} valid, {} invalid) | Bad: {}",
            validCount, invalidCount, badGrids.empty() ? std::string("[]") : "[" + badGrids.front() + "]"));

    return failures > 0 ? 1 : 0;
}
