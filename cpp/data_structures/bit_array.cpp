/*
 * This problem was asked by Amazon.
 *
 * Implement a bit array.
 *
 * A bit array is a space efficient array that holds a value of 1 or 0 at
 * each index.
 *
 * init(size): initialize the array with size
 * set(i, val): updates index at i with val where val is either 1 or 0.
 * get(i): gets the value at index i
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <typeinfo>
#include <vector>

/**
 * Packs 8 bits per byte into a byte array, so size bits take ceil(size / 8) bytes instead of one object (or
 * even one byte) per bit. Bit i lives in byte i / 8 at position i % 8. The constructor is init(size).
 *
 * All bits start at 0. Out-of-range indices throw std::out_of_range (Java: IndexOutOfBoundsException) and
 * values other than 0 or 1 throw std::invalid_argument (IllegalArgumentException); a negative size throws
 * std::invalid_argument.
 *
 * Time Complexity: O(1) per get/set
 * Space Complexity: O(size / 8)
 */
class BitArray {
public:
    explicit BitArray(int32_t size) : size_(size) {
        if (size < 0) {
            throw std::invalid_argument("size must be non-negative");
        }
        bytes_.assign(static_cast<std::size_t>((static_cast<int64_t>(size) + 7) / 8), 0);   // int64: size + 7 can overflow an int32
    }

    /** Number of bits. */
    int32_t size() const { return size_; }

    /** Number of bytes backing the array (for tests). */
    int32_t byteCount() const { return static_cast<int32_t>(bytes_.size()); }

    /** Sets the bit at index i to val (0 or 1). The index is validated before the value, as in the Python. */
    void set(int32_t i, int32_t val) {
        checkIndex(i);
        if (val != 0 && val != 1) {
            throw std::invalid_argument("val must be 0 or 1");
        }
        const std::size_t b = static_cast<std::size_t>(i / 8);
        if (val == 1) {
            bytes_[b] = static_cast<int8_t>(bytes_[b] | static_cast<int8_t>(1 << (i % 8)));
        } else {
            bytes_[b] = static_cast<int8_t>(bytes_[b] & static_cast<int8_t>(~(1 << (i % 8))));
        }
    }

    /** Returns the bit (0 or 1) at index i. */
    int32_t get(int32_t i) const {
        checkIndex(i);
        return (bytes_[static_cast<std::size_t>(i / 8)] >> (i % 8)) & 1;
    }

private:
    void checkIndex(int32_t i) const {
        if (i < 0 || i >= size_) {
            throw std::out_of_range(std::format("index {} out of range for size {}", i, size_));
        }
    }

    int32_t size_;
    std::vector<int8_t> bytes_;   // signed like a Java byte, so bit 7 is the sign bit
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/**
 * Deterministic generator with the exact algorithm of java.util.Random (48-bit LCG), so the seeded stream
 * is identical to the Java test's.
 */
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

    bool nextBoolean() { return next(1) != 0; }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

static std::string render(const BitArray& bits) {
    std::string out = "[";
    for (int32_t i = 0; i < bits.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += std::to_string(bits.get(i));
    }
    return out + "]";
}

/** Returns std::nullopt when call() throws E, otherwise a description of what happened instead. */
template <typename E, typename F>
static std::optional<std::string> expectThrows(F&& call) {
    try {
        call();
        return "no exception";
    } catch (const E&) {
        return std::nullopt;
    } catch (const std::exception& e) {
        return std::string(typeid(e).name());
    }
}

static std::string gotSuffix(const std::optional<std::string>& problem) {
    return problem ? " | Got: " + *problem : "";
}

int main() {
    BitArray bits(20);
    bool allZero = true;
    for (int32_t i = 0; i < 20; ++i) {
        allZero = allZero && bits.get(i) == 0;
    }
    check(1, allZero, "all bits start at 0");

    for (int32_t i : {0, 7, 8, 19}) {
        bits.set(i, 1);
    }
    bool matches = true;
    for (int32_t i = 0; i < 20; ++i) {
        int32_t expected = (i == 0 || i == 7 || i == 8 || i == 19) ? 1 : 0;
        matches = matches && bits.get(i) == expected;
    }
    check(2, matches, "bits at byte boundaries (0, 7, 8, 19) | Got: " + render(bits));

    bits.set(7, 0);
    check(3, bits.get(7) == 0 && bits.get(0) == 1 && bits.get(8) == 1, "clearing one bit leaves its neighbours alone");

    bits.set(8, 1);
    bits.set(8, 1);
    check(4, bits.get(8) == 1, "setting an already-set bit is idempotent");

    bits.set(3, 0);
    check(5, bits.get(3) == 0, "clearing an already-clear bit is idempotent");

    check(6, bits.byteCount() == 3, std::format("20 bits use 3 bytes | Got: {}", bits.byteCount()));

    auto problem = expectThrows<std::out_of_range>([&bits] { bits.get(20); });
    check(7, !problem, "get(20) throws IndexOutOfBoundsException" + gotSuffix(problem));
    problem = expectThrows<std::out_of_range>([&bits] { bits.set(-1, 1); });
    check(8, !problem, "set(-1, 1) throws IndexOutOfBoundsException" + gotSuffix(problem));
    problem = expectThrows<std::invalid_argument>([&bits] { bits.set(0, 2); });
    check(9, !problem, "set(0, 2) throws IllegalArgumentException" + gotSuffix(problem));

    BitArray empty(0);
    check(10, empty.size() == 0 && empty.byteCount() == 0, "size 0");

    // Extra Java cases: the sign bit of a byte (bit 7), a negative size, and a randomized comparison.
    BitArray signBits(16);
    signBits.set(7, 1);
    signBits.set(15, 1);
    bool signOk = signBits.get(7) == 1 && signBits.get(15) == 1 && signBits.get(6) == 0 && signBits.get(14) == 0;
    signBits.set(7, 0);
    signOk = signOk && signBits.get(7) == 0 && signBits.get(15) == 1;
    check(11, signOk, "bit 7 of a byte (the sign bit of a Java byte) sets, reads and clears correctly");

    problem = expectThrows<std::invalid_argument>([] { BitArray negative(-1); });
    check(12, !problem, "a negative size throws IllegalArgumentException" + gotSuffix(problem));

    JavaRandom rng(88);
    const int32_t size = 1003;
    BitArray subject(size);
    std::vector<bool> oracle(static_cast<std::size_t>(size), false);
    int bad = 0;
    for (int step = 0; step < 20'000; ++step) {
        int32_t i = rng.nextInt(size);
        if (rng.nextBoolean()) {
            int32_t val = rng.nextInt(2);
            subject.set(i, val);
            oracle[static_cast<std::size_t>(i)] = val == 1;
        } else if (subject.get(i) != (oracle[static_cast<std::size_t>(i)] ? 1 : 0)) {
            ++bad;
        }
    }
    for (int32_t i = 0; i < size; ++i) {
        if (subject.get(i) != (oracle[static_cast<std::size_t>(i)] ? 1 : 0)) {
            ++bad;
        }
    }
    check(13, bad == 0 && subject.byteCount() == 126,
          std::format("20000 seeded random set/get operations match a boolean[] | Bad: {}", bad));

    return failures > 0 ? 1 : 0;
}
