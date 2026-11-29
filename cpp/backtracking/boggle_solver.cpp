/*
 * This problem was asked by Facebook.
 *
 * Boggle is a game played on a 4 x 4 grid of letters. The goal is to find
 * as many words as possible that can be formed by a sequence of adjacent
 * letters in the grid, using each cell at most once. Given a game board and
 * a dictionary of valid words, implement a Boggle solver.
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

// Letters are handled as bytes (the boards and dictionaries here are ASCII).

namespace {

const std::array<std::array<int32_t, 2>, 8> NEIGHBOURS = {
    {{-1, -1}, {-1, 0}, {-1, 1}, {0, -1}, {0, 1}, {1, -1}, {1, 0}, {1, 1}}};

using Grid = std::vector<std::vector<char>>;

struct TrieNode {
    std::unordered_map<char, TrieNode*> children;
    std::optional<std::string> word;  // set when a dictionary word ends here
};

Grid toGrid(const std::vector<std::string>& board) {
    Grid grid;
    grid.reserve(board.size());
    for (const std::string& row : board) {
        grid.emplace_back(row.begin(), row.end());
    }
    return grid;
}

bool inside(const Grid& board, int32_t r, int32_t c) {
    return r >= 0 && static_cast<size_t>(r) < board.size() && c >= 0 && static_cast<size_t>(c) < board[0].size();
}

void search(const Grid& board, std::vector<std::vector<bool>>& onPath, std::set<std::string>& found, int32_t r,
            int32_t c, const TrieNode* node) {
    const auto it = node->children.find(board[static_cast<size_t>(r)][static_cast<size_t>(c)]);
    if (it == node->children.end()) {
        return;
    }
    const TrieNode* child = it->second;
    if (child->word.has_value()) {
        found.insert(*child->word);
    }
    onPath[static_cast<size_t>(r)][static_cast<size_t>(c)] = true;
    for (const auto& d : NEIGHBOURS) {
        const int32_t nr = r + d[0];
        const int32_t nc = c + d[1];
        if (inside(board, nr, nc) && !onPath[static_cast<size_t>(nr)][static_cast<size_t>(nc)]) {
            search(board, onPath, found, nr, nc, child);
        }
    }
    onPath[static_cast<size_t>(r)][static_cast<size_t>(c)] = false;
}

bool extend(const Grid& board, const std::string& word, std::vector<std::vector<bool>>& used, int32_t r, int32_t c,
            size_t index) {
    if (board[static_cast<size_t>(r)][static_cast<size_t>(c)] != word[index]) {
        return false;
    }
    if (index == word.size() - 1) {
        return true;
    }
    used[static_cast<size_t>(r)][static_cast<size_t>(c)] = true;
    bool result = false;
    for (const auto& d : NEIGHBOURS) {
        const int32_t nr = r + d[0];
        const int32_t nc = c + d[1];
        if (inside(board, nr, nc) && !used[static_cast<size_t>(nr)][static_cast<size_t>(nc)] &&
            extend(board, word, used, nr, nc, index + 1)) {
            result = true;
            break;
        }
    }
    used[static_cast<size_t>(r)][static_cast<size_t>(c)] = false;
    return result;
}

}  // namespace

/**
 * Same as the std::vector<std::string> version, for a board given as a grid of single letters.
 */
std::vector<std::string> solveBoggle(const std::vector<std::vector<char>>& board,
                                     const std::vector<std::string>& dictionary, int32_t minLength = 1) {
    TrieNode root;
    std::vector<std::unique_ptr<TrieNode>> arena;  // owns every trie node below the root
    for (const std::string& word : dictionary) {
        if (!word.empty() && word.size() >= static_cast<size_t>(minLength < 0 ? 0 : minLength)) {
            TrieNode* node = &root;
            for (const char letter : word) {
                TrieNode*& slot = node->children[letter];
                if (slot == nullptr) {
                    arena.push_back(std::make_unique<TrieNode>());
                    slot = arena.back().get();
                }
                node = slot;
            }
            node->word = word;
        }
    }

    const size_t rows = board.size();
    const size_t columns = rows > 0 ? board[0].size() : 0;
    for (const std::vector<char>& row : board) {
        if (row.size() != columns) {
            throw std::invalid_argument("all board rows must have the same length");
        }
    }
    std::set<std::string> found;
    std::vector<std::vector<bool>> onPath(rows, std::vector<bool>(columns, false));
    for (size_t r = 0; r < rows; r++) {
        for (size_t c = 0; c < columns; c++) {
            search(board, onPath, found, static_cast<int32_t>(r), static_cast<int32_t>(c), &root);
        }
    }
    return std::vector<std::string>(found.begin(), found.end());
}

/**
 * Build a trie of the dictionary, then run a depth-first search from every cell. The trie is what makes this
 * fast: a path is abandoned the moment its letters are no longer a prefix of any dictionary word, instead of
 * exploring every possible path. Adjacent means any of the 8 surrounding cells (diagonals included, as in real
 * Boggle), a cell is used at most once per word (marked while on the current path), and each distinct word is
 * reported once however many paths spell it.
 *
 * <p>`board` is a vector of equal-length strings (any rectangular size; a ragged board throws
 * std::invalid_argument, Java's IllegalArgumentException). Words shorter than `minLength` are ignored (real
 * Boggle uses 3; the default of 1 leaves the dictionary in charge). Empty words are never found.
 * The result is a sorted list.
 *
 * <p>Time Complexity: O(cells * 8^L) in the worst case for the longest word length L, but pruned heavily by
 * the trie in practice
 * <p>Space Complexity: O(total dictionary letters + L)
 */
