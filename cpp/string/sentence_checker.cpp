/*
 * This problem was asked by Nest.
 *
 * Create a basic sentence checker that takes in a stream of characters and
 * determines whether they form valid sentences. If a sentence is valid, the
 * program should print it out.
 *
 * We can consider a sentence valid if it conforms to the following rules:
 *
 * The sentence must start with a capital letter, followed by a lowercase
 * letter or a space.
 * All other characters must be lowercase letters, separators (,,;,:) or
 * terminal marks (.,?,!, and the interrobang U+203D).
 * There must be a single space between each word.
 * The sentence must end with a terminal mark immediately following a word.
 */

#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <memory>
#include <optional>
#include <ostream>
#include <regex>
#include <sstream>
#include <stdexcept>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

// Java chars are UTF-16 code units and the grammar contains U+203D, so the text domain here is std::u16string
// (char16_t); output and the regex oracle convert to UTF-8.

struct NoSuchElementException : std::runtime_error {
    NoSuchElementException() : std::runtime_error("NoSuchElementException") {}
};

/** java.util.Random: the exact 48-bit linear congruential generator, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            for (int32_t u = r;; u = next(31)) {
                r = u % bound;
                // Java: u - r + m < 0 (int overflow wraps); done on uint32_t.
                if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) +
                                         static_cast<uint32_t>(m)) >= 0) {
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

static const std::u16string_view TERMINAL_MARKS = u".?!\u203D";
static const std::u16string_view SEPARATORS = u",;:";

static std::string toUtf8(std::u16string_view text) {
    std::string out;
    for (std::size_t i = 0; i < text.size(); ++i) {
        auto c = static_cast<uint32_t>(text[i]);
        if (c >= 0xD800 && c <= 0xDBFF && i + 1 < text.size()) {
            const auto low = static_cast<uint32_t>(text[i + 1]);
            if (low >= 0xDC00 && low <= 0xDFFF) {
                c = 0x10000 + ((c - 0xD800) << 10) + (low - 0xDC00);
                ++i;
            }
        }
        if (c < 0x80) {
            out.push_back(static_cast<char>(c));
        } else if (c < 0x800) {
            out.push_back(static_cast<char>(0xC0 | (c >> 6)));
            out.push_back(static_cast<char>(0x80 | (c & 0x3F)));
        } else if (c < 0x10000) {
            out.push_back(static_cast<char>(0xE0 | (c >> 12)));
            out.push_back(static_cast<char>(0x80 | ((c >> 6) & 0x3F)));
            out.push_back(static_cast<char>(0x80 | (c & 0x3F)));
        } else {
            out.push_back(static_cast<char>(0xF0 | (c >> 18)));
            out.push_back(static_cast<char>(0x80 | ((c >> 12) & 0x3F)));
            out.push_back(static_cast<char>(0x80 | ((c >> 6) & 0x3F)));
            out.push_back(static_cast<char>(0x80 | (c & 0x3F)));
        }
    }
    return out;
}

/**
 * The grammar as a regular expression, kept as an independent oracle for isValidSentence: a capital
 * letter that is followed by lowercase letters, or by a space when it is a one-letter word; then any number
 * of (optional separator, single space, lowercase word); then the terminal mark.
 *
 * std::regex has no char16_t support, so it runs on the UTF-8 bytes of the text; the interrobang is the
 * byte sequence of U+203D, which the pattern matches as a literal sequence.
 */
static const std::regex SENTENCE("[A-Z](?:[a-z]+|(?= ))(?:[,;:]? [a-z]+)*(?:[.?!]|\u203D)");

static bool isLower(char16_t c) {
    return c >= u'a' && c <= u'z';
}

static bool contains(std::u16string_view set, char16_t c) {
    return set.find(c) != std::u16string_view::npos;
}

/**
 * True if text (ending with its terminal mark) satisfies every rule. This is a hand-written
 * linear-time scan of the same grammar as SENTENCE (a regex with a repeated group can overflow the
 * stack on very long sentences).
 *
 * Time Complexity: O(n)
 * Space Complexity: O(1)
 */
static bool isValidSentence(std::u16string_view text) {
    const std::size_t n = text.size();
    if (n < 2 || text[0] < u'A' || text[0] > u'Z') {
        return false;
    }
    std::size_t i = 1;
    const std::size_t start = i;
    while (i < n && isLower(text[i])) {
        ++i;
    }
    if (i == start && !(i < n && text[i] == u' ')) {
        return false;                       // a capital must be followed by a lowercase letter or a space
    }
    while (true) {
        if (i == n - 1 && contains(TERMINAL_MARKS, text[i])) {
            return true;
        }
        if (i < n && contains(SEPARATORS, text[i])) {
            ++i;
        }
        if (i >= n || text[i] != u' ') {
            return false;
        }
        ++i;
        const std::size_t wordStart = i;
        while (i < n && isLower(text[i])) {
            ++i;
        }
        if (i == wordStart) {
            return false;
        }
    }
}

