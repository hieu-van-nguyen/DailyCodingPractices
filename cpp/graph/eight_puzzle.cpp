/*
 * This problem was asked by Airbnb.
 *
 * An 8-puzzle is a game played on a 3 x 3 board of tiles, with the ninth tile
 * missing. The remaining tiles are labeled 1 through 8 but shuffled randomly.
 * Tiles may slide horizontally or vertically into an empty space, but may not
 * be removed from the board.
 *
 * Design a class to represent the board, and find a series of steps to bring
 * the board to the state [[1, 2, 3], [4, 5, 6], [7, 8, None]].
 *
 * (In C++ the board is a vector<vector<optional<int32_t>>> and std::nullopt stands for the empty space:
 * [[1, 2, 3], [4, 5, 6], [7, 8, null]].)
 */

#include <algorithm>
#include <array>
#include <concepts>
#include <cstdint>
#include <cstdlib>
#include <deque>
#include <format>
#include <iostream>
#include <numeric>
#include <optional>
#include <queue>
#include <set>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <unordered_map>
#include <vector>

// Formats values the way Java's toString does: [1, 2, 3] for lists and sets, null for nullopt.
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

/**
 * A 3 x 3 sliding-tile board, immutable once built. rows is a 3 x 3 array holding the numbers 1-8
 * exactly once and one nullopt for the empty space, the same format as the prompt's goal
 * [[1, 2, 3], [4, 5, 6], [7, 8, null]]. Internally the board is a flat array read row by row, with 0 standing
 * for the empty space.
 */
class EightPuzzle {
public:
    static constexpr size_t SIZE = 3;
    static constexpr size_t CELLS = SIZE * SIZE;
    using Tiles = std::array<int32_t, CELLS>;
    using Rows = std::vector<std::vector<std::optional<int32_t>>>;

    static constexpr Tiles GOAL_FLAT = {1, 2, 3, 4, 5, 6, 7, 8, 0};

    /** Builds a board; anything but a 3 x 3 arrangement of 1-8 once each plus one nullopt throws std::invalid_argument. */
    explicit EightPuzzle(const Rows& rows) {
        bool ok = rows.size() == SIZE;
        Tiles flat{};
        std::array<bool, CELLS> seen{};
        for (size_t r = 0; ok && r < SIZE; r++) {
            if (rows[r].size() != SIZE) {
                ok = false;
                break;
            }
            for (size_t c = 0; c < SIZE; c++) {
                const int32_t tile = rows[r][c].value_or(0);
                if (tile < 0 || tile >= static_cast<int32_t>(CELLS) || seen[static_cast<size_t>(tile)]) {
                    ok = false;
                    break;
                }
                seen[static_cast<size_t>(tile)] = true;
                flat[r * SIZE + c] = tile;
            }
        }
        if (!ok) {
            throw std::invalid_argument("the board must be 3 x 3 with the tiles 1-8 once each and one null");
        }
        tiles_ = flat;
    }

    /**
     * Internal constructor for an already-valid flat arrangement (0 = empty space). Public here only because the
     * test suite below lives outside the class (in Java main() is a member).
     */
    static EightPuzzle fromFlat(const Tiles& flat) {
        return EightPuzzle(flat, Trusted{});
    }

    /** The goal board in the input format (a fresh value each call). */
    static Rows goal() {
        return Rows{{1, 2, 3}, {4, 5, 6}, {7, 8, std::nullopt}};
    }

    /** The board in the input format (a new value, nullopt for the empty space). */
    Rows rows() const {
        Rows result(SIZE, std::vector<std::optional<int32_t>>(SIZE));
        for (size_t r = 0; r < SIZE; r++) {
            for (size_t c = 0; c < SIZE; c++) {
                const int32_t tile = tiles_[r * SIZE + c];
                if (tile != 0) {
                    result[r][c] = tile;
                }
            }
        }
        return result;
    }

    bool operator==(const EightPuzzle& other) const = default;

