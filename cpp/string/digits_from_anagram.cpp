/*
 * This problem was asked by Slack.
 *
 * You are given a string formed by concatenating several words corresponding to
 * the integers zero through nine and then anagramming.
 *
 * For example, the input could be 'niesevehrtfeev', which is an anagram of
 * 'threefiveseven'. Note that there can be multiple instances of each integer.
 *
 * Given this string, return the original integers in sorted order. In the
 * example above, this would be 357
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

// Strings are treated as UTF-8 bytes: every byte outside 'a'..'z' (including each byte of a non-ASCII
// letter) is rejected, exactly as Java rejects every char outside 'a'..'z'.

static const std::array<std::string, 10> WORDS = {"zero", "one", "two", "three", "four",
                                                  "five", "six", "seven", "eight", "nine"};

/** (digit, a letter that identifies it among the digits not yet removed). */
static constexpr std::array<int32_t, 10> DECODE_DIGITS = {0, 2, 4, 6, 8, 1, 3, 5, 7, 9};
static constexpr std::array<char, 10> DECODE_MARKERS = {'z', 'w', 'u', 'x', 'g',    // letters unique to one word
                                                        'o', 'h', 'f', 's', 'i'};   // unique once the earlier digits are gone

/**
 * Each digit is recognised by a letter that no other remaining word has: z only in zero, w only in two,
 * u only in four, x only in six, g only in eight; after those are removed: o only in one, h only in three
 * (eight is gone), f only in five (four is gone), s only in seven (six is gone) and i only in nine
 * (five, six, eight are gone). Count the identifying letter, subtract that many copies of the whole word
 * from the letter counts, and move on. Returns the digits in sorted order as a string
 * ("niesevehrtfeev" -> "357"; the empty string -> "").
 *
 * Throws std::invalid_argument if the string is null (std::nullopt), contains anything but lower-case
 * ASCII letters, or is not an anagram of concatenated digit words (a word's letters cannot be removed, or
 * letters are left over at the end).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static std::string originalDigits(const std::optional<std::string>& scrambled) {
    if (!scrambled.has_value()) {
        throw std::invalid_argument("expected a string of lower-case letters");
    }
    std::array<int32_t, 26> letters{};
    for (const char c : *scrambled) {
        if (c < 'a' || c > 'z') {
            throw std::invalid_argument("expected a string of lower-case letters");
        }
        letters[static_cast<std::size_t>(c - 'a')]++;
    }
    std::array<int32_t, 10> copies{};
    for (std::size_t step = 0; step < DECODE_DIGITS.size(); step++) {
        const auto digit = static_cast<std::size_t>(DECODE_DIGITS[step]);
        const int32_t times = letters[static_cast<std::size_t>(DECODE_MARKERS[step] - 'a')];
        copies[digit] = times;
        for (const char letter : WORDS[digit]) {
            auto& count = letters[static_cast<std::size_t>(letter - 'a')];
            count -= times;
            if (count < 0) {
                throw std::invalid_argument("not an anagram of digit words");
            }
        }
    }
    for (const int32_t count : letters) {
        if (count != 0) {
            throw std::invalid_argument("not an anagram of digit words");
        }
    }
    std::string result;
    for (std::size_t digit = 0; digit < 10; digit++) {
        for (int32_t i = 0; i < copies[digit]; i++) {
            result.push_back(static_cast<char>('0' + digit));
        }
    }
    return result;
}

/** Java's Arrays.toString for an int array: [1, 2, 3]. */
static std::string arrayToString(const std::vector<int32_t>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += std::to_string(items[i]);
    }
    return out + "]";
}

using Memo = std::unordered_map<std::string, std::optional<std::string>>;

