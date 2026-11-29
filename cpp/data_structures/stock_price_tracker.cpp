/*
 * This problem was asked by Two Sigma.
 *
 * You're tracking stock price at a given instance of time. Implement an API with the following functions: add(), update(), remove(), which adds/updates/removes a datapoint for the stock price you are tracking. The data is given as (timestamp, price), where timestamp is specified in unix epoch time.
 *
 * Also, provide max(), min(), and average() functions that give the max/min/average of all values seen thus far
 */

#include <array>
#include <bit>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <optional>
#include <queue>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>

// Java's Math.round (floor(x + 0.5), computed exactly).
static int64_t javaRound(double x) {
    const double r = std::floor(x);
    return static_cast<int64_t>(x - r >= 0.5 ? r + 1 : r);
}

/** Java's NoSuchElementException. */
struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * In-file replacement for the BigDecimal running sum: an exact fixed-point accumulator. Every finite double is
 * an integer multiple of 2^-1074, so the sum of any number of doubles is an exact integer count of 2^-1074 units,
 * kept here as a two's complement integer of kWords 32-bit words (2304 bits, far more than the 2^2098 range of
 * a double times any realistic count). add/subtract only touch the few words the double occupies (plus carry).
 * toDouble(count) divides that exact sum by count and rounds ONCE to the nearest double (ties to even), which is
 * what BigDecimal.divide(..., MathContext(80)).doubleValue() yields except for quotients within 1e-80 of a
 * rounding midpoint.
 */
class ExactSum {
public:
    void add(double value) { accumulate(value, false); }

    void subtract(double value) { accumulate(value, true); }

    /** True when the sum is exactly zero. */
    bool isZero() const {
        for (uint32_t word : words_) {
            if (word != 0) {
                return false;
            }
        }
        return true;
    }

    /** The exact sum divided by count (count > 0), rounded once to a double. */
    double divideToDouble(int32_t count) const {
        if (count <= 0) {
            throw std::domain_error("count must be positive");
        }
        if (isZero()) {
            return 0.0;
        }
        const bool negative = (words_[kWords - 1] & 0x80000000U) != 0;
        std::array<uint32_t, kWords> magnitude = words_;
        if (negative) {
            negateInPlace(magnitude);
        }
        // Dividend = magnitude * 2^64, so the integer quotient carries 64 extra bits for correct rounding.
        std::vector<uint32_t> quotient(kWords + 2, 0);
        for (std::size_t i = 0; i < kWords; ++i) {
            quotient[i + 2] = magnitude[i];
        }
        const uint64_t divisor = static_cast<uint32_t>(count);
        uint64_t rem = 0;
        for (std::size_t i = quotient.size(); i-- > 0;) {
            const uint64_t cur = (rem << 32) | quotient[i];
            quotient[i] = static_cast<uint32_t>(cur / divisor);
            rem = cur % divisor;
        }
        // value = quotient * 2^-(1074 + 64) (+ a fraction of one quotient unit when rem != 0).
        int top = -1;
        for (std::size_t i = quotient.size(); i-- > 0;) {
            if (quotient[i] != 0) {
                top = static_cast<int>(i) * 32 + 31 - std::countl_zero(quotient[i]);
                break;
            }
        }
        if (top < 0) {
            return 0.0;
        }
        const int drop = std::max(top - 52, 64);     // 53 significant bits, or the subnormal grid 2^-1074
        uint64_t mantissa = 0;
        for (int k = 0; k < 54; ++k) {
            if (bitAt(quotient, drop + k)) {
                mantissa |= uint64_t{1} << k;
            }
        }
        const bool half = bitAt(quotient, drop - 1);
        const bool below = rem != 0 || anyBitBelow(quotient, drop - 1);
        if (half && (below || (mantissa & 1U) != 0)) {
            ++mantissa;
        }
        const double magnitudeResult = std::ldexp(static_cast<double>(mantissa), drop - (1074 + 64));
        return negative ? -magnitudeResult : magnitudeResult;
    }

private:
    static constexpr std::size_t kWords = 72;
    std::array<uint32_t, kWords> words_{};

