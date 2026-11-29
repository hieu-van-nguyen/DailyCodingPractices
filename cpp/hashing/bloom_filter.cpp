/*
 * This problem was asked by Triplebyte.
 *
 * Implement a data structure which carries out the following operations
 * without resizing the underlying array:
 *
 * add(value): Add a value to the set of values.
 * check(value): Check whether a value is in the set.
 * The check method may return occasional false positives (in other words,
 * incorrectly identifying an element as part of the set), but should always
 * correctly identify a true element.
 */

#include <array>
#include <bit>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include <vector>

/** java.util.Random: the exact 48-bit LCG, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int64_t nextLong() {
        const int32_t high = next(32);
        const int32_t low = next(32);
        return static_cast<int64_t>((static_cast<uint64_t>(static_cast<int64_t>(high)) << 32)
                                    + static_cast<uint64_t>(static_cast<int64_t>(low)));
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

namespace {

/** Minimal in-file SHA-256 (FIPS 180-4), standing in for Java's MessageDigest.getInstance("SHA-256"). */
std::array<uint8_t, 32> sha256(const std::string& message) {
    static constexpr std::array<uint32_t, 64> k = {
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2};
    std::array<uint32_t, 8> h = {0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
                                 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19};

    std::vector<uint8_t> data(message.begin(), message.end());
    const uint64_t bitLength = static_cast<uint64_t>(data.size()) * 8;
    data.push_back(0x80);
    while (data.size() % 64 != 56) {
        data.push_back(0);
    }
    for (int shift = 56; shift >= 0; shift -= 8) {
        data.push_back(static_cast<uint8_t>(bitLength >> shift));
    }

    const auto rotr = [](uint32_t x, int n) { return (x >> n) | (x << (32 - n)); };
    for (std::size_t offset = 0; offset < data.size(); offset += 64) {
        std::array<uint32_t, 64> w{};
        for (std::size_t i = 0; i < 16; ++i) {
            const std::size_t at = offset + i * 4;
            w[i] = (static_cast<uint32_t>(data[at]) << 24) | (static_cast<uint32_t>(data[at + 1]) << 16)
                   | (static_cast<uint32_t>(data[at + 2]) << 8) | static_cast<uint32_t>(data[at + 3]);
        }
        for (std::size_t i = 16; i < 64; ++i) {
            const uint32_t s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >> 3);
            const uint32_t s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16] + s0 + w[i - 7] + s1;
        }
        std::array<uint32_t, 8> v = h;
        for (std::size_t i = 0; i < 64; ++i) {
            const uint32_t s1 = rotr(v[4], 6) ^ rotr(v[4], 11) ^ rotr(v[4], 25);
            const uint32_t ch = (v[4] & v[5]) ^ (~v[4] & v[6]);
            const uint32_t temp1 = v[7] + s1 + ch + k[i] + w[i];
            const uint32_t s0 = rotr(v[0], 2) ^ rotr(v[0], 13) ^ rotr(v[0], 22);
            const uint32_t maj = (v[0] & v[1]) ^ (v[0] & v[2]) ^ (v[1] & v[2]);
            const uint32_t temp2 = s0 + maj;
            v[7] = v[6];
            v[6] = v[5];
            v[5] = v[4];
            v[4] = v[3] + temp1;
            v[3] = v[2];
            v[2] = v[1];
            v[1] = v[0];
            v[0] = temp1 + temp2;
        }
        for (std::size_t i = 0; i < 8; ++i) {
            h[i] += v[i];
        }
    }

    std::array<uint8_t, 32> digest{};
    for (std::size_t i = 0; i < 8; ++i) {
        for (std::size_t b = 0; b < 4; ++b) {
            digest[i * 4 + b] = static_cast<uint8_t>(h[i] >> (24 - 8 * static_cast<int>(b)));
        }
    }
    return digest;
}

/**
 * Java Double.toString for the values used here: integral values below 1e7 print with one decimal
 * ("1.0", "0.0"); everything else uses the shortest round-trip form.
 */
