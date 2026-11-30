/*
 * This problem was asked by LinkedIn.
 *
 * Given a set of characters C and an integer k, a De Bruijn sequence is a
 * cyclic sequence in which every possible k-length string of characters in C
 * occurs exactly once.
 *
 * For example, suppose C = {0, 1} and k = 3. Then our sequence should
 * contain the substrings {'000', '001', '010', '011', '100', '101', '110',
 * '111'}, and one possible solution would be 00010111.
 *
 * Create an algorithm that finds a De Bruijn sequence.
 */

#include <cmath>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_set>
#include <vector>

// Alphabets are ASCII here, so a std::string is treated as a sequence of single characters (bytes).

static void build(int32_t t, int32_t period, int32_t k, const std::string& symbols, std::vector<int32_t>& work,
                  std::string& sequence) {
    if (t > k) {
        if (k % period == 0) {
            for (int32_t i = 1; i <= period; i++) {
                sequence.push_back(symbols[static_cast<std::size_t>(work[static_cast<std::size_t>(i)])]);
            }
        }
        return;
    }
    const auto at = static_cast<std::size_t>(t);
    work[at] = work[static_cast<std::size_t>(t - period)];
    build(t + 1, period, k, symbols, work, sequence);
    for (int32_t symbol = work[static_cast<std::size_t>(t - period)] + 1; symbol < static_cast<int32_t>(symbols.size());
         symbol++) {
        work[at] = symbol;
        build(t + 1, t, k, symbols, work, sequence);
    }
}

/**
 * The classic recursive construction from Lyndon words (the Fredricksen-Kessler-Maiorana algorithm). The
 * sequence is the concatenation, in lexicographic order, of every Lyndon word (a word strictly smaller than
 * all of its rotations) whose length divides k. The recursion below generates exactly those words:
 * `work[1..t]` is the word under construction, `period` the length of the Lyndon prefix it
 * repeats, and a full-length word is emitted only when its period divides k. The result has length
 * |alphabet|^k and, read cyclically, contains each possible k-letter word exactly once.
 *
 * `alphabet` is a string of single characters (duplicates are ignored; the characters are used in
 * sorted order), and k >= 1 (std::invalid_argument for an empty alphabet or k < 1). Returns the
 * sequence as a string. For "01" and k = 3 this is exactly the prompt's 00010111.
 *
 * Time Complexity: O(|alphabet|^k) to produce the output
 * Space Complexity: O(k) recursion plus the output
 */
static std::string deBruijn(const std::string& alphabet, int32_t k) {
    const std::set<char> sorted(alphabet.begin(), alphabet.end());
    if (sorted.empty()) {
        throw std::invalid_argument("alphabet must not be empty");
    }
    if (k < 1) {
        throw std::invalid_argument("k must be at least 1");
    }
    const std::string symbols(sorted.begin(), sorted.end());

    std::vector<int32_t> work(symbols.size() * static_cast<std::size_t>(k) + 1, 0);
    std::string sequence;
    build(1, 1, k, symbols, work, sequence);
    return sequence;
}

/** Independent check: every cyclic window of length k is distinct, and there are |alphabet|^k of them. */
static bool coversEveryWordOnce(const std::string& sequence, const std::string& alphabet, int32_t k) {
    const std::set<char> letters(alphabet.begin(), alphabet.end());
    int64_t expected = 1;
    for (int32_t i = 0; i < k; i++) {
        expected *= static_cast<int64_t>(letters.size());
    }
    const std::size_t length = sequence.size();
    if (static_cast<int64_t>(length) != expected) {
        return false;
    }
    std::unordered_set<std::string> windows;
    for (std::size_t i = 0; i < length; i++) {
        std::string window;
        for (std::size_t j = 0; j < static_cast<std::size_t>(k); j++) {
            const char c = sequence[(i + j) % length];
            if (!letters.contains(c)) {
                return false;
            }
            window.push_back(c);
        }
        windows.insert(window);
    }
    return static_cast<int64_t>(windows.size()) == expected;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static bool throwsIllegalArgument(const std::string& alphabet, int32_t k) {
    try {
        deBruijn(alphabet, k);
        return false;
    } catch (const std::invalid_argument&) {
        return true;
    }
}

int main() {
    std::string result = deBruijn("01", 3);
    check(1, result == "00010111", std::format("prompt example | Expected: 00010111, Got: {}", result));

    result = deBruijn("01", 1);
    check(2, result == "01", std::format("k = 1 lists the alphabet | Got: {}", result));

    result = deBruijn("ab", 2);
    check(3, result == "aabb", std::format("two letters, k = 2 | Got: {}", result));

    result = deBruijn("a", 4);
    check(4, result == "a" && coversEveryWordOnce(result, "a", 4),
          std::format("a one-letter alphabet | Got: {}", result));

    result = deBruijn("cba", 2);
    bool ok = result == deBruijn("abc", 2) && coversEveryWordOnce(result, "abc", 2);
    check(5, ok, std::format("the alphabet order of the input does not matter | Got: {}", result));

    int32_t bad = 0;
    for (const std::string alphabet : {"01", "012", "0123", "abcde"}) {
        for (int32_t k = 1; k <= 5; k++) {
            if (std::pow(static_cast<double>(alphabet.size()), k) <= 4096 &&
                !coversEveryWordOnce(deBruijn(alphabet, k), alphabet, k)) {
                bad++;
            }
        }
    }
    check(6, bad == 0,
          std::format("binary to 5-letter alphabets, k up to 5: every k-letter word appears exactly once cyclically"
                      " | Bad: {}",
                      bad));

    result = deBruijn("0123456789", 4);
    check(7, coversEveryWordOnce(result, "0123456789", 4),
          std::format("a 4-digit PIN lock: all 10000 PINs in a 10000-digit sequence | Length: {}", result.size()));

    check(8, throwsIllegalArgument("", 2), "alphabet='', k=2 raises IllegalArgumentException");
    check(9, throwsIllegalArgument("01", 0), "alphabet='01', k=0 raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