    /** Same as Java's Arrays.hashCode on the flat tiles (wrapping 32-bit arithmetic). */
    int32_t hashCode() const {
        uint32_t h = 1;
        for (const int32_t tile : tiles_) {
            h = 31U * h + static_cast<uint32_t>(tile);
        }
        return static_cast<int32_t>(h);
    }

    std::string toString() const {
        return "EightPuzzle(" + fmt(rows()) + ")";
    }

    bool isGoal() const {
        return tiles_ == GOAL_FLAT;
    }

    /**
     * Sliding a tile sideways never changes the order of the tiles read row by row, and sliding one up or down
     * moves it past exactly two others, which flips the count of out-of-order pairs (inversions) by an even
     * amount. So the parity of the inversions never changes, and on a board of odd width the goal (zero
     * inversions) is reachable exactly when the number of inversions is even. (The empty space is left out of
     * the count.)
     */
    bool isSolvable() const {
        int32_t inversions = 0;
        for (size_t i = 0; i < tiles_.size(); i++) {
            for (size_t j = i + 1; j < tiles_.size(); j++) {
                if (tiles_[i] != 0 && tiles_[j] != 0 && tiles_[i] > tiles_[j]) {
                    inversions++;
                }
            }
        }
        return inversions % 2 == 0;
    }

    /** A legal move: the tile that slides into the empty space and the board that results (defined below). */
    struct Move;

    /** The legal moves as (tile, resulting board): each tile next to the empty space may slide into it. */
    std::vector<Move> moves() const;

    /** Returns the board after sliding tile into the empty space; std::invalid_argument if it is not next to it. */
    EightPuzzle slide(int32_t tile) const;

    /** Applies a series of steps, each the number of the tile to slide, and returns the final board. */
    EightPuzzle apply(const std::vector<int32_t>& steps) const;

    /**
     * Finds a SHORTEST series of steps to the goal with A* search. Each step is the number of the tile that
     * slides into the empty space; the list is empty when the board is already solved, and nullopt if the board
     * is unsolvable (half of all shuffles are: see isSolvable()).
     *
     * A* always expands the state with the smallest (steps so far + estimate of the steps left). The
     * estimate is the sum over tiles of their Manhattan distance to their goal square, which never
     * overestimates (each step moves one tile by one square), so the first time the goal is taken from the
     * queue the route is optimal. The hardest boards need 31 steps; the search stays quick because the
     * estimate prunes the 181440 reachable boards heavily.
     *
     * Time Complexity: O(b^d) states in the worst case, far fewer in practice
     * Space Complexity: O(states visited)
     */
    std::optional<std::vector<int32_t>> solve() const;

    /**
     * Independent oracle: a plain breadth-first search from the goal over every board that can be reached by
     * sliding. Returns {packed flat tiles: fewest steps} (keys are the base-9 packing used internally; see
     * keyOf()). Moves are reversible, so this equals the distance TO the goal.
     */
    static std::unordered_map<int32_t, int32_t> allDistancesFromGoal();

    /** The key of a board in the map returned by allDistancesFromGoal(). */
    static int32_t keyOf(const EightPuzzle& board) {
        return encode(board.tiles_);
    }

    /** Inverse of the base-9 packing (public for the test suite, like fromFlat). */
    static Tiles decode(int32_t key) {
        Tiles flat{};
        for (size_t i = flat.size(); i-- > 0;) {
            flat[i] = key % 9;
            key /= 9;
        }
        return flat;
    }

private:
    struct Trusted {};

    Tiles tiles_{};

    EightPuzzle(const Tiles& flat, Trusted) : tiles_(flat) {}

    static int32_t manhattan(const Tiles& tiles) {
        int32_t total = 0;
        for (size_t index = 0; index < tiles.size(); index++) {
            const int32_t tile = tiles[index];
            if (tile != 0) {
                const int32_t goalRow = (tile - 1) / static_cast<int32_t>(SIZE);
                const int32_t goalCol = (tile - 1) % static_cast<int32_t>(SIZE);
                total += std::abs(static_cast<int32_t>(index / SIZE) - goalRow)
                         + std::abs(static_cast<int32_t>(index % SIZE) - goalCol);
            }
        }
        return total;
    }

