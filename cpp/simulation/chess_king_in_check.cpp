/*
 * This problem was asked by Oracle.
 *
 * You are presented with an 8 by 8 matrix representing the positions of
 * pieces on a chess board. The only pieces on the board are the black king
 * and various white pieces. Given this matrix, determine whether the king is
 * in check.
 *
 * For details on how each piece moves, see here.
 *
 * For example, given the following matrix:
 *
 * ...K....
 * ........
 * .B......
 * ......P.
 * .......R
 * ..N.....
 * ........
 * .....Q..
 *
 * You should return True, since the bishop is attacking the king diagonally
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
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

/** Collections.shuffle(list, rnd): for i from size down to 2, swap(i - 1, rnd.nextInt(i)). */
template <typename T>
static void shuffle(std::vector<T>& list, JavaRandom& rnd) {
    for (auto i = static_cast<int32_t>(list.size()); i > 1; i--) {
        std::swap(list[static_cast<std::size_t>(i - 1)], list[static_cast<std::size_t>(rnd.nextInt(i))]);
    }
}

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/** A board as 8 strings of 8 characters (Java String[]). */
using Board = std::vector<std::string>;
/** A board as a character matrix (Java char[][]). */
using CharGrid = std::vector<std::vector<char>>;

static constexpr std::array<std::array<int32_t, 2>, 8> KNIGHT_JUMPS = {
    {{-2, -1}, {-2, 1}, {-1, -2}, {-1, 2}, {1, -2}, {1, 2}, {2, -1}, {2, 1}}};
static constexpr std::array<std::array<int32_t, 2>, 4> STRAIGHT = {{{-1, 0}, {1, 0}, {0, -1}, {0, 1}}};
static constexpr std::array<std::array<int32_t, 2>, 4> DIAGONAL = {{{-1, -1}, {-1, 1}, {1, -1}, {1, 1}}};

static bool inside(int32_t r, int32_t c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
}

/** Cell accessor: indices are always checked with inside() first. */
template <typename Grid>
static char cellAt(const Grid& board, int32_t r, int32_t c) {
    return board[static_cast<std::size_t>(r)][static_cast<std::size_t>(c)];
}

static CharGrid toGrid(const Board& board) {
    CharGrid grid(board.size());
    for (std::size_t i = 0; i < board.size(); i++) {
        grid[i] = std::vector<char>(board[i].begin(), board[i].end());
    }
    return grid;
}

static void validateShape(const CharGrid& board) {
    if (board.size() != 8) {
        throw std::invalid_argument("board must be 8 x 8");
    }
    for (const std::vector<char>& row : board) {
        if (row.size() != 8) {
            throw std::invalid_argument("board must be 8 x 8");
        }
    }
}

/** First non-empty cell met walking from the king in the given direction, or '.' if there is none. */
static char firstPiece(const CharGrid& board, int32_t kingRow, int32_t kingCol, int32_t dRow, int32_t dCol) {
    int32_t r = kingRow + dRow;
    int32_t c = kingCol + dCol;
    while (inside(r, c)) {
        if (cellAt(board, r, c) != '.') {
            return cellAt(board, r, c);
        }
        r += dRow;
        c += dCol;
    }
    return '.';
}

/**
 * Look outwards from the black king instead of from every white piece. If a piece attacks the king, the king
 * can "see" that piece along the same line or jump, so check:
 * - the four straight directions: the first piece met must be a rook or queen;
 * - the four diagonals: the first piece met must be a bishop or queen;
 * - the eight knight jumps: a white knight on any of those squares;
 * - the two squares a white pawn would attack from.
 * Pieces block each other, so only the FIRST piece in a sliding direction counts.
 *
 * Board: 8 rows of 8 characters; '.' is empty, 'K' is the black king, and white pieces are 'P' pawn,
 * 'N' knight, 'B' bishop, 'R' rook, 'Q' queen. (There is no white king on this board.) Row 0 is the top, the
 * side the black pieces start on, so White's pawns advance towards row 0 and capture diagonally forward: a
 * white pawn at (r, c) attacks (r - 1, c - 1) and (r - 1, c + 1). Hence a pawn threatens the king from the
 * square diagonally BELOW it, not from above.
 *
 * Throws std::invalid_argument unless the board is 8 x 8 with exactly one king.
 *
 * Time Complexity: O(1) (a fixed 8 x 8 board)
 * Space Complexity: O(1)
 */