    static void negateInPlace(std::array<uint32_t, kWords>& w) {
        uint64_t carry = 1;
        for (uint32_t& word : w) {
            const uint64_t cur = static_cast<uint64_t>(static_cast<uint32_t>(~word)) + carry;
            word = static_cast<uint32_t>(cur & 0xFFFFFFFFULL);
            carry = cur >> 32;
        }
    }

    static bool bitAt(const std::vector<uint32_t>& v, int index) {
        const std::size_t word = static_cast<std::size_t>(index) / 32;
        return word < v.size() && ((v[word] >> (index % 32)) & 1U) != 0;
    }

    /** True when any bit with index < limit is set. */
    static bool anyBitBelow(const std::vector<uint32_t>& v, int limit) {
        const std::size_t fullWords = static_cast<std::size_t>(limit) / 32;
        for (std::size_t i = 0; i < fullWords; ++i) {
            if (v[i] != 0) {
                return true;
            }
        }
        const int rest = limit % 32;
        return rest != 0 && (v[fullWords] & ((uint32_t{1} << rest) - 1U)) != 0;
    }

    void accumulate(double value, bool subtract) {
        const uint64_t bits = std::bit_cast<uint64_t>(value);
        const bool negative = (bits >> 63) != 0;
        const uint64_t biased = (bits >> 52) & 0x7FFU;
        const uint64_t fraction = bits & ((uint64_t{1} << 52) - 1);
        // value = +-mantissa * 2^(shift - 1074)
        const uint64_t mantissa = biased == 0 ? fraction : (fraction | (uint64_t{1} << 52));
        const unsigned shift = biased == 0 ? 0U : static_cast<unsigned>(biased) - 1U;
        if (mantissa == 0) {
            return;
        }
        const unsigned bitOffset = shift % 32;
        const std::size_t wordIndex = shift / 32;
        const uint64_t lowPart = (mantissa & 0xFFFFFFFFULL) << bitOffset;     // < 2^63
        const uint64_t highPart = (mantissa >> 32) << bitOffset;              // < 2^52
        const uint64_t middle = (lowPart >> 32) + (highPart & 0xFFFFFFFFULL);
        const std::array<uint32_t, 4> piece = {
            static_cast<uint32_t>(lowPart & 0xFFFFFFFFULL),
            static_cast<uint32_t>(middle & 0xFFFFFFFFULL),
            static_cast<uint32_t>((highPart >> 32) + (middle >> 32)),
            0U,
        };
        if (negative != subtract) {
            subtractAt(wordIndex, piece);
        } else {
            addAt(wordIndex, piece);
        }
    }

    void addAt(std::size_t wordIndex, const std::array<uint32_t, 4>& piece) {
        uint64_t carry = 0;
        for (std::size_t i = 0; wordIndex + i < kWords; ++i) {
            const uint64_t operand = i < piece.size() ? piece[i] : 0U;
            if (i >= piece.size() && carry == 0) {
                break;
            }
            const uint64_t cur = static_cast<uint64_t>(words_[wordIndex + i]) + operand + carry;
            words_[wordIndex + i] = static_cast<uint32_t>(cur & 0xFFFFFFFFULL);
            carry = cur >> 32;
        }
    }

    void subtractAt(std::size_t wordIndex, const std::array<uint32_t, 4>& piece) {
        int64_t borrow = 0;
        for (std::size_t i = 0; wordIndex + i < kWords; ++i) {
            const int64_t operand = i < piece.size() ? static_cast<int64_t>(piece[i]) : 0;
            if (i >= piece.size() && borrow == 0) {
                break;
            }
            const int64_t cur = static_cast<int64_t>(words_[wordIndex + i]) - operand - borrow;
            words_[wordIndex + i] = static_cast<uint32_t>(cur & 0xFFFFFFFFLL);
            borrow = cur < 0 ? 1 : 0;
        }
    }
};

