/*
 * This problem was asked by Dropbox.
 *
 * Given a list of words, determine whether the words can be chained to form
 * a circle. A word X can be placed in front of another word Y in a circle if
 * the last character of X is same as the first character of Y.
 *
 * For example, the words ['chair', 'height', 'racket', touch', 'tunic'] can
 * form the following circle: chair --> racket --> touch --> height --> tunic
 * --> chair
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <optional>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

/** java.util.Random: the exact 48-bit LCG, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r;; u = next(31)) {
                r = u % bound;
                // Java: u - r + m < 0 (int overflow) means reject.
                const int32_t probe = static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r)
                                                           + static_cast<uint32_t>(m));
                if (probe >= 0) {
                    break;
                }
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

namespace {

struct Step {
    int32_t letter;
    int64_t via;
};

/*
 * Words are UTF-8 strings; the "letters" are Unicode code points, decoded here (Java's codePointAt /
 * codePointBefore on UTF-16 give the same code points).
 */
int32_t firstCodePoint(const std::string& word) {
    const auto b0 = static_cast<uint8_t>(word[0]);
    std::size_t length = 1;
    int32_t cp = b0;
    if (b0 >= 0xF0) {
        length = 4;
        cp = b0 & 0x07;
    } else if (b0 >= 0xE0) {
        length = 3;
        cp = b0 & 0x0F;
    } else if (b0 >= 0xC0) {
        length = 2;
        cp = b0 & 0x1F;
    }
    for (std::size_t i = 1; i < length && i < word.size(); ++i) {
        cp = (cp << 6) | (static_cast<uint8_t>(word[i]) & 0x3F);
    }
    return cp;
}

int32_t lastCodePoint(const std::string& word) {
    std::size_t start = word.size() - 1;
    while (start > 0 && (static_cast<uint8_t>(word[start]) & 0xC0) == 0x80) {
        --start;
    }
    return firstCodePoint(word.substr(start));
}

}  // namespace

/**
 * Model every word as a directed edge from its first letter to its last letter (letters are Unicode code
 * points). Chaining all the words into a circle is then an Eulerian circuit: a closed walk that uses every
 * edge exactly once. Such a circuit exists exactly when
 * 1. every letter has as many words starting with it as ending with it (in-degree equals out-degree),
 *    and
 * 2. all the words are connected to one another through shared letters.
 * When both hold, Hierholzer's algorithm builds the circuit: walk along unused edges until stuck (back at
 * the start, because degrees balance), and splice in sub-loops while backing out.
 *
 * Returns the words in circle order (the last word's final letter equals the first word's first letter),
 * or std::nullopt if no circle exists. The circle starts with the first word of the input. An empty list
 * returns std::nullopt (there is nothing to form a circle with), and an empty string in the list raises
 * std::invalid_argument.
 *
 * Time Complexity: O(n) edges and letters
 * Space Complexity: O(n)
 */
std::optional<std::vector<std::string>> wordCircle(const std::vector<std::string>& words) {
    for (const std::string& word : words) {
        if (word.empty()) {
            throw std::invalid_argument("words must not be empty");
        }
    }
    if (words.empty()) {
        return std::nullopt;
    }

    std::unordered_map<int32_t, int32_t> balance;
    std::unordered_map<int32_t, std::vector<std::size_t>> adjacent;
    for (std::size_t index = 0; index < words.size(); ++index) {
        const std::string& word = words[index];
        const int32_t first = firstCodePoint(word);
        const int32_t last = lastCodePoint(word);
        balance[first] += 1;
        balance[last] -= 1;
        adjacent[first].push_back(index);
    }
    for (const auto& entry : balance) {
        if (entry.second != 0) {
            return std::nullopt;
        }
    }

    std::vector<Step> stack;
    stack.push_back(Step{firstCodePoint(words[0]), -1});
    std::vector<std::size_t> circuit;
    while (!stack.empty()) {
        const Step top = stack.back();
        const auto found = adjacent.find(top.letter);
        if (found != adjacent.end() && !found->second.empty()) {
            const std::size_t index = found->second.back();
            found->second.pop_back();
            stack.push_back(Step{lastCodePoint(words[index]), static_cast<int64_t>(index)});
        } else {
            stack.pop_back();
            if (top.via != -1) {
                circuit.push_back(static_cast<std::size_t>(top.via));
            }
        }
    }

    if (circuit.size() != words.size()) {
        return std::nullopt;  // some words are not connected to the rest
    }
    std::vector<std::string> result;
    for (std::size_t i = circuit.size(); i > 0; --i) {
        result.push_back(words[circuit[i - 1]]);
    }
    return result;
}

bool canFormCircle(const std::vector<std::string>& words) {
    return wordCircle(words).has_value();
}

namespace {

bool anyOrderingCloses(const std::vector<std::string>& words, std::vector<std::string>& order,
                       std::vector<bool>& used) {
    const std::size_t n = words.size();
    if (order.size() == n) {
        for (std::size_t i = 0; i < n; ++i) {
            const std::string& current = order[i];
            const std::string& next = order[(i + 1) % n];
            if (lastCodePoint(current) != firstCodePoint(next)) {
                return false;
            }
        }
        return true;
    }
    for (std::size_t i = 0; i < n; ++i) {
        if (!used[i]) {
            used[i] = true;
            order.push_back(words[i]);
            const bool found = anyOrderingCloses(words, order, used);
            order.pop_back();
            used[i] = false;
            if (found) {
                return true;
            }
        }
    }
    return false;
}

}  // namespace

