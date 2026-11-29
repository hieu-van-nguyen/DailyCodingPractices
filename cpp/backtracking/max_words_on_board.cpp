/*
 * This problem was asked by Google.
 *
 * You are given an N by N matrix of random letters and a dictionary of words.
 * Find the maximum number of words that can be packed on the board from the
 * given dictionary.
 *
 * A word is considered to be able to be packed on the board if:
 *
 * - It can be found in the dictionary
 * - It can be constructed from untaken letters by other words found so far on
 *   the board
 * - The letters are adjacent to each other (vertically and horizontally, not
 *   diagonally).
 * - Each tile can be visited only once by any word.
 *
 * For example, given the following dictionary:
 *
 * { 'eat', 'rain', 'in', 'rat' }
 *
 * and matrix:
 *
 * [['e', 'a', 'n'],
 *  ['t', 't', 'i'],
 *  ['a', 'r', 'a']]
 *
 * Your function should return 3, since we can make the words 'eat', 'in', and
 * 'rat' without them touching each other. We could have alternatively made
 * 'eat' and 'rain', but that would be incorrect since that's only 2 words.
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

using Board = std::vector<std::vector<char>>;

namespace {

/** Java's exact java.util.Random 48-bit LCG (only the parts this file needs). */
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
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); with int wrap-around.
            int32_t u = r;
            while (true) {
                r = u % bound;
                const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(probe) >= 0) {
                    break;
                }
                u = next(31);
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

/**
 * Small in-file stand-in for the non-negative java.math.BigInteger bitmasks the Java code uses: an
 * arbitrary-width bitset (little-endian 64-bit words, no trailing zero words, so equality and ordering are the
 * numeric ones) so any board size works. Only setBit / testBit / and / or / signum / compareTo are needed.
 */
class BitMask {
public:
    BitMask setBit(int32_t index) const {
        BitMask copy = *this;
        const size_t word = static_cast<size_t>(index) / 64;
        if (copy.words_.size() <= word) {
            copy.words_.resize(word + 1, 0);
        }
        copy.words_[word] |= uint64_t{1} << (index % 64);
        return copy;
    }

    bool testBit(int32_t index) const {
        const size_t word = static_cast<size_t>(index) / 64;
        return word < words_.size() && ((words_[word] >> (index % 64)) & 1U) != 0;
    }

    // (this AND other).signum() == 0
    bool disjointFrom(const BitMask& other) const {
        const size_t common = std::min(words_.size(), other.words_.size());
        for (size_t i = 0; i < common; ++i) {
            if ((words_[i] & other.words_[i]) != 0) {
                return false;
            }
        }
        return true;
    }

    BitMask orWith(const BitMask& other) const {
        BitMask result = words_.size() >= other.words_.size() ? *this : other;
        const size_t common = std::min(words_.size(), other.words_.size());
        for (size_t i = 0; i < common; ++i) {
            result.words_[i] = words_[i] | other.words_[i];
        }
        return result;
    }

    friend bool operator<(const BitMask& a, const BitMask& b) {
        if (a.words_.size() != b.words_.size()) {
            return a.words_.size() < b.words_.size();
        }
        for (size_t i = a.words_.size(); i-- > 0;) {
            if (a.words_[i] != b.words_[i]) {
                return a.words_[i] < b.words_[i];
            }
        }
        return false;
    }

private:
    std::vector<uint64_t> words_;
};

constexpr std::array<std::array<int32_t, 2>, 4> DIRECTIONS = {{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}};

void extend(const Board& board, const std::string& word, std::set<BitMask>& found, int32_t r, int32_t c,
            size_t index, const BitMask& maskIn) {
    if (board[r][c] != word[index]) {
        return;
    }
    const int32_t n = static_cast<int32_t>(board.size());
    const BitMask mask = maskIn.setBit(r * n + c);
    if (index == word.size() - 1) {
        found.insert(mask);
        return;
    }
    for (const auto& d : DIRECTIONS) {
        const int32_t nr = r + d[0];
        const int32_t nc = c + d[1];
        if (nr >= 0 && nr < n && nc >= 0 && nc < n && !mask.testBit(nr * n + nc)) {
            extend(board, word, found, nr, nc, index + 1, mask);
        }
    }
}

/**
 * Every distinct set of cells (as a BitMask, so any board size works) on which `word` can be
 * traced by a path of adjacent tiles, each used once.
 */