    /** Packs a flat board into one int (base 9, 9^9 fits easily) for use as a map key. */
    static int32_t encode(const Tiles& flat) {
        int32_t key = 0;
        for (const int32_t tile : flat) {
            key = key * 9 + tile;
        }
        return key;
    }
};

struct EightPuzzle::Move {
    int32_t tile;
    EightPuzzle board;
};

// Java's instanceof/equals(Object) with a String is impossible to even write in C++: a board never compares equal
// to a different type, which is checked at compile time.
static_assert(!std::equality_comparable_with<EightPuzzle, std::string>);

std::vector<EightPuzzle::Move> EightPuzzle::moves() const {
    size_t blank = 0;
    while (tiles_[blank] != 0) {
        blank++;
    }
    const int32_t r = static_cast<int32_t>(blank / SIZE);
    const int32_t c = static_cast<int32_t>(blank % SIZE);
    std::vector<Move> result;
    static constexpr int32_t steps[4][2] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
    const int32_t size = static_cast<int32_t>(SIZE);
    for (const auto& step : steps) {
        const int32_t nr = r + step[0];
        const int32_t nc = c + step[1];
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
            const size_t other = static_cast<size_t>(nr * size + nc);
            Tiles next = tiles_;
            next[blank] = next[other];
            next[other] = 0;
            result.push_back(Move{tiles_[other], fromFlat(next)});
        }
    }
    return result;
}

EightPuzzle EightPuzzle::slide(int32_t tile) const {
    for (const Move& move : moves()) {
        if (move.tile == tile) {
            return move.board;
        }
    }
    throw std::invalid_argument("tile " + std::to_string(tile) + " cannot move: it is not next to the empty space");
}

EightPuzzle EightPuzzle::apply(const std::vector<int32_t>& steps) const {
    EightPuzzle board = *this;
    for (const int32_t tile : steps) {
        board = board.slide(tile);
    }
    return board;
}

namespace {

struct Node {
    int32_t priority;
    int32_t cost;
    int32_t counter;
    EightPuzzle::Tiles tiles;
};

struct Came {
    int32_t previousKey;
    int32_t tile;
};

// Min-heap order: priority, then cost, then counter (std::priority_queue is a max-heap, so "greater").
struct NodeAfter {
    bool operator()(const Node& a, const Node& b) const {
        if (a.priority != b.priority) {
            return a.priority > b.priority;
        }
        if (a.cost != b.cost) {
            return a.cost > b.cost;
        }
        return a.counter > b.counter;
    }
};

}  // namespace

std::optional<std::vector<int32_t>> EightPuzzle::solve() const {
    if (!isSolvable()) {
        return std::nullopt;
    }
    int32_t counter = 0;
    const int32_t startKey = encode(tiles_);
    const int32_t goalKey = encode(GOAL_FLAT);
    std::unordered_map<int32_t, int32_t> bestCost;
    bestCost[startKey] = 0;
    std::unordered_map<int32_t, Came> cameFrom;
    std::priority_queue<Node, std::vector<Node>, NodeAfter> queue;
    queue.push(Node{manhattan(tiles_), 0, counter, tiles_});
    while (!queue.empty()) {
        const Node node = queue.top();
        queue.pop();
        int32_t key = encode(node.tiles);
        if (key == goalKey) {
            std::vector<int32_t> path;
            auto came = cameFrom.find(key);
            while (came != cameFrom.end()) {
                path.push_back(came->second.tile);
                key = came->second.previousKey;
                came = cameFrom.find(key);
            }
            std::reverse(path.begin(), path.end());
            return path;
        }
        if (node.cost > bestCost.at(key)) {
            continue;
        }
        for (const Move& move : fromFlat(node.tiles).moves()) {
            const int32_t newCost = node.cost + 1;
            const int32_t nextKey = encode(move.board.tiles_);
            auto known = bestCost.find(nextKey);
            if (known == bestCost.end() || newCost < known->second) {
                bestCost[nextKey] = newCost;
                cameFrom[nextKey] = Came{key, move.tile};
                counter++;
                queue.push(Node{newCost + manhattan(move.board.tiles_), newCost, counter, move.board.tiles_});
            }
        }
    }
    return std::nullopt;
}