/** Java's Double.toString for the magnitudes used here (plain notation, always with a fractional part). */
static std::string javaDouble(double value) {
    if (std::isnan(value)) {
        return "NaN";
    }
    if (std::isinf(value)) {
        return value > 0 ? "Infinity" : "-Infinity";
    }
    std::string text = std::format("{}", value);
    if (text.find('.') == std::string::npos && text.find('e') == std::string::npos) {
        text += ".0";
    }
    return text;
}

/** Java's Double.compare: numeric order, with -0.0 below 0.0. */
static int compareDouble(double a, double b) {
    if (a < b) {
        return -1;
    }
    if (a > b) {
        return 1;
    }
    const int64_t x = std::bit_cast<int64_t>(a);
    const int64_t y = std::bit_cast<int64_t>(b);
    return x == y ? 0 : (x < y ? -1 : 1);
}

/**
 * Datapoints live in a map timestamp -> price, together with a running exact sum (an exact fixed-point integer
 * built from the exact binary value of each double, so repeated add/remove never drifts the way a double total
 * would) and a count. average() is therefore O(1). max() and min() use a max-heap and a min-heap of
 * (price, timestamp) entries with lazy deletion: update and remove do not search the heaps; an entry is simply
 * ignored, and popped, when it surfaces on top while the map no longer holds that exact (timestamp, price).
 * Each entry is popped at most once, so every operation is O(log n) amortised.
 *
 * "All values seen thus far" is read as the datapoints currently held: an updated point counts with its new
 * price, and a removed point no longer counts. max, min and average return std::nullopt (Java: null) when there
 * are none. add on an existing timestamp throws std::invalid_argument (use update); update or remove on an
 * unknown timestamp throws NoSuchElementException. Prices must be finite numbers (NaN and infinities throw
 * std::invalid_argument).
 *
 * Time Complexity: add, update, remove O(log n); max, min O(log n) amortised; average O(1)
 * Space Complexity: O(n + number of updates) until stale heap entries are purged
 */
class StockPriceTracker {
public:
    void add(int64_t timestamp, double price) {
        checkPrice(price);
        if (prices_.contains(timestamp)) {
            throw std::invalid_argument("timestamp " + std::to_string(timestamp) + " already has a price; use update");
        }
        prices_.insert_or_assign(timestamp, price);
        total_.add(price);
        push(timestamp, price);
    }

    void update(int64_t timestamp, double price) {
        checkPrice(price);
        const auto found = prices_.find(timestamp);
        if (found == prices_.end()) {
            throw NoSuchElementException("unknown timestamp " + std::to_string(timestamp));
        }
        const double old = found->second;
        total_.add(price);
        total_.subtract(old);
        found->second = price;
        if (price != old) {
            push(timestamp, price);
        }
    }

    void remove(int64_t timestamp) {
        const auto found = prices_.find(timestamp);
        if (found == prices_.end()) {
            throw NoSuchElementException("unknown timestamp " + std::to_string(timestamp));
        }
        const double old = found->second;
        prices_.erase(found);
        total_.subtract(old);
    }

    /** Highest current price, or std::nullopt when the tracker is empty. */
    std::optional<double> max() {
        while (!maxHeap_.empty() && !isLive(maxHeap_.top())) {
            maxHeap_.pop();
        }
        return maxHeap_.empty() ? std::nullopt : std::optional<double>(maxHeap_.top().price);
    }

    /** Lowest current price, or std::nullopt when the tracker is empty. */
    std::optional<double> min() {
        while (!minHeap_.empty() && !isLive(minHeap_.top())) {
            minHeap_.pop();
        }
        return minHeap_.empty() ? std::nullopt : std::optional<double>(minHeap_.top().price);
    }

    /** Average of the current prices (exact sum, one final rounding to double), or std::nullopt when empty. */
    std::optional<double> average() const {
        return prices_.empty() ? std::nullopt : std::optional<double>(exactAverage(total_, static_cast<int32_t>(prices_.size())));
    }

    int32_t size() const {
        return static_cast<int32_t>(prices_.size());
    }