static bool isInCheck(const CharGrid& board) {
    validateShape(board);
    int32_t kingRow = -1;
    int32_t kingCol = -1;
    int32_t kings = 0;
    for (int32_t r = 0; r < 8; r++) {
        for (int32_t c = 0; c < 8; c++) {
            if (cellAt(board, r, c) == 'K') {
                kings++;
                kingRow = r;
                kingCol = c;
            }
        }
    }
    if (kings != 1) {
        throw std::invalid_argument("board must contain exactly one king");
    }

    for (const auto& d : STRAIGHT) {
        const char piece = firstPiece(board, kingRow, kingCol, d[0], d[1]);
        if (piece == 'R' || piece == 'Q') {
            return true;
        }
    }
    for (const auto& d : DIAGONAL) {
        const char piece = firstPiece(board, kingRow, kingCol, d[0], d[1]);
        if (piece == 'B' || piece == 'Q') {
            return true;
        }
    }
    for (const auto& d : KNIGHT_JUMPS) {
        const int32_t r = kingRow + d[0];
        const int32_t c = kingCol + d[1];
        if (inside(r, c) && cellAt(board, r, c) == 'N') {
            return true;
        }
    }
    for (int32_t dCol = -1; dCol <= 1; dCol += 2) {
        const int32_t r = kingRow + 1;                       // a white pawn below the king attacks upwards
        const int32_t c = kingCol + dCol;
        if (inside(r, c) && cellAt(board, r, c) == 'P') {
            return true;
        }
    }
    return false;
}

/** Same as isInCheck(const CharGrid&) for a board given as 8 strings of 8 characters. */
static bool isInCheck(const Board& board) {
    return isInCheck(toGrid(board));
}

static void slide(const CharGrid& board, std::set<int32_t>& attacked, int32_t r, int32_t c,
                  const std::array<std::array<int32_t, 2>, 4>& directions) {
    for (const auto& d : directions) {
        int32_t rr = r + d[0];
        int32_t cc = c + d[1];
        while (inside(rr, cc)) {
            attacked.insert(rr * 8 + cc);
            if (cellAt(board, rr, cc) != '.') {
                break;
            }
            rr += d[0];
            cc += d[1];
        }
    }
}

/**
 * Independent oracle: project attacks FROM every white piece (the opposite direction to isInCheck) and return
 * the set of attacked squares, each encoded as row * 8 + column.
 */
static std::set<int32_t> attackedSquares(const Board& board) {
    const CharGrid grid = toGrid(board);
    std::set<int32_t> attacked;
    for (int32_t r = 0; r < 8; r++) {
        for (int32_t c = 0; c < 8; c++) {
            switch (cellAt(grid, r, c)) {
                case 'R':
                    slide(grid, attacked, r, c, STRAIGHT);
                    break;
                case 'B':
                    slide(grid, attacked, r, c, DIAGONAL);
                    break;
                case 'Q':
                    slide(grid, attacked, r, c, STRAIGHT);
                    slide(grid, attacked, r, c, DIAGONAL);
                    break;
                case 'N':
                    for (const auto& d : KNIGHT_JUMPS) {
                        if (inside(r + d[0], c + d[1])) {
                            attacked.insert((r + d[0]) * 8 + c + d[1]);
                        }
                    }
                    break;
                case 'P':
                    for (int32_t dc = -1; dc <= 1; dc += 2) {
                        if (r - 1 >= 0 && inside(r - 1, c + dc)) {
                            attacked.insert((r - 1) * 8 + c + dc);
                        }
                    }
                    break;
                default:
                    break;
            }
        }
    }
    return attacked;
}