std::set<BitMask> placements(const Board& board, const std::string& word) {
    const int32_t n = static_cast<int32_t>(board.size());
    std::set<BitMask> found;
    for (int32_t r = 0; r < n; ++r) {
        for (int32_t c = 0; c < n; ++c) {
            extend(board, word, found, r, c, 0, BitMask());
        }
    }
    return found;
}

struct State {
    int32_t index;
    BitMask taken;

    friend bool operator<(const State& a, const State& b) {
        if (a.index != b.index) {
            return a.index < b.index;
        }
        return a.taken < b.taken;
    }
};

int32_t best(const std::vector<std::vector<BitMask>>& wordsWithOptions, std::map<State, int32_t>& memo,
             int32_t index, const BitMask& taken) {
    if (index == static_cast<int32_t>(wordsWithOptions.size())) {
        return 0;
    }
    const State key{index, taken};
    const auto cached = memo.find(key);
    if (cached != memo.end()) {
        return cached->second;
    }
    int32_t result = best(wordsWithOptions, memo, index + 1, taken);
    for (const BitMask& mask : wordsWithOptions[static_cast<size_t>(index)]) {
        if (mask.disjointFrom(taken)) {
            result = std::max(result, 1 + best(wordsWithOptions, memo, index + 1, taken.orWith(mask)));
        }
    }
    memo[key] = result;
    return result;
}

class BoardSearch {
public:
    BoardSearch(const Board& board, int32_t n, const std::vector<std::string>& words)
        : board_(board), n_(n), words_(words),
          taken_(static_cast<size_t>(n), std::vector<bool>(static_cast<size_t>(n), false)) {}

    int32_t best = 0;

    void go(size_t i, int32_t count) {
        best = std::max(best, count);
        if (i == words_.size()) {
            return;
        }
        go(i + 1, count);
        for (int32_t r = 0; r < n_; ++r) {
            for (int32_t c = 0; c < n_; ++c) {
                placeWord(words_[i], 0, r, c, [this, i, count] { go(i + 1, count + 1); });
            }
        }
    }

    void placeWord(const std::string& word, size_t index, int32_t r, int32_t c,
                   const std::function<void()>& continuation) {
        if (board_[r][c] != word[index] || taken_[r][c]) {
            return;
        }
        taken_[r][c] = true;
        if (index == word.size() - 1) {
            continuation();
        } else {
            for (const auto& d : DIRECTIONS) {
                const int32_t nr = r + d[0];
                const int32_t nc = c + d[1];
                if (nr >= 0 && nr < n_ && nc >= 0 && nc < n_) {
                    placeWord(word, index + 1, nr, nc, continuation);
                }
            }
        }
        taken_[r][c] = false;
    }

private:
    const Board& board_;
    int32_t n_;
    const std::vector<std::string>& words_;
    std::vector<std::vector<bool>> taken_;
};

}  // namespace

/**
 * Two steps. First find, for every dictionary word, every distinct group of tiles it can occupy (a path of
 * horizontally/vertically adjacent tiles, no tile twice), recorded as a bitmask over the n*n tiles. Second,
 * pick the largest set of words with pairwise DISJOINT tiles: a set-packing search over the words, branching
 * for each word on "skip it" or "place it on any placement that avoids the tiles already taken", memoised on
 * (word index, taken tiles). Each dictionary word is used at most once (the prompt counts distinct words from
 * the dictionary).
 *
 * `board` is a square grid of single characters (a non-square board throws std::invalid_argument, Java's
 * IllegalArgumentException); the dictionary is any collection of words (duplicates collapse). Empty words are
 * ignored. Letters match exactly (case-sensitive).
 *
 * The packing is NP-hard in general, so the worst case is exponential; it is fast for the board sizes
 * this puzzle is posed on.
 *
 * Time Complexity: exponential in the number of words in the worst case
 * Space Complexity: O(states memoised)
 */
static int32_t maxWordsPacked(const Board& board, const std::vector<std::string>& dictionary) {
    const size_t n = board.size();
    for (const std::vector<char>& row : board) {
        if (row.size() != n) {
            throw std::invalid_argument("the board must be square");
        }
    }
    std::vector<std::vector<BitMask>> wordsWithOptions;
    for (const std::string& word : std::set<std::string>(dictionary.begin(), dictionary.end())) {
        if (!word.empty()) {
            const std::set<BitMask> options = placements(board, word);
            if (!options.empty()) {
                wordsWithOptions.emplace_back(options.begin(), options.end());
            }
        }
    }
    std::map<State, int32_t> memo;
    return best(wordsWithOptions, memo, 0, BitMask());
}

