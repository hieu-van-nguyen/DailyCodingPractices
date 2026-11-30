/*
 * This problem was asked by Postmates.
 *
 * The “active time” of a courier is the time between the pickup and dropoff of a delivery. Given a set of data formatted like the following:
 *
 * (delivery id, timestamp, pickup/dropoff)
 * Calculate the total active time in seconds. A courier can pick up multiple orders before dropping them off. The timestamp is in unix epoch seconds.
 *
 * For example, if the input is the following:
 *
 * (1, 1573280047, 'pickup')
 * (1, 1570320725, 'dropoff')
 * (2, 1570321092, 'pickup')
 * (3, 1570321212, 'pickup')
 * (3, 1570322352, 'dropoff')
 * (2, 1570323012, 'dropoff')
 * The total active time would be 1260 seconds.
 *
 * (In C++ each tuple is an Event struct: deliveryId, timestamp, kind with kind "pickup" or "dropoff".)
 */

#include <algorithm>
#include <array>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <variant>
#include <vector>

/** One event: a delivery id (any type with sensible equality/hash), a unix timestamp and "pickup"/"dropoff". */
template <typename T>
struct Event {
    T deliveryId;
    int64_t timestamp;
    std::string kind;
};

/** Math.addExact for long. */
static int64_t addExact(int64_t a, int64_t b) {
    int64_t result = 0;
    if (__builtin_add_overflow(a, b, &result)) {
        throw std::overflow_error("long overflow");
    }
    return result;
}

/** Math.subtractExact for long. */
static int64_t subtractExact(int64_t a, int64_t b) {
    int64_t result = 0;
    if (__builtin_sub_overflow(a, b, &result)) {
        throw std::overflow_error("long overflow");
    }
    return result;
}

/** String.valueOf for a delivery id (the generic case: anything std::format can print). */
template <typename T>
static std::string str(const T& id) {
    return std::format("{}", id);
}

/**
 * The delivery ids used by the test suite are Java's Object ids: an int or a String. The overload below must be
 * declared before totalActiveTime so the template finds it (std::format cannot print a std::variant).
 */
using Id = std::variant<int32_t, std::string>;

/** String.valueOf for the test ids. */
static std::string str(const Id& id) {
    return std::visit([](const auto& v) { return std::format("{}", v); }, id);
}

/**
 * The courier is "active" at any moment when at least one picked-up order has not yet been dropped off;
 * overlapping deliveries are counted once (picking up three orders and dropping them all at once is one
 * stretch of time, not three). Sweep the events in time order, keeping the number of orders on board, and add
 * up the time spent with that number above zero. Equal timestamps are processed pickups first, so back-to-back
 * orders (a dropoff at the instant of the next pickup) do not matter either way.
 *
 * Events may come in any order. std::invalid_argument (Python: ValueError) for an unknown kind, a
 * delivery picked up twice, a dropoff without a pickup, a dropoff earlier than its pickup, or a delivery never
 * dropped off.
 *
 * Erratum: the prompt's example cannot be reproduced. Delivery 1 is dropped off (1570320725) long before
 * its listed pickup (1573280047), which is invalid input and throws std::invalid_argument here, and the
 * remaining deliveries 2 and 3 overlap for 1920 seconds in total (1570321092 to 1570323012), not 1260. The
 * documented behaviour is the one above.
 *
 * Time Complexity: O(n log n)
 * Space Complexity: O(n)
 */
template <typename T>
static int64_t totalActiveTime(const std::vector<Event<T>>& events) {
    std::unordered_map<T, int64_t> pickups;
    std::unordered_set<T> dropped;
    std::vector<Event<T>> ordered = events;
    // Stable sort by (timestamp, not-a-pickup): pickups first at equal timestamps.
    std::stable_sort(ordered.begin(), ordered.end(), [](const Event<T>& a, const Event<T>& b) {
        if (a.timestamp != b.timestamp) {
            return a.timestamp < b.timestamp;
        }
        return (a.kind != "pickup") < (b.kind != "pickup");
    });
    for (const Event<T>& e : ordered) {
        if (e.kind == "pickup") {
            if (pickups.contains(e.deliveryId)) {
                throw std::invalid_argument("delivery " + str(e.deliveryId) + " picked up twice");
            }
            pickups.emplace(e.deliveryId, e.timestamp);
        } else if (e.kind == "dropoff") {
            if (!pickups.contains(e.deliveryId)) {
                throw std::invalid_argument("delivery " + str(e.deliveryId) + " dropped off before it was picked up");
            }
            if (dropped.contains(e.deliveryId)) {
                throw std::invalid_argument("delivery " + str(e.deliveryId) + " dropped off twice");
            }
            dropped.insert(e.deliveryId);
        } else {
            throw std::invalid_argument("unknown event kind '" + e.kind + "'");
        }
    }
    if (dropped.size() != pickups.size()) {
        std::set<std::string> missing;
        for (const auto& [id, at] : pickups) {
            if (!dropped.contains(id)) {
                missing.insert(str(id));
            }
        }
        std::string list = "[";
        for (const std::string& m : missing) {
            list += (list.size() > 1 ? ", " : "") + m;
        }
        throw std::invalid_argument("deliveries never dropped off: " + list + "]");
    }

    int64_t total = 0;
    int32_t onBoard = 0;
    int64_t since = 0;
    for (const Event<T>& e : ordered) {
        if (e.kind == "pickup") {
            if (onBoard == 0) {
                since = e.timestamp;
            }
            onBoard++;
        } else {
            onBoard--;
            if (onBoard == 0) {
                total = addExact(total, subtractExact(e.timestamp, since));
            }
        }
    }
    return total;
}

