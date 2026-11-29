/*
 * This problem was asked by Squarespace.
 *
 * Write a function, addSubtract, which alternately adds and subtracts curried arguments. Here are some sample operations:
 *
 * addSubtract(7) -> 7
 *
 * addSubtract(1)(2)(3) -> 1 + 2 - 3 -> 0
 *
 * addSubtract(-5)(10)(3)(9) -> -5 + 10 - 3 + 9 -> 11
 *
 * (C++ could overload operator(), but to mirror the Java port the curried calls are written
 * addSubtract(1).call(2).call(3), and the running total is read with value().)
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

class Running;
Running addSubtract(int64_t first);

/**
 * The running total together with the sign of the next operation. Python used a callable int subclass; this
 * small immutable class plays that role: value() is the total and call(int64_t) returns a NEW Running with
 * the number added or subtracted, so curried calls look like addSubtract(1).call(2).call(3). Because each call
 * returns a fresh object and nothing is mutated, a partial result can be reused: f = addSubtract(1);
 * f.call(2) and f.call(5) do not affect each other.
 *
 * Arithmetic overflow throws std::overflow_error (the ArithmeticException equivalent) instead of silently
 * wrapping around.
 */
class Running {
public:
    /** The running total after the arguments seen so far. */
    int64_t value() const { return total_; }

    /** Adds or subtracts the number (alternating, starting with an addition) and returns the new state. */
    Running call(int64_t number) const {
        int64_t delta = number;
        if (nextSign_ <= 0 && __builtin_sub_overflow(static_cast<int64_t>(0), number, &delta)) {
            throw std::overflow_error("long overflow");   // Math.negateExact
        }
        int64_t sum = 0;
        if (__builtin_add_overflow(total_, delta, &sum)) {
            throw std::overflow_error("long overflow");   // Math.addExact
        }
        return Running(sum, -nextSign_);
    }

    bool operator==(const Running& other) const { return total_ == other.total_ && nextSign_ == other.nextSign_; }

    /** 31 * Long.hashCode(total) + nextSign, with Java's wrap-around done in unsigned arithmetic. */
    int32_t hashCode() const {
        const auto bits = static_cast<uint64_t>(total_);
        const auto longHash = static_cast<uint32_t>(bits ^ (bits >> 32));
        return static_cast<int32_t>(31u * longHash + static_cast<uint32_t>(nextSign_));
    }

    std::string toString() const { return std::to_string(total_); }

private:
    friend Running addSubtract(int64_t first);

    Running(int64_t total, int32_t nextSign) : total_(total), nextSign_(nextSign) {}

    int64_t total_;
    int32_t nextSign_;
};

/**
 * The first argument starts the total, then the following arguments are alternately added and subtracted,
 * beginning with an addition: the second is added, the third subtracted, the fourth added, and so on (this
 * is how the prompt's examples work out: 1 + 2 - 3 = 0, -5 + 10 - 3 + 9 = 11). A single argument just gives
 * itself. Read the total with value(); continue the chain with call(next).
 *
 * Time Complexity: O(1) per call (O(k) for k arguments)
 * Space Complexity: O(1) per call
 */
Running addSubtract(int64_t first) {
    return Running(first, 1);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** java.util.Random's exact 48-bit linear congruential generator (only the methods this file needs). */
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
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); the sum wraps in Java.
            for (int32_t u = r;
                 static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound) +
                                      static_cast<uint32_t>(m)) < 0;
                 u = next(31)) {
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

int main() {
    constexpr int64_t kLongMax = INT64_MAX;
    constexpr int64_t kLongMin = INT64_MIN;

    Running result = addSubtract(7);
    check(1, result.value() == 7, std::format("addSubtract(7) -> 7 | Got: {}", result.toString()));

    result = addSubtract(1).call(2).call(3);
    check(2, result.value() == 0,
          std::format("addSubtract(1).call(2).call(3) -> 1 + 2 - 3 -> 0 | Got: {}", result.toString()));

    result = addSubtract(-5).call(10).call(3).call(9);
    check(3, result.value() == 11,
          std::format("addSubtract(-5).call(10).call(3).call(9) -> 11 | Got: {}", result.toString()));

    Running base = addSubtract(1);
    Running two = base.call(2);
    Running five = base.call(5);
    check(4, base.value() == 1 && two.value() == 3 && five.value() == 6 && two.call(10).value() == -7,
          std::format("partial results are not mutated by later calls (1 + 2 = 3, 1 + 5 = 6, 1 + 2 - 10 = -7) | "
                      "Got: {}, {}, {}, {}",
                      base.toString(), two.toString(), five.toString(), two.call(10).toString()));

    JavaRandom rng(166);
    int bad = 0;
    for (int round = 0; round < 500; ++round) {
        std::vector<int64_t> numbers(static_cast<size_t>(rng.nextInt(12) + 1));
        for (int64_t& number : numbers) {
            number = rng.nextInt(101) - 50;
        }
        int64_t expected = numbers[0];
        for (size_t i = 1; i < numbers.size(); ++i) {
            expected += i % 2 == 1 ? numbers[i] : -numbers[i];
        }
        Running chainRound = addSubtract(numbers[0]);
        for (size_t i = 1; i < numbers.size(); ++i) {
            chainRound = chainRound.call(numbers[i]);
        }
        if (chainRound.value() != expected) {
            ++bad;
        }
    }
    check(5, bad == 0,
          std::format("500 seeded random chains (first, then + - + - ...) match a direct sum | Bad: {}", bad));

    Running chain = addSubtract(0);
    int64_t expectedSum = 0;
    for (int64_t i = 1; i <= 2000; ++i) {
        chain = chain.call(i);
        expectedSum += i % 2 == 1 ? i : -i;   // 0, then +1 -2 +3 -4 ...
    }
    check(6, chain.value() == expectedSum,
          std::format("a chain of 2000 calls (no recursion involved) | Expected: {}, Got: {}", expectedSum,
                      chain.toString()));

    check(7,
          addSubtract(1).call(2).call(3).toString() == "0" && addSubtract(4).call(1).value() + 1 == 6 &&
              addSubtract(1).call(2) == addSubtract(1).call(2),
          "the result prints as a plain number, supports arithmetic on value(), and compares by state");

    // Python rejected floats, strings, None and bools with TypeError because its callable int subclass would
    // silently truncate them. C++'s static types already rule those out, so the nearest meaningful check is
    // that overflow is detected rather than silently wrapping.
    int rejected = 0;
    try {
        addSubtract(kLongMax).call(1);
    } catch (const std::overflow_error&) {
        ++rejected;
    }
    try {
        addSubtract(0).call(kLongMin).call(1).call(kLongMin);
    } catch (const std::overflow_error&) {
        ++rejected;
    }
    try {
        addSubtract(0).call(1).call(kLongMin);
    } catch (const std::overflow_error&) {
        ++rejected;
    }
    check(8, rejected == 3, "overflow throws ArithmeticException instead of silently wrapping around");

    return failures > 0 ? 1 : 0;
}