/**
 * Python's str.isspace() equivalent for the characters that matter here: the union of Java's
 * Character.isWhitespace, Character.isSpaceChar and U+0085.
 */
static bool isSpace(char16_t c) {
    if ((c >= 0x09 && c <= 0x0D) || (c >= 0x1C && c <= 0x20)) {
        return true;
    }
    if (c == 0x85 || c == 0xA0 || c == 0x1680 || c == 0x2028 || c == 0x2029 || c == 0x202F || c == 0x205F ||
        c == 0x3000) {
        return true;
    }
    return c >= 0x2000 && c <= 0x200A;
}

/** Iterator<Character>: a possibly one-shot source of characters. */
class CharIterator {
public:
    virtual ~CharIterator() = default;
    virtual bool hasNext() = 0;
    virtual char16_t next() = 0;
};

/** One-shot character iterator over a text; if counter is non-null it counts the characters handed out. */
class StringCharIterator : public CharIterator {
public:
    explicit StringCharIterator(std::u16string text, int* counter = nullptr)
        : text_(std::move(text)), counter_(counter) {}

    bool hasNext() override { return index_ < text_.size(); }

    char16_t next() override {
        if (index_ >= text_.size()) {
            throw NoSuchElementException();
        }
        if (counter_ != nullptr) {
            ++*counter_;
        }
        return text_[index_++];
    }

private:
    std::u16string text_;
    std::size_t index_ = 0;
    int* counter_;
};

/** Iterator<String> over the valid sentences; lazy, never reads past a sentence's terminal mark. */
class SentenceIterator {
public:
    explicit SentenceIterator(CharIterator& characters) : characters_(&characters) {}

    explicit SentenceIterator(std::unique_ptr<CharIterator> owned)
        : owned_(std::move(owned)), characters_(owned_.get()) {}

    bool hasNext() {
        if (!pending_.has_value()) {
            pending_ = advance();
        }
        return pending_.has_value();
    }

    std::u16string next() {
        if (!hasNext()) {
            throw NoSuchElementException();
        }
        std::u16string result = std::move(*pending_);
        pending_.reset();
        return result;
    }

private:
    std::unique_ptr<CharIterator> owned_;
    CharIterator* characters_;
    std::optional<std::u16string> pending_;

    std::optional<std::u16string> advance() {
        std::u16string buffer;
        while (characters_->hasNext()) {
            const char16_t c = characters_->next();
            if (buffer.empty() && isSpace(c)) {
                continue;
            }
            buffer.push_back(c);
            if (contains(TERMINAL_MARKS, c)) {
                std::u16string candidate = std::move(buffer);
                buffer.clear();
                if (isValidSentence(candidate)) {
                    return candidate;
                }
            }
        }
        return std::nullopt;
    }
};

/**
 * Reads a stream of characters (consumed one at a time) and yields each valid sentence as soon as its
 * terminal mark arrives; the returned iterator is lazy and never reads past that mark. The caller keeps
 * the source alive while the iterator is in use.
 *
 * The stream is cut into candidate sentences at every terminal mark; whitespace between candidates is
 * skipped. A candidate that breaks a rule is simply discarded (and the checker carries on with what follows
 * it). Text that never reaches a terminal mark is not a sentence and is not yielded. Only one candidate is
 * held in memory at a time.
 *
 * Time Complexity: O(total characters)
 * Space Complexity: O(length of the longest candidate)
 */
static SentenceIterator validSentences(CharIterator& characters) {
    return SentenceIterator(characters);
}

/** Convenience overload for text that is already in memory (the iterator keeps its own copy). */
static SentenceIterator validSentences(std::u16string_view characters) {
    return SentenceIterator(std::make_unique<StringCharIterator>(std::u16string(characters)));
}

/** Prints each valid sentence from the stream to out, as the prompt asks. */
static void checkStream(CharIterator& characters, std::ostream& out) {
    SentenceIterator sentences = validSentences(characters);
    while (sentences.hasNext()) {
        out << toUtf8(sentences.next()) << '\n';
    }
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::vector<std::u16string> collect(SentenceIterator iterator) {
    std::vector<std::u16string> result;
    while (iterator.hasNext()) {
        result.push_back(iterator.next());
    }
    return result;
}

/** Java's List.toString(): [a, b, c]. */
static std::u16string listToString(const std::vector<std::u16string>& list) {
    std::u16string out = u"[";
    for (std::size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += u", ";
        }
        out += list[i];
    }
    return out + u"]";
}

