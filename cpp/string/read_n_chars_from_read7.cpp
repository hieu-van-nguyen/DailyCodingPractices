/*
 * This problem was asked by Microsoft.
 *
 * Using a read7() method that returns 7 characters from a file, implement
 * readN(n) which reads n characters.
 *
 * For example, given a file with the content "Hello world", three read7()
 * returns "Hello w", "orld" and then "".
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <memory>
#include <optional>
#include <string>
#include <utility>

/**
 * Wraps a read7()-like primitive and buffers whatever it over-reads so later readN() calls can pick up
 * exactly where the previous one left off. The buffer is the crux of the problem: a read7() chunk rarely
 * lines up with the caller's requested n, so leftover characters from one call must persist as state into
 * the next.
 *
 * Time Complexity: O(n) per readN(n) call (amortized across read7() calls, each character is buffered
 * and consumed exactly once)
 * Space Complexity: O(1) extra beyond the up-to-6-character buffer
 */
class FileReader {
public:
    /** read7 returns the next chunk, or std::nullopt / "" at the end of the file. */
    explicit FileReader(std::function<std::optional<std::string>()> read7) : read7_(std::move(read7)) {}

    /** Reads up to n characters (fewer only when the file ends); n <= 0 returns "". */
    std::string readN(int32_t n) {
        std::string result;
        int32_t remaining = n;

        while (remaining > 0) {
            if (!buffer_.empty()) {
                const auto count = std::min(static_cast<std::size_t>(remaining), buffer_.size());
                result.append(buffer_, 0, count);
                buffer_.erase(0, count);
                remaining -= static_cast<int32_t>(count);
            } else if (!exhausted_) {
                const std::optional<std::string> chunk = read7_();
                if (!chunk.has_value() || chunk->empty()) {
                    exhausted_ = true;
                } else {
                    buffer_ = *chunk;
                }
            } else {
                break;
            }
        }

        return result;
    }

private:
    std::function<std::optional<std::string>()> read7_;
    std::string buffer_;
    bool exhausted_ = false;
};

/** Builds a read7()-like function that walks through a fixed string. */
static std::function<std::optional<std::string>()> makeRead7(const std::string& content) {
    auto position = std::make_shared<std::size_t>(0);
    return [content, position]() -> std::optional<std::string> {
        const std::size_t end = std::min(content.size(), *position + 7);
        std::string chunk = content.substr(*position, end - *position);
        *position += chunk.size();
        return chunk;
    };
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
    // Reproduces the prompt's exact read7() sequence: "Hello w", "orld", "".
    auto prompt = makeRead7("Hello world");
    {
        const bool first = prompt().value() == "Hello w";
        const bool second = prompt().value() == "orld";
        const bool third = prompt().value().empty();
        check(1, first && second && third, "makeRead7 yields the prompt's chunks \"Hello w\", \"orld\", \"\"");
    }

    FileReader reader(makeRead7("Hello world"));

    const std::string result1 = reader.readN(3);
    check(2, result1 == "Hel", std::format("readN(3) | Expected: Hel, Got: \"{}\"", result1));

    // Leftover "lo w" from the first read7() call must carry over.
    const std::string result2 = reader.readN(3);
    check(3, result2 == "lo ", std::format("readN(3) (buffered leftover) | Expected: 'lo ', Got: \"{}\"", result2));

    // Remaining content is "world" (5 chars); asking for 10 should yield just those 5.
    const std::string result3 = reader.readN(10);
    check(4, result3 == "world", std::format("readN(10) past end of file | Expected: world, Got: \"{}\"", result3));

    // Further reads after exhaustion return empty.
    const std::string result4 = reader.readN(5);
    check(5, result4.empty(), std::format("readN(5) after exhaustion | Expected: '', Got: \"{}\"", result4));

    // A single readN() call spanning multiple read7() calls.
    FileReader reader2(makeRead7("abcdefghij"));
    const std::string result5 = reader2.readN(9);
    check(6, result5 == "abcdefghi",
          std::format("readN(9) spanning two read7() calls | Expected: abcdefghi, Got: \"{}\"", result5));

    // Extra: n = 0 and negative n read nothing and consume nothing.
    FileReader reader3(makeRead7("abc"));
    const bool zero = reader3.readN(0).empty();
    const bool negative = reader3.readN(-2).empty();
    const bool rest = reader3.readN(5) == "abc";
    check(7, zero && negative && rest, "readN(0) and readN(-2) return \"\" without consuming input");

    return failures > 0 ? 1 : 0;
}
