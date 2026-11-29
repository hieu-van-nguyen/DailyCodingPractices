/*
 * This problem was asked by Amazon.
 *
 * Given an array and a number k that's smaller than the length of the
 * array, rotate the array to the right k elements in-place
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

// Java's Math.floorMod(k, n) for n > 0.
static int32_t floorMod(int32_t k, int32_t n) {
    return (k % n + n) % n;
}

static void reverse(std::vector<int32_t>& nums, int32_t left, int32_t right) {
    int32_t l = left;
    int32_t r = right;
    while (l < r) {
        std::swap(nums[static_cast<size_t>(l)], nums[static_cast<size_t>(r)]);
        l++;
        r--;
    }
}

template <typename T>
static void reverse(std::vector<T>& nums, int32_t left, int32_t right) {
    int32_t l = left;
    int32_t r = right;
    while (l < r) {
        std::swap(nums[static_cast<size_t>(l)], nums[static_cast<size_t>(r)]);
        l++;
        r--;
    }
}

/**
 * Three reversals, entirely in place: reverse the whole array, then reverse the first k elements and the
 * remaining n - k. For [1, 2, 3, 4, 5] and k = 2: [5, 4, 3, 2, 1] -> [4, 5, 3, 2, 1] -> [4, 5, 1, 2, 3].
 *
 * <p>The same array object is modified and returned (a reference to the argument). Though the prompt
 * promises k < n, k is reduced modulo n (floor modulo, so a negative k rotates left); an empty array is
 * returned unchanged.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1)
 */
std::vector<int32_t>& rotateRight(std::vector<int32_t>& nums, int32_t k) {
    const int32_t n = static_cast<int32_t>(nums.size());
    if (n == 0) {
        return nums;
    }
    const int32_t shift = floorMod(k, n);

    reverse(nums, 0, n - 1);
    reverse(nums, 0, shift - 1);
    reverse(nums, shift, n - 1);
    return nums;
}

/**
 * Same three-reversal rotation for a generic mutable list (the Python version accepts any list, e.g. of
 * strings). The same list object is modified and returned.
 *
 * <p>Time Complexity: O(n)
 * <p>Space Complexity: O(1)
 */
template <typename T>
std::vector<T>& rotateRight(std::vector<T>& nums, int32_t k) {
    const int32_t n = static_cast<int32_t>(nums.size());
    if (n == 0) {
        return nums;
    }
    const int32_t shift = floorMod(k, n);

    reverse(nums, 0, n - 1);
    reverse(nums, 0, shift - 1);
    reverse(nums, shift, n - 1);
    return nums;
}

// --- Test Suite ---

// Java's java.util.Random: the exact 48-bit LCG, so the seeded stream matches the Java test's.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t bits = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * bits) >> 31);
        }
        int32_t value = bits % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(value) +
                                    static_cast<uint32_t>(m)) < 0) {
            bits = next(31);
            value = bits % bound;
        }
        return value;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

// Java's Arrays.toString / List.toString: [1, 2, 3].
template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    std::vector<std::vector<int32_t>> inputs = {
        {1, 2, 3, 4, 5},
        {1, 2, 3, 4, 5, 6},
        {1, 2, 3, 4, 5},
        {1, 2, 3, 4, 5},
        {1, 2, 3, 4, 5},     // a full turn
        {1, 2, 3, 4, 5},     // wraps past the length
        {1, 2, 3, 4, 5},     // negative rotates left
        {1},
        {},
    };
    const std::vector<int32_t> ks = {2, 1, 0, 4, 5, 7, -1, 3, 2};
    const std::vector<std::vector<int32_t>> expecteds = {
        {4, 5, 1, 2, 3},
        {6, 1, 2, 3, 4, 5},
        {1, 2, 3, 4, 5},
        {2, 3, 4, 5, 1},
        {1, 2, 3, 4, 5},
        {4, 5, 1, 2, 3},
        {2, 3, 4, 5, 1},
        {1},
        {},
    };

    int number = 0;
    for (size_t i = 0; i < inputs.size(); i++) {
        number++;
        std::vector<int32_t>& nums = inputs[i];
        std::vector<int32_t>& result = rotateRight(nums, ks[i]);
        const bool ok = result == expecteds[i] && &result == &nums;
        check(number, ok,
              std::format("k={}, expected {} in place | Got: {}", ks[i], fmt(expecteds[i]), fmt(result)));
    }

    // The Python test rotates a list of strings; the generic overload covers the same case.
    number++;
    std::vector<std::string> letters = {"a", "b", "c"};
    std::vector<std::string>& rotated = rotateRight(letters, 1);
    check(number, rotated == std::vector<std::string>{"c", "a", "b"} && &rotated == &letters,
          std::format("k=1, expected [c, a, b] in place (list of strings) | Got: {}", fmt(rotated)));

    number++;
    JavaRandom rng(23);
    int bad = 0;
    for (int round = 0; round < 300; round++) {
        std::vector<int32_t> nums(static_cast<size_t>(1 + rng.nextInt(10)));
        for (size_t i = 0; i < nums.size(); i++) {
            nums[i] = rng.nextInt(10);
        }
        const size_t n = nums.size();
        const size_t k = static_cast<size_t>(rng.nextInt(static_cast<int32_t>(n)));
        std::vector<int32_t> expected(n);                       // slicing oracle: nums[n-k:] + nums[:n-k]
        for (size_t i = 0; i < k; i++) {
            expected[i] = nums[n - k + i];
        }
        for (size_t i = 0; i < n - k; i++) {
            expected[k + i] = nums[i];
        }
        std::vector<int32_t> working = nums;
        if (rotateRight(working, static_cast<int32_t>(k)) != expected) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("300 seeded random arrays match the slicing oracle | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