static std::optional<std::string> solve(const std::vector<int32_t>& remaining, int32_t firstDigit,
                                        const std::vector<std::vector<int32_t>>& wordCounts, Memo& memo) {
    const bool empty = std::all_of(remaining.begin(), remaining.end(), [](int32_t count) { return count == 0; });
    if (empty) {
        return std::string();
    }
    const std::string memoKey = arrayToString(remaining) + "|" + std::to_string(firstDigit);
    if (const auto found = memo.find(memoKey); found != memo.end()) {
        return found->second;
    }
    std::optional<std::string> answer;
    for (int32_t digit = firstDigit; digit < 10 && !answer.has_value(); digit++) {
        std::vector<int32_t> after(remaining.size());
        bool possible = true;
        for (std::size_t i = 0; i < remaining.size(); i++) {
            after[i] = remaining[i] - wordCounts[static_cast<std::size_t>(digit)][i];
            if (after[i] < 0) {
                possible = false;
                break;
            }
        }
        if (!possible) {
            continue;
        }
        const std::optional<std::string> rest = solve(after, digit, wordCounts, memo);
        if (rest.has_value()) {
            answer = std::to_string(digit) + *rest;
        }
    }
    memo[memoKey] = answer;
    return answer;
}

/**
 * Independent oracle: exhaustive search over how many copies of each word to remove (words tried in
 * increasing digit order), with memoisation on the remaining letter counts. Returns the digit string or
 * std::nullopt when no decomposition exists.
 */
static std::optional<std::string> originalDigitsBySearch(const std::string& scrambled) {
    std::set<char> keySet;
    for (const std::string& word : WORDS) {
        keySet.insert(word.begin(), word.end());
    }
    keySet.insert(scrambled.begin(), scrambled.end());
    const std::vector<char> keys(keySet.begin(), keySet.end());
    const auto indexOf = [&keys](char c) {
        return static_cast<std::size_t>(std::find(keys.begin(), keys.end(), c) - keys.begin());
    };
    std::vector<int32_t> start(keys.size(), 0);
    for (const char c : scrambled) {
        start[indexOf(c)]++;
    }
    std::vector<std::vector<int32_t>> wordCounts(10, std::vector<int32_t>(keys.size(), 0));
    for (std::size_t d = 0; d < 10; d++) {
        for (const char c : WORDS[d]) {
            wordCounts[d][indexOf(c)]++;
        }
    }
    Memo memo;
    return solve(start, 0, wordCounts, memo);
}

// --- Test Suite ---

/** Java's java.util.Random 48-bit LCG, so the seeded tests reproduce Java's exact streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t bits = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * bits) >> 31);
        }
        int32_t value = bits % bound;
        while (static_cast<int32_t>(static_cast<uint32_t>(bits) - static_cast<uint32_t>(value) +
                                    static_cast<uint32_t>(m)) < 0) {
            bits = next(31);
            value = bits % bound;
        }
        return value;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string reverse(std::string s) {
    std::reverse(s.begin(), s.end());
    return s;
}

/** Collections.shuffle(letters, rng): for i from size down to 2, swap(i - 1, nextInt(i)). */
static std::string shuffledWords(JavaRandom& rng, const std::vector<int32_t>& digits) {
    std::string letters;
    for (const int32_t d : digits) {
        letters += WORDS[static_cast<std::size_t>(d)];
    }
    for (auto i = static_cast<int32_t>(letters.size()); i > 1; i--) {
        std::swap(letters[static_cast<std::size_t>(i - 1)], letters[static_cast<std::size_t>(rng.nextInt(i))]);
    }
    return letters;
}

static std::string sortedDigits(std::vector<int32_t> digits) {
    std::sort(digits.begin(), digits.end());
    std::string out;
    for (const int32_t d : digits) {
        out += std::to_string(d);
    }
    return out;
}

static bool throwsIllegalArgument(const std::optional<std::string>& text) {
    try {
        originalDigits(text);
        return false;
    } catch (const std::invalid_argument&) {
        return true;
    }
}

static std::string repeat(const std::string& s, int32_t times) {
    std::string out;
    for (int32_t i = 0; i < times; i++) {
        out += s;
    }
    return out;
}

/** Java's List<String>.toString(): [a, b]. */
static std::string fmt(const std::vector<std::string>& items) {
    std::string out = "[";
    for (std::size_t i = 0; i < items.size(); ++i) {
        out += i == 0 ? "" : ", ";
        out += items[i];
    }
    return out + "]";
}

