/*
 * This problem was asked by Twitter.
 *
 * A permutation can be specified by an array P, where P[i] represents the
 * location of the element at i in the permutation. For example, [2, 1, 0]
 * represents the permutation where elements at the index 0 and 2 are
 * swapped.
 *
 * Given an array and a permutation, apply the permutation to the array. For
 * example, given the array ["a", "b", "c"] and the permutation [2, 1, 0],
 * return ["c", "b", "a"]
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

static bool isRearrangement(const std::vector<int32_t>& permutation) {
    std::vector<bool> seen(permutation.size(), false);
    for (int32_t destination : permutation) {
        if (destination < 0 || static_cast<size_t>(destination) >= permutation.size()
            || seen[static_cast<size_t>(destination)]) {
            return false;
        }
        seen[static_cast<size_t>(destination)] = true;
    }
    return true;
}

/**
 * Applies the permutation to the items and returns a new list.
 *
 * <p>Reading: permutation[i] is the NEW position of the element currently at index i, so
 * result[permutation[i]] = items[i]. (The prompt's example [2, 1, 0] is its own inverse, so it cannot
 * distinguish this from the opposite reading "result[i] = items[permutation[i]]". They differ for cycles:
 * with ["a", "b", "c"] and [1, 2, 0] this reading gives ["c", "a", "b"], the other gives ["b", "c", "a"].
 * The wording "location of the element at i" supports the reading used here.)
 *
 * <p>The input list is not modified. Throws std::invalid_argument if the lengths differ or the
 * permutation is not a rearrangement of 0..n-1.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(n)
 */
template <typename T>
std::vector<T> applyPermutation(const std::vector<T>& items, const std::vector<int32_t>& permutation) {
    const size_t n = items.size();
    if (permutation.size() != n || !isRearrangement(permutation)) {
        throw std::invalid_argument("permutation must contain each index 0..n-1 exactly once");
    }

    std::vector<T> result(items);
    for (size_t i = 0; i < n; i++) {
        result[static_cast<size_t>(permutation[i])] = items[i];
    }
    return result;
}

/**
 * The permutation that undoes {@code permutation}: inverse[permutation[i]] = i.
 */
static std::vector<int32_t> invertPermutation(const std::vector<int32_t>& permutation) {
    std::vector<int32_t> inverse(permutation.size());
    for (size_t i = 0; i < permutation.size(); i++) {
        inverse[static_cast<size_t>(permutation[i])] = static_cast<int32_t>(i);
    }
    return inverse;
}

// --- Test Suite ---

// Deterministic generator (splitmix64) standing in for java.util.Random; the numeric stream differs from Java.
class Random {
public:
    explicit Random(uint64_t seed) : state_(seed) {}

    uint64_t next64() {
        state_ += 0x9E3779B97F4A7C15ULL;
        uint64_t z = state_;
        z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ULL;
        z = (z ^ (z >> 27)) * 0x94D049BB133111EBULL;
        return z ^ (z >> 31);
    }

    // Uniform in [0, bound) by rejection sampling.
    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        const auto b = static_cast<uint64_t>(bound);
        const uint64_t limit = (UINT64_MAX / b) * b;
        uint64_t r = next64();
        while (r >= limit) {
            r = next64();
        }
        return static_cast<int32_t>(r % b);
    }

private:
    uint64_t state_;
};

// Fisher-Yates, like Collections.shuffle(list, rng).
template <typename T>
static void shuffle(std::vector<T>& v, Random& rng) {
    for (size_t i = v.size(); i > 1; i--) {
        std::swap(v[i - 1], v[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(i)))]);
    }
}

// Formats a vector like Java's List.toString / Arrays.toString: [1, 2, 3].
template <typename T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
    }
    out += "]";
    return out;
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    using Strings = std::vector<std::string>;
    using Ints = std::vector<int32_t>;

    Strings result = applyPermutation(Strings{"a", "b", "c"}, Ints{2, 1, 0});
    check(1, result == Strings{"c", "b", "a"}, "prompt example | Expected: [c, b, a], Got: " + fmt(result));

    result = applyPermutation(Strings{"a", "b", "c"}, Ints{1, 2, 0});
    check(2, result == Strings{"c", "a", "b"},
          "a 3-cycle: a -> 1, b -> 2, c -> 0 | Expected: [c, a, b], Got: " + fmt(result));

    check(3, applyPermutation(Strings{}, Ints{}).empty(), "empty");
    check(4, applyPermutation(Ints{5, 6, 7}, Ints{0, 1, 2}) == Ints{5, 6, 7}, "identity permutation");

    const Strings letters{"w", "x", "y", "z"};
    const Ints permutation{3, 0, 2, 1};
    bool ok = applyPermutation(applyPermutation(letters, permutation), invertPermutation(permutation)) == letters;
    check(5, ok, "the inverse permutation restores the original");

    const Strings source{"a", "b", "c"};
    applyPermutation(source, Ints{2, 1, 0});
    check(6, source == Strings{"a", "b", "c"}, "input is not modified");

    const std::vector<Ints> badItems{{1, 2, 3}, {1, 2, 3}, {1, 2}};
    const std::vector<Ints> badPermutations{{0, 0, 1}, {0, 1}, {1, 2}};
    for (size_t c = 0; c < badItems.size(); c++) {
        const int number = 7 + static_cast<int>(c);
        const std::string badText = fmt(badPermutations[c]);
        try {
            applyPermutation(badItems[c], badPermutations[c]);
            check(number, false, "invalid permutation " + badText + " | Expected: IllegalArgumentException");
        } catch (const std::invalid_argument&) {
            check(number, true, "invalid permutation " + badText + " raises IllegalArgumentException");
        }
    }

    Random rng(32);
    int bad = 0;
    std::string firstBad = "[]";
    for (int round = 0; round < 200; round++) {
        const int32_t n = rng.nextInt(10);
        Ints items;
        Ints order;
        for (int32_t i = 0; i < n; i++) {
            items.push_back(rng.nextInt(100));
            order.push_back(i);
        }
        shuffle(order, rng);
        const Ints p = order;
        const Ints placed = applyPermutation(items, p);
        bool good = true;
        for (size_t i = 0; i < p.size(); i++) {
            if (placed[static_cast<size_t>(p[i])] != items[i]) {
                good = false;
            }
        }
        if (!good) {
            if (bad == 0) {
                firstBad = fmt(items) + " with " + fmt(p);
            }
            bad++;
        }
    }
    check(10, bad == 0,
          "200 seeded random permutations place every element where P says | Bad: " + (bad == 0 ? std::string("[]") : firstBad));

    return failures > 0 ? 1 : 0;
}
