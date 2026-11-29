/*
 * This problem was asked by Microsoft.
 *
 * Implement a URL shortener with the following methods:
 *
 * shorten(url), which shortens the url into a six-character alphanumeric
 * string, such as zLg6wl.
 * restore(short), which expands the shortened string into the original
 * url. If no such shortened string exists, return std::nullopt.
 *
 * Hint: What if we enter the same URL twice?
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <optional>
#include <random>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

static const std::string ALPHABET = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
static constexpr int32_t CODE_LENGTH = 6;

/** Exact java.util.Random 48-bit LCG (only nextInt(bound) is needed here). */
class Random {
public:
    explicit Random(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & mask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        int32_t u = r;
        while (true) {
            r = u % bound;
            // Java detects the rejection region through signed overflow of u - r + m; do it unsigned here.
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
        }
        return r;
    }

private:
    static constexpr uint64_t mask = (uint64_t{1} << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & mask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

class UrlShortener {
public:
    /**
     * Not a hashing-based scheme (there is no hash of the URL -- just a random code with collision detection and
     * retry); it lives alongside FileSyncDelta under hashing/ because both solve "two resources need a short,
     * collision-aware mapping between each other."
     *
     * <p>Keeps two maps so both directions are O(1): url -> short code, and short code -> url. shorten() is
     * idempotent per the prompt's hint -- shortening the same url twice returns the same code instead of minting
     * (and leaking) a new one.
     *
     * <p>Time Complexity: O(1) expected per call (random-code collisions are rare; the retry loop terminates in
     * O(1) expected tries)
     * <p>Space Complexity: O(n), one entry pair per shortened url
     */
    UrlShortener() : codeGenerator_(randomCode) {}

    /** Uses the given supplier for new codes (tests force collisions this way); an empty function means random codes. */
    explicit UrlShortener(std::function<std::string()> codeGenerator)
        : codeGenerator_(codeGenerator ? std::move(codeGenerator) : std::function<std::string()>(randomCode)) {}

    /** Returns the six-character code for the url; the same url always gets the same code. */
    std::string shorten(const std::string& url) {
        const auto existing = urlToCode_.find(url);
        if (existing != urlToCode_.end()) {
            return existing->second;
        }

        std::string code = codeGenerator_();
        while (codeToUrl_.contains(code)) {
            code = codeGenerator_();
        }

        urlToCode_[url] = code;
        codeToUrl_[code] = url;
        return code;
    }

    /** Returns the original url for the code, or std::nullopt if no such code was issued. */
    std::optional<std::string> restore(const std::string& shortCode) const {
        const auto found = codeToUrl_.find(shortCode);
        if (found == codeToUrl_.end()) {
            return std::nullopt;
        }
        return found->second;
    }

private:
    std::unordered_map<std::string, std::string> urlToCode_;
    std::unordered_map<std::string, std::string> codeToUrl_;
    std::function<std::string()> codeGenerator_;

    static std::string randomCode() {
        // Unseeded java.util.Random equivalent: seeded once from the OS entropy source.
        static Random random(static_cast<int64_t>(std::random_device{}()));
        std::string code;
        code.reserve(CODE_LENGTH);
        for (int32_t i = 0; i < CODE_LENGTH; i++) {
            code.push_back(ALPHABET[static_cast<size_t>(random.nextInt(static_cast<int32_t>(ALPHABET.size())))]);
        }
        return code;
    }
};

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static bool isValidCode(const std::string& code) {
    if (code.size() != static_cast<size_t>(CODE_LENGTH)) {
        return false;
    }
    for (const char c : code) {
        if (ALPHABET.find(c) == std::string::npos) {
            return false;
        }
    }
    return true;
}

static std::string show(const std::optional<std::string>& value) {
    return value ? *value : "null";
}

int main() {
    UrlShortener shortener;

    const std::string code1 = shortener.shorten("https://example.com/a");
    check(1, isValidCode(code1), "shorten() returns a 6-char alphanumeric code | Got: " + code1);

    const std::optional<std::string> restored1 = shortener.restore(code1);
    check(2, restored1 == std::optional<std::string>("https://example.com/a"),
          "restore() round-trips | Expected: https://example.com/a, Got: " + show(restored1));

    const std::string code2 = shortener.shorten("https://example.com/a");
    check(3, code2 == code1, "shorten() is idempotent | Expected: " + code1 + ", Got: " + code2);

    const std::optional<std::string> missing = shortener.restore("zzzzzz");
    check(4, !missing.has_value(), "restore(unknown) | Expected: null, Got: " + show(missing));

    std::vector<std::string> forced = {"AAAAAA", "AAAAAA", "BBBBBB"};
    UrlShortener collisionShortener([&forced]() {
        std::string first = forced.front();
        forced.erase(forced.begin());
        return first;
    });
    const std::string firstCode = collisionShortener.shorten("https://a.com");
    const std::string secondCode = collisionShortener.shorten("https://b.com");
    const bool collisionHandled = firstCode == "AAAAAA" && secondCode == "BBBBBB" && secondCode != firstCode;
    check(5, collisionHandled, "Collision retry yields distinct codes | first=" + firstCode + ", second=" + secondCode);
    check(6, collisionShortener.restore("BBBBBB") == std::optional<std::string>("https://b.com"),
          "Second url restores correctly after collision retry");

    UrlShortener many;
    std::unordered_set<std::string> codes;
    bool allValid = true;
    bool allRestore = true;
    for (int i = 0; i < 20000; i++) {
        const std::string url = "https://example.com/page/" + std::to_string(i);
        const std::string code = many.shorten(url);
        allValid = allValid && isValidCode(code);
        allRestore = allRestore && many.restore(code) == std::optional<std::string>(url);
        codes.insert(code);
    }
    check(7, allValid && allRestore && codes.size() == 20000,
          std::format("20000 distinct urls get 20000 distinct valid codes that all restore | Distinct: {}",
                      codes.size()));

    return failures > 0 ? 1 : 0;
}