/** Independent oracle: build each delivery's [pickup, dropoff] interval and merge the intervals. */
template <typename T>
static int64_t totalActiveTimeByMerging(const std::vector<Event<T>>& events) {
    std::unordered_map<T, int64_t> starts;
    std::unordered_map<T, int64_t> ends;
    for (const Event<T>& e : events) {
        (e.kind == "pickup" ? starts : ends).insert_or_assign(e.deliveryId, e.timestamp);
    }
    std::vector<std::array<int64_t, 2>> intervals;
    for (const auto& [delivery, start] : starts) {
        intervals.push_back({start, ends.at(delivery)});
    }
    std::stable_sort(intervals.begin(), intervals.end(),
                     [](const std::array<int64_t, 2>& a, const std::array<int64_t, 2>& b) {
                         return a[0] != b[0] ? a[0] < b[0] : a[1] < b[1];
                     });
    int64_t total = 0;
    bool haveEnd = false;
    int64_t currentEnd = 0;
    for (const auto& iv : intervals) {
        if (!haveEnd || iv[0] > currentEnd) {
            total += iv[1] - iv[0];
            currentEnd = iv[1];
            haveEnd = true;
        } else if (iv[1] > currentEnd) {
            total += iv[1] - currentEnd;
            currentEnd = iv[1];
        }
    }
    return total;
}

// --- Test Suite ---

/** java.util.Random: the exact 48-bit LCG, so seeds reproduce Java's streams. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {   // power of two
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            // Java: for (u = r; u - (r = u % bound) + m < 0; u = next(31)); the sum wraps, so test in unsigned.
            int32_t u = r;
            for (;;) {
                r = u % bound;
                const auto sum = static_cast<int32_t>(
                    static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m));
                if (sum >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

    /** Collections.shuffle(list, this). */
    template <typename T>
    void shuffle(std::vector<T>& list) {
        for (size_t i = list.size(); i > 1; i--) {
            std::swap(list[i - 1], list[static_cast<size_t>(nextInt(static_cast<int32_t>(i)))]);
        }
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

/** Java's record toString: Event[deliveryId=1, timestamp=10, kind=pickup]. */
static std::string fmt(const Event<Id>& e) {
    return "Event[deliveryId=" + str(e.deliveryId) + ", timestamp=" + std::to_string(e.timestamp)
        + ", kind=" + e.kind + "]";
}

/** Java's List.toString of events. */
static std::string fmt(const std::vector<Event<Id>>& evs) {
    std::string out = "[";
    for (size_t i = 0; i < evs.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(evs[i]);
    }
    return out + "]";
}

/** Java's List.toString of event lists. */
static std::string fmt(const std::vector<std::vector<Event<Id>>>& lists) {
    std::string out = "[";
    for (size_t i = 0; i < lists.size(); i++) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(lists[i]);
    }
    return out + "]";
}

static Event<Id> ev(int32_t id, int64_t ts, const std::string& kind) {
    return Event<Id>{Id(id), ts, kind};
}

static Event<Id> ev(const std::string& id, int64_t ts, const std::string& kind) {
    return Event<Id>{Id(id), ts, kind};
}