static bool inCheckByProjection(const Board& board) {
    for (int32_t r = 0; r < 8; r++) {
        for (int32_t c = 0; c < 8; c++) {
            if (cellAt(board, r, c) == 'K') {
                return attackedSquares(board).contains(r * 8 + c);
            }
        }
    }
    throw NoSuchElementException("no king on the board");
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString / List.toString for strings: [a, b, c]. */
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

/** makeBoard("K44 B21") -> a board with the pieces placed; each token is a symbol, a row digit, a column digit. */
static Board makeBoard(const std::string& placements) {
    Board grid(8, std::string(8, '.'));
    std::size_t pos = 0;
    while (pos < placements.size()) {
        while (pos < placements.size() && placements[pos] == ' ') {
            pos++;
        }
        const std::size_t start = pos;
        while (pos < placements.size() && placements[pos] != ' ') {
            pos++;
        }
        if (pos > start) {
            const std::string token = placements.substr(start, pos - start);
            grid[static_cast<std::size_t>(token[1] - '0')][static_cast<std::size_t>(token[2] - '0')] = token[0];
        }
    }
    return grid;
}

struct Case {
    std::string name;
    Board board;
    bool expected;
};

int main() {
    const Board promptBoard = {"...K....",
                               "........",
                               ".B......",
                               "......P.",
                               ".......R",
                               "..N.....",
                               "........",
                               ".....Q.."};
    check(1, isInCheck(promptBoard), "prompt example: the bishop attacks along the diagonal | Expected: true");

    Board withoutBishop(8);
    for (std::size_t r = 0; r < 8; r++) {
        withoutBishop[r] = promptBoard[r];
        for (char& ch : withoutBishop[r]) {
            if (ch == 'B') {
                ch = '.';
            }
        }
    }
    check(2, !isInCheck(withoutBishop), "the same board with the bishop removed is not check | Expected: false");

    const std::vector<Case> cases = {
        {"rook on the same file", makeBoard("K44 R04"), true},
        {"rook on the same rank", makeBoard("K44 R40"), true},
        {"rook blocked by a pawn", makeBoard("K44 R40 P42"), false},
        {"queen on a diagonal", makeBoard("K44 Q77"), true},
        {"queen blocked by a knight", makeBoard("K44 Q77 N55"), false},
        {"bishop on a file does not attack", makeBoard("K44 B04"), false},
        {"rook on a diagonal does not attack", makeBoard("K44 R22"), false},
        {"knight jump", makeBoard("K44 N23"), true},
        {"knight one square off", makeBoard("K44 N22"), false},
        {"pawn below-left attacks", makeBoard("K33 P42"), true},
        {"pawn below-right attacks", makeBoard("K33 P44"), true},
        {"pawn above does not attack (it moves up the board)", makeBoard("K33 P22"), false},
        {"pawn directly below does not attack", makeBoard("K33 P43"), false},
        {"king in a corner, queen far away on the file", makeBoard("K00 Q70"), true},
        {"only a king", makeBoard("K00"), false},
        {"second piece behind a blocker does not count", makeBoard("K44 N46 R47"), false},
    };
    int number = 2;
    for (const Case& testCase : cases) {
        number++;
        const bool result = isInCheck(testCase.board);
        const bool expected = testCase.expected;
        check(number, result == expected,
              std::format("{} | Expected: {}, Got: {}", testCase.name, expected, result));
    }

    std::vector<std::string> notRejected;
    const Board shortBoard(7, "........");
    const std::vector<std::string> badNames = {"no king", "two kings", "short board"};
    const std::vector<Board> badBoards = {makeBoard("R00"), makeBoard("K00 K77"), shortBoard};
    for (std::size_t i = 0; i < badBoards.size(); i++) {
        try {
            isInCheck(badBoards[i]);
            notRejected.push_back(badNames[i]);
        } catch (const std::invalid_argument&) {
            // rejected as required
        }
    }
    number++;
    check(number, notRejected.empty(),
          "malformed boards raise IllegalArgumentException | Not rejected: " + fmt(notRejected));

    number++;
    JavaRandom rng(95);
    std::vector<Board> bad;
    int32_t checks = 0;
    int32_t safe = 0;
    const std::string pieces = "PNBRQ";
    for (int32_t round = 0; round < 3000; round++) {
        Board board(8, std::string(8, '.'));
        std::vector<int32_t> squares;
        for (int32_t s = 0; s < 64; s++) {
            squares.push_back(s);
        }
        shuffle(squares, rng);
        const int32_t count = 2 + rng.nextInt(7);                       // 2..8 pieces
        board[static_cast<std::size_t>(squares[0] / 8)][static_cast<std::size_t>(squares[0] % 8)] = 'K';
        for (int32_t s = 1; s < count; s++) {
            const auto square = static_cast<std::size_t>(squares[static_cast<std::size_t>(s)]);
            board[square / 8][square % 8] = pieces[static_cast<std::size_t>(rng.nextInt(5))];
        }
        const bool result = isInCheck(board);
        if (result) {
            checks++;
        } else {
            safe++;
        }
        if (result != inCheckByProjection(board)) {
            bad.push_back(board);
        }
    }
    const bool ok = bad.empty() && checks > 300 && safe > 300;
    check(number, ok,
          std::format("3000 seeded random boards: looking out from the king equals projecting every piece's attacks "
                      "({} check, {} not) | Bad: {}",
                      checks, safe, bad.empty() ? std::string("[]") : fmt(bad.front())));

    return failures > 0 ? 1 : 0;
}
