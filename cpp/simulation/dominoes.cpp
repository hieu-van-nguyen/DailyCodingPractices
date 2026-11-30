/*
 * This problem was asked by Microsoft.
 *
 * You are given an string representing the initial conditions of some
 * dominoes. Each element can take one of three values:
 *
 * L, meaning the domino has just been pushed to the left,
 * R, meaning the domino has just been pushed to the right, or
 * ., meaning the domino is standing still.
 * Determine the orientation of each tile when the dominoes stop falling.
 * Note that if a domino receives a force from the left and right side
 * simultaneously, it will remain upright.
 *
 * For example, given the string .L.R....L, you should return LL.RRRLLL.
 *
 * Given the string ..R...L.L, you should return ..RR.LLLL
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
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

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/**
 * Force-array method, two sweeps, no simulation of time steps.
 * <ul>
 * <li>Left to right: an 'R' sets a force equal to the board length, which then fades by one per tile; an 'L'
 * blocks it (force 0). A tile's rightward force is how strongly (how recently) the nearest 'R' on its left
 * pushes it, if nothing blocks it in between.</li>
 * <li>Right to left: the same with 'L' and a leftward (negative) force.</li>
 * </ul>
 * Adding both: a positive total means the nearest push came from the left and is closer than any from the
 * right, so the tile falls right; a negative total falls left; zero means equal distances (or no push) and the
 * tile stays upright. A starting 'R' or 'L' keeps its own direction, since the other sweep resets to 0 there.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
std::string finalDominoes(const std::string& dominoes) {
    const int32_t n = static_cast<int32_t>(dominoes.size());
    std::vector<int32_t> forces(dominoes.size(), 0);

    int32_t force = 0;
    for (std::size_t i = 0; i < dominoes.size(); i++) {
        const char tile = dominoes[i];
        if (tile == 'R') {
            force = n;
        } else if (tile == 'L') {
            force = 0;
        } else {
            force = std::max(force - 1, 0);
        }
        forces[i] += force;
    }

    force = 0;
    for (std::size_t i = dominoes.size(); i-- > 0;) {
        const char tile = dominoes[i];
        if (tile == 'L') {
            force = n;
        } else if (tile == 'R') {
            force = 0;
        } else {
            force = std::max(force - 1, 0);
        }
        forces[i] -= force;
    }

    std::string sb;
    sb.reserve(dominoes.size());
    for (int32_t f : forces) {
        sb += f > 0 ? 'R' : f < 0 ? 'L' : '.';
    }
    return sb;
}

/** Independent oracle: advance time one step at a time until nothing changes. */
std::string finalDominoesBySimulation(const std::string& dominoes) {
    std::string current = dominoes;
    while (true) {
        std::string next = current;
        for (std::size_t i = 0; i < current.size(); i++) {
            if (current[i] != '.') {
                continue;
            }
            const bool fromLeft = i > 0 && current[i - 1] == 'R';
            const bool fromRight = i + 1 < current.size() && current[i + 1] == 'L';
            if (fromLeft != fromRight) {                 // exactly one side pushes; both cancel out
                next[i] = fromLeft ? 'R' : 'L';
            }
        }
        if (next == current) {
            return current;
        }
        current = next;
    }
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

int main() {
    const std::vector<std::pair<std::string, std::string>> testCases = {
        {".L.R....L", "LL.RRRLLL"},
        {"..R...L.L", "..RR.LLLL"},
        {"", ""},
        {"...", "..."},
        {"R...", "RRRR"},
        {"...L", "LLLL"},
        {"R.L", "R.L"},              // equal force from both sides: stays upright
        {"R..L", "RRLL"},
        {"RL", "RL"},
        {"L.R", "L.R"},
        {"R.R.L", "RRR.L"},
        {".R.L.", ".R.L."},
        {"L...R", "L...R"},
        {"R.....L", "RRR.LLL"},
    };

    int number = 0;
    for (const auto& testCase : testCases) {
        number++;
        const std::string result = finalDominoes(testCase.first);
        check(number, result == testCase.second,
            std::format("'{}' | Expected: '{}', Got: '{}'", testCase.first, testCase.second, result));
    }

    number++;
    JavaRandom rng(96);
    const std::string choices = ".LR..";
    std::vector<std::string> bad;
    int32_t upright = 0;
    for (int round = 0; round < 2000; round++) {
        std::string sb;
        const int32_t length = rng.nextInt(15);
        for (int32_t i = 0; i < length; i++) {
            sb += choices[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(choices.size())))];
        }
        const std::string dominoes = sb;
        const std::string result = finalDominoes(dominoes);
        if (result.find('.') != std::string::npos) {
            upright++;
        }
        if (result != finalDominoesBySimulation(dominoes)) {
            bad.push_back(dominoes);
        }
    }
    bool ok = bad.empty() && upright > 100;
    const std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(2, bad.size())));
    check(number, ok,
        std::format("2000 seeded random strings match the step-by-step simulation ({} keep a tile upright) | Bad: {}",
            upright, fmt(badHead)));

    number++;
    const std::string big = "R" + std::string(49999, '.') + "L" + std::string(50000, '.') + "R" + std::string(49999, '.');
    const std::string result = finalDominoes(big);
    ok = result.size() == big.size() && result[0] == 'R' && result[50000] == 'L'
        && result[25000] == '.' && result.substr(1, 24999) == std::string(24999, 'R')
        && result.substr(25001, 24999) == std::string(24999, 'L')
        && result.substr(50001, 50000) == std::string(50000, '.')
        && result.ends_with(std::string(50000, 'R'));
    check(number, ok, "a 150000-tile row is handled in linear time (middle tile of the first gap stays upright)");

    return failures > 0 ? 1 : 0;
}