/** Independent oracle: try every ordering of the words and test the circle condition. */
bool canFormCircleBruteForce(const std::vector<std::string>& words) {
    if (words.empty()) {
        return false;
    }
    std::vector<std::string> order;
    std::vector<bool> used(words.size(), false);
    return anyOrderingCloses(words, order, used);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

/** Java List.toString form: [a, b, c]. */
static std::string fmt(const std::vector<std::string>& list) {
    std::string out = "[";
    for (std::size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += list[i];
    }
    return out + "]";
}

/** Java null / List.toString. */
static std::string fmt(const std::optional<std::vector<std::string>>& list) {
    return list.has_value() ? fmt(*list) : std::string("null");
}

static bool isValidCircle(const std::vector<std::string>& words, const std::vector<std::string>& circle) {
    std::vector<std::string> sortedWords = words;
    std::vector<std::string> sortedCircle = circle;
    std::sort(sortedWords.begin(), sortedWords.end());
    std::sort(sortedCircle.begin(), sortedCircle.end());
    if (sortedWords != sortedCircle) {
        return false;
    }
    for (std::size_t i = 0; i < circle.size(); ++i) {
        const std::string& current = circle[i];
        const std::string& next = circle[(i + 1) % circle.size()];
        if (current.back() != next.front()) {
            return false;
        }
    }
    return true;
}

int main() {
    std::vector<std::string> words{"chair", "height", "racket", "touch", "tunic"};
    std::optional<std::vector<std::string>> circle = wordCircle(words);
    bool ok = circle.has_value() && isValidCircle(words, *circle) && (*circle)[0] == "chair";
    check(1, ok, std::format("prompt example | Got: {}", fmt(circle)));

    check(2, !wordCircle({"ab", "bc", "cd"}).has_value(), "a chain that does not close | Expected: null");
    check(3, wordCircle({"ab", "bc", "ca"}).has_value(), "a triangle of letters | Expected: a circle");
    check(4, wordCircle({"aba"}) == std::optional<std::vector<std::string>>(std::vector<std::string>{"aba"}),
          "a word that starts and ends with the same letter is a circle by itself");
    check(5, !wordCircle({"ab"}).has_value(), "a lone word with different ends | Expected: null");
    check(6, !wordCircle({}).has_value(), "empty list | Expected: null");

    // Degrees are balanced, but {a, b} and {c, d} never meet: two separate circles, not one.
    check(7, !wordCircle({"ab", "ba", "cd", "dc"}).has_value(), "balanced degrees but disconnected | Expected: null");

    words = {"ab", "ba", "ab", "ba"};
    circle = wordCircle(words);
    check(8, circle.has_value() && isValidCircle(words, *circle),
          std::format("repeated words are used once each | Got: {}", fmt(circle)));

    // A figure of eight: two loops sharing the letter 'a' must be spliced together.
    words = {"ab", "ba", "ac", "ca"};
    circle = wordCircle(words);
    check(9, circle.has_value() && isValidCircle(words, *circle),
          std::format("two loops through one letter are spliced into one circle | Got: {}", fmt(circle)));

    bool raised = false;
    try {
        wordCircle({"ab", ""});
    } catch (const std::invalid_argument&) {
        raised = true;
    }
    check(10, raised, "empty word raises IllegalArgumentException");

    JavaRandom rng(65);
    int bad = 0;
    bool sawTrue = false;
    bool sawFalse = false;
    std::string firstBad;
    const std::string alphabet = "abc";
    for (int round = 0; round < 500; ++round) {
        const int32_t count = rng.nextInt(7);
        std::vector<std::string> random;
        for (int32_t w = 0; w < count; ++w) {
            std::string sb;
            const int32_t length = 1 + rng.nextInt(3);
            for (int32_t c = 0; c < length; ++c) {
                sb.push_back(alphabet[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(alphabet.size())))]);
            }
            random.push_back(sb);
        }
        const std::optional<std::vector<std::string>> found = wordCircle(random);
        (found.has_value() ? sawTrue : sawFalse) = true;
        if (found.has_value() != canFormCircleBruteForce(random) || (found.has_value() && !isValidCircle(random, *found))) {
            if (bad == 0) {
                firstBad = fmt(random);
            }
            ++bad;
        }
    }
    check(11, bad == 0 && sawTrue && sawFalse,
          std::format("500 seeded random word lists match an all-orderings search; every circle returned is valid "
                      "| Bad: {} {}",
                      bad, firstBad));

    // Extra (beyond the Python suite): a long chain of words closing into one big circle.
    std::vector<std::string> ring;
    const int size = 50000;
    const std::vector<std::string> from{"a", "b", "c"};
    const std::vector<std::string> to{"b", "c", "a"};
    for (int i = 0; i < size; ++i) {
        ring.push_back(from[static_cast<std::size_t>(i % 3)] + to[static_cast<std::size_t>(i % 3)]);
    }
    bool ringOk = false;
    if (size % 3 == 2) {
        ringOk = !wordCircle(ring).has_value();
    } else {
        const auto ringCircle = wordCircle(ring);
        ringOk = ringCircle.has_value() && isValidCircle(ring, *ringCircle);
    }
    check(12, ringOk, "50000 words around the letters a, b, c are chained (or rejected when the cycle does not close)");

    return failures > 0 ? 1 : 0;
}
