/*
 * This problem was asked by Jane Street.
 *
 * cons(a, b) constructs a pair, and car(pair) and cdr(pair) returns the first
 * and last element of that pair. For example, car(cons(3, 4)) returns 3, and
 * cdr(cons(3, 4)) returns 4.
 *
 * Given this implementation of cons (in Java, a pair is an object that takes a selector function f
 * and returns f(a, b)):
 *
 * static <A, B> Pair<A, B> cons(A a, B b) {
 *     return new Pair<>() {
 *         public <R> R apply(BiFunction<? super A, ? super B, ? extends R> f) {
 *             return f.apply(a, b);
 *         }
 *     };
 * }
 *
 * Implement car and cdr.
 */

#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <utility>

/**
 * A Church-style pair: it holds no fields of its own (beyond the captured a and b), it only knows how to hand
 * its two elements to a selector function. A virtual method cannot be a template in C++, so instead of the
 * Java Pair interface with a generic apply(), a pair here is simply a generic callable: it accepts any
 * selector and returns selector(a, b). The result type R is deduced from the selector.
 */
template <typename A, typename B>
static auto cons(A a, B b) {
    return [a = std::move(a), b = std::move(b)](auto&& selector) { return selector(a, b); };
}

/**
 * A pair is a function that, when called with a selector f, applies f to (a, b). Passing a selector that
 * returns the first argument recovers a.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
template <typename Pair>
static auto car(const Pair& pair) {
    return pair([](const auto& a, const auto&) { return a; });
}

/**
 * Same idea as car, but the selector returns the second argument.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
template <typename Pair>
static auto cdr(const Pair& pair) {
    return pair([](const auto&, const auto& b) { return b; });
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string show(const std::string& value) {
    return value;
}

static std::string show(int32_t value) {
    return std::to_string(value);
}

// std::optional models Java's nullable Integer: an empty optional prints as "null".
template <typename T>
static std::string show(const std::optional<T>& value) {
    return value ? show(*value) : "null";
}

template <typename A, typename B, typename Pair>
static void checkPair(int number, const Pair& p, const A& expectedCar, const B& expectedCdr) {
    A gotCar = car(p);
    B gotCdr = cdr(p);
    check(number, gotCar == expectedCar && gotCdr == expectedCdr,
          std::format("Expected: car={}, cdr={} | Got: car={}, cdr={}", show(expectedCar), show(expectedCdr),
                      show(gotCar), show(gotCdr)));
}

int main() {
    checkPair(1, cons(int32_t{3}, int32_t{4}), int32_t{3}, int32_t{4});
    checkPair(2, cons(std::string("left"), std::string("right")), std::string("left"), std::string("right"));
    checkPair(3, cons(int32_t{0}, int32_t{-1}), int32_t{0}, int32_t{-1});
    checkPair(4, cons(std::optional<int32_t>{}, std::optional<int32_t>{42}), std::optional<int32_t>{},
              std::optional<int32_t>{42});

    return failures > 0 ? 1 : 0;
}
