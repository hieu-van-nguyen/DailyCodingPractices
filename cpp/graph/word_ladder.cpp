/*
 * This problem was asked by Facebook.
 *
 * Given a start word, an end word, and a dictionary of valid words, find
 * the shortest transformation sequence from start to end such that only
 * one letter is changed at each step of the sequence, and each transformed
 * word exists in the dictionary. If there is no possible transformation,
 * return null. Each word in the dictionary have the same length as start
 * and end and is lowercase.
 *
 * For example, given start = "dog", end = "cat", and dictionary =
 * {"dot", "dop", "dat", "cat"}, return ["dog", "dot", "dat", "cat"].
 *
 * Given start = "dog", end = "cat", and dictionary = {"dot", "tod", "dat",
 * "dar"}, return null as there is no possible transformation from dog to
 * cat
 */

#include <algorithm>
#include <cstddef>
#include <deque>
#include <format>
#include <iostream>
#include <optional>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

/**
 * Breadth-first search over words, where two words are neighbours if they differ in exactly one letter and
 * the neighbour is in the dictionary. BFS reaches `end` along a shortest sequence, and parent links let
 * us rebuild it. The start word need not be in the dictionary; every later word (including `end`) must
 * be.
 *
 * Several shortest sequences can exist; one of them is returned. start equals end returns [start].
 * Returns std::nullopt (Java null) if no sequence exists.
 *
 * Time Complexity: O(n * L * 26), where n is the number of words and L the word length
 * Space Complexity: O(n)
 */
std::optional<std::vector<std::string>> wordLadder(const std::string& start, const std::string& end,
                                                   const std::vector<std::string>& dictionary) {
    const std::unordered_set<std::string> words(dictionary.begin(), dictionary.end());
    if (start == end) {
        return std::vector<std::string>{start};
    }
    if (!words.contains(end)) {
        return std::nullopt;
    }

    std::unordered_map<std::string, std::optional<std::string>> parent;
    parent[start] = std::nullopt;
    std::deque<std::string> queue;
    queue.push_back(start);
    while (!queue.empty()) {
        const std::string word = queue.front();
        queue.pop_front();
        std::string letters = word;
        for (std::size_t i = 0; i < letters.size(); ++i) {
            const char original = letters[i];
            for (char letter = 'a'; letter <= 'z'; ++letter) {
                if (letter == original) {
                    continue;
                }
                letters[i] = letter;
                const std::string& candidate = letters;
                if (words.contains(candidate) && !parent.contains(candidate)) {
                    parent[candidate] = word;
                    if (candidate == end) {
                        std::vector<std::string> path;
                        std::string step = candidate;
                        while (true) {
                            path.push_back(step);
                            const std::optional<std::string>& previous = parent.at(step);
                            if (!previous.has_value()) {
                                break;
                            }
                            step = *previous;
                        }
                        std::reverse(path.begin(), path.end());
                        return path;
                    }
                    queue.push_back(candidate);
                }
            }
            letters[i] = original;
        }
    }
    return std::nullopt;
}

static bool isValidLadder(const std::vector<std::string>& path, const std::string& start, const std::string& end,
                          const std::unordered_set<std::string>& dictionary) {
    if (path.front() != start || path.back() != end) {
        return false;
    }
    for (std::size_t i = 1; i < path.size(); ++i) {
        if (!dictionary.contains(path[i])) {
            return false;
        }
    }
    for (std::size_t i = 0; i + 1 < path.size(); ++i) {
        const std::string& x = path[i];
        const std::string& y = path[i + 1];
        if (x.size() != y.size()) {
            return false;
        }
        int differences = 0;
        for (std::size_t j = 0; j < x.size(); ++j) {
            if (x[j] != y[j]) {
                ++differences;
            }
        }
        if (differences != 1) {
            return false;
        }
    }
    return true;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java null / List.toString form: [a, b, c]. */
static std::string fmt(const std::optional<std::vector<std::string>>& list) {
    if (!list.has_value()) {
        return "null";
    }
    std::string out = "[";
    for (std::size_t i = 0; i < list->size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += (*list)[i];
    }
    return out + "]";
}

using Words = std::vector<std::string>;

int main() {
    std::optional<Words> result = wordLadder("dog", "cat", {"dot", "dop", "dat", "cat"});
    check(1, result == std::optional<Words>(Words{"dog", "dot", "dat", "cat"}),
          std::format("prompt example | Expected: [dog, dot, dat, cat], Got: {}", fmt(result)));

    result = wordLadder("dog", "cat", {"dot", "tod", "dat", "dar"});
    check(2, !result.has_value(), std::format("no transformation exists | Expected: null, Got: {}", fmt(result)));

    Words dictionary{"hot", "dot", "dog", "lot", "log", "cog"};
    result = wordLadder("hit", "cog", dictionary);
    bool ok = result.has_value() && result->size() == 5
              && isValidLadder(*result, "hit", "cog", std::unordered_set<std::string>(dictionary.begin(), dictionary.end()));
    check(3, ok, std::format("several shortest ladders exist: any valid 5-word one | Got: {}", fmt(result)));

    result = wordLadder("hit", "cog", {"hot", "dot", "dog", "lot", "log"});
    check(4, !result.has_value(),
          std::format("end word missing from the dictionary | Expected: null, Got: {}", fmt(result)));

    result = wordLadder("same", "same", {});
    check(5, result == std::optional<Words>(Words{"same"}),
          std::format("start equals end | Expected: [same], Got: {}", fmt(result)));

    result = wordLadder("cat", "cot", {"cot"});
    check(6, result == std::optional<Words>(Words{"cat", "cot"}),
          std::format("one step | Expected: [cat, cot], Got: {}", fmt(result)));

    // BFS must return the SHORTEST sequence even when a longer one exists.
    dictionary = {"bat", "bit", "bot", "cot", "cog", "cut", "cat", "cit"};
    result = wordLadder("bat", "cat", dictionary);
    check(7, result == std::optional<Words>(Words{"bat", "cat"}),
          std::format("shortest wins over a longer path | Expected: [bat, cat], Got: {}", fmt(result)));

    result = wordLadder("abc", "abd", {});
    check(8, !result.has_value(), std::format("empty dictionary | Expected: null, Got: {}", fmt(result)));

    return failures > 0 ? 1 : 0;
}