int main() {
    const std::vector<Event<Id>> prompt = {ev(1, 1573280047LL, "pickup"), ev(1, 1570320725LL, "dropoff"),
                                           ev(2, 1570321092LL, "pickup"), ev(3, 1570321212LL, "pickup"),
                                           ev(3, 1570322352LL, "dropoff"), ev(2, 1570323012LL, "dropoff")};
    bool ok = false;
    try {
        totalActiveTime(prompt);
        ok = false;
    } catch (const std::invalid_argument&) {
        ok = true;
    }
    check(1, ok, "the prompt's data as printed is invalid (delivery 1 is dropped off before it is picked up): "
                 "IllegalArgumentException");

    const std::vector<Event<Id>> rest(prompt.begin() + 2, prompt.end());
    int64_t result = totalActiveTime(rest);
    check(2, result == 1920 && result == totalActiveTimeByMerging(rest),
          "deliveries 2 and 3 from the prompt: 3 sits inside 2, so the active time is 1570323012 - 1570321092 "
          "= 1920 (not 1260) | Got: " + std::to_string(result));

    std::vector<Event<Id>> fixed;
    fixed.push_back(ev(1, 1570320047LL, "pickup"));
    fixed.insert(fixed.end(), prompt.begin() + 1, prompt.end());
    result = totalActiveTime(fixed);
    check(3, result == 678 + 1920 && result == totalActiveTimeByMerging(fixed),
          "with delivery 1 given a pickup before its dropoff (678 s), the total is 678 + 1920 | Got: "
              + std::to_string(result));

    const std::vector<std::vector<Event<Id>>> caseEvents = {
        {},
        {ev(1, 10, "pickup"), ev(1, 25, "dropoff")},
        // a gap in between is idle
        {ev(1, 10, "pickup"), ev(1, 20, "dropoff"), ev(2, 30, "pickup"), ev(2, 35, "dropoff")},
        // partial overlap
        {ev(1, 10, "pickup"), ev(2, 15, "pickup"), ev(1, 20, "dropoff"), ev(2, 30, "dropoff")},
        // same, shuffled
        {ev(2, 30, "dropoff"), ev(1, 20, "dropoff"), ev(2, 15, "pickup"), ev(1, 10, "pickup")},
        // back to back
        {ev(1, 10, "pickup"), ev(1, 20, "dropoff"), ev(2, 20, "pickup"), ev(2, 30, "dropoff")},
        // instantaneous
        {ev(1, 5, "pickup"), ev(1, 5, "dropoff")},
        {ev("a", 0, "pickup"), ev("b", 1, "pickup"), ev("c", 2, "pickup"), ev("c", 3, "dropoff"),
         ev("b", 4, "dropoff"), ev("a", 10, "dropoff")},
    };
    const std::array<int64_t, 8> expecteds = {0, 15, 15, 20, 20, 20, 0, 10};
    int testNumber = 3;
    for (size_t i = 0; i < caseEvents.size(); i++) {
        testNumber++;
        const std::vector<Event<Id>>& evs = caseEvents[i];
        result = totalActiveTime(evs);
        check(testNumber, result == expecteds[i] && result == totalActiveTimeByMerging(evs),
              std::to_string(evs.size()) + " events | Expected: " + std::to_string(expecteds[i]) + ", Got: "
                  + std::to_string(result));
    }

    const std::vector<std::vector<Event<Id>>> invalid = {
        {ev(1, 10, "pickup")},
        {ev(1, 10, "dropoff")},
        {ev(1, 10, "pickup"), ev(1, 12, "pickup"), ev(1, 20, "dropoff")},
        {ev(1, 10, "pickup"), ev(1, 20, "dropoff"), ev(1, 30, "dropoff")},
        {ev(1, 10, "pickup"), ev(1, 20, "teleport")},
        {ev(1, 20, "pickup"), ev(1, 10, "dropoff")},
    };
    testNumber++;
    std::vector<std::vector<Event<Id>>> accepted;
    for (const auto& evs : invalid) {
        try {
            totalActiveTime(evs);
            accepted.push_back(evs);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(testNumber, accepted.empty(),
          "unmatched, repeated, unknown or out-of-order events throw IllegalArgumentException | Accepted: "
              + fmt(accepted));

    testNumber++;
    JavaRandom rng(179);
    std::vector<std::vector<Event<Id>>> bad;
    for (int round = 0; round < 1000; round++) {
        std::vector<Event<Id>> evs;
        const int32_t deliveries = rng.nextInt(9);
        for (int32_t delivery = 0; delivery < deliveries; delivery++) {
            const int32_t start = rng.nextInt(101);
            evs.push_back(ev(delivery, start, "pickup"));
            evs.push_back(ev(delivery, start + rng.nextInt(41), "dropoff"));
        }
        rng.shuffle(evs);
        if (totalActiveTime(evs) != totalActiveTimeByMerging(evs)) {
            bad.push_back(evs);
        }
    }
    check(testNumber, bad.empty(),
          "1000 seeded random shuffled courier days equal the merged-intervals total | Bad: "
              + (bad.empty() ? std::string("[]") : fmt(bad[0])));

    return failures > 0 ? 1 : 0;
}
