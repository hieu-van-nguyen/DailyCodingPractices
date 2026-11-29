/*
 * This problem was asked by Snapchat.
 *
 * Given a string of digits, generate all possible valid IP address
 * combinations.
 *
 * IP addresses must follow the format A.B.C.D, where A, B, C, and D are
 * numbers between 0 and 255. Zero-prefixed numbers, such as 01 and 065, are
 * not allowed, except for 0 itself.
 *
 * For example, given "2542540123", you should return ['254.25.40.123',
 * '254.254.0.123']
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

namespace {

/** Java's exact java.util.Random 48-bit LCG (only the parts this file needs). */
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
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (int u = r; u - (r = u % bound) + m < 0; u = next(31)); with int wrap-around.
            int32_t u = r;
            while (true) {
                r = u % bound;
                const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(probe) >= 0) {
                    break;
                }
                u = next(31);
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

std::string joinDots(const std::vector<std::string>& parts) {
    std::string out;
    for (size_t i = 0; i < parts.size(); ++i) {
        if (i > 0) {
            out += '.';
        }
        out += parts[i];
    }
    return out;
}

// Parses a short string of ASCII digits (callers guarantee at most 3 characters).
int32_t parseSmall(const std::string& s) {
    int32_t value = 0;
    for (char ch : s) {
        value = value * 10 + (ch - '0');
    }
    return value;
}

bool isAllDigits(const std::string& s) {
    if (s.empty()) {
        return false;
    }
    for (char ch : s) {
        if (ch < '0' || ch > '9') {
            return false;
        }
    }
    return true;
}

bool validSegment(const std::string& segment) {
    return segment.size() == 1 || (segment[0] != '0' && parseSmall(segment) <= 255);
}

void place(const std::string& digits, int32_t start, std::vector<std::string>& parts,
           std::vector<std::string>& results) {
    const int32_t remainingSegments = 4 - static_cast<int32_t>(parts.size());
    const int32_t remainingDigits = static_cast<int32_t>(digits.size()) - start;
    if (remainingDigits < remainingSegments || remainingDigits > 3 * remainingSegments) {
        return;
    }
    if (remainingSegments == 0) {
        results.push_back(joinDots(parts));
        return;
    }
    for (int32_t length = 1; length <= 3; ++length) {
        if (start + length > static_cast<int32_t>(digits.size())) {
            break;
        }
        std::string segment = digits.substr(static_cast<size_t>(start), static_cast<size_t>(length));
        if (validSegment(segment)) {
            parts.push_back(segment);
            place(digits, start + length, parts, results);
            parts.pop_back();
        }
    }
}

}  // namespace

/**
 * Backtracking over the four segments. Each segment takes 1 to 3 digits and must be 0..255 without a leading
 * zero (the single digit "0" is fine). Prune early: the digits left over must fit the segments still to come
 * (at least 1 and at most 3 digits each). Trying shorter segments first yields the results in the prompt's
 * order.
 *
 * Returns a list of dotted strings; an empty list when none exist (including a string that is too short or
 * too long, or contains anything other than the ASCII digits 0-9). (Java's null argument / NullPointerException
 * case does not exist here: a std::string cannot be null.)
 *
 * Time Complexity: O(1) -- at most 3^4 segment choices
 * Space Complexity: O(1)
 */
static std::vector<std::string> validIpAddresses(const std::string& digits) {
    std::vector<std::string> results;
    if (!isAllDigits(digits) || digits.size() < 4 || digits.size() > 12) {
        return results;
    }
    std::vector<std::string> parts;
    place(digits, 0, parts, results);
    return results;
}

/** Independent oracle: try every way to place three cuts, then validate each piece. */
static std::vector<std::string> validIpAddressesBruteForce(const std::string& digits) {
    std::vector<std::string> found;
    const size_t n = digits.size();
    for (size_t a = 1; a < n; ++a) {
        for (size_t b = a + 1; b < n; ++b) {
            for (size_t c = b + 1; c < n; ++c) {
                const std::vector<std::string> parts = {digits.substr(0, a), digits.substr(a, b - a),
                                                        digits.substr(b, c - b), digits.substr(c)};
                bool ok = true;
                for (const std::string& p : parts) {
                    if (p.empty() || p.size() > 3 || !(p == "0" || p[0] != '0') || parseSmall(p) > 255) {
                        ok = false;
                        break;
                    }
                }
                if (ok) {
                    found.push_back(joinDots(parts));
                }
            }
        }
    }
    return found;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java's List.toString(): [a, b, c]
static std::string fmt(const std::vector<std::string>& list) {
    std::string out = "[";
    for (size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += list[i];
    }
    return out + "]";
}

static std::vector<std::string> sorted(const std::vector<std::string>& list) {
    std::vector<std::string> copy = list;
    std::sort(copy.begin(), copy.end());
    return copy;
}

int main() {
    const std::vector<std::string> inputs = {"2542540123", "0000", "1111", "25525511135", "010010", "999",
                                             "1234567890123", "256256256256", "", "12a4"};
    const std::vector<std::vector<std::string>> expecteds = {
        std::vector<std::string>{"254.25.40.123", "254.254.0.123"},
        std::vector<std::string>{"0.0.0.0"},
        std::vector<std::string>{"1.1.1.1"},
        std::vector<std::string>{"255.255.11.135", "255.255.111.35"},
        std::vector<std::string>{"0.10.0.10", "0.100.1.0"},  // no zero-prefixed segments
        std::vector<std::string>{},                           // too short
        std::vector<std::string>{},                           // too long
        std::vector<std::string>{},                           // every segment is above 255
        std::vector<std::string>{},
        std::vector<std::string>{}};

    int testNumber = 0;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++testNumber;
        const std::vector<std::string> result = validIpAddresses(inputs[i]);
        check(testNumber, result == expecteds[i],
              std::format("'{}' | Expected: {}, Got: {}", inputs[i], fmt(expecteds[i]), fmt(result)));
    }

    ++testNumber;
    JavaRandom rng(37);
    std::vector<std::string> bad;
    for (int round = 0; round < 600; ++round) {
        const int32_t length = 4 + rng.nextInt(9);
        std::string digits;
        for (int32_t i = 0; i < length; ++i) {
            digits += "0125"[rng.nextInt(4)];
        }
        if (sorted(validIpAddresses(digits)) != sorted(validIpAddressesBruteForce(digits))) {
            bad.push_back(digits);
        }
    }
    const std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(3, bad.size())));
    check(testNumber, bad.empty(),
          std::format("600 seeded random digit strings match the cut-placement oracle | Bad: {}", fmt(badHead)));

    return failures > 0 ? 1 : 0;
}
