/*
 * This problem was asked by LinkedIn.
 *
 * A wall consists of several rows of bricks of various integer lengths and
 * uniform height. Your goal is to find a vertical line going from the top to
 * the bottom of the wall that cuts through the fewest number of bricks. If
 * the line goes through the edge between two bricks, this does not count as a
 * cut.
 *
 * For example, suppose the input is as follows, where values in each row
 * represent the lengths of bricks in that row:
 *
 * [[3, 5, 1, 1],
 *  [2, 3, 3, 2],
 *  [5, 5],
 *  [4, 4, 2],
 *  [1, 3, 3, 3],
 *  [1, 1, 6, 1, 1]]
 *
 * The best we can we do here is to draw a line after the eighth brick, which
 * will only require cutting through the bricks in the third and fifth row.
 *
 * Given an input consisting of brick lengths for each row such as the one
 * above, return the fewest number of bricks that must be cut to create a
 * vertical line.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

namespace {

// Java's java.util.Random (48-bit LCG), so the seeded streams match Java exactly.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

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
            for (;;) {
                r = u % bound;
                const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(t) >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

using Wall = std::vector<std::vector<int32_t>>;

/**
 * A line at position x avoids cutting a row exactly when x is a brick boundary in that row. So count, for
 * every position, how many rows have a boundary there (the running sum of the brick lengths) and pick the
 * position with the most; every other row is cut once: answer = number of rows - max boundary count.
 * The wall's two outer edges are not allowed: the line must run inside the wall, so the last boundary of
 * each row (the wall's right edge) is left out. With no interior boundary at all, every row is cut.
 *
 * (The prompt's "after the eighth brick" means the line at position 8, eight length units from the left,
 * not after the eighth brick.)
 *
 * Every row must have the same total length and positive brick lengths, otherwise
 * std::invalid_argument is thrown. An empty wall needs no cuts. Positions are summed as 64-bit integers.
 *
 * Time Complexity: O(total number of bricks)
 * Space Complexity: O(number of distinct boundary positions)
 */
int32_t fewestBricksCut(const Wall& wall) {
    if (wall.empty()) {
        return 0;
    }
    std::optional<int64_t> width;
    for (const auto& row : wall) {
        if (row.empty()) {
            throw std::invalid_argument("rows must be non-empty, equal in total length, with positive bricks");
        }
        int64_t total = 0;
        for (const int32_t brick : row) {
            if (brick <= 0) {
                throw std::invalid_argument("rows must be non-empty, equal in total length, with positive bricks");
            }
            total += brick;
        }
        if (!width.has_value()) {
            width = total;
        } else if (*width != total) {
            throw std::invalid_argument("rows must be non-empty, equal in total length, with positive bricks");
        }
    }

    std::unordered_map<int64_t, int32_t> boundaries;
    int32_t mostShared = 0;
    for (const auto& row : wall) {
        int64_t position = 0;
        for (size_t i = 0; i + 1 < row.size(); ++i) {
            position += row[i];
            const int32_t count = ++boundaries[position];
            mostShared = std::max(mostShared, count);
        }
    }
    return static_cast<int32_t>(wall.size()) - mostShared;
}

/** Independent oracle: try every integer position and count the rows in which it falls strictly inside a brick. */
int32_t fewestBricksCutBruteForce(const Wall& wall) {
    if (wall.empty()) {
        return 0;
    }
    int64_t width = 0;
    for (const int32_t brick : wall[0]) {
        width += brick;
    }
    auto best = static_cast<int32_t>(wall.size());
    for (int64_t x = 1; x < width; ++x) {
        int32_t cuts = 0;
        for (const auto& row : wall) {
            int64_t start = 0;
            for (const int32_t brick : row) {
                if (start < x && x < start + brick) {
                    ++cuts;
                }
                start += brick;
            }
        }
        best = std::min(best, cuts);
    }
    return best;
}

}  // namespace

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    Wall promptWall = {{3, 5, 1, 1}, {2, 3, 3, 2}, {5, 5}, {4, 4, 2}, {1, 3, 3, 3}, {1, 1, 6, 1, 1}};
    int32_t result = fewestBricksCut(promptWall);
    check(1, result == 2, std::format("prompt example: the line at position 8 cuts only rows 3 and 5 | Expected: 2, Got: {}", result));

    const std::vector<std::string> names = {"empty wall", "one row of bricks: cut at any joint", "one brick per row: every row is cut",
        "single unit-wide column", "all rows share a boundary", "no shared boundary", "two rows, one joint in common",
        "whole-wall edges do not count as a free line"};
    const std::vector<Wall> walls = {
        {},
        {{1, 2, 3}},
        {{6}, {6}, {6}},
        {{1}, {1}},
        {{2, 2}, {2, 2}, {2, 2}},
        {{1, 3}, {3, 1}, {2, 2}},
        {{1, 2, 1}, {2, 2}},
        {{4}, {1, 3}}};
    const std::vector<int32_t> expecteds = {0, 0, 3, 2, 0, 2, 1, 1};
    int number = 1;
    for (size_t i = 0; i < names.size(); ++i) {
        ++number;
        result = fewestBricksCut(walls[i]);
        check(number, result == expecteds[i], std::format("{} | Expected: {}, Got: {}", names[i], expecteds[i], result));
    }

    ++number;
    const std::vector<Wall> invalid = {
        {{1, 2}, {4}},
        {{0, 3}, {3}},
        {{}},
        {{-1, 4}, {3}}};
    int accepted = 0;
    for (const auto& bad : invalid) {
        try {
            fewestBricksCut(bad);
            ++accepted;
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(number, accepted == 0,
          std::format("uneven rows, non-positive bricks and empty rows raise IllegalArgumentException | Accepted: {}", accepted));

    ++number;
    JavaRandom rng(104);
    int bad = 0;
    for (int round = 0; round < 600; ++round) {
        const int32_t width = rng.nextInt(12) + 1;
        const int32_t rowCount = rng.nextInt(6) + 1;
        Wall random;
        for (int32_t r = 0; r < rowCount; ++r) {
            std::vector<int32_t> row;
            int32_t remaining = width;
            while (remaining > 0) {
                const int32_t brick = rng.nextInt(remaining) + 1;
                row.push_back(brick);
                remaining -= brick;
            }
            random.push_back(std::move(row));
        }
        if (fewestBricksCut(random) != fewestBricksCutBruteForce(random)) {
            ++bad;
        }
    }
    check(number, bad == 0, std::format("600 seeded random walls match trying every position | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