/** Escapes non-ASCII and control characters so the output does not depend on the console encoding. */
static std::string show(const std::u16string& text) {
    std::string sb = "'";
    for (const char16_t c : text) {
        if (c == u'\n') {
            sb += "\\n";
        } else if (c < 32 || c > 126) {
            sb += std::format("\\u{:04X}", static_cast<unsigned>(c));
        } else {
            sb.push_back(static_cast<char>(c));
        }
    }
    sb.push_back('\'');
    return sb;
}

int main() {
    const std::vector<std::u16string> texts = {
        u"Hello world.",
        u"hello world.",                                     // must start with a capital
        u"Hello  world.",                                    // two spaces
        u"Hello world",                                      // never terminated
        u"Hello, world!",
        u"Hello world .",                                    // the mark must follow a word directly
        u"Is it? Yes it is!",
        u"bad one. Good one.",
        u"Ok\u203D",
        u"I am here.",                                       // a one-letter first word, then a space
        u"A.",                                               // a capital must be followed by a lowercase letter or a space
        u"Hello World.",                                     // a capital inside a sentence
        u"One; two: three, four.",
        u"Hi.Bye.",
        u"Hello world.\nSecond line here!",
        u"Hello1 world.",                                    // digits are not allowed
        u"Hello ,world.",                                    // a separator belongs right after a word
        u"Wait... what.",                                    // "Wait." is a sentence; ".." and " what." are not
    };
    const std::vector<std::vector<std::u16string>> expecteds = {
        {u"Hello world."}, {}, {}, {}, {u"Hello, world!"}, {}, {u"Is it?", u"Yes it is!"}, {u"Good one."},
        {u"Ok\u203D"}, {u"I am here."}, {}, {}, {u"One; two: three, four."}, {u"Hi.", u"Bye."},
        {u"Hello world.", u"Second line here!"}, {}, {}, {u"Wait."},
    };

    int testNumber = 0;
    for (std::size_t i = 0; i < texts.size(); ++i) {
        ++testNumber;
        const std::vector<std::u16string> result = collect(validSentences(texts[i]));
        const std::vector<std::u16string>& expected = expecteds[i];
        check(testNumber, result == expected,
              std::format("{} | Expected: {}, Got: {}", show(texts[i]), show(listToString(expected)),
                          show(listToString(result))));
    }

    ++testNumber;
    {
        StringCharIterator oneShot(u"Streams work. So do generators!");
        const bool ok = collect(validSentences(oneShot)) ==
                        std::vector<std::u16string>{u"Streams work.", u"So do generators!"};
        check(testNumber, ok, "the input may be a one-shot iterator of characters");
    }

    ++testNumber;
    {
        std::ostringstream captured;
        StringCharIterator source(u"First one. second one. Third one?");
        checkStream(source, captured);
        const std::string expectedOutput = "First one.\nThird one?\n";
        check(testNumber, captured.str() == expectedOutput, "checkStream prints only the valid sentences");
    }

    ++testNumber;
    {
        int read = 0;
        StringCharIterator source(u"Early one. Late", &read);
        SentenceIterator iterator = validSentences(source);
        const std::u16string first = iterator.next();
        check(testNumber, first == u"Early one." && read == static_cast<int>(std::u16string_view(u"Early one.").size()),
              std::format("a sentence is yielded as soon as its mark arrives, without reading further | Read {} "
                          "characters",
                          read));
    }

    ++testNumber;
    {
        JavaRandom rng(1234);
        const std::array<std::u16string_view, 17> tokens = {u"A", u"I", u"Hi", u"ab", u"a", u"x", u" ", u" ", u", ",
                                                            u"; ", u".", u"?", u"!", u"\u203D", u"B", u",", u"1"};
        int bad = 0;
        int valid = 0;
        for (int round = 0; round < 20000; ++round) {
            std::u16string sb;
            const int32_t length = rng.nextInt(9);
            for (int32_t i = 0; i < length; ++i) {
                sb += tokens[static_cast<std::size_t>(rng.nextInt(static_cast<int32_t>(tokens.size())))];
            }
            const bool fast = isValidSentence(sb);
            if (fast) {
                ++valid;
            }
            if (fast != std::regex_match(toUtf8(sb), SENTENCE)) {
                ++bad;
            }
        }
        check(testNumber, bad == 0 && valid > 30,
              std::format("20000 seeded random strings: the linear scan agrees with the regular-expression grammar "
                          "({} valid) | Bad: {}",
                          valid, bad));
    }

    ++testNumber;
    {
        std::u16string longSentence = u"Many";
        for (int i = 0; i < 200'000; ++i) {
            longSentence += u" word";
        }
        longSentence.push_back(u'.');
        check(testNumber, collect(validSentences(longSentence)).size() == 1,
              "a 200000-word sentence is validated without stack overflow");
    }

    return failures > 0 ? 1 : 0;
}
