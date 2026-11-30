/*
 * This problem was asked by Quora.
 *
 * Given an absolute pathname that may have . or .. as part of it, return
 * the shortest standardized path.
 *
 * For example, given "/usr/bin/../bin/./scripts/../", return "/usr/bin/"
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <limits>
#include <optional>
#include <stdexcept>
#include <string>
#include <vector>

/** Java's String.split("/", -1): keeps trailing empty strings. */
static std::vector<std::string> splitSlash(const std::string& path) {
    std::vector<std::string> parts;
    std::string current;
    for (const char c : path) {
        if (c == '/') {
            parts.push_back(current);
            current.clear();
        } else {
            current.push_back(c);
        }
    }
    parts.push_back(current);
    return parts;
}

static bool endsWith(const std::string& s, const std::string& suffix) {
    return s.size() >= suffix.size() && s.compare(s.size() - suffix.size(), suffix.size(), suffix) == 0;
}

/**
 * Process the components left to right with a stack: "" and "." change nothing (they come from doubled
 * slashes and the current directory), ".." pops the last directory if there is one (at the root it stays at
 * the root, as in a real file system), and anything else is pushed. Joining the stack gives the result.
 *
 * The prompt's expected output keeps a trailing slash ("/usr/bin/"). By default (trailingSlash is
 * std::nullopt) the slash is kept only when the input shows it was written as a directory, i.e. it ends in "/",
 * "/." or "/..", so a result is never longer than it needs to be: "/a/b/c" stays "/a/b/c". Pass true or false
 * to force either form. The root is always "/".
 *
 * Throws std::invalid_argument when the path is not absolute.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(n)
 */
static std::string simplifyPath(const std::string& path, std::optional<bool> trailingSlash) {
    if (path.empty() || path[0] != '/') {
        throw std::invalid_argument("path must be absolute");
    }

    const bool keepSlash = trailingSlash.has_value()
                               ? *trailingSlash
                               : endsWith(path, "/") || endsWith(path, "/.") || endsWith(path, "/..");

    std::deque<std::string> stack;
    for (const std::string& part : splitSlash(path)) {
        if (part.empty() || part == ".") {
            continue;
        }
        if (part == "..") {
            if (!stack.empty()) {
                stack.pop_back();
            }
        } else {
            stack.push_back(part);
        }
    }

    if (stack.empty()) {
        return "/";
    }
    std::string result;
    for (const std::string& part : stack) {
        result += "/" + part;
    }
    return result + (keepSlash ? "/" : "");
}

/** Same as simplifyPath(path, trailingSlash) with the trailing slash kept only if the input shows a directory. */
static std::string simplifyPath(const std::string& path) {
    return simplifyPath(path, std::nullopt);
}

/**
 * Independent oracle: a port of Python's posixpath.normpath for absolute paths (never produces a
 * trailing slash).
 */
static std::string posixNormpath(const std::string& path) {
    int32_t initialSlashes = !path.empty() && path[0] == '/' ? 1 : 0;
    // POSIX gives exactly two leading slashes a special meaning; three or more collapse to one.
    if (initialSlashes == 1 && path.starts_with("//") && !path.starts_with("///")) {
        initialSlashes = 2;
    }
    std::vector<std::string> newComps;
    for (const std::string& comp : splitSlash(path)) {
        if (comp.empty() || comp == ".") {
            continue;
        }
        const bool lastIsDots = !newComps.empty() && newComps.back() == "..";
        if (comp != ".." || (initialSlashes == 0 && newComps.empty()) || lastIsDots) {
            newComps.push_back(comp);
        } else if (!newComps.empty()) {
            newComps.pop_back();
        }
    }
    std::string joined;
    for (std::size_t i = 0; i < newComps.size(); i++) {
        if (i > 0) {
            joined += "/";
        }
        joined += newComps[i];
    }
    if (initialSlashes > 0) {
        joined = std::string(static_cast<std::size_t>(initialSlashes), '/') + joined;
    }
    return joined.empty() ? "." : joined;
}

// --- Test Suite ---

// Java's java.util.Random 48-bit LCG, so the seeded streams reproduce Java's exactly.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java: u - r + m < 0 (int overflow) means the draw fell in the biased tail; retry.
            if (static_cast<int64_t>(u) - r + m <= std::numeric_limits<int32_t>::max()) {
                break;
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMultiplier = 0x5DEECE66DULL;
    static constexpr uint64_t kMask = (1ULL << 48) - 1;

    int32_t next(int bits) {
        seed_ = (seed_ * kMultiplier + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    uint64_t seed_;
};

static std::string fmt(const std::vector<std::string>& v) {
    std::string out = "[";
    for (std::size_t i = 0; i < v.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += v[i];
    }
    return out + "]";
}

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::vector<std::string>> cases = {
        {"/usr/bin/../bin/./scripts/../", "/usr/bin/"},
        {"/", "/"},
        {"/a/b/c", "/a/b/c"},  // no trailing slash in, none out
        {"/a/./b/./c/", "/a/b/c/"},
        {"/a//b///c", "/a/b/c"},
        {"/..", "/"},  // cannot go above the root
        {"/../../a", "/a"},
        {"/a/b/../../..", "/"},
        {"/a/b/..", "/a/"},  // ends in "..": written as a directory
        {"/a/b/.", "/a/b/"},
        {"/a/../b/../c", "/c"},
        {"/home/./user/../docs/./notes.txt", "/home/docs/notes.txt"},
        {"/a/.../b", "/a/.../b"},  // "..." is an ordinary name
    };

    int testNumber = 0;
    for (const std::vector<std::string>& c : cases) {
        testNumber++;
        const std::string result = simplifyPath(c[0]);
        check(testNumber, result == c[1],
              std::format("\"{}\" | Expected: \"{}\", Got: \"{}\"", c[0], c[1], result));
    }

    testNumber++;
    const std::string forcedOff = simplifyPath("/usr/bin/../bin/./scripts/../", false);
    const std::string forcedOn = simplifyPath("/a/b", true);
    check(testNumber, forcedOff == "/usr/bin" && forcedOn == "/a/b/",
          std::format("trailingSlash can be forced either way | Expected: (/usr/bin, /a/b/), Got: ({}, {})", forcedOff,
                      forcedOn));

    testNumber++;
    try {
        simplifyPath("usr/bin");
        check(testNumber, false, "relative path | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(testNumber, true, "relative path raises IllegalArgumentException");
    }

    testNumber++;
    JavaRandom rng(42);
    const std::vector<std::string> choices = {"a", "b", "c", ".", "..", ""};
    std::vector<std::string> bad;
    for (int round = 0; round < 500; round++) {
        const int32_t count = rng.nextInt(10);
        // Same as Python's "/" + "/".join(parts): each part is preceded by a slash, and no parts gives "/".
        std::string sb;
        for (int32_t i = 0; i < count; i++) {
            sb += '/';
            sb += choices[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(choices.size())))];
        }
        const std::string path = count == 0 ? "/" : sb;
        if (path.starts_with("//") && !path.starts_with("///")) {
            continue;  // POSIX gives exactly two leading slashes a special meaning
        }
        const std::string expected = posixNormpath(path);
        if (simplifyPath(path, false) != expected) {
            bad.push_back(path + " -> " + expected);
        }
    }
    const std::vector<std::string> badHead(
        bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<std::size_t>(2, bad.size())));
    check(testNumber, bad.empty(),
          std::format("500 seeded random paths match posixpath.normpath | Bad: {}", fmt(badHead)));

    return failures > 0 ? 1 : 0;
}
