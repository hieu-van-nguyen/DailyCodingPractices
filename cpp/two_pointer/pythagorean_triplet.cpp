/*
 * This problem was asked by Netflix.
 *
 * Given an array of integers, determine whether it contains a Pythagorean
 * triplet.
 *
 * Recall that a Pythogorean triplet (a, b, c) is defined by the equation a2+
 * b2= c2
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/** Exact port of java.util.Random's 48-bit LCG (only what this file needs). */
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
            return static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java: u - r + m < 0 means int overflow, so reject (computed unsigned to wrap).
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                     + static_cast<uint32_t>(m)) >= 0) {
                break;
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

int64_t square(int32_t value) {
    return static_cast<int64_t>(value) * value;
}

}  // namespace

/**
 * Pythagorean triplets are made of POSITIVE integers, so zeros and negative numbers are ignored (otherwise
 * 0, 5, 5 or -3, 4, 5 would "qualify" through a degenerate or sign-flipped reading). Three elements at three
 * different positions are needed; equal values at different positions are fine.
 *
 * Square the positive values and sort them. For each candidate c^2 from the largest down, look for two
 * smaller squares adding up to it with the classic two-pointer sweep (move the low pointer up when the sum is
 * too small, the high pointer down when it is too large). Squares are exact integers (held in int64_t: a
 * positive int squared is below 2^62, and the sum of two such squares is below 2^63), so there is no
 * rounding.
 *
 * Returns a triplet {a, b, c} of the original values with a <= b < c, or std::nullopt if there is none.
 *
 * Time Complexity: O(n^2)
 * Space Complexity: O(n)
 */
std::optional<std::vector<int32_t>> findPythagoreanTriplet(const std::vector<int32_t>& numbers) {
    std::vector<int32_t> values;
    for (int32_t v : numbers) {
        if (v > 0) {
            values.push_back(v);
        }
    }
    std::sort(values.begin(), values.end());
    for (size_t c = values.size(); c-- > 2;) {
        int64_t target = square(values[c]);
        size_t low = 0;
        size_t high = c - 1;
        while (low < high) {
            int64_t total = square(values[low]) + square(values[high]);
            if (total == target) {
                return std::vector<int32_t>{std::min(values[low], values[high]),
                                            std::max(values[low], values[high]), values[c]};
            }
            if (total < target) {
                low++;
            } else {
                high--;
            }
        }
    }
    return std::nullopt;
}

/** The yes/no answer the prompt asks for. */
bool hasPythagoreanTriplet(const std::vector<int32_t>& numbers) {
    return findPythagoreanTriplet(numbers).has_value();
}

/** Independent oracle: test every choice of three positions. */
bool hasPythagoreanTripletBruteForce(const std::vector<int32_t>& numbers) {
    size_t n = numbers.size();
    for (size_t i = 0; i < n; i++) {
        for (size_t j = i + 1; j < n; j++) {
            for (size_t k = j + 1; k < n; k++) {
                int32_t trio[3] = {numbers[i], numbers[j], numbers[k]};
                if (trio[0] > 0 && trio[1] > 0 && trio[2] > 0) {
                    std::sort(trio, trio + 3);
                    if (square(trio[0]) + square(trio[1]) == square(trio[2])) {
                        return true;
                    }
                }
            }
        }
    }
    return false;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java's Arrays.toString for an int array. */
static std::string fmt(const std::vector<int32_t>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += std::format("{}", v[i]);
    }
    return out + "]";
}

/** Java's List<String>.toString. */
static std::string fmt(const std::vector<std::string>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += v[i];
    }
    return out + "]";
}

static std::string show(const std::optional<std::vector<int32_t>>& triplet) {
    return triplet ? fmt(*triplet) : "None";
}

static bool equalsTriplet(const std::optional<std::vector<int32_t>>& result, const std::vector<int32_t>& expected) {
    return result.has_value() && *result == expected;
}

static int count(const std::vector<int32_t>& array, int32_t value) {
    int total = 0;
    for (int32_t v : array) {
        if (v == value) {
            total++;
        }
    }
    return total;
}

int main() {
    auto result = findPythagoreanTriplet({3, 1, 4, 6, 5});
    check(1, equalsTriplet(result, {3, 4, 5}), "3, 4, 5 hidden in the array | Expected: [3, 4, 5], Got: " + show(result));

    result = findPythagoreanTriplet({10, 4, 6, 12, 5});
    check(2, !result.has_value(), "no triplet | Expected: None, Got: " + show(result));

    result = findPythagoreanTriplet({13, 5, 12, 100});
    check(3, equalsTriplet(result, {5, 12, 13}), "5, 12, 13 | Got: " + show(result));

    check(4, !findPythagoreanTriplet({}).has_value() && !findPythagoreanTriplet({3, 4}).has_value(),
          "fewer than three numbers");
    check(5, !hasPythagoreanTriplet({-3, -4, -5}) && !hasPythagoreanTriplet({-3, 4, 5}),
          "negative numbers are ignored (triplets are positive)");
    check(6, !hasPythagoreanTriplet({0, 5, 5}) && !hasPythagoreanTriplet({0, 0, 0}),
          "zeros do not make degenerate triplets");
    check(7, !hasPythagoreanTriplet({5, 5, 7}) && !hasPythagoreanTriplet({1, 1, 1}),
          "no triple from repeated values alone");

    result = findPythagoreanTriplet({6, 8, 10, 6, 8, 10});
    check(8, equalsTriplet(result, {6, 8, 10}), "duplicated values are fine | Got: " + show(result));

    result = findPythagoreanTriplet({20, 99, 101, 1000});
    check(9, equalsTriplet(result, {20, 99, 101}), "larger values (20, 99, 101) | Got: " + show(result));

    JavaRandom rng(105);
    std::vector<std::string> bad;
    int withTriplet = 0;
    int without = 0;
    for (int round = 0; round < 5000; round++) {
        std::vector<int32_t> numbers(static_cast<size_t>(rng.nextInt(11)));
        for (size_t i = 0; i < numbers.size(); i++) {
            numbers[i] = rng.nextInt(19) - 2;
        }
        auto found = findPythagoreanTriplet(numbers);
        bool expected = hasPythagoreanTripletBruteForce(numbers);
        if (expected) {
            withTriplet++;
        } else {
            without++;
        }
        bool valid = !found.has_value();
        if (!valid) {
            const std::vector<int32_t>& f = *found;
            valid = square(f[0]) + square(f[1]) == square(f[2]) && *std::min_element(f.begin(), f.end()) > 0;
            for (int32_t v : f) {
                valid = valid && count(numbers, v) >= count(f, v);
            }
        }
        if (found.has_value() != expected || !valid) {
            bad.push_back(fmt(numbers) + " -> " + show(found));
        }
    }
    bool ok = bad.empty() && withTriplet > 100 && without > 100;
    std::vector<std::string> firstBad(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(2, bad.size())));
    check(10, ok,
          std::format("5000 seeded random arrays match the three-loop oracle, and any triple returned really is one "
                      "taken from the input ({} with, {} without) | Bad: {}",
                      withTriplet, without, fmt(firstBad)));

    return failures > 0 ? 1 : 0;
}