std::string javaDouble(double value) {
    if (std::isnan(value)) {
        return "NaN";
    }
    if (std::isfinite(value) && value == std::floor(value) && std::fabs(value) < 1e7) {
        return std::format("{:.1f}", value);
    }
    return std::format("{}", value);
}

}  // namespace

/**
 * A Bloom filter: a fixed array of `numBits` bits and `numHashes` hash functions. `add` sets
 * the bit at each of the value's hash positions; `check` answers true only if ALL of those bits are set. A
 * value that was added always finds its own bits set, so there are never false negatives; a value that was not
 * added may happen to find every one of its bits set by other values, which is the allowed occasional false
 * positive. The array never grows, and the memory is the same however many values are added (the false-positive
 * rate simply rises as it fills).
 *
 * The k positions come from ONE strong hash split into two numbers (double hashing:
 * position_i = h1 + i * h2 mod m). SHA-256 (truncated to 16 bytes) is used because Object.hashCode() of
 * arbitrary objects need not be stable between runs, which would make behaviour differ between runs. (The Python
 * original uses blake2b, which the Java standard library does not offer, so the exact bit positions differ.)
 * This port implements SHA-256 in-file and builds the same key strings as the Java original (the Java class name,
 * a colon, and the Java toString form), so the bit positions are identical to the Java ones.
 *
 * Values are keyed by their type and string form, so `1`, `1.0`, `"1"` and
 * `[1]` are four different values (overloads for int32_t, double, string and a vector of int32_t).
 *
 * add / check: O(numHashes) time, O(1) extra space.
 */
class BloomFilter {
public:
    BloomFilter(int32_t numBits, int32_t numHashes) : numBits_(numBits), numHashes_(numHashes) {
        if (numBits < 1 || numHashes < 1) {
            throw std::invalid_argument("numBits and numHashes must be at least 1");
        }
        bits_.assign(static_cast<std::size_t>((static_cast<int64_t>(numBits) + 7) / 8), 0);
    }

    /** Sizes the filter with the standard formulas: m = -n ln p / (ln 2)^2 bits, k = (m / n) ln 2 hashes. */
    static BloomFilter forCapacity(int32_t expectedItems, double falsePositiveRate) {
        if (expectedItems < 1 || !(0 < falsePositiveRate && falsePositiveRate < 1)) {
            throw std::invalid_argument("need expectedItems >= 1 and 0 < falsePositiveRate < 1");
        }
        const double ln2 = std::log(2.0);
        const double wanted = std::ceil(-expectedItems * std::log(falsePositiveRate) / (ln2 * ln2));
        if (!(wanted <= static_cast<double>(std::numeric_limits<int32_t>::max() - 8))) {
            throw std::invalid_argument("filter would be too large");
        }
        const auto bitCount = static_cast<int64_t>(wanted);
        // std::nearbyint rounds halves to even (default rounding mode), like Math.rint and Python's round().
        const int64_t hashes = std::max<int64_t>(
            1, static_cast<int64_t>(std::nearbyint(static_cast<double>(bitCount) / expectedItems * ln2)));
        return BloomFilter(static_cast<int32_t>(bitCount),
                           static_cast<int32_t>(std::min<int64_t>(hashes, std::numeric_limits<int32_t>::max())));
    }

    int32_t numBits() const { return numBits_; }

    int32_t numHashes() const { return numHashes_; }

    /** Number of add() calls so far. */
    int32_t count() const { return count_; }

    /** Read-only view of the underlying byte array (the Java tests read the field directly). */
    const std::vector<uint8_t>& rawBits() const { return bits_; }

    void add(int32_t value) { addKey("java.lang.Integer:" + std::to_string(value)); }
    void add(double value) { addKey("java.lang.Double:" + javaDouble(value)); }
    void add(const std::string& value) { addKey("java.lang.String:" + value); }
    void add(const char* value) { add(std::string(value)); }
    void add(const std::vector<int32_t>& value) { addKey(listKey(value)); }

