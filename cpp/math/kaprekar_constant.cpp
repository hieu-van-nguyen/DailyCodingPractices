/*
 * This problem was asked by Salesforce.
 *
 * The number 6174 is known as Kaprekar's contant, after the mathematician who
 * discovered an associated property: for all four-digit numbers with at least
 * two distinct digits, repeatedly applying a simple procedure eventually
 * results in this value. The procedure is as follows:
 *
 * - For a given input x, create two new numbers that consist of the digits in
 *   x in ascending and descending order.
 * - Subtract the smaller number from the larger number.
 *
 * For example, this algorithm terminates in three steps when starting from
 * 1234:
 *
 * 4321 - 1234 = 3087
 * 8730 - 0378 = 8352
 * 8532 - 2358 = 6174
 *
 * Write a function that returns how many steps this will take for a given
 * input N.
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

static constexpr int32_t KAPREKAR_CONSTANT = 6174;

/** One round of the procedure on a four-digit number (leading zeros kept, e.g. 378 is 0378). */
static int32_t kaprekarStep(int32_t number) {
    std::string digits = std::format("{:04d}", number);
    std::sort(digits.begin(), digits.end());
    const int32_t ascending = std::stoi(digits);
    const int32_t descending = std::stoi(std::string(digits.rbegin(), digits.rend()));
    return descending - ascending;
}

static int32_t distinctDigits(int32_t number) {
    std::set<char> digitSet;
    for (const char c : std::format("{:04d}", number)) {
        digitSet.insert(c);
    }
    return static_cast<int32_t>(digitSet.size());
}

/**
 * The values visited from {@code number} until 6174 is reached, starting with {@code number} itself and
 * ending with 6174. For 1234 this is [1234, 3087, 8352, 6174]. The input is treated as a four-digit number
 * with leading zeros (so 1 means 0001).
 *
 * Throws std::invalid_argument unless 0 <= number <= 9999, or if all four digits are the same
 * (including 0000): that collapses to 0000 and never reaches 6174.
 */
static std::vector<int32_t> kaprekarSequence(int32_t number) {
    if (number < 0 || number > 9999) {
        throw std::invalid_argument("number must have at most four digits");
    }
    if (distinctDigits(number) == 1) {
        throw std::invalid_argument("number needs at least two distinct digits");
    }
    std::vector<int32_t> sequence;
    sequence.push_back(number);
    while (sequence.back() != KAPREKAR_CONSTANT) {
        sequence.push_back(kaprekarStep(sequence.back()));
    }
    return sequence;
}

/**
 * How many applications of the procedure it takes to reach 6174 from {@code number} (so 1234 takes 3, and
 * 6174 itself takes 0). The prompt's guarantee, that every such number gets there, is what makes the loop
 * finite; in fact it never needs more than 7 steps.
 *
 * Time Complexity: O(1): at most 7 steps on four digits
 * Space Complexity: O(1)
 */
static int32_t kaprekarSteps(int32_t number) {
    return static_cast<int32_t>(kaprekarSequence(number).size()) - 1;
}

