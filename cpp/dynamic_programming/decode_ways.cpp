/*
 * This problem was asked by Facebook.
 *
 * Given the mapping a = 1, b = 2, ... z = 26, and an encoded message, count
 * the number of ways it can be decoded.
 *
 * For example, the message '111' would give 3, since it could be decoded as
 * 'aaa', 'ka', and 'ak'.
 *
 * You can assume that the messages are decodable. For example, '001' is not
 * allowed.
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <vector>

/**
 * Bottom-up DP where dp[i] is the number of ways to decode message[:i]. At each position, a single digit
 * contributes dp[i-1] ways if it is nonzero (a lone '0' can't stand alone), and the last two digits
 * contribute dp[i-2] ways if they form a valid 10-26 pair.
 *
 * A std::nullopt (Java's null) or empty message gives 0. The result is an int64_t (it grows like a Fibonacci
 * number, so it is exact for messages of up to about 90 digits). Like Java's long, it wraps on overflow
 * (the arithmetic is done on uint64_t to keep that well defined).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1) (two rolling variables instead of a full dp array)
 */
static int64_t decodeWays(const std::optional<std::string>& message) {
    if (!message.has_value() || message->empty()) {
        return 0;
    }

    const std::string& text = *message;
    const size_t n = text.size();
    // dp[i-2], dp[i-1] rolled into twoBack / oneBack
    uint64_t twoBack = 1;                                   // dp[0]: empty prefix, one way
    uint64_t oneBack = text[0] != '0' ? 1 : 0;              // dp[1]

    for (size_t i = 2; i <= n; i++) {
        uint64_t ways = 0;
        char oneDigit = text[i - 1];
        std::string twoDigit = text.substr(i - 2, 2);

        if (oneDigit != '0') {
            ways += oneBack;
        }

        if (twoDigit.compare("10") >= 0 && twoDigit.compare("26") <= 0) {
            ways += twoBack;
        }

        twoBack = oneBack;
        oneBack = ways;
    }

    return static_cast<int64_t>(oneBack);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    // The problem guarantees inputs are always decodable (e.g. '001' is
    // disallowed), so every case below is a well-formed encoded message.
    const std::vector<std::string> messages = {"111", "12", "226", "10", "27", "1", ""};
    const std::vector<int64_t> expected = {3, 2, 3, 1, 1, 1, 0};
    for (size_t i = 0; i < messages.size(); i++) {
        int64_t result = decodeWays(messages[i]);
        check(static_cast<int>(i) + 1, result == expected[i],
              std::format("Input: '{}' | Expected: {}, Got: {}", messages[i], expected[i], result));
    }

    check(static_cast<int>(messages.size()) + 1, decodeWays(std::nullopt) == 0,
          "null message is treated like the empty message | Expected: 0");

    return failures > 0 ? 1 : 0;
}