/**
 * Independent oracle that works on the board itself rather than on precomputed placements: for each word in
 * turn, either skip it or trace it on the CURRENT set of free tiles (marking tiles taken, backing out on
 * failure) and continue with the remaining words.
 */
static int32_t maxWordsByBoardSearch(const Board& board, const std::vector<std::string>& dictionary) {
    const int32_t n = static_cast<int32_t>(board.size());
    std::vector<std::string> words;
    for (const std::string& word : std::set<std::string>(dictionary.begin(), dictionary.end())) {
        if (!word.empty()) {
            words.push_back(word);
        }
    }
    BoardSearch search(board, n, words);
    search.go(0, 0);
    return search.best;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's toString forms: [a, b] for collections, Arrays.deepToString for the grid.
template <typename T>
static std::string fmt(const T& value) {
    return std::format("{}", value);
}

template <typename T>
static std::string fmt(const std::vector<T>& list) {
    std::string out = "[";
    for (size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(list[i]);
    }
    return out + "]";
}

template <typename T>
static std::string fmt(const std::set<T>& values) {
    std::string out = "[";
    bool first = true;
    for (const T& value : values) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += fmt(value);
    }
    return out + "]";
}

template <class E, class F>
static bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    } catch (...) {
        return false;
    }
    return false;
}

int main() {
    using Words = std::vector<std::string>;

    const Board board = {{'e', 'a', 'n'}, {'t', 't', 'i'}, {'a', 'r', 'a'}};
    const Words dictionary = {"eat", "rain", "in", "rat"};
    const int32_t result = maxWordsPacked(board, dictionary);
    check(1, result == 3,
          std::format("prompt example: eat, in and rat fit together; eat + rain only gives 2 | Expected: 3, Got: {}",
                      result));

    check(2, maxWordsPacked(board, Words{"eat", "rain"}) == 2,
          "eat and rain do fit together (2 words), so the answer is 2 here");
    check(3, maxWordsPacked(board, Words{"rain"}) == 1 && maxWordsPacked(board, Words{"xyz"}) == 0 &&
                 maxWordsPacked(board, Words{}) == 0,
          "one word, an absent word, an empty dictionary");
    const Board single = {{'a'}};
    check(4, maxWordsPacked(single, Words{"a"}) == 1 && maxWordsPacked(single, Words{"a", "aa"}) == 1,
          "a 1 x 1 board");
    const Board allA = {{'a', 'a'}, {'a', 'a'}};
    check(5, maxWordsPacked(allA, Words{"a", "aa", "aaa", "aaaa"}) == 2,
          "a 2 x 2 board of a's has 4 tiles: 'a' + 'aaa' (or 'a' + 'aa') fit, but three words would need "
          "1 + 2 + 3 = 6 tiles");

    const Board nonSquare = {{'a', 'b'}};
    check(6, throwsAs<std::invalid_argument>([&] { maxWordsPacked(nonSquare, Words{"a"}); }),
          "a non-square board raises IllegalArgumentException");

    JavaRandom rng(148);
    std::vector<std::string> bad;
    for (int round = 0; round < 150; ++round) {
        const int32_t n = 1 + rng.nextInt(3);
        const int32_t alphabet = 1 + rng.nextInt(3);
        Board grid(static_cast<size_t>(n), std::vector<char>(static_cast<size_t>(n), 'a'));
        for (int32_t r = 0; r < n; ++r) {
            for (int32_t c = 0; c < n; ++c) {
                grid[r][c] = static_cast<char>('a' + rng.nextInt(alphabet));
            }
        }
        std::set<std::string> words;
        const int32_t wordCount = rng.nextInt(6);
        for (int32_t w = 0; w < wordCount; ++w) {
            std::string word;
            const int32_t length = 1 + rng.nextInt(4);
            for (int32_t i = 0; i < length; ++i) {
                word += static_cast<char>('a' + rng.nextInt(alphabet));
            }
            words.insert(word);
        }
        const Words wordList(words.begin(), words.end());
        if (maxWordsPacked(grid, wordList) != maxWordsByBoardSearch(grid, wordList)) {
            bad.push_back(fmt(grid) + " " + fmt(words));
        }
    }
    const Words badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(1, bad.size())));
    check(7, bad.empty(),
          std::format("150 seeded random boards (up to 3 x 3) match the independent board-search oracle | Bad: {}",
                      fmt(badHead)));

    return failures > 0 ? 1 : 0;
}