    static double exactAverage(const ExactSum& sum, int32_t count) {
        return sum.divideToDouble(count);
    }

private:
    struct Entry {
        double price;
        int64_t timestamp;
    };

    /**
     * std::priority_queue keeps its LARGEST element on top, so these comparators say "a has lower priority than b",
     * i.e. a sorts AFTER b in Java's order. Max-heap Java order: (-price, timestamp); min-heap: (price, timestamp).
     */
    struct MaxOrder {
        bool operator()(const Entry& a, const Entry& b) const {
            const int byPrice = compareDouble(-a.price, -b.price);
            return byPrice != 0 ? byPrice > 0 : a.timestamp > b.timestamp;
        }
    };

    struct MinOrder {
        bool operator()(const Entry& a, const Entry& b) const {
            const int byPrice = compareDouble(a.price, b.price);
            return byPrice != 0 ? byPrice > 0 : a.timestamp > b.timestamp;
        }
    };

    std::unordered_map<int64_t, double> prices_;
    // Same ordering as the Python tuples (-price, timestamp) and (price, timestamp).
    std::priority_queue<Entry, std::vector<Entry>, MaxOrder> maxHeap_;
    std::priority_queue<Entry, std::vector<Entry>, MinOrder> minHeap_;
    ExactSum total_;

    static void checkPrice(double price) {
        if (std::isnan(price) || std::isinf(price)) {
            throw std::invalid_argument("price must be a finite number, got " + javaDouble(price));
        }
    }

    void push(int64_t timestamp, double price) {
        const Entry entry{price, timestamp};
        maxHeap_.push(entry);
        minHeap_.push(entry);
    }

