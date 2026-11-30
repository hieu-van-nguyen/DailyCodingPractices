/*
 * This problem was asked by Lyft.
 *
 * Given a list of integers and a number K, return which contiguous elements of
 * the list sum to K.
 *
 * For example, if the list is [1, 2, 3, 4, 5] and K is 9, then it should return
 * [2, 3, 4], since 2 + 3 + 4 = 9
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

/**
 * Prefix sums with a hash map. Let prefix[i] be the sum of the first i elements. The slice arr[a..b) sums to
 * k exactly when prefix[b] - prefix[a] = k, i.e. when the prefix sum k smaller than the current one was seen
 * earlier. Scan once, remembering the FIRST position where each prefix sum occurred, and at each element look
 * up (current prefix - k). Unlike a shrinking sliding window, this stays correct when the list contains
 * negative numbers or zeros, where "the sum is too big, so move the left edge" is not a valid argument.
 *
 * <p>Returns the slice (a new vector) that ends earliest, and among slices ending at the same place the
 * longest one; std::nullopt if no non-empty contiguous run sums to k. Prefix sums are kept in an int64_t, so
 * they cannot overflow for arrays of up to about 2^31 ints.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(n)
 */
static std::optional<std::vector<int32_t>> findContiguousSum(const std::vector<int32_t>& arr, int64_t k) {
    std::unordered_map<int64_t, size_t> firstSeen;
    firstSeen.emplace(0, 0);
    int64_t total = 0;
    for (size_t end = 1; end <= arr.size(); ++end) {
        total += arr[end - 1];
        // Java's long subtraction wraps; do it unsigned to stay well-defined.
        const auto wanted = static_cast<int64_t>(static_cast<uint64_t>(total) - static_cast<uint64_t>(k));
        const auto found = firstSeen.find(wanted);
        if (found != firstSeen.end()) {
            const size_t start = found->second;
            return std::vector<int32_t>(arr.begin() + static_cast<std::ptrdiff_t>(start),
                                        arr.begin() + static_cast<std::ptrdiff_t>(end));
        }
        firstSeen.emplace(total, end);
    }
    return std::nullopt;
}

/** Independent oracle: whether any non-empty slice sums to k. */
static bool findContiguousSumByBruteForce(const std::vector<int32_t>& arr, int64_t k) {
    for (size_t a = 0; a < arr.size(); ++a) {
        int64_t sum = 0;
        for (size_t b = a; b < arr.size(); ++b) {
            sum += arr[b];
            if (sum == k) {
                return true;
            }
        }
    }
    return false;
}

// --- Test Suite ---

/** Java-style uniform LCG (java.util.Random), so seeds reproduce Java's exact streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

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
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            r = u % bound;
            while (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) < 0) {
                u = next(31);
                r = u % bound;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString form: [1, 2, 3], or "null" for std::nullopt. */
static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(v[i]);
    }
    return out + "]";
}

static std::string fmt(const std::optional<std::vector<int32_t>>& v) {
    return v ? fmt(*v) : "null";
}

static int64_t sum(const std::vector<int32_t>& values) {
    int64_t total = 0;
    for (const int32_t v : values) {
        total += v;
    }
    return total;
}

int main() {
    const std::vector<std::vector<int32_t>> lists = {
        {1, 2, 3, 4, 5},        // prompt example
        {10, 2, -2, -20, 10},   // negatives: this slice ends before [-20, 10] does
        {1, 4, 20, 3, 10, 5},
        {1, 2, 3},
        {5},
        {},
        {0, 0},                 // zeros: earliest-ending slice
        {3, -3, 4},             // the longest slice ending at the same place
        {-1, -2, -3},
        {1, -1, 1, -1},
    };
    const std::vector<int64_t> ks = {9, -10, 33, 10, 5, 0, 0, 4, -5, 0};
    const std::vector<std::optional<std::vector<int32_t>>> expecteds = {
        std::vector<int32_t>{2, 3, 4}, std::vector<int32_t>{10, 2, -2, -20}, std::vector<int32_t>{20, 3, 10},
        std::nullopt, std::vector<int32_t>{5}, std::nullopt, std::vector<int32_t>{0}, std::vector<int32_t>{3, -3, 4},
        std::vector<int32_t>{-2, -3}, std::vector<int32_t>{1, -1},
    };
    int number = 0;
    for (size_t i = 0; i < lists.size(); ++i) {
        ++number;
        const std::optional<std::vector<int32_t>> result = findContiguousSum(lists[i], ks[i]);
        const bool valid = !result || (sum(*result) == ks[i] && !result->empty());
        check(number, result == expecteds[i] && valid,
              std::format("list={}, K={} | Expected: {}, Got: {}", fmt(lists[i]), ks[i], fmt(expecteds[i]), fmt(result)));
    }

    ++number;
    JavaRandom rng(513);
    std::vector<std::string> bad;
    int found = 0;
    for (int round = 0; round < 3000; ++round) {
        std::vector<int32_t> arr(static_cast<size_t>(rng.nextInt(13)));
        for (int32_t& value : arr) {
            value = rng.nextInt(13) - 6;
        }
        const int64_t k = rng.nextInt(25) - 12;
        const std::optional<std::vector<int32_t>> result = findContiguousSum(arr, k);
        const bool exists = findContiguousSumByBruteForce(arr, k);
        if (result) {
            ++found;
        }
        bool contiguous = !result;
        if (result) {
            for (size_t a = 0; a + result->size() <= arr.size() && !contiguous; ++a) {
                contiguous = std::equal(result->begin(), result->end(), arr.begin() + static_cast<std::ptrdiff_t>(a));
            }
        }
        if (result.has_value() != exists || (result && (sum(*result) != k || result->empty() || !contiguous))) {
            bad.push_back(fmt(arr) + " K=" + std::to_string(k));
        }
    }
    std::string shown = "[";
    for (size_t i = 0; i < std::min<size_t>(2, bad.size()); ++i) {
        shown += (i > 0 ? ", " : "") + bad[i];
    }
    shown += "]";
    check(number, bad.empty() && found > 300,
          std::format("3000 seeded random lists with negatives ({} with an answer): found exactly when a slice sums "
                      "to K, and the slice is real, contiguous and sums to K | Bad: {}",
                      found, shown));

    ++number;
    const int32_t n = 200'000;
    std::vector<int32_t> ascending(static_cast<size_t>(n));
    for (int32_t i = 0; i < n; ++i) {
        ascending[static_cast<size_t>(i)] = i + 1;
    }
    const std::optional<std::vector<int32_t>> result =
        findContiguousSum(ascending, static_cast<int64_t>(n) * (n + 1) / 2);
    check(number, result && result->size() == static_cast<size_t>(n), std::format("{} elements in one pass", n));

    return failures > 0 ? 1 : 0;
}
