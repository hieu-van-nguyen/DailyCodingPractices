/*
 * This problem was asked by Amazon.
 *
 * Given a string, determine whether any permutation of it is a palindrome.
 *
 * For example, carrace should return true, since it can be rearranged to
 * form racecar, which is a palindrome. daily should return false, since
 * there's no rearrangement that can form a palindrome
 */

#include <cstddef>
#include <cstdint>
#include <iostream>
#include <string>
#include <unordered_map>
#include <vector>

namespace {

// Strings are UTF-8; characters are Unicode code points, decoded here (input is assumed to be valid UTF-8).
std::vector<char32_t> decodeUtf8(const std::string& s) {
    std::vector<char32_t> result;
    for (size_t i = 0; i < s.size();) {
        const auto lead = static_cast<unsigned char>(s[i]);
        size_t length = 1;
        char32_t cp = lead;
        if (lead >= 0xF0) {
            length = 4;
            cp = lead & 0x07U;
        } else if (lead >= 0xE0) {
            length = 3;
            cp = lead & 0x0FU;
        } else if (lead >= 0xC0) {
            length = 2;
            cp = lead & 0x1FU;
        }
        for (size_t k = 1; k < length && i + k < s.size(); ++k) {
            cp = (cp << 6) | (static_cast<unsigned char>(s[i + k]) & 0x3FU);
        }
        i += length;
        result.push_back(cp);
    }
    return result;
}

/**
 * A string can be rearranged into a palindrome exactly when at most one character has an odd count: every
 * character needs a partner on the other half, except possibly one in the middle (and only when the length
 * is odd). Characters (Unicode code points) are compared exactly, so 'A' and 'a' differ and spaces count as
 * characters.
 *
 * Time Complexity: O(n)
 * Space Complexity: O(k), where k is the number of distinct characters
 */
bool canFormPalindrome(const std::string& s) {
    std::unordered_map<char32_t, int> counts;
    for (const char32_t cp : decodeUtf8(s)) {
        ++counts[cp];
    }
    int oddCounts = 0;
    for (const auto& [cp, count] : counts) {
        if (count % 2 == 1) {
            ++oddCounts;
        }
    }
    return oddCounts <= 1;
}

}  // namespace

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const std::vector<std::string> inputs = {"carrace", "daily", "", "a", "aa", "ab", "aab", "aabb", "aabbc", "aabbcd", "Aa", "a a", "abcabc", "abcabd"};
    const std::vector<bool> expecteds = {true, false, true, true, true, false,
        true,       // odd length, one odd count
        true,       // even length, all even counts
        true, false /* two odd counts */, false /* case-sensitive */,
        true,       // the space is a character: a, ' ', a
        true, false /* c and d each appear once */};
    int number = 0;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++number;
        const bool result = canFormPalindrome(inputs[i]);
        check(number, result == expecteds[i],
              "s=\"" + inputs[i] + "\" | Expected: " + (expecteds[i] ? "true" : "false") + ", Got: " + (result ? "true" : "false"));
    }

    ++number;
    const std::string smiley = "\U0001F600";   // one character outside the BMP (two UTF-16 units)
    const std::string grin = "\U0001F601";
    check(number, canFormPalindrome(smiley + smiley) && canFormPalindrome(smiley + "a" + smiley)
                      && !canFormPalindrome(smiley + grin),
          "characters outside the BMP are counted as single characters, not as UTF-16 halves");

    return failures > 0 ? 1 : 0;
}
