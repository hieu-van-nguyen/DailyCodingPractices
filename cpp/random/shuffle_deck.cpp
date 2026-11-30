/*
 * This problem was asked by Facebook.
 *
 * Given a function that generates perfectly random numbers between 1 and k
 * (inclusive), where k is an input, write a function that shuffles a deck
 * of cards represented as an array using only swaps.
 *
 * It should run in O(N) time.
 *
 * Hint: Make sure each one of the 52! permutations of the deck is equally
 * likely.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <random>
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

/** Stand-in for ThreadLocalRandom.current(): a per-thread generator seeded from std::random_device. */
static JavaRandom& threadLocalRandom() {
    thread_local JavaRandom rng(static_cast<int64_t>(std::random_device{}()) << 20
                                ^ static_cast<int64_t>(std::random_device{}()));
    return rng;
}

/** Returns a perfectly random integer in [1, k], inclusive. */
static int32_t randK(int32_t k) {
    return threadLocalRandom().nextInt(k) + 1;
}

/**
 * Fisher-Yates shuffle, in place. Walking from the last index down to 1, pick a uniformly random index in
 * [0, i] (via randKFn(i + 1), which returns 1..i+1) and swap it into position i. Each of the n!
 * orderings is reached by exactly one sequence of choices, so every permutation is equally likely.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1) extra (shuffles in place)
 */
template <typename T, typename RandKFn>
static std::vector<T>& shuffle(std::vector<T>& deck, RandKFn&& randKFn) {
    const auto n = static_cast<int32_t>(deck.size());
    for (int32_t i = n - 1; i > 0; i--) {
        const int32_t j = randKFn(i + 1) - 1;
        std::swap(deck[static_cast<std::size_t>(i)], deck[static_cast<std::size_t>(j)]);
    }
    return deck;
}

/** Shuffles the deck in place using the default randK(int); returns the same list. */
template <typename T>
static std::vector<T>& shuffle(std::vector<T>& deck) {
    return shuffle(deck, randK);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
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

int main() {
    // Deterministic trace on deck=[1,2,3,4]:
    //   i=3: randK(4) -> 4 -> j=3 -> swap(3,3) no-op -> [1,2,3,4]
    //   i=2: randK(3) -> 1 -> j=0 -> swap(2,0)        -> [3,2,1,4]
    //   i=1: randK(2) -> 2 -> j=1 -> swap(1,1) no-op  -> [3,2,1,4]
    const std::vector<int32_t> fixedSequence = {4, 1, 2};
    std::size_t position = 0;
    auto fakeRandK = [&](int32_t) { return fixedSequence[position++]; };
    std::vector<int32_t> deck = {1, 2, 3, 4};
    const std::vector<int32_t>& result = shuffle(deck, fakeRandK);
    const std::vector<int32_t> expected = {3, 2, 1, 4};
    check(1, result == expected, "Deterministic sequence | Expected: " + fmt(expected) + ", Got: " + fmt(result));

    // Live-random path: only assert the hard invariant (it's still a permutation of the original deck).
    std::vector<int32_t> original;
    for (int32_t i = 1; i <= 52; i++) {
        original.push_back(i);
    }
    std::vector<int32_t> shuffled = original;
    shuffle(shuffled);
    std::vector<int32_t> sorted = shuffled;
    std::sort(sorted.begin(), sorted.end());
    check(2, sorted == original, "52-card shuffle is a permutation of the original deck");

    // Edge cases: empty and single-element decks are no-ops.
    std::vector<int32_t> emptyDeck;
    const std::vector<int32_t>& emptyResult = shuffle(emptyDeck);
    check(3, emptyResult.empty(), "Empty deck | Expected: [], Got: " + fmt(emptyResult));

    std::vector<int32_t> singleDeck = {7};
    const std::vector<int32_t>& singleResult = shuffle(singleDeck);
    check(4, singleResult == std::vector<int32_t>{7}, "Single-card deck | Expected: [7], Got: " + fmt(singleResult));

    return failures > 0 ? 1 : 0;
}
