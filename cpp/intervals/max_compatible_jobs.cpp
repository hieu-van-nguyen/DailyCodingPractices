/*
 * This problem was asked by Microsoft.
 *
 * You are given a list of jobs to be done, where each job is represented by a start time and end time. Two jobs are compatible if they don't overlap. Find the largest subset of compatible jobs.
 *
 * For example, given the following jobs (there is no guarantee that jobs will be sorted):
 *
 * [(0, 6),
 * (1, 4),
 * (3, 5),
 * (3, 8),
 * (4, 7),
 * (5, 9),
 * (6, 10),
 * (8, 11)]
 *
 * (In C++: a std::vector<std::vector<int64_t>> {{0, 6}, {1, 4}, {3, 5}, {3, 8}, {4, 7}, {5, 9}, {6, 10}, {8, 11}},
 * one {start, end} pair per job.)
 *
 * Return:
 *
 * [(1, 4),
 * (4, 7),
 * (8, 11)]
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

/** One {start, end} pair per job; a list of jobs is a list of such pairs (Java: long[][]). */
using Job = std::vector<int64_t>;
using Jobs = std::vector<Job>;

/**
 * Activity selection, solved greedily: always take the job that FINISHES first among those compatible with
 * what has been chosen, because that leaves the most room for the rest (an exchange argument: replacing the
 * first job of any optimal schedule by the earliest-finishing one never makes it worse).
 * 1. Sort jobs by end time (ties by start time).
 * 2. Scan; take a job if it starts at or after the end of the last job taken.
 *
 * Jobs that merely touch (one ends at 4, the next starts at 4) do not overlap, so they are compatible:
 * (1, 4) and (4, 7) both fit, as in the prompt. The result is listed in time order. A job with start after end
 * throws std::invalid_argument (Python: ValueError). Several optimal subsets can exist; this returns the
 * one the greedy rule gives (for the prompt it is exactly the prompt's). The input is not modified.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
static Jobs maxCompatibleJobs(const Jobs& jobs) {
    for (const Job& job : jobs) {
        if (job.size() != 2) {
            throw std::invalid_argument("a job must be a {start, end} pair");
        }
        if (job[0] > job[1]) {
            throw std::invalid_argument("job (" + std::to_string(job[0]) + ", " + std::to_string(job[1])
                                        + ") ends before it starts");
        }
    }
    Jobs sorted = jobs;
    // Java's Arrays.sort on objects is stable.
    std::stable_sort(sorted.begin(), sorted.end(), [](const Job& a, const Job& b) {
        return a[1] != b[1] ? a[1] < b[1] : a[0] < b[0];
    });
    Jobs chosen;
    bool haveLast = false;
    int64_t lastEnd = 0;
    for (const Job& job : sorted) {
        if (!haveLast || job[0] >= lastEnd) {
            chosen.push_back({job[0], job[1]});
            lastEnd = job[1];
            haveLast = true;
        }
    }
    return chosen;
}

/** Best count from jobs[index..] when the last job taken is `last` (-1 for none, i.e. free from -inf). */
static int32_t best(const Jobs& ordered, size_t index, int32_t last, std::vector<std::vector<int32_t>>& memo) {
    if (index == ordered.size()) {
        return 0;
    }
    const auto slot = static_cast<size_t>(last + 1);
    if (memo[index][slot] >= 0) {
        return memo[index][slot];
    }
    int32_t result = best(ordered, index + 1, last, memo);
    if (last < 0 || ordered[index][0] >= ordered[static_cast<size_t>(last)][1]) {
        result = std::max(result, 1 + best(ordered, index + 1, static_cast<int32_t>(index), memo));
    }
    memo[index][slot] = result;
    return result;
}

/**
 * Independent oracle: sort by start and take the best of 'skip this job' and 'take it, then continue from the
 * next job that starts after it ends' (memoised on the position and the last job taken).
 */
static int32_t maxCompatibleCountByDp(const Jobs& jobs) {
    Jobs ordered = jobs;
    std::stable_sort(ordered.begin(), ordered.end(), [](const Job& a, const Job& b) {
        return a[0] != b[0] ? a[0] < b[0] : a[1] < b[1];
    });
    std::vector<std::vector<int32_t>> memo(ordered.size() + 1, std::vector<int32_t>(ordered.size() + 1, -1));
    return best(ordered, 0, -1, memo);
}

/** True if no two of the jobs overlap (touching is fine). */
static bool areCompatible(const Jobs& jobs) {
    Jobs ordered = jobs;
    std::stable_sort(ordered.begin(), ordered.end(), [](const Job& a, const Job& b) {
        return a[0] != b[0] ? a[0] < b[0] : a[1] < b[1];
    });
    for (size_t i = 0; i + 1 < ordered.size(); i++) {
        if (ordered[i][1] > ordered[i + 1][0]) {
            return false;
        }
    }
    return true;
}