int main() {
    std::string result = originalDigits("niesevehrtfeev");
    check(1, result == "357", std::format("prompt example: 'niesevehrtfeev' | Expected: 357, Got: {}", result));

    std::string allWords;
    for (const std::string& word : WORDS) {
        allWords += word;
    }
    const std::vector<std::pair<std::string, std::string>> cases = {
        {"", ""},
        {"zero", "0"},
        {"orez", "0"},
        {"owt", "2"},
        {"eno" "owt", "12"},
        {"enin", "9"},
        {reverse("eightnineeight"), "889"},
        {reverse(allWords), "0123456789"},
        {reverse("zeroone"), "01"},
        {"nnnniiee", "99"},
    };
    int number = 1;
    for (const auto& c : cases) {
        number++;
        result = originalDigits(c.first);
        const std::optional<std::string> oracle = originalDigitsBySearch(c.first);
        check(number, result == c.second && oracle.has_value() && result == *oracle,
              std::format("'{}' | Expected: '{}', Got: '{}'", c.first, c.second, result));
    }

    number++;
    JavaRandom rng(163);
    int32_t bad = 0;
    std::set<int32_t> seen;
    for (int round = 0; round < 3000; round++) {
        std::vector<int32_t> digits;
        const int32_t count = rng.nextInt(13);
        for (int32_t i = 0; i < count; i++) {
            digits.push_back(rng.nextInt(10));
        }
        const std::string text = shuffledWords(rng, digits);
        seen.insert(digits.begin(), digits.end());
        if (originalDigits(text) != sortedDigits(digits)) {
            bad++;
        }
    }
    check(number, bad == 0 && seen.size() == 10,
          std::format("3000 seeded random multisets of digit words, shuffled: the sorted digits are recovered"
                      " | Bad: {}",
                      bad));

    number++;
    bad = 0;
    for (int round = 0; round < 600; round++) {
        std::vector<int32_t> digits;
        const int32_t count = 1 + rng.nextInt(4);
        for (int32_t i = 0; i < count; i++) {
            digits.push_back(rng.nextInt(10));
        }
        const std::string text = shuffledWords(rng, digits);
        const std::optional<std::string> oracle = originalDigitsBySearch(text);
        if (!oracle.has_value() || originalDigits(text) != *oracle) {
            bad++;
        }
    }
    check(number, bad == 0, std::format("600 short cases agree with the exhaustive-search decoder | Bad: {}", bad));

    number++;
    const std::vector<std::string> invalid = {"abc", "zer", "zeroo", "onee", "tw",    "x",
                                              "ninee", "threeon", "ZERO", "ze ro", "0", "zero1"};
    std::vector<std::string> accepted;
    bool agree = true;
    for (const std::string& text : invalid) {
        if (!throwsIllegalArgument(text)) {
            accepted.push_back(text);
        }
        if (std::all_of(text.begin(), text.end(), [](char ch) { return ch >= 'a' && ch <= 'z'; })) {
            agree = agree && !originalDigitsBySearch(text).has_value();
        }
    }
    check(number, accepted.empty() && agree,
          std::format("strings that are not anagrams of digit words (or not lower-case letters) raise "
                      "IllegalArgumentException; the search oracle finds no decomposition for the "
                      "letter-only ones | Accepted: {}",
                      fmt(accepted)));

    number++;
    // Python rejects non-string input (None, 357, ['zero']); Java's nearest equivalents are null and non-ASCII letters.
    std::vector<std::string> errors;
    const std::vector<std::optional<std::string>> badInputs = {std::nullopt, std::string("z\u00e9ro"),
                                                               std::string("\u0437ero")};
    for (const auto& badInput : badInputs) {
        if (!throwsIllegalArgument(badInput)) {
            errors.push_back(badInput.has_value() ? *badInput : "null");
        }
    }
    check(number, errors.empty(),
          std::format("null and non-ASCII input raise IllegalArgumentException | Accepted: {}", fmt(errors)));

    number++;
    std::string text;
    std::string expected;
    for (int32_t d = 0; d < 10; d++) {
        text += repeat(WORDS[static_cast<std::size_t>(d)], 20'000);
        expected += repeat(std::to_string(d), 20'000);
    }
    check(number, originalDigits(text) == expected, "200000 digit words (about 750000 letters) in linear time");

    return failures > 0 ? 1 : 0;
}