    /** True if the value may be in the set (never a false negative); false if it is definitely not. */
    bool check(int32_t value) const { return checkKey("java.lang.Integer:" + std::to_string(value)); }
    bool check(double value) const { return checkKey("java.lang.Double:" + javaDouble(value)); }
    bool check(const std::string& value) const { return checkKey("java.lang.String:" + value); }
    bool check(const char* value) const { return check(std::string(value)); }
    bool check(const std::vector<int32_t>& value) const { return checkKey(listKey(value)); }

    /** Same as check, the counterpart of Python's `in` operator. */
    template <typename T>
    bool contains(const T& value) const {
        return check(value);
    }

    /** The theoretical chance that a value NOT in the set is reported present, given what was added so far. */
    double expectedFalsePositiveRate() const {
        return std::pow(1 - std::exp(-static_cast<double>(numHashes_) * count_ / numBits_), numHashes_);
    }

    int32_t bitsSet() const {
        int32_t total = 0;
        for (const uint8_t b : bits_) {
            total += std::popcount(b);
        }
        return total;
    }

private:
    int32_t numBits_;
    int32_t numHashes_;
    std::vector<uint8_t> bits_;
    int32_t count_ = 0;  // number of add() calls

    /** Java List.of(...) class names: List12 for up to two elements, ListN beyond; toString is [a, b]. */
    static std::string listKey(const std::vector<int32_t>& value) {
        std::string key = value.size() <= 2 ? "java.util.ImmutableCollections$List12:["
                                            : "java.util.ImmutableCollections$ListN:[";
        for (std::size_t i = 0; i < value.size(); ++i) {
            if (i > 0) {
                key += ", ";
            }
            key += std::to_string(value[i]);
        }
        return key + "]";
    }

    std::vector<int32_t> positions(const std::string& key) const {
        const std::array<uint8_t, 32> digest = sha256(key);
        uint64_t first = 0;
        uint64_t step = 0;
        for (std::size_t i = 0; i < 8; ++i) {
            first = (first << 8) | digest[i];
            step = (step << 8) | digest[8 + i];
        }
        step |= 1;  // odd, so it never gets stuck on a short cycle
        const auto m = static_cast<uint64_t>(numBits_);
        const uint64_t firstMod = first % m;
        const uint64_t stepMod = step % m;
        std::vector<int32_t> result(static_cast<std::size_t>(numHashes_));
        for (int32_t i = 0; i < numHashes_; ++i) {
            // both factors < 2^31, so no overflow
            result[static_cast<std::size_t>(i)] =
                static_cast<int32_t>((firstMod + (static_cast<uint64_t>(i) % m) * stepMod) % m);
        }
        return result;
    }

    void addKey(const std::string& key) {
        for (const int32_t position : positions(key)) {
            bits_[static_cast<std::size_t>(position >> 3)] =
                static_cast<uint8_t>(bits_[static_cast<std::size_t>(position >> 3)] | (1U << (position & 7)));
        }
        ++count_;
    }

    bool checkKey(const std::string& key) const {
        for (const int32_t position : positions(key)) {
            if (((bits_[static_cast<std::size_t>(position >> 3)] >> (position & 7)) & 1) == 0) {
                return false;
            }
        }
        return true;
    }
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java List<String>.toString form: [a, b]. */
static std::string fmt(const std::vector<std::string>& list) {
    std::string out = "[";
    for (std::size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += list[i];
    }
    return out + "]";
}

int main() {
    BloomFilter empty(1024, 4);
    bool anyPresent = false;
    for (int32_t v = 0; v < 1000; ++v) {
        anyPresent |= empty.check(v);
    }
    check(1, !anyPresent && empty.bitsSet() == 0, "a new filter reports nothing as present");

    BloomFilter bloom(256, 3);
    for (const std::string word : {"apple", "banana", "cherry"}) {
        bloom.add(word);
    }
    check(2, bloom.contains("apple") && bloom.contains("banana") && bloom.contains("cherry"),
          "values that were added are found");

    check(3, !bloom.check("durian"), "a value that was not added is (here) correctly absent");

    bloom = BloomFilter(2048, 3);
    bloom.add(1);
    check(4, bloom.check(1) && !bloom.check("1") && !bloom.check(1.0) && !bloom.check(std::vector<int32_t>{1}),
          "1, \"1\", 1.0 and [1] are different values");

    JavaRandom rng(118);
    bloom = BloomFilter(4096, 4);
    std::vector<std::string> items;
    for (int i = 0; i < 5000; ++i) {
        const int64_t suffix = rng.nextLong() & ((int64_t{1} << 40) - 1);
        items.push_back("user-" + std::to_string(suffix));
    }
    for (const std::string& item : items) {
        bloom.add(item);
    }
    std::vector<std::string> missed;
    for (const std::string& item : items) {
        if (!bloom.check(item)) {
            missed.push_back(item);
        }
    }
    check(5, missed.empty(),
          "no false negatives, even when the filter is badly overfilled (5000 values in 4096 bits) | Missed: "
              + fmt(std::vector<std::string>(missed.begin(),
                                             missed.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(2, missed.size())))));

