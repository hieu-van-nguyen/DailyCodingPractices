/*
 * This problem was asked by Palantir.
 *
 * In academia, the h-index is a metric used to calculate the impact of a
 * researcher's papers. It is calculated as follows:
 *
 * A researcher has index h if at least h of her N papers have h citations
 * each. If there are multiple h satisfying this formula, the maximum is
 * chosen.
 *
 * For example, suppose N = 5, and the respective citations of each paper
 * are [4, 3, 0, 1, 5]. Then the h-index would be 3, since the researcher
 * has 3 papers with at least 3 citations.
 *
 * Given a list of paper citations of a researcher, calculate their h-index
 *
 * This problem was asked by Google.
 *
 * The h-index is a metric used to measure the impact and productivity of a scientist or researcher.
 *
 * A scientist has index h if h of their N papers have at least h citations each, and the other N - h papers have no more than h citations each. If there are multiple possible values for h, the maximum value is used.
 *
 * Given an array of natural numbers, with each value representing the number of citations of a researcher's paper, return the h-index of that researcher.
 *
 * For example, if the array was:
 *
 * [4, 0, 0, 2, 3]
 * This means the researcher has 5 papers with 4, 1, 0, 2, and 3 citations respectively.
 *
 * The h-index for this researcher is 2, since they have 2 papers with at least 2 citations and the remaining 3 papers have no more than 2 citations.
 *
 * (The second prompt's example text lists the citations as 4, 1, 0, 2, 3 although the array is [4, 0, 0, 2, 3]; the answer 2 is the same either way. Its extra
 * condition, that the other N - h papers have at most h citations, always holds for the largest valid h, so h_index above solves it unchanged.)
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

/**
 * Returns the h-index of the citation counts (0 when no paper has a citation). The input is not modified.
 *
 * <p>Counting sort. The h-index can never exceed N, the number of papers, so any citation count above N
 * may be treated as N. Count how many papers have each (capped) citation total, then walk h downwards from
 * N keeping a running total of papers with at least h citations; the first h where that total reaches h
 * is the answer. Following the prompt's wording ("at least h citations each"), the answer is the largest
 * such h and is 0 when no paper has a citation.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(n)
 */
static int32_t hIndex(const std::vector<int32_t>& citations) {
    const auto n = static_cast<int32_t>(citations.size());
    std::vector<int32_t> buckets(citations.size() + 1, 0);
    for (int32_t count : citations) {
        buckets[static_cast<size_t>(std::min(std::max(count, 0), n))]++;
    }

    int32_t papersWithAtLeast = 0;
    for (int32_t h = n; h >= 1; h--) {
        papersWithAtLeast += buckets[static_cast<size_t>(h)];
        if (papersWithAtLeast >= h) {
            return h;
        }
    }
    return 0;
}

/**
 * Independent oracle: test every h from N down to 1 against the definition.
 */
static int32_t hIndexBruteForce(const std::vector<int32_t>& citations) {
    for (auto h = static_cast<int32_t>(citations.size()); h >= 1; h--) {
        int32_t atLeast = 0;
        for (int32_t c : citations) {
            if (c >= h) {
                atLeast++;
            }
        }
        if (atLeast >= h) {
            return h;
        }
    }
    return 0;
}

/**
 * Independent oracle for the second prompt: the largest h for which some h papers have at least h
 * citations each and the other N - h have at most h.
 */
static int32_t hIndexByDefinition(const std::vector<int32_t>& citations) {
    std::vector<int32_t> ordered = citations;
    std::sort(ordered.begin(), ordered.end());  // ascending; the top papers are at the end
    const auto n = static_cast<int32_t>(ordered.size());
    for (int32_t h = n; h >= 0; h--) {
        bool topOk = true;
        for (int32_t i = n - h; i < n; i++) {
            topOk &= ordered[static_cast<size_t>(i)] >= h;
        }
        bool restOk = true;
        for (int32_t i = 0; i < n - h; i++) {
            restOk &= ordered[static_cast<size_t>(i)] <= h;
        }
        if (topOk && restOk) {
            return h;
        }
    }
    return 0;
}

// --- Test Suite ---

// java.util.Random: the exact 48-bit linear congruential generator, so seeds reproduce Java's streams.
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & MASK) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & MASK;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            while (true) {
                r = u % bound;
                // Java: u - r + m < 0 detects int overflow; do the arithmetic unsigned and cast back.
                const auto sum = static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                                      + static_cast<uint32_t>(m));
                if (sum >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t MASK = (1ULL << 48) - 1;
    uint64_t seed_;
};

// Formats like Java's Arrays.toString: [1, 2, 3].
static std::string fmt(const std::vector<int32_t>& v) {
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
    using Ints = std::vector<int32_t>;

    const std::vector<Ints> inputs = {
        {4, 3, 0, 1, 5},
        {},
        {0},
        {0, 0, 0},
        {1},
        {100},  // one paper can give at most h = 1
        {3, 3, 3},
        {10, 8, 5, 4, 3},
        {25, 8, 5, 3, 3},
        {1, 1, 1, 1},
        {5, 5, 5, 5, 5},
    };
    const Ints expected = {3, 0, 0, 0, 1, 1, 3, 4, 3, 1, 5};

    int testNumber = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        testNumber++;
        const Ints snapshot = inputs[i];
        const int32_t result = hIndex(inputs[i]);
        check(testNumber, result == expected[i] && inputs[i] == snapshot,
              std::format("citations={} | Expected: {}, Got: {}", fmt(inputs[i]), expected[i], result));
    }

    testNumber++;
    Random rng(61);
    int bad = 0;
    std::string firstBad = "[]";
    for (int round = 0; round < 500; round++) {
        Ints citations(static_cast<size_t>(rng.nextInt(13)));
        for (size_t i = 0; i < citations.size(); i++) {
            citations[i] = rng.nextInt(13);
        }
        if (hIndex(citations) != hIndexBruteForce(citations)) {
            if (bad == 0) {
                firstBad = fmt(citations);
            }
            bad++;
        }
    }
    check(testNumber, bad == 0, "500 seeded random lists match the definition checked directly | Bad: " + firstBad);

    const Ints second = {4, 0, 0, 2, 3};
    const int32_t result = hIndex(second);
    check(testNumber + 1, result == 2 && result == hIndexByDefinition(second),
          std::format("second prompt: [4, 0, 0, 2, 3] has two papers with at least 2 citations and three with at "
                      "most 2 | Expected: 2, Got: {}",
                      result));

    rng = Random(375);
    bad = 0;
    firstBad = "[]";
    for (int round = 0; round < 3000; round++) {
        Ints citations(static_cast<size_t>(rng.nextInt(11)));
        for (size_t i = 0; i < citations.size(); i++) {
            citations[i] = rng.nextInt(10);
        }
        if (hIndex(citations) != hIndexByDefinition(citations)) {
            if (bad == 0) {
                firstBad = fmt(citations);
            }
            bad++;
        }
    }
    testNumber += 2;
    check(testNumber, bad == 0,
          "3000 seeded random citation lists: hIndex equals the largest h satisfying both clauses of the definition "
          "| Bad: " + firstBad);

    return failures > 0 ? 1 : 0;
}
