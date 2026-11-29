/*
 * This problem was asked by Microsoft.
 *
 * Given a dictionary of words and a string made up of those words (no
 * spaces), return the original sentence in a list. If there is more than
 * one possible reconstruction, return any of them. If there is no possible
 * reconstruction, then return std::nullopt.
 *
 * For example, given the set of words 'quick', 'brown', 'the', 'fox', and
 * the string "thequickbrownfox", you should return
 * ['the', 'quick', 'brown', 'fox'].
 *
 * Given the set of words 'bed', 'bath', 'bedbath', 'and', 'beyond', and the
 * string "bedbathandbeyond", return either
 * ['bed', 'bath', 'and', 'beyond'] or ['bedbath', 'and', 'beyond'].
 */

#include <cstddef>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

using WordList = std::optional<std::vector<std::string>>;

static WordList helper(const std::string& s, const std::unordered_set<std::string>& words, size_t start,
                       std::unordered_map<size_t, WordList>& memo) {
    if (start == s.size()) {
        return std::vector<std::string>{};
    }
    const auto cached = memo.find(start);
    if (cached != memo.end()) {
        return cached->second;
    }

    WordList result = std::nullopt;
    for (size_t end = start + 1; end <= s.size(); end++) {
        std::string word = s.substr(start, end - start);
        if (words.contains(word)) {
            const WordList rest = helper(s, words, end, memo);
            if (rest.has_value()) {
                std::vector<std::string> built;
                built.push_back(std::move(word));
                built.insert(built.end(), rest->begin(), rest->end());
                result = std::move(built);
                break;
            }
        }
    }

    memo[start] = result;
    return result;
}

/**
 * Top-down search with memoization keyed on the starting index. At each index, try every prefix of the
 * remaining suffix that is a dictionary word; if the rest of the string can also be broken up, we have a
 * reconstruction. Failed indices are memoized as std::nullopt so we never re-explore a dead suffix.
 *
 * <p>Returns the list of words, an empty list for the empty string, or std::nullopt when no reconstruction
 * exists.
 *
 * <p>Time Complexity: O(n^2) states (start index) times O(n) work per state to slice/check prefixes -> O(n^3)
 * worst case.
 * <p>Space Complexity: O(n) for the memo and recursion stack.
 */
WordList wordBreak(const std::string& s, const std::unordered_set<std::string>& words) {
    std::unordered_map<size_t, WordList> memo;
    return helper(s, words, 0, memo);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List.toString ("[a, b]"), or "null" for std::nullopt.
static std::string fmt(const WordList& list) {
    if (!list.has_value()) {
        return "null";
    }
    std::string out = "[";
    for (size_t i = 0; i < list->size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += (*list)[i];
    }
    return out + "]";
}

int main() {
    const std::unordered_set<std::string> words1 = {"quick", "brown", "the", "fox"};
    const std::unordered_set<std::string> words2 = {"bed", "bath", "bedbath", "and", "beyond"};
    const std::unordered_set<std::string> words3 = {"a", "aa"};

    using Words = std::vector<std::string>;

    WordList result = wordBreak("thequickbrownfox", words1);
    check(1, result == Words{"the", "quick", "brown", "fox"},
          std::format("Input: \"thequickbrownfox\" | Expected: [the, quick, brown, fox], Got: {}", fmt(result)));

    // Two valid answers, so either is accepted.
    result = wordBreak("bedbathandbeyond", words2);
    const bool ok = result == Words{"bed", "bath", "and", "beyond"} || result == Words{"bedbath", "and", "beyond"};
    check(2, ok, std::format("Input: \"bedbathandbeyond\" | Got: {}", fmt(result)));

    result = wordBreak("aaab", words3);
    check(3, !result.has_value(),
          std::format("Input: \"aaab\" (no valid reconstruction) | Expected: null, Got: {}", fmt(result)));

    result = wordBreak("", words1);
    check(4, result.has_value() && result->empty(),
          std::format("Input: \"\" (empty string reconstructs to no words) | Expected: [], Got: {}", fmt(result)));

    return failures > 0 ? 1 : 0;
}