    bloom = BloomFilter(64, 3);
    const uint8_t* storage = bloom.rawBits().data();
    const std::size_t size = bloom.rawBits().size();
    for (int32_t i = 0; i < 10000; ++i) {
        bloom.add(i);
    }
    check(6, bloom.rawBits().data() == storage && bloom.rawBits().size() == size && size == 8,
          std::format("the underlying array is never resized or replaced ({} bytes before and after 10000 adds)", size));

    bool allYes = true;
    for (int32_t i = 2000; i < 3000; ++i) {
        allYes &= bloom.check(i);
    }
    check(7, allYes && bloom.check("never added"),
          "a saturated filter says yes to everything: false positives are the price of the fixed size");

    bloom = BloomFilter::forCapacity(1000, 0.01);
    std::vector<std::string> members;
    for (int i = 0; i < 1000; ++i) {
        members.push_back("member-" + std::to_string(i));
    }
    for (const std::string& member : members) {
        bloom.add(member);
    }
    const int strangers = 20000;
    int falsePositives = 0;
    for (int i = 0; i < strangers; ++i) {
        if (bloom.check("stranger-" + std::to_string(i))) {
            ++falsePositives;
        }
    }
    const double measured = static_cast<double>(falsePositives) / strangers;
    const double predicted = bloom.expectedFalsePositiveRate();
    bool allMembers = true;
    for (const std::string& member : members) {
        allMembers &= bloom.check(member);
    }
    const bool ok = allMembers && measured < 0.02 && std::fabs(measured - predicted) < 0.01;
    check(8, ok,
          std::format("sized for 1000 values at 1%: {} bits, {} hashes; measured false-positive rate {:.4f} vs "
                      "predicted {:.4f}",
                      bloom.numBits(), bloom.numHashes(), measured, predicted));

    BloomFilter first(500, 3);
    BloomFilter second(500, 3);
    for (int32_t v = 0; v < 50; ++v) {
        first.add(v);
        second.add(v);
    }
    check(9, first.rawBits() == second.rawBits(),
          "the same adds give the same bits in every run (hashing is not randomised)");

    std::vector<std::string> errors;
    const std::array<std::array<int32_t, 2>, 2> badSizes{{{0, 3}, {10, 0}}};
    for (const auto& sizes : badSizes) {
        try {
            BloomFilter rejected(sizes[0], sizes[1]);
            errors.push_back(std::format("[{}, {}]", sizes[0], sizes[1]));
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    const std::array<int32_t, 3> badItems{0, 10, 10};
    const std::array<double, 3> badRates{0.01, 0, 1};
    for (std::size_t i = 0; i < badItems.size(); ++i) {
        try {
            BloomFilter::forCapacity(badItems[i], badRates[i]);
            errors.push_back("(" + std::to_string(badItems[i]) + ", " + javaDouble(badRates[i]) + ")");
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    try {
        BloomFilter::forCapacity(10, std::numeric_limits<double>::quiet_NaN());
        errors.push_back("NaN rate");
    } catch (const std::invalid_argument&) {
        // expected
    }
    check(10, errors.empty(), "invalid sizes raise IllegalArgumentException | Accepted: " + fmt(errors));

    return failures > 0 ? 1 : 0;
}
