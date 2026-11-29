/*
 * This problem was asked by Dropbox.
 *
 * What does the below code snippet print out? How can we fix the anonymous
 * functions to behave as we'd expect?
 *
 * functions = []
 * for i in range(10):
 *     functions.append(lambda: i)
 *
 * for f in functions:
 *     print(f())
 *
 * This problem was asked by Google.
 *
 * What will this code print out?
 *
 * def make_functions():
 *     flist = []
 *
 *     for i in [1, 2, 3]:
 *         def print_i():
 *             print(i)
 *         flist.append(print_i)
 *
 *     return flist
 *
 * functions = make_functions()
 * for f in functions:
 *     f()
 *
 * How can we make it print out what we apparently want?
 *
 * (The snippets above are Python. Java refuses to compile a lambda that captures a loop variable that is
 * mutated, so the Python behaviour is reproduced below with a shared mutable holder: buggyFunctions() and
 * makeFunctionsBuggy(). The fixes use a per-iteration copy, a factory method, or a partial application.)
 * (In C++ the holder is a std::shared_ptr<int32_t> captured by value, and the printing functions write to an
 * injectable std::ostream instead of System.out.)
 */

#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <memory>
#include <sstream>
#include <string>
#include <utility>
#include <vector>

using Supplier = std::function<int32_t()>;
using Runnable = std::function<void()>;

/**
 * Prints 9 ten times, not 0 through 9. Each lambda doesn't capture the *value* of i at the time it
 * was created -- it captures the *variable* (here a shared one-element holder standing in for Python's loop
 * variable). Python closures are late-binding: the variable is looked up at call time, not definition time.
 * By the time any lambda is actually called, the loop has finished and the variable is stuck at its final
 * value, 9.
 */
static std::vector<Supplier> buggyFunctions() {
    std::vector<Supplier> functions;
    auto i = std::make_shared<int32_t>(0);   // the single shared variable every closure sees
    for (int32_t n = 0; n < 10; ++n) {
        *i = n;
        functions.push_back([i] { return *i; });
    }
    return functions;
}

/**
 * Fix: force early binding by capturing the current value of i in a fresh per-iteration copy (the
 * equivalent of Python's default-argument trick lambda i=i: i). The copy is a new variable on every
 * iteration, so each closure keeps its own value.
 *
 * Time Complexity: O(1) per call
 * Space Complexity: O(1) per closure
 */
static std::vector<Supplier> fixedFunctions() {
    std::vector<Supplier> functions;
    for (int32_t i = 0; i < 10; ++i) {
        const int32_t copy = i;
        functions.push_back([copy] { return copy; });
    }
    return functions;
}

/**
 * Second prompt. Prints 3, 3, 3 rather than 1, 2, 3: a closure created inside the loop is the same trap as
 * the one above. Each printer closes over the shared *variable* i, and by the time the functions are called
 * the loop has ended with i == 3.
 */
static std::vector<Runnable> makeFunctionsBuggy(std::ostream& out = std::cout) {
    std::vector<Runnable> flist;
    auto i = std::make_shared<int32_t>(0);   // shared variable, as in Python's make_functions scope
    for (int32_t value : {1, 2, 3}) {
        *i = value;
        flist.push_back([i, &out] { out << *i << '\n'; });
    }
    return flist;
}

/** Fix 1: bind the current value at definition time with a per-iteration copy (Python: a default argument). */
static std::vector<Runnable> makeFunctionsFixedDefaultArg(std::ostream& out = std::cout) {
    std::vector<Runnable> flist;
    for (int32_t i : {1, 2, 3}) {
        const int32_t copy = i;
        flist.push_back([copy, &out] { out << copy << '\n'; });
    }
    return flist;
}

static Runnable makePrinter(int32_t value, std::ostream& out) {
    return [value, &out] { out << value << '\n'; };
}

/** Fix 2: build each closure in its own method call, so every one gets its own value variable. */
static std::vector<Runnable> makeFunctionsFixedFactory(std::ostream& out = std::cout) {
    std::vector<Runnable> result;
    for (int32_t i : {1, 2, 3}) {
        result.push_back(makePrinter(i, out));
    }
    return result;
}

template <typename T>
static Runnable partial(std::function<void(T)> function, T argument) {
    return [function = std::move(function), argument = std::move(argument)] { function(argument); };
}

/** Fix 3: partial application stores the argument value immediately (Python: functools.partial). */
static std::vector<Runnable> makeFunctionsFixedPartial(std::ostream& out = std::cout) {
    std::vector<Runnable> result;
    for (int32_t i : {1, 2, 3}) {
        result.push_back(partial<int32_t>([&out](int32_t x) { out << x << '\n'; }, i));
    }
    return result;
}

/**
 * What calling every function in turn writes, as a list of tokens. The Java version swaps System.out for a
 * buffer; here the factory is handed the buffer stream up front instead.
 */
static std::vector<std::string> printed(const std::function<std::vector<Runnable>(std::ostream&)>& make) {
    std::ostringstream buffer;
    std::vector<Runnable> functions = make(buffer);
    for (const Runnable& f : functions) {
        f();
    }
    std::vector<std::string> tokens;
    std::istringstream words(buffer.str());
    std::string word;
    while (words >> word) {
        tokens.push_back(word);
    }
    return tokens;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List.toString form: [a, b, c]
template <typename T>
static std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (std::size_t i = 0; i < values.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += std::format("{}", values[i]);
    }
    return out + "]";
}

int main() {
    std::vector<int32_t> buggyResults;
    for (const Supplier& f : buggyFunctions()) {
        buggyResults.push_back(f());
    }
    std::vector<int32_t> expectedBuggy(10, 9);
    check(1, buggyResults == expectedBuggy,
          "Buggy version prints all 9s | Expected: " + fmt(expectedBuggy) + ", Got: " + fmt(buggyResults));

    std::vector<int32_t> fixedResults;
    for (const Supplier& f : fixedFunctions()) {
        fixedResults.push_back(f());
    }
    std::vector<int32_t> expectedFixed{0, 1, 2, 3, 4, 5, 6, 7, 8, 9};
    check(2, fixedResults == expectedFixed,
          "Fixed version prints 0-9 | Expected: " + fmt(expectedFixed) + ", Got: " + fmt(fixedResults));

    std::vector<std::string> printedBuggy = printed([](std::ostream& out) { return makeFunctionsBuggy(out); });
    check(3, printedBuggy == std::vector<std::string>{"3", "3", "3"},
          "p188 snippet prints 3 3 3, not 1 2 3 | Got: " + fmt(printedBuggy));

    // LinkedHashMap<String, ...>: insertion-ordered vector of pairs
    std::vector<std::pair<std::string, std::function<std::vector<Runnable>(std::ostream&)>>> fixes{
        {"default argument (per-iteration copy)", [](std::ostream& out) { return makeFunctionsFixedDefaultArg(out); }},
        {"factory function", [](std::ostream& out) { return makeFunctionsFixedFactory(out); }},
        {"partial application", [](std::ostream& out) { return makeFunctionsFixedPartial(out); }},
    };
    std::string results = "{";
    bool ok = true;
    bool first = true;
    for (const auto& [name, make] : fixes) {
        std::vector<std::string> output = printed(make);
        results += (first ? "" : ", ") + name + "=" + fmt(output);
        first = false;
        ok = ok && output == std::vector<std::string>{"1", "2", "3"};
    }
    results += "}";
    check(4, ok, "all three fixes print 1 2 3 | Got: " + results);

    return failures > 0 ? 1 : 0;
}
