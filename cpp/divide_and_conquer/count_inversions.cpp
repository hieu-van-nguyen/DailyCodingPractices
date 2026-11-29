/*
 * This problem was asked by Google.
 *
 * We can determine how "out of order" an array A is by counting the number
 * of inversions it has. Two elements A[i] and A[j] form an inversion if
 * A[i] > A[j] but i < j. That is, a smaller element appears after a larger
 * element.
 *
 * Given an array, count the number of inversions it has. Do this faster
 * than O(N^2) time.
 *
 * You may assume each element in the array is distinct.
 *
 * For example, a sorted list has zero inversions. The array
 * [2, 4, 1, 3, 5] has three inversions: (2, 1), (4, 1), and (4, 3). The
 * array [5, 4, 3, 2, 1] has ten inversions: every distinct pair forms an
 * inversion.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

long long sortAndCount(std::vector<int32_t>& a, std::vector<int32_t>& buffer, size_t lo, size_t hi) {
    if (hi - lo <= 1) {
        return 0;
    }
    const size_t mid = (lo + hi) / 2;
    long long total = sortAndCount(a, buffer, lo, mid) + sortAndCount(a, buffer, mid, hi);
    size_t i = lo;
    size_t j = mid;
    size_t k = lo;
    while (i < mid && j < hi) {
        if (a[i] <= a[j]) {
            buffer[k++] = a[i++];
        } else {
            buffer[k++] = a[j++];
            total += static_cast<long long>(mid - i);
        }
    }
    while (i < mid) {
        buffer[k++] = a[i++];
    }
    while (j < hi) {
        buffer[k++] = a[j++];
    }
    for (size_t x = lo; x < hi; ++x) {
        a[x] = buffer[x];
    }
    return total;
}

}  // namespace

/**
 * Modified merge sort: sorting the array is unavoidable already takes O(n log n), and every inversion is a pair
 * that gets "fixed" by some merge step. Whenever the merge takes an element from the right half before the left
 * half is exhausted, that right-half element is smaller than every remaining left-half element, so it
 * contributes one inversion per remaining left-half element. The input array is not modified. The count is a
 * 64-bit integer (up to n(n-1)/2 pairs). Equal elements are not counted as inversions.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
int64_t countInversions(const std::vector<int32_t>& arr) {
    std::vector<int32_t> work = arr;
    std::vector<int32_t> buffer(arr.size());
    return sortAndCount(work, buffer, 0, work.size());
}

/** Independent O(n^2) oracle used only to cross-check small inputs. */
int64_t countInversionsByBruteForce(const std::vector<int32_t>& arr) {
    int64_t count = 0;
    for (size_t i = 0; i < arr.size(); ++i) {
        for (size_t j = i + 1; j < arr.size(); ++j) {
            if (arr[i] > arr[j]) {
                ++count;
            }
        }
    }
    return count;
}

// --- Test Suite ---

namespace {

/** Exact java.util.Random 48-bit LCG so that seeds reproduce Java's streams. */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & mask) {}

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
        while (true) {
            r = u % bound;
            // Java detects the rejection region through signed overflow of u - r + m; do it unsigned here.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
        }
        return r;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** Java's Arrays.toString for an int array: [1, 2, 3]. */
std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(v[i]);
    }
    return out + "]";
}

}  // namespace

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::vector<int32_t>> inputs = {{2, 4, 1, 3, 5}, {5, 4, 3, 2, 1}, {1, 2, 3, 4, 5}, {}, {1}, {2, 1}};
    const std::vector<int64_t> expecteds = {3, 10, 0, 0, 0, 1};
    int number = 0;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        const int64_t result = countInversions(inputs[i]);
        check(number, result == expecteds[i],
              std::format("Input: {} | Expected: {}, Got: {}", fmt(inputs[i]), expecteds[i], result));
    }

    ++number;
    const std::vector<int32_t> original = {9, 3, 7, 1};
    const std::vector<int32_t> snapshot = original;
    countInversions(original);
    check(number, original == snapshot, "the input array is not reordered");

    ++number;
    Random rng(77);
    int bad = 0;
    for (int round = 0; round < 500; ++round) {
        std::vector<int32_t> arr(static_cast<size_t>(rng.nextInt(30)));
        for (size_t i = 0; i < arr.size(); ++i) {
            arr[i] = rng.nextInt(41) - 20;
        }
        if (countInversions(arr) != countInversionsByBruteForce(arr)) {
            ++bad;
        }
    }
    check(number, bad == 0, std::format("500 seeded random arrays match the O(n^2) oracle | Mismatches: {}", bad));

    ++number;
    const int32_t n = 200000;
    std::vector<int32_t> reversed(static_cast<size_t>(n));
    for (int32_t i = 0; i < n; ++i) {
        reversed[static_cast<size_t>(i)] = n - i;
    }
    const int64_t pairs = static_cast<int64_t>(n) * (n - 1) / 2;
    check(number, countInversions(reversed) == pairs,
          std::format("200000 reversed elements have n(n-1)/2 = {} inversions (needs a long)", pairs));

    return failures > 0 ? 1 : 0;
}