// --- Test Suite ---

/** java.util.Random: the exact 48-bit LCG, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {   // power of two
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (u = r; u - (r = u % bound) + m < 0; u = next(31)); the sum wraps, so test in unsigned.
            int32_t u = r;
            for (;;) {
                r = u % bound;
                const auto sum = static_cast<int32_t>(
                    static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m));
                if (sum >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

    /** Collections.shuffle(list, this). */
    template <typename T>
    void shuffle(std::vector<T>& list) {
        for (size_t i = list.size(); i > 1; i--) {
            std::swap(list[i - 1], list[static_cast<size_t>(nextInt(static_cast<int32_t>(i)))]);
        }
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.deepToString for long[][]: [[1, 4], [4, 7]]. */
static std::string show(const Jobs& jobs) {
    std::string out = "[";
    for (size_t i = 0; i < jobs.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += "[";
        for (size_t j = 0; j < jobs[i].size(); j++) {
            if (j > 0) {
                out += ", ";
            }
            out += std::to_string(jobs[i][j]);
        }
        out += "]";
    }
    return out + "]";
}

int main() {
    const Jobs jobs = {{0, 6}, {1, 4}, {3, 5}, {3, 8}, {4, 7}, {5, 9}, {6, 10}, {8, 11}};
    Jobs result = maxCompatibleJobs(jobs);
    check(1, result == Jobs{{1, 4}, {4, 7}, {8, 11}}, "prompt example | Got: " + show(result));

    Jobs shuffled = jobs;
    JavaRandom(5).shuffle(shuffled);
    check(2, maxCompatibleJobs(shuffled) == result, "the order of the input does not matter");

    const std::vector<Jobs> inputs = {
        {},
        {{1, 2}},
        {{1, 5}, {2, 3}, {4, 6}},
        {{1, 3}, {3, 5}},
        {{1, 10}, {2, 3}, {4, 5}, {6, 7}},
        {{1, 4}, {2, 5}, {3, 6}},
        {{2, 2}, {2, 2}},
        {{0, 100}},
    };
    const std::vector<Jobs> expecteds = {
        {},
        {{1, 2}},
        {{2, 3}, {4, 6}},
        {{1, 3}, {3, 5}},
        {{2, 3}, {4, 5}, {6, 7}},
        {{1, 4}},
        {{2, 2}, {2, 2}},
        {{0, 100}},
    };
    int testNumber = 2;
    for (size_t i = 0; i < inputs.size(); i++) {
        testNumber++;
        result = maxCompatibleJobs(inputs[i]);
        check(testNumber, result == expecteds[i] && static_cast<int32_t>(result.size()) == maxCompatibleCountByDp(inputs[i]),
              show(inputs[i]) + " | Expected: " + show(expecteds[i]) + ", Got: " + show(result));
    }

    testNumber++;
    bool threw = false;
    try {
        maxCompatibleJobs(Jobs{{5, 1}});
    } catch (const std::invalid_argument&) {
        threw = true;
    }
    check(testNumber, threw, "a job that ends before it starts throws IllegalArgumentException");

    testNumber++;
    JavaRandom rng(197);
    std::vector<Jobs> bad;
    for (int round = 0; round < 1500; round++) {
        Jobs items(static_cast<size_t>(rng.nextInt(11)));
        for (Job& item : items) {
            const int64_t start = rng.nextInt(21);
            item = {start, start + rng.nextInt(9)};
        }
        const Jobs chosen = maxCompatibleJobs(items);
        Jobs remaining = items;
        bool subsetOk = true;
        for (const Job& job : chosen) {
            const auto found = std::find(remaining.begin(), remaining.end(), job);
            if (found != remaining.end()) {
                remaining.erase(found);
            } else {
                subsetOk = false;
            }
        }
        if (!subsetOk || !areCompatible(chosen) || static_cast<int32_t>(chosen.size()) != maxCompatibleCountByDp(items)) {
            bad.push_back(items);
        }
    }
    check(testNumber, bad.empty(),
          "1500 seeded random job sets: the answer is a compatible subset of the input and its size equals the "
          "DP optimum | Bad: " + (bad.empty() ? std::string("[]") : show(bad[0])));

    testNumber++;
    Jobs big(300'000);
    for (size_t i = 0; i < big.size(); i++) {
        big[i] = {static_cast<int64_t>(i), static_cast<int64_t>(i) + 3};
    }
    check(testNumber, maxCompatibleJobs(big).size() == 100'000,
          "300000 overlapping jobs (each 3 long) in O(n log n): every third one is taken");

    return failures > 0 ? 1 : 0;
}