/** Independent oracle for one step: pull the digits out with division and rebuild both numbers by arithmetic. */
static int32_t kaprekarStepByArithmetic(int32_t number) {
    std::array<int32_t, 4> digits{};
    for (std::size_t i = 0; i < 4; i++) {
        digits[i] = number % 10;
        number /= 10;
    }
    std::array<int32_t, 4> lowFirst = digits;
    std::sort(lowFirst.begin(), lowFirst.end());
    int32_t ascending = 0;
    int32_t descending = 0;
    int32_t pow = 1;
    for (std::size_t i = 0; i < 4; i++) {
        ascending += lowFirst[i] * (1000 / pow);
        descending += lowFirst[i] * pow;
        pow *= 10;
    }
    return descending - ascending;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java-style list text: [1, 2, 3]. */
static std::string fmt(const std::vector<int32_t>& list) {
    std::string out = "[";
    for (std::size_t i = 0; i < list.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(list[i]);
    }
    return out + "]";
}

/** Java-style TreeMap text: {a=1, b=2}. */
static std::string fmt(const std::map<int32_t, int32_t>& map) {
    std::string out = "{";
    bool firstEntry = true;
    for (const auto& [key, value] : map) {
        if (!firstEntry) {
            out += ", ";
        }
        firstEntry = false;
        out += std::format("{}={}", key, value);
    }
    return out + "}";
}

static std::vector<int32_t> head(const std::vector<int32_t>& list, std::size_t count) {
    return std::vector<int32_t>(list.begin(),
                                list.begin() + static_cast<std::ptrdiff_t>(std::min(count, list.size())));
}

int main() {
    std::vector<int32_t> result = kaprekarSequence(1234);
    check(1, result == std::vector<int32_t>{1234, 3087, 8352, 6174}, "prompt trace for 1234 | Got: " + fmt(result));
    check(2, kaprekarSteps(1234) == 3, std::format("the prompt: 1234 takes three steps | Got: {}", kaprekarSteps(1234)));

    check(3, kaprekarSteps(6174) == 0, "the constant itself needs no steps");
    check(4, kaprekarStep(3087) == 8352 && kaprekarStep(8352) == 6174 && kaprekarStep(6174) == 6174,
          "single steps from the prompt, and 6174 is a fixed point");

    const int32_t steps = kaprekarSteps(1);
    const std::vector<int32_t> one = kaprekarSequence(1);
    check(5, head(one, 2) == std::vector<int32_t>{1, 999} && steps == static_cast<int32_t>(one.size()) - 1,
          "1 is read as 0001: 1000 - 0001 = 999 | Got: " + fmt(head(one, 3)));

    std::vector<int32_t> errors;
    for (const int32_t number : std::vector<int32_t>{0, 1111, 2222, 9999, -5, 10000}) {
        try {
            kaprekarSteps(number);
            errors.push_back(number);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(6, errors.empty(),
          "repdigits (never reach 6174) and out-of-range numbers raise "
          "IllegalArgumentException | Accepted: " + fmt(errors));

    std::vector<int32_t> valid;
    for (int32_t n = 0; n < 10000; n++) {
        if (distinctDigits(n) > 1) {
            valid.push_back(n);
        }
    }
    std::map<int32_t, int32_t> counts;
    int32_t longest = 0;
    for (const int32_t n : valid) {
        const int32_t s = kaprekarSteps(n);
        counts[n] = s;
        longest = std::max(longest, s);
    }
    check(7, valid.size() == 9990 && longest == 7,
          std::format("all 9990 numbers with two or more distinct digits reach 6174, in at most 7 steps | Longest: {}",
                      longest));

    std::vector<int32_t> bad;
    for (int32_t n = 0; n < 10000; n++) {
        if (kaprekarStep(n) != kaprekarStepByArithmetic(n)) {
            bad.push_back(n);
        }
    }
    check(8, bad.empty(), "one step equals the arithmetic oracle for every number 0..9999 | Bad: " + fmt(head(bad, 3)));

    bad.clear();
    for (const int32_t n : valid) {
        const std::vector<int32_t> sequence = kaprekarSequence(n);
        int32_t occurrences = 0;
        for (const int32_t value : sequence) {
            if (value == KAPREKAR_CONSTANT) {
                occurrences++;
            }
        }
        if (sequence.back() != KAPREKAR_CONSTANT || occurrences != 1) {
            bad.push_back(n);
        }
    }
    check(9, bad.empty(), "every trace ends at 6174, reached for the first time at its end | Bad: " + fmt(head(bad, 3)));

    std::map<int32_t, int32_t> histogram;
    for (const auto& entry : counts) {
        histogram[entry.second] += 1;
    }
    int32_t total = 0;
    for (const auto& entry : histogram) {
        total += entry.second;
    }
    const auto zero = histogram.find(0);
    const auto seven = histogram.find(7);
    check(10,
          total == 9990 && zero != histogram.end() && zero->second == 1 && seven != histogram.end() && seven->second > 0,
          "step-count histogram over all valid inputs: " + fmt(histogram));

    return failures > 0 ? 1 : 0;
}