std::vector<std::string> solveBoggle(const std::vector<std::string>& board,
                                     const std::vector<std::string>& dictionary, int32_t minLength = 1) {
    return solveBoggle(toGrid(board), dictionary, minLength);
}

/** Independent oracle: is this one word spelled by some path? (Plain DFS per word, no trie.) */
bool wordOnBoard(const std::vector<std::vector<char>>& board, const std::string& word) {
    if (word.empty()) {
        return false;
    }
    std::vector<std::vector<bool>> used(board.size(), std::vector<bool>(board.empty() ? 0 : board[0].size(), false));
    for (size_t r = 0; r < board.size(); r++) {
        for (size_t c = 0; c < board[0].size(); c++) {
            if (extend(board, word, used, static_cast<int32_t>(r), static_cast<int32_t>(c), 0)) {
                return true;
            }
        }
    }
    return false;
}

bool wordOnBoard(const std::vector<std::string>& board, const std::string& word) {
    return wordOnBoard(toGrid(board), word);
}

// --- Test Suite ---

// Java's java.util.Random 48-bit LCG, so the seeded tests reproduce Java's exact streams.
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
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            const uint32_t sum = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(sum) >= 0) {
                break;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List.toString / Arrays.toString form: [a, b, c]
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (size_t i = 0; i < items.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += items[i];
    }
    out += "]";
    return out;
}

static std::string randomWord(JavaRandom& rng, int32_t length) {
    std::string word;
    for (int32_t i = 0; i < length; i++) {
        word.push_back("abc"[rng.nextInt(3)]);
    }
    return word;
}

int main() {
    const std::vector<std::string> board = {"oaan",
                                            "etae",
                                            "ihkr",
                                            "iflv"};

    std::vector<std::string> result = solveBoggle(board, {"oath", "pea", "eat", "rain"});
    check(1, result == std::vector<std::string>{"eat", "oath"},
          std::format("4x4 board, two of four words are on it | Expected: [eat, oath], Got: {}", fmt(result)));

    result = solveBoggle(board, {"tat"});
    check(2, result.empty(), std::format("a cell cannot be reused (there is only one t) | Got: {}", fmt(result)));

    result = solveBoggle(board, {"aaa", "aaaa"});
    check(3, result == std::vector<std::string>{"aaa"},
          std::format("three mutually adjacent a's allow aaa but not aaaa | Got: {}", fmt(result)));

    result = solveBoggle(board, {"oath", "oath", "oa"});
    check(4, result == std::vector<std::string>{"oa", "oath"},
          std::format("duplicates reported once; a word and its prefix both count | Got: {}", fmt(result)));

    result = solveBoggle(board, {"oa", "oath", "eat"}, 3);
    check(5, result == std::vector<std::string>{"eat", "oath"},
          std::format("minLength=3 drops 'oa' | Got: {}", fmt(result)));

    const std::vector<std::string> noWords;
    check(6, solveBoggle(std::vector<std::string>{}, {"a"}).empty() && solveBoggle(board, noWords).empty(),
          "empty board or empty dictionary");

    const std::vector<std::vector<char>> twoByTwo = {{'a', 'b'}, {'c', 'd'}};
    result = solveBoggle(twoByTwo, {"abdc", "acdb", "ad", "ac", "bc", "abcd"});
    check(7, result == std::vector<std::string>{"abcd", "abdc", "ac", "acdb", "ad", "bc"},
          std::format("2x2 board: every cell is adjacent to every other, diagonals included | Got: {}", fmt(result)));

    JavaRandom rng(46);
    std::vector<std::string> bad;
    for (int round = 0; round < 200; round++) {
        const int32_t rows = 1 + rng.nextInt(4);
        const int32_t columns = 1 + rng.nextInt(4);
        std::vector<std::string> grid;
        for (int32_t r = 0; r < rows; r++) {
            grid.push_back(randomWord(rng, columns));
        }
        std::vector<std::string> words;  // insertion-ordered set (Java LinkedHashSet)
        for (int i = 0; i < 12; i++) {
            const int32_t length = 1 + rng.nextInt(5);
            std::string word = randomWord(rng, length);
            bool present = false;
            for (const std::string& existing : words) {
                if (existing == word) {
                    present = true;
                    break;
                }
            }
            if (!present) {
                words.push_back(std::move(word));
            }
        }
        std::set<std::string> expected;
        for (const std::string& w : words) {
            if (wordOnBoard(grid, w)) {
                expected.insert(w);
            }
        }
        if (solveBoggle(grid, words) != std::vector<std::string>(expected.begin(), expected.end())) {
            bad.push_back(std::format("{} {}", fmt(grid), fmt(words)));
        }
    }
    check(8, bad.empty(),
          std::format("200 seeded random boards match a per-word DFS oracle | Bad: {}", bad.empty() ? "[]" : bad[0]));

    return failures > 0 ? 1 : 0;
}