    bool isLive(const Entry& entry) const {
        const auto current = prices_.find(entry.timestamp);
        return current != prices_.end() && current->second == entry.price;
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

    bool nextBoolean() {
        return next(1) != 0;
    }

    double nextDouble() {
        // Sequenced explicitly: Java evaluates next(26) before next(27), C++ operand order is unspecified.
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        const int64_t low = next(27);
        return static_cast<double>(high + low) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

/** Java's `Double == double` after unboxing: numeric equality, false for null. */
static bool is(const std::optional<double>& value, double expected) {
    return value.has_value() && *value == expected;
}

static std::string show(const std::optional<double>& value) {
    return value ? javaDouble(*value) : "null";
}

static bool raises(const std::function<void()>& action) {
    try {
        action();
        return false;
    } catch (const std::invalid_argument&) {
        return true;
    } catch (const NoSuchElementException&) {
        return true;
    }
}

int main() {
    StockPriceTracker tracker;
    bool ok = !tracker.max() && !tracker.min() && !tracker.average() && tracker.size() == 0;
    check(1, ok, "an empty tracker has no max, min or average");

    tracker.add(1600000000L, 100.0);
    tracker.add(1600000060L, 105.5);
    tracker.add(1600000120L, 98.25);
    ok = is(tracker.max(), 105.5) && is(tracker.min(), 98.25)
         && std::abs(*tracker.average() - (100 + 105.5 + 98.25) / 3) < 1e-12;
    check(2, ok, std::format("three datapoints: max 105.5, min 98.25, average {:.4f}", *tracker.average()));

    tracker.update(1600000060L, 90.0);
    ok = is(tracker.max(), 100.0) && is(tracker.min(), 90.0)
         && std::abs(*tracker.average() - (100 + 90 + 98.25) / 3) < 1e-12;
    check(3, ok, "updating the old maximum down to 90 moves max to 100 and min to 90 | Got: " + show(tracker.max())
                     + ", " + show(tracker.min()));

    tracker.remove(1600000000L);
    ok = is(tracker.max(), 98.25) && is(tracker.min(), 90.0) && tracker.size() == 2;
    check(4, ok, "removing the 100 datapoint leaves max 98.25 | Got: " + show(tracker.max()));

    tracker.update(1600000060L, 90.0);
    tracker.update(1600000060L, 99.0);
    tracker.update(1600000060L, 90.0);
    ok = is(tracker.min(), 90.0) && is(tracker.max(), 98.25);
    check(5, ok, "a price going away and coming back is handled (stale heap entries are never trusted)");

    // The Python test also feeds "9" and True; wrong types cannot be expressed with a double parameter, so
    // an update with NaN and a -infinity add take their places.
    StockPriceTracker& t = tracker;
    const std::vector<std::function<void()>> actions = {
        [&t] { t.add(1600000060L, 1); },
        [&t] { t.update(5, 1); },
        [&t] { t.remove(5); },
        [&t] { t.add(7, std::nan("")); },
        [&t] { t.add(7, std::numeric_limits<double>::infinity()); },
        [&t] { t.add(7, -std::numeric_limits<double>::infinity()); },
        [&t] { t.update(1600000060L, std::nan("")); },
    };
    int errors = 0;
    for (const auto& action : actions) {
        if (raises(action)) {
            ++errors;
        }
    }
    check(6, errors == 7 && tracker.size() == 2 && is(tracker.min(), 90.0) && is(tracker.max(), 98.25),
          "duplicate add, unknown update/remove and non-finite prices are rejected without changing state");

    tracker = StockPriceTracker();
    for (int i = 0; i < 1000; ++i) {
        tracker.add(i, 0.1);
    }
    for (int i = 0; i < 1000; ++i) {
        tracker.remove(i);
    }
    tracker.add(5, 0.1);
    check(7, is(tracker.average(), 0.1), "the exact running sum has no double drift after 1000 adds and removes "
                                         "(average is exactly 0.1) | Got: " + show(tracker.average()));

    int testNumber = 7;
    const std::vector<std::pair<int64_t, int32_t>> seedsAndSpans = {{176, 8}, {177, 60}, {178, 1000}};
    for (const auto& [seed, span] : seedsAndSpans) {
        ++testNumber;
        Random rng(seed);
        StockPriceTracker subject;
        std::unordered_map<int64_t, double> oracle;
        std::string bad;
        for (int step = 0; step < 5000; ++step) {
            const int64_t timestamp = rng.nextInt(span);
            double price = 0;
            if (rng.nextBoolean()) {
                price = 1 + rng.nextInt(50);
            } else {
                // Separate statements keep the multiply and the add apart so the compiler cannot fuse them into
                // an FMA (Java never does), which could change the rounding.
                const double scaled = rng.nextDouble() * 49;
                const double shifted = 1 + scaled;
                const double cents = shifted * 100;
                price = static_cast<double>(javaRound(cents)) / 100.0;
            }
            if (!oracle.contains(timestamp)) {
                subject.add(timestamp, price);
                oracle.insert_or_assign(timestamp, price);
            } else if (rng.nextDouble() < 0.5) {
                subject.update(timestamp, price);
                oracle.insert_or_assign(timestamp, price);
            } else {
                subject.remove(timestamp);
                oracle.erase(timestamp);
            }
            if (!oracle.empty()) {
                ExactSum sum;
                double expectedMax = -std::numeric_limits<double>::infinity();
                double expectedMin = std::numeric_limits<double>::infinity();
                for (const auto& entry : oracle) {
                    const double v = entry.second;
                    sum.add(v);
                    expectedMax = std::max(expectedMax, v);
                    expectedMin = std::min(expectedMin, v);
                }
                const double exact = StockPriceTracker::exactAverage(sum, static_cast<int32_t>(oracle.size()));
                if (!is(subject.max(), expectedMax) || !is(subject.min(), expectedMin) || !is(subject.average(), exact)) {
                    bad = "mismatch at step " + std::to_string(step);
                    break;
                }
            } else if (subject.max() || subject.average()) {
                bad = "expected empty at step " + std::to_string(step);
                break;
            }
        }
        check(testNumber, bad.empty(), "5000 seeded random add/update/remove over " + std::to_string(span)
                                           + " timestamps: max, min and average match a recomputation after every step | "
                                           + bad);
    }

    return failures > 0 ? 1 : 0;
}
