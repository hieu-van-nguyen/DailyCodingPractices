/*
 * This problem was asked by Square.
 *
 * The Sieve of Eratosthenes is an algorithm used to generate all prime
 * numbers smaller than N. The method is to take increasingly larger prime
 * numbers, and mark their multiples as composite.
 *
 * For example, to find all primes less than 100, we would first mark
 * [4, 6, 8, ...] (multiples of two), then [6, 9, 12, ...] (multiples of
 * three), and so on. Once we have done this for all primes less than N, the
 * unmarked numbers that remain will be prime.
 *
 * Implement this algorithm.
 *
 * Bonus: Create a generator that produces primes indefinitely (that is,
 * without taking N as an input)
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

/** Thrown when next() is called on an exhausted iterator (java.util.NoSuchElementException). */
struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/** Java-style iterator: hasNext() / next(). */
template <typename T>
class Iterator {
public:
    virtual ~Iterator() = default;
    virtual bool hasNext() = 0;
    virtual T next() = 0;
};

/**
 * Returns every prime below n, in increasing order. A table marks each number as possibly prime; for every
 * prime p with p * p < n, all of its multiples from p * p upward are crossed off (smaller multiples have
 * a smaller prime factor and were already crossed off). What is left unmarked is prime. For n <= 2 the
 * result is empty.
 *
 * <p>Time Complexity: O(n log log n)
 * <p>Space Complexity: O(n)
 */
static std::vector<int32_t> sieve(int32_t n) {
    if (n <= 2) {
        return {};
    }

    std::vector<bool> composite(static_cast<size_t>(n), false);
    composite[0] = true;
    composite[1] = true;
    for (int64_t p = 2; p * p < n; p++) {
        if (!composite[static_cast<size_t>(p)]) {
            for (int64_t multiple = p * p; multiple < n; multiple += p) {
                composite[static_cast<size_t>(multiple)] = true;
            }
        }
    }
    std::vector<int32_t> primes;
    for (int32_t i = 0; i < n; i++) {
        if (!composite[static_cast<size_t>(i)]) {
            primes.push_back(i);
        }
    }
    return primes;
}

namespace {

/** The unbounded prime generator behind primes(); hasNext() is always true. */
class PrimeGenerator : public Iterator<int64_t> {
public:
    bool hasNext() override { return true; }

    int64_t next() override {
        while (true) {
            const int64_t current = n_++;
            const auto found = upcoming_.find(current);
            if (found == upcoming_.end()) {
                int64_t square = 0;
                if (__builtin_mul_overflow(current, current, &square)) {
                    throw std::overflow_error("long overflow");
                }
                upcoming_[square].push_back(current);
                return current;
            }
            const std::vector<int64_t> factors = std::move(found->second);
            upcoming_.erase(found);
            for (const int64_t p : factors) {
                upcoming_[current + p].push_back(p);
            }
        }
    }

private:
    std::unordered_map<int64_t, std::vector<int64_t>> upcoming_;
    int64_t n_ = 2;
};

}  // namespace

/**
 * Bonus: an unbounded generator (an Iterator whose hasNext() is always true). Instead of a fixed
 * table, keep a map from each upcoming composite number to the primes that will hit it. When the counter n
 * is not in the map it is prime: yield it and schedule its square (smaller multiples were scheduled by
 * smaller primes). When n is in the map it is composite: move each recorded prime on to its next multiple,
 * n + p. Values are int64_t; std::overflow_error is thrown once a prime's square would overflow an
 * int64_t (primes beyond about 3 billion).
 *
 * <p>Time Complexity: O(log log n) amortised per number
 * <p>Space Complexity: O(number of primes below sqrt(n)) in the map
 */
static std::unique_ptr<Iterator<int64_t>> primes() {
    return std::make_unique<PrimeGenerator>();
}

/** Independent oracle. */
static bool isPrimeByTrialDivision(int64_t n) {
    if (n < 2) {
        return false;
    }
    for (int64_t d = 2; d * d <= n; d++) {
        if (n % d == 0) {
            return false;
        }
    }
    return true;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::vector<int64_t> take(Iterator<int64_t>& generator, int32_t count) {
    std::vector<int64_t> result(static_cast<size_t>(count));
    for (int64_t& slot : result) {
        slot = generator.next();
    }
    return result;
}

static std::vector<int64_t> take(const std::unique_ptr<Iterator<int64_t>>& generator, int32_t count) {
    return take(*generator, count);
}

static std::vector<int64_t> widen(const std::vector<int32_t>& values) {
    return std::vector<int64_t>(values.begin(), values.end());
}

/** Java's Arrays.toString / List.toString form: [1, 2, 3]. */
template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += std::to_string(values[i]);
    }
    return out + "]";
}

int main() {
    const std::vector<int64_t> below100 = {2,  3,  5,  7,  11, 13, 17, 19, 23, 29, 31, 37, 41,
                                           43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97};
    std::vector<int32_t> result = sieve(100);
    check(1, widen(result) == below100, std::format("primes below 100 (25 of them) | Got {} primes", result.size()));

    bool ok = sieve(0).empty() && sieve(1).empty() && sieve(2).empty() && sieve(3) == std::vector<int32_t>{2} && sieve(-7).empty();
    check(2, ok, "tiny limits; the bound itself is excluded");

    ok = sieve(11) == std::vector<int32_t>{2, 3, 5, 7} && sieve(12) == std::vector<int32_t>{2, 3, 5, 7, 11};
    check(3, ok, "n is exclusive: sieve(11) leaves out 11");

    result = sieve(1000000);
    check(4, result.size() == 78498 && result.back() == 999983,
          std::format("78498 primes below a million, the last is 999983 | Got: {}, {}", result.size(), result.back()));

    const std::vector<int32_t> small = sieve(2000);
    const std::set<int32_t> primeSet(small.begin(), small.end());
    std::vector<int32_t> bad;
    for (int32_t n = 0; n < 2000; n++) {
        if ((primeSet.count(n) != 0) != isPrimeByTrialDivision(n)) {
            bad.push_back(n);
        }
    }
    const std::vector<int32_t> firstBad(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(3, bad.size())));
    check(5, bad.empty(), "every n below 2000 agrees with trial division | Bad: " + fmt(firstBad));

    check(6, take(primes(), 25) == below100, "the generator's first 25 values are the primes below 100");

    const std::vector<int64_t> tenThousand = take(primes(), 10000);
    ok = tenThousand == widen(sieve(104730)) && tenThousand.back() == 104729;
    check(7, ok, "the generator's first 10000 primes equal the sieve's; the 10000th is 104729");

    const std::unique_ptr<Iterator<int64_t>> generator = primes();
    const std::vector<int64_t> taken = take(generator, 5);
    const std::vector<int64_t> resumed = take(generator, 5);
    std::vector<int64_t> both(taken);
    both.insert(both.end(), resumed.begin(), resumed.end());
    check(8, both == std::vector<int64_t>(below100.begin(), below100.begin() + 10),
          "the generator resumes where it left off | Got: " + fmt(both));

    return failures > 0 ? 1 : 0;
}