std::unordered_map<int32_t, int32_t> EightPuzzle::allDistancesFromGoal() {
    std::unordered_map<int32_t, int32_t> distance;
    distance[encode(GOAL_FLAT)] = 0;
    std::deque<Tiles> queue;
    queue.push_back(GOAL_FLAT);
    while (!queue.empty()) {
        const Tiles current = queue.front();
        queue.pop_front();
        const int32_t currentDistance = distance.at(encode(current));
        for (const Move& move : fromFlat(current).moves()) {
            const int32_t key = encode(move.board.tiles_);
            if (!distance.contains(key)) {
                distance[key] = currentDistance + 1;
                queue.push_back(move.board.tiles_);
            }
        }
    }
    return distance;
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

// Collections.shuffle(list, rnd): for i from size down to 2, swap(i - 1, nextInt(i)).
template <typename T>
static void shuffle(std::vector<T>& list, JavaRandom& rnd) {
    for (size_t i = list.size(); i > 1; i--) {
        const size_t j = static_cast<size_t>(rnd.nextInt(static_cast<int32_t>(i)));
        std::swap(list[i - 1], list[j]);
    }
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    using Rows = EightPuzzle::Rows;
    using Move = EightPuzzle::Move;
    constexpr std::nullopt_t nul = std::nullopt;

    EightPuzzle goal(EightPuzzle::goal());
    check(1, goal.isGoal() && goal.solve()->empty() && goal.rows() == EightPuzzle::goal(),
          "the goal board needs no steps and prints back in the input format");

    EightPuzzle board(Rows{{1, 2, 3}, {4, 5, 6}, {7, nul, 8}});
    check(2, board.solve() == std::vector<int32_t>{8},
          std::format("one slide away: tile 8 moves right | Got: {}", fmt(board.solve())));

    board = EightPuzzle(Rows{{1, 2, 3}, {4, 5, 6}, {8, 7, nul}});
    check(3, !board.isSolvable() && !board.solve().has_value(),
          std::format("swapping two tiles of the goal gives an unsolvable board | Got: {}", fmt(board.solve())));

    board = EightPuzzle(Rows{{1, 2, 3}, {4, nul, 6}, {7, 5, 8}});
    std::optional<std::vector<int32_t>> steps = board.solve();
    check(4, steps.has_value() && steps->size() == 2 && board.apply(*steps).isGoal(),
          std::format("a two-step board | Got: {}", fmt(steps)));

    std::vector<std::string> errors;
    const std::vector<Rows> malformed = {
        Rows{{1, 2, 3}, {4, 5, 6}, {7, 8, 9}},
        Rows{{1, 2}, {3, nul}},
        Rows{{1, 2, 3}, {4, 5, 6}, {7, 8, 8}},
        Rows{{1, 2, 3}, {4, 5, 6}, {7, nul, nul}},
    };
    for (const Rows& bad : malformed) {
        try {
            const EightPuzzle accepted(bad);
            (void)accepted;
            errors.push_back(fmt(bad));
        } catch (const std::invalid_argument&) {
            // rejected as required
        }
    }
    check(5, errors.empty(), std::format("malformed boards raise IllegalArgumentException | Accepted: {}", fmt(errors)));

    board = EightPuzzle(Rows{{1, 2, 3}, {4, 5, 6}, {7, nul, 8}});
    try {
        board.slide(1);
        check(6, false, "sliding a tile that is not next to the empty space | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(6, true, "sliding a tile that is not next to the empty space raises IllegalArgumentException");
    }

    const std::unordered_map<int32_t, int32_t> distance = EightPuzzle::allDistancesFromGoal();
    int32_t maxDistance = 0;
    for (const auto& entry : distance) {
        maxDistance = std::max(maxDistance, entry.second);
    }
    check(7, distance.size() == 181440 && maxDistance == 31,
          std::format("oracle sanity: 181440 = 9!/2 reachable boards, the farthest 31 steps away | Got: {} boards, max {}",
                      distance.size(), maxDistance));

    JavaRandom rng(131);
    std::vector<std::vector<int32_t>> badShuffles;
    for (int round = 0; round < 3000; round++) {
        std::vector<int32_t> shuffled(9);
        std::iota(shuffled.begin(), shuffled.end(), 0);
        shuffle(shuffled, rng);
        EightPuzzle::Tiles flat{};
        for (size_t i = 0; i < 9; i++) {
            flat[i] = shuffled[i];
        }
        const EightPuzzle shuffledBoard = EightPuzzle::fromFlat(flat);
        if (shuffledBoard.isSolvable() != distance.contains(EightPuzzle::keyOf(shuffledBoard))) {
            badShuffles.push_back(shuffled);
        }
    }
    const std::vector<std::vector<int32_t>> firstBad(badShuffles.begin(),
                                                     badShuffles.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, badShuffles.size())));
    check(8, badShuffles.empty(),
          std::format("the inversion-parity rule agrees with true reachability on 3000 random shuffles | Bad: {}",
                      fmt(firstBad)));

    std::vector<std::string> badWalks;
    std::set<int32_t> lengths;
    for (int round = 0; round < 40; round++) {
        EightPuzzle walker = goal;
        std::optional<int32_t> previous;
        const int32_t walkLength = 5 + rng.nextInt(36);
        for (int32_t step = 0; step < walkLength; step++) {
            std::vector<Move> options;
            for (const Move& move : walker.moves()) {
                if (!previous.has_value() || move.tile != *previous) {
                    options.push_back(move);
                }
            }
            const Move chosen = options[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(options.size())))];
            previous = chosen.tile;
            walker = chosen.board;
        }
        const std::optional<std::vector<int32_t>> found = walker.solve();
        if (!found.has_value()) {
            badWalks.push_back(walker.toString());
            continue;
        }
        lengths.insert(static_cast<int32_t>(found->size()));
        if (static_cast<int32_t>(found->size()) != distance.at(EightPuzzle::keyOf(walker)) || !walker.apply(*found).isGoal()) {
            badWalks.push_back(walker.toString());
        }
    }
    check(9, badWalks.empty() && lengths.size() > 5,
          std::format("40 boards scrambled by random walks: A* finds a legal series of exactly the shortest length "
                      "(lengths seen: {}) | Bad: {}",
                      fmt(lengths), fmt(badWalks)));

    // Java takes the first HashMap entry at distance 31; any such board works, so take the smallest key (deterministic).
    int32_t hardestKey = -1;
    for (const auto& entry : distance) {
        if (entry.second == 31 && (hardestKey == -1 || entry.first < hardestKey)) {
            hardestKey = entry.first;
        }
    }
    const EightPuzzle hardest = EightPuzzle::fromFlat(EightPuzzle::decode(hardestKey));
    const std::optional<std::vector<int32_t>> hardSteps = hardest.solve();
    check(10, hardSteps.has_value() && hardSteps->size() == 31 && hardest.apply(*hardSteps).isGoal(),
          std::format("a hardest-possible board is solved in its true minimum of 31 steps | Got: {}",
                      hardSteps.has_value() ? fmt(hardSteps->size()) : std::string("null")));

    // Extra checks: value semantics and immutability (replaces Python's __eq__/__hash__/__repr__ checks).
    Rows input = {{1, 2, 3}, {4, 5, 6}, {7, nul, 8}};
    const EightPuzzle a(input);
    input[0][0] = 99;
    Rows out = a.rows();
    out[0][0] = 77;
    const EightPuzzle b(Rows{{1, 2, 3}, {4, 5, 6}, {7, nul, 8}});
    check(11,
          a == b && a.hashCode() == b.hashCode() && !(a == goal) && a.rows()[0][0] == 1 && a.slide(8).isGoal()
              && a.toString().contains("[7, null, 8]"),
          "boards have value equality and are immutable (the input and rows() arrays are copies)");

    return failures > 0 ? 1 : 0;
}
