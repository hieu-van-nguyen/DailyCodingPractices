/*
 * This problem was asked by Google.
 *
 * Suppose we represent our file system by a string in the following manner:
 *
 * The string "dir\n\tsubdir1\n\tsubdir2\n\t\tfile.ext" represents:
 *
 * dir
 *     subdir1
 *     subdir2
 *         file.ext
 *
 * The directory dir contains an empty sub-directory subdir1 and a
 * sub-directory subdir2 containing a file file.ext.
 *
 * The string "dir\n\tsubdir1\n\t\tfile1.ext\n\t\tsubsubdir1\n\tsubdir2\n\t\tsubsubdir2\n\t\t\tfile2.ext"
 * represents:
 *
 * dir
 *     subdir1
 *         file1.ext
 *         subsubdir1
 *     subdir2
 *         subsubdir2
 *             file2.ext
 *
 * The directory dir contains two sub-directories subdir1 and subdir2.
 * subdir1 contains a file file1.ext and an empty second-level sub-directory
 * subsubdir1. subdir2 contains a second-level sub-directory subsubdir2
 * containing a file file2.ext.
 *
 * We are interested in finding the longest (number of characters) absolute
 * path to a file within our file system. For example, in the second example
 * above, the longest absolute path is "dir/subdir2/subsubdir2/file2.ext", and
 * its length is 32 (not including the double quotes).
 *
 * Given a string representing the file system in the above format, return
 * the length of the longest absolute path to a file in the abstracted file
 * system. If there is no file in the system, return 0.
 *
 * Note:
 * The name of a file contains at least a period and an extension.
 * The name of a directory or sub-directory will not contain a period.
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * Each line's indentation depth (count of leading tabs) tells us where it sits in the tree. We track, per
 * depth, the cumulative path length built so far (a "stack" keyed by depth rather than a literal stack,
 * since a line can jump back to any shallower depth). Directories extend the length at depth+1 (name + a
 * separator); files are only ever candidates for the answer, never extended further.
 *
 * A line indented deeper than any directory seen so far (a malformed file system) throws
 * NoSuchElementException, the counterpart of the Python KeyError.
 *
 * Time Complexity: O(total characters in fs)
 * Space Complexity: O(max depth)
 */
static int32_t longestAbsoluteFilePath(const std::string& fs) {
    if (fs.empty()) {
        return 0;
    }

    int32_t maxLen = 0;
    std::unordered_map<int32_t, int32_t> pathLenAtDepth;
    pathLenAtDepth[0] = 0;

    // Java's fs.split("\n", -1): empty pieces are kept, including trailing ones.
    std::vector<std::string> lines;
    std::string current;
    for (const char c : fs) {
        if (c == '\n') {
            lines.push_back(current);
            current.clear();
        } else {
            current.push_back(c);
        }
    }
    lines.push_back(current);

    for (const std::string& line : lines) {
        int32_t depth = 0;
        while (static_cast<std::size_t>(depth) < line.size() && line[static_cast<std::size_t>(depth)] == '\t') {
            ++depth;
        }
        const std::string name = line.substr(static_cast<std::size_t>(depth));

        const auto found = pathLenAtDepth.find(depth);
        if (found == pathLenAtDepth.end()) {
            throw NoSuchElementException(std::format("no directory at depth {}", depth - 1));
        }
        const int32_t parentLength = found->second;
        const auto nameLength = static_cast<int32_t>(name.size());
        if (name.find('.') != std::string::npos) {
            maxLen = std::max(maxLen, parentLength + nameLength);
        } else {
            pathLenAtDepth[depth + 1] = parentLength + nameLength + 1;
        }
    }

    return maxLen;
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
    const std::vector<std::string> inputs = {
        "dir\n\tsubdir1\n\tsubdir2\n\t\tfile.ext",
        "dir\n\tsubdir1\n\t\tfile1.ext\n\t\tsubsubdir1\n\tsubdir2\n\t\tsubsubdir2\n\t\t\tfile2.ext",
        "dir\n\tsubdir1\n\tsubdir2",  // no files anywhere
        "",
        "a.txt",  // single file at the root
    };
    const std::vector<int32_t> expecteds = {static_cast<int32_t>(std::string("dir/subdir2/file.ext").size()), 32, 0, 0,
                                            static_cast<int32_t>(std::string("a.txt").size())};

    for (std::size_t i = 0; i < inputs.size(); ++i) {
        const int32_t result = longestAbsoluteFilePath(inputs[i]);
        check(static_cast<int>(i) + 1, result == expecteds[i],
              std::format("Expected: {}, Got: {}", expecteds[i], result));
    }

    // Extra: a malformed indentation jump is reported like the Python KeyError.
    bool threw = false;
    try {
        longestAbsoluteFilePath("dir\n\t\tfile.ext");
    } catch (const NoSuchElementException&) {
        threw = true;
    }
    check(6, threw, "indentation deeper than any known directory throws NoSuchElementException");

    return failures > 0 ? 1 : 0;
}
