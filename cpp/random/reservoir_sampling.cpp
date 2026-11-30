/*
 * This problem was asked by Facebook.
 *
 * Given a stream of elements too large to store in memory, pick a random
 * element from the stream with uniform probability.
 */

#include <cmath>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <random>
#include <stdexcept>
#include <string>
#include <vector>

/** java.util.Random: the exact 48-bit LCG, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    /** Uniform int in [0, bound), exactly as java.util.Random.nextInt(int). */
    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r;
                 static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r = u % bound)
                                      + static_cast<uint32_t>(m)) < 0;
                 u = next(31)) {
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

/** Stand-in for ThreadLocalRandom.current(): a per-thread generator seeded from std::random_device. */
static JavaRandom& threadLocalRandom() {
    thread_local JavaRandom rng(static_cast<int64_t>(std::random_device{}()) << 20
                                ^ static_cast<int64_t>(std::random_device{}()));
    return rng;
}

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * Reservoir sampling (k=1): keep the first element as the current pick, then for each subsequent i-th
 * element (1-indexed), replace the pick with probability 1/i. This consumes the stream in a single pass and
 * never holds more than one element at a time.
 *
 * An empty stream returns std::nullopt (Java: null). A null rng pointer means the thread-local generator.
 * The stream is any Java-style iterator exposing hasNext() / next().
 *
 * Time Complexity: O(n), one pass over the stream
 * Space Complexity: O(1)
 */
template <typename Stream>
static auto reservoirSample(Stream& stream, JavaRandom* rng = nullptr)
    -> std::optional<decltype(stream.next())> {
    JavaRandom& random = rng != nullptr ? *rng : threadLocalRandom();
    std::optional<decltype(stream.next())> chosen;
    int32_t i = 0;

    while (stream.hasNext()) {
        auto item = stream.next();
        i++;
        if (random.nextInt(i) == 0) {   // probability 1/i (Python: randint(1, i) == 1)
            chosen = std::move(item);
        }
    }

    return chosen;
}

/** Java-style iterator over a vector (stands in for List.iterator()). */
template <typename T>
class ListIterator {
public:
    explicit ListIterator(const std::vector<T>& items) : items_(items) {}

    bool hasNext() const { return index_ < items_.size(); }

    T next() {
        if (index_ >= items_.size()) {
            throw NoSuchElementException("exhausted");
        }
        return items_[index_++];
    }

private:
    const std::vector<T>& items_;
    std::size_t index_ = 0;
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::vector<int32_t>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

static std::string fmt(const std::optional<int32_t>& value) {
    return value ? std::to_string(*value) : "null";
}

/** A true one-pass generator: elements are produced on demand and never stored. */
class Generator {
public:
    bool hasNext() const { return next_ < 1000; }

    int32_t next() {
        if (next_ >= 1000) {
            throw NoSuchElementException("exhausted");
        }
        return next_++;
    }

private:
    int32_t next_ = 0;
};

int main() {
    JavaRandom rng(7);

    // Test 1: single-element stream always returns that element.
    const std::vector<int32_t> single = {42};
    ListIterator<int32_t> singleStream(single);
    std::optional<int32_t> result = reservoirSample(singleStream, &rng);
    check(1, result.has_value() && *result == 42, "Expected: 42, Got: " + fmt(result));

    // Test 2: empty stream returns null.
    const std::vector<int32_t> none;
    ListIterator<int32_t> emptyStream(none);
    result = reservoirSample(emptyStream, &rng);
    check(2, !result.has_value(), "Expected: null, Got: " + fmt(result));

    // Test 3: uniformity check over many trials. Each of the 5 elements should be picked roughly 1/5 of the
    // time; allow generous slack since this is a randomized statistical test, not an exact one.
    const std::vector<int32_t> population = {0, 1, 2, 3, 4};
    const int32_t trials = 20'000;
    std::vector<int32_t> counts(population.size(), 0);
    for (int32_t t = 0; t < trials; t++) {
        ListIterator<int32_t> stream(population);
        const int32_t picked = *reservoirSample(stream, &rng);
        counts[static_cast<std::size_t>(picked)]++;
    }
    const double expectedShare = static_cast<double>(trials) / static_cast<double>(population.size());
    bool withinTolerance = true;
    for (const int32_t count : counts) {
        withinTolerance = withinTolerance && std::abs(count - expectedShare) / expectedShare < 0.15;
    }
    check(3, withinTolerance, "Counts: " + fmt(counts) + " | Expected each near: " + std::format("{:.0f}", expectedShare));

    // Test 4: works with a true one-pass generator (not just a list iterator): elements are produced on
    // demand and never stored.
    Generator generator;
    result = reservoirSample(generator, &rng);
    const bool inRange = result.has_value() && 0 <= *result && *result < 1000;
    check(4, inRange, "Got: " + fmt(result) + " (expected in [0, 1000))");

    // Extra: the default (thread-local) generator also returns a member of the stream.
    ListIterator<int32_t> defaultStream(population);
    const std::optional<int32_t> fromDefault = reservoirSample(defaultStream);
    check(5, fromDefault.has_value() && 0 <= *fromDefault && *fromDefault < 5,
          "default generator returns a stream element | Got: " + fmt(fromDefault));

    return failures > 0 ? 1 : 0;
}
