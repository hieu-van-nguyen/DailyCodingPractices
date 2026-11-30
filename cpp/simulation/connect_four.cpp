/*
 * This problem was asked by Salesforce.
 *
 * Connect 4 is a game where opponents take turns dropping red or black
 * discs into a 7 x 6 vertically suspended grid. The game ends either when
 * one player creates a line of four consecutive discs of their color
 * (horizontally, vertically, or diagonally), or when there are no more
 * spots left in the grid.
 *
 * Design and implement Connect 4
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

/** java.util.Random: the exact 48-bit LCG, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    /** Uniform int in [0, bound), exactly as java.util.Random.nextInt(int). */
    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r;
                 static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound)
                                      + static_cast<uint32_t>(m)) < 0;
                 u = next(31)) {
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** A character matrix indexed [row][column] (Java char[][]). */
using Grid = std::vector<std::vector<char>>;

/**
 * A 7-column, 6-row game. Red moves first and the players alternate.
 *
 * State: grid[row][column], where row 0 is the BOTTOM row (discs fall to the lowest empty row, so each
 * column is filled upward), the player to move, the winner (std::nullopt until someone connects four), and a
 * move counter. drop(int) is the only way to change the game.
 *
 * A new disc can only complete a line that passes through it, so after each drop only the four lines through that
 * one cell are examined (counting the connected run in both directions), which keeps every move O(1) instead of
 * rescanning the whole board.
 */
class ConnectFour {
public:
    static constexpr char RED = 'R';
    static constexpr char BLACK = 'B';
    static constexpr char EMPTY = '.';

    /** Raised when a move is attempted after the game has ended. */
    class GameOver : public std::logic_error {
    public:
        explicit GameOver(const std::string& message) : std::logic_error(message) {}
    };

    static constexpr int32_t ROWS = 6;
    static constexpr int32_t COLUMNS = 7;
    static constexpr int32_t TO_WIN = 4;

    ConnectFour() {
        for (auto& row : grid_) {
            row.fill(EMPTY);
        }
    }

    /** A copy of the grid, indexed [row][column] with row 0 at the bottom. */
    Grid grid() const {
        Grid copy;
        for (const auto& row : grid_) {
            copy.emplace_back(row.begin(), row.end());
        }
        return copy;
    }

    char currentPlayer() const { return currentPlayer_; }

    /** The winner, or std::nullopt until someone connects four. */
    std::optional<char> winner() const { return winner_; }

    int32_t movesPlayed() const { return movesPlayed_; }

    bool isDraw() const { return !winner_.has_value() && movesPlayed_ == ROWS * COLUMNS; }

    bool isOver() const { return winner_.has_value() || isDraw(); }

    /** Columns that can still take a disc (none once the game is over). */
    std::vector<int32_t> validColumns() const {
        std::vector<int32_t> columns;
        if (isOver()) {
            return columns;
        }
        for (int32_t c = 0; c < COLUMNS; c++) {
            if (columnHeights_[idx(c)] < ROWS) {
                columns.push_back(c);
            }
        }
        return columns;
    }

    /**
     * Drops the current player's disc into column and returns the row it landed on. Throws
     * GameOver after the end, and std::invalid_argument for a column outside 0..6 or one that
     * is already full (the player keeps the turn after an invalid move).
     *
     * Time Complexity: O(1)
     * Space Complexity: O(1)
     */
    int32_t drop(int32_t column) {
        if (isOver()) {
            throw GameOver("the game is already over");
        }
        if (column < 0 || column >= COLUMNS) {
            throw std::invalid_argument("column must be between 0 and " + std::to_string(COLUMNS - 1));
        }
        const int32_t row = columnHeights_[idx(column)];
        if (row >= ROWS) {
            throw std::invalid_argument("column " + std::to_string(column) + " is full");
        }

        const char player = currentPlayer_;
        grid_[idx(row)][idx(column)] = player;
        columnHeights_[idx(column)]++;
        movesPlayed_++;

        if (connectsFour(row, column, player)) {
            winner_ = player;
        } else {
            currentPlayer_ = player == RED ? BLACK : RED;
        }
        return row;
    }

    /** The board as text, top row first, with column numbers underneath. */
    std::string render() const {
        std::string sb;
        for (int32_t r = ROWS - 1; r >= 0; r--) {
            sb.append(grid_[idx(r)].begin(), grid_[idx(r)].end());
            sb += '\n';
        }
        for (int32_t c = 0; c < COLUMNS; c++) {
            sb += std::to_string(c);
        }
        return sb;
    }

    /** Independent oracle: look for four in a row anywhere on a finished grid. */
    static bool hasFourByScanning(const Grid& grid, char player) {
        const auto rows = static_cast<int32_t>(grid.size());
        const auto columns = static_cast<int32_t>(grid[0].size());
        const std::array<std::array<int32_t, 2>, 4> lines = {{{0, 1}, {1, 0}, {1, 1}, {1, -1}}};
        for (int32_t r = 0; r < rows; r++) {
            for (int32_t c = 0; c < columns; c++) {
                for (const auto& line : lines) {
                    bool all = true;
                    for (int32_t k = 0; k < 4 && all; k++) {
                        const int32_t rr = r + line[0] * k;
                        const int32_t cc = c + line[1] * k;
                        all = rr >= 0 && rr < rows && cc >= 0 && cc < columns && grid[idx(rr)][idx(cc)] == player;
                    }
                    if (all) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

private:
    std::array<std::array<char, COLUMNS>, ROWS> grid_{};
    char currentPlayer_ = RED;
    std::optional<char> winner_;
    int32_t movesPlayed_ = 0;
    std::array<int32_t, COLUMNS> columnHeights_{};

    static std::size_t idx(int32_t i) { return static_cast<std::size_t>(i); }

    bool connectsFour(int32_t row, int32_t column, char player) const {
        const std::array<std::array<int32_t, 2>, 4> lines = {{{0, 1}, {1, 0}, {1, 1}, {1, -1}}};
        for (const auto& line : lines) {
            int32_t run = 1;
            for (int32_t direction = 1; direction >= -1; direction -= 2) {
                int32_t r = row + line[0] * direction;
                int32_t c = column + line[1] * direction;
                while (r >= 0 && r < ROWS && c >= 0 && c < COLUMNS && grid_[idx(r)][idx(c)] == player) {
                    run++;
                    r += line[0] * direction;
                    c += line[1] * direction;
                }
            }
            if (run >= TO_WIN) {
                return true;
            }
        }
        return false;
    }
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static ConnectFour play(const std::vector<int32_t>& columns) {
    ConnectFour game;
    for (const int32_t column : columns) {
        game.drop(column);
    }
    return game;
}

/** Java's String.valueOf(Character) for a nullable winner. */
static std::string fmt(const std::optional<char>& winner) {
    return winner ? std::string(1, *winner) : "null";
}

static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

static std::string fmt(const std::vector<std::string>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += values[i];
    }
    return out + "]";
}

/** Java's String.split("\n"): trailing empty strings are dropped. */
static std::vector<std::string> splitLines(const std::string& text) {
    std::vector<std::string> parts;
    std::string current;
    for (const char ch : text) {
        if (ch == '\n') {
            parts.push_back(current);
            current.clear();
        } else {
            current += ch;
        }
    }
    parts.push_back(current);
    while (!parts.empty() && parts.back().empty()) {
        parts.pop_back();
    }
    return parts;
}

int main() {
    constexpr char RED = ConnectFour::RED;
    constexpr char BLACK = ConnectFour::BLACK;

    ConnectFour game = play({0, 1, 0, 1, 0, 1});
    bool ok = !game.winner().has_value() && game.currentPlayer() == RED && game.movesPlayed() == 6;
    check(1, ok,
          "three each in two columns: no winner, Red to move | Got: winner=" + fmt(game.winner())
              + ", to move=" + std::string(1, game.currentPlayer()));

    game = play({0, 1, 0, 1, 0, 1, 0});
    ok = game.winner().has_value() && *game.winner() == RED && game.isOver() && !game.isDraw();
    check(2, ok, "vertical four wins for Red on move 7 | Got: " + fmt(game.winner()));

    game = play({0, 0, 1, 1, 2, 2, 3});
    check(3, game.winner().has_value() && *game.winner() == RED,
          "horizontal four along the bottom row | Got: " + fmt(game.winner()));

    game = play({0, 0, 1, 1, 3, 3, 2});
    check(4, game.winner().has_value() && *game.winner() == RED,
          "the last disc fills the middle of a horizontal line | Got: " + fmt(game.winner()));

    game = play({0, 1, 1, 2, 3, 2, 2, 3, 6, 3, 3});
    check(5, game.winner().has_value() && *game.winner() == RED && game.movesPlayed() == 11,
          "rising diagonal (/) | Got: " + fmt(game.winner()));

    game = play({6, 5, 5, 4, 3, 4, 4, 3, 0, 3, 3});
    check(6, game.winner().has_value() && *game.winner() == RED && game.movesPlayed() == 11,
          "falling diagonal (\\) | Got: " + fmt(game.winner()));

    // Black wins too: Red wastes moves while Black stacks column 1.
    game = play({0, 1, 2, 1, 4, 1, 6, 1});
    check(7, game.winner().has_value() && *game.winner() == BLACK, "Black can win | Got: " + fmt(game.winner()));

    // A full draw, found once by a backtracking search and checked here by the engine.
    const std::vector<int32_t> drawMoves = {2, 3, 1, 5, 0, 2, 4, 1, 2, 4, 2, 0, 1, 4, 3, 2, 5, 6, 6, 1, 5, 6, 2, 6, 6, 4,
                                            4, 5, 4, 1, 1, 3, 0, 0, 0, 0, 3, 3, 6, 3, 5, 5};
    game = play(drawMoves);
    ok = game.isDraw() && !game.winner().has_value() && game.movesPlayed() == 42 && game.validColumns().empty()
         && !ConnectFour::hasFourByScanning(game.grid(), RED) && !ConnectFour::hasFourByScanning(game.grid(), BLACK);
    check(8, ok, std::format("a full board with no four is a draw | Got: draw={}, moves={}", game.isDraw(), game.movesPlayed()));

    game = ConnectFour();
    std::vector<int32_t> rows;
    rows.push_back(game.drop(3));
    rows.push_back(game.drop(3));
    rows.push_back(game.drop(4));
    Grid cells = game.grid();
    ok = rows == std::vector<int32_t>{0, 1, 0} && cells[0][3] == RED && cells[1][3] == BLACK && cells[0][4] == RED;
    check(9, ok, "discs fall to the lowest free row | Got rows: " + fmt(rows));

    game = ConnectFour();
    for (int i = 0; i < 6; i++) {
        game.drop(0);                       // alternating R/B: no four in column 0
    }
    std::vector<std::string> results;
    for (const int32_t badColumn : {0, 7, -1}) {
        try {
            game.drop(badColumn);
            results.push_back("no error");
        } catch (const std::invalid_argument&) {
            results.push_back("IllegalArgumentException");
        }
    }
    ok = results == std::vector<std::string>{"IllegalArgumentException", "IllegalArgumentException",
                                             "IllegalArgumentException"}
         && game.currentPlayer() == RED && game.movesPlayed() == 6;
    check(10, ok, "full or out-of-range columns raise IllegalArgumentException and keep the turn | Got: " + fmt(results));

    game = play({0, 1, 0, 1, 0, 1, 0});
    try {
        game.drop(2);
        check(11, false, "move after the game ended | Expected: GameOver");
    } catch (const ConnectFour::GameOver&) {
        check(11, true, "move after the game ended raises GameOver");
    }

    game = ConnectFour();
    game.drop(3);
    game.drop(3);
    const std::vector<std::string> topDown = splitLines(game.render());
    ok = topDown.size() == 7 && topDown[topDown.size() - 2] == "...R..." && topDown[topDown.size() - 3] == "...B..."
         && topDown[topDown.size() - 1] == "0123456";
    check(12, ok, "render shows the bottom row last, above the column numbers");

    JavaRandom rng(41);
    int32_t mismatches = 0;
    int32_t wins = 0;
    int32_t draws = 0;
    for (int32_t g = 0; g < 300; g++) {
        game = ConnectFour();
        while (!game.isOver()) {
            const char mover = game.currentPlayer();
            const std::vector<int32_t> valid = game.validColumns();
            game.drop(valid[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(valid.size())))]);
            // The incremental winner check must agree with a full-board scan after every move.
            const char other = mover == RED ? BLACK : RED;
            const bool moverWon = game.winner().has_value() && *game.winner() == mover;
            if (moverWon != ConnectFour::hasFourByScanning(game.grid(), mover)
                || ConnectFour::hasFourByScanning(game.grid(), other)) {
                mismatches++;
                break;
            }
        }
        if (game.winner().has_value()) {
            wins++;
        } else {
            draws++;
        }
    }
    ok = mismatches == 0 && wins > 0;
    check(13, ok,
          std::format("300 seeded random games: incremental win detection equals a full-board scan after every move "
                      "| Outcomes: {{win={}, draw={}}}",
                      wins, draws));

    return failures > 0 ? 1 : 0;
}
