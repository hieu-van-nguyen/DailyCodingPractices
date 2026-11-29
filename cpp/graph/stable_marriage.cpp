/*
 * This problem was asked by Amazon.
 *
 * The stable marriage problem is defined as follows:
 *
 * Suppose you have N men and N women, and each person has ranked their
 * prospective opposite-sex partners in order of preference.
 *
 * For example, if N = 3, the input could be something like this (in C++, a
 * LinkedMap from each person's name to the std::vector of names they rank, best first):
 *
 * guyPreferences = {
 *     "andrew":  ["caroline", "abigail", "betty"],
 *     "bill":    ["caroline", "betty", "abigail"],
 *     "chester": ["betty", "caroline", "abigail"],
 * }
 *
 * galPreferences = {
 *     "abigail":  ["andrew", "bill", "chester"],
 *     "betty":    ["bill", "andrew", "chester"],
 *     "caroline": ["bill", "chester", "andrew"]
 * }
 *
 * Write an algorithm that pairs the men and women together in such a way that
 * no two people of opposite sex would both rather be with each other than
 * with their current partners.
 */

#include <algorithm>
#include <cstdint>
#include <deque>
#include <format>
#include <initializer_list>
#include <iostream>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace {

/** Java's NoSuchElementException. */
struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/**
 * Insertion-ordered map (Java's LinkedHashMap): re-putting an existing key keeps its original position. Equality
 * ignores order, like Map.equals. Keys must be ordered (operator<).
 */
template <typename K, typename V>
class LinkedMap {
public:
    LinkedMap() = default;

    LinkedMap(std::initializer_list<std::pair<K, V>> init) {
        for (const auto& entry : init) {
            put(entry.first, entry.second);
        }
    }

    void put(const K& key, const V& value) {
        const auto it = index_.find(key);
        if (it == index_.end()) {
            index_.emplace(key, items_.size());
            items_.emplace_back(key, value);
        } else {
            items_[it->second].second = value;
        }
    }

    bool containsKey(const K& key) const {
        return index_.contains(key);
    }

    /** Pointer to the value, or nullptr when absent (Java's get returning null). */
    const V* find(const K& key) const {
        const auto it = index_.find(key);
        return it == index_.end() ? nullptr : &items_[it->second].second;
    }

    const V& at(const K& key) const {
        const V* value = find(key);
        if (value == nullptr) {
            throw std::out_of_range("missing key");
        }
        return *value;
    }

    std::size_t size() const {
        return items_.size();
    }

    bool empty() const {
        return items_.empty();
    }

    const std::vector<std::pair<K, V>>& entries() const {
        return items_;
    }

    std::vector<K> keys() const {
        std::vector<K> out;
        for (const auto& entry : items_) {
            out.push_back(entry.first);
        }
        return out;
    }

    std::set<K> keySet() const {
        const std::vector<K> list = keys();
        return std::set<K>(list.begin(), list.end());
    }

    friend bool operator==(const LinkedMap& a, const LinkedMap& b) {
        if (a.size() != b.size()) {
            return false;
        }
        for (const auto& [key, value] : a.items_) {
            const V* other = b.find(key);
            if (other == nullptr || !(*other == value)) {
                return false;
            }
        }
        return true;
    }

private:
    std::vector<std::pair<K, V>> items_;
    std::map<K, std::size_t> index_;
};

/** A (man, woman) pair. */
template <typename M, typename W>
struct Pair {
    M man;
    W woman;
};

/** Exact java.util.Random 48-bit LCG so that seeds reproduce Java's streams. */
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

/** Collections.shuffle(list, rng): for i from size down to 2, swap(i - 1, nextInt(i)). */
template <typename T>
void shuffle(std::vector<T>& list, Random& rng) {
    for (auto i = static_cast<int32_t>(list.size()); i > 1; i--) {
        std::swap(list[static_cast<std::size_t>(i - 1)], list[static_cast<std::size_t>(rng.nextInt(i))]);
    }
}

/** List.indexOf: position of the first equal element, or -1. */
template <typename T>
int32_t indexOf(const std::vector<T>& list, const T& value) {
    for (std::size_t i = 0; i < list.size(); i++) {
        if (list[i] == value) {
            return static_cast<int32_t>(i);
        }
    }
    return -1;
}

template <typename M, typename W>
void validate(const LinkedMap<M, std::vector<W>>& guyPreferences, const LinkedMap<W, std::vector<M>>& galPreferences) {
    const std::set<M> guys = guyPreferences.keySet();
    const std::set<W> gals = galPreferences.keySet();
    if (guys.size() != gals.size()) {
        throw std::invalid_argument("there must be as many men as women");
    }
    for (const auto& entry : guyPreferences.entries()) {
        const std::vector<W>& prefs = entry.second;
        if (prefs.size() != gals.size() || std::set<W>(prefs.begin(), prefs.end()) != gals) {
            throw std::invalid_argument("each man must rank every woman exactly once");
        }
    }
    for (const auto& entry : galPreferences.entries()) {
        const std::vector<M>& prefs = entry.second;
        if (prefs.size() != guys.size() || std::set<M>(prefs.begin(), prefs.end()) != guys) {
            throw std::invalid_argument("each woman must rank every man exactly once");
        }
    }
}

/**
 * The Gale-Shapley algorithm. Every free man proposes to the woman he likes best among those he has not yet
 * proposed to. A woman who is free accepts; one who is engaged keeps whichever of her current partner and the
 * new proposer she ranks higher and releases the other, who becomes free and proposes to his next choice.
 * Women only ever trade up, men only ever work down their lists, and nobody proposes to the same woman twice,
 * so it ends after at most N^2 proposals with everyone paired.
 *
 * The result is stable: a man m and woman w who prefer each other to their partners cannot exist, because
 * m must have proposed to w before reaching his partner, and w would only have turned him down (or later
 * dropped him) for someone she likes better than m. It is also the best stable outcome for the proposing
 * side: every man gets the best partner he could have in ANY stable matching (and every woman the worst she
 * could).
 *
 * Both preference maps must be complete: N men, N women, and each list a ranking of the whole other side
 * (std::invalid_argument otherwise). Free men are processed in the iteration order of the map.
 *
 * Returns a map {man to woman}.
 *
 * Time Complexity: O(N^2)
 * Space Complexity: O(N^2) for the rank tables
 */
template <typename M, typename W>
LinkedMap<M, W> stableMatching(const LinkedMap<M, std::vector<W>>& guyPreferences,
                               const LinkedMap<W, std::vector<M>>& galPreferences) {
    validate(guyPreferences, galPreferences);
    std::map<W, std::map<M, int32_t>> rank;
    for (const auto& entry : galPreferences.entries()) {
        std::map<M, int32_t> positions;
        const std::vector<M>& prefs = entry.second;
        for (std::size_t position = 0; position < prefs.size(); position++) {
            positions[prefs[position]] = static_cast<int32_t>(position);
        }
        rank[entry.first] = std::move(positions);
    }
    std::map<M, int32_t> nextProposal;
    for (const auto& entry : guyPreferences.entries()) {
        nextProposal[entry.first] = 0;
    }
    LinkedMap<W, M> fiance;                                         // woman -> man she is engaged to
    std::deque<M> free;
    for (const auto& entry : guyPreferences.entries()) {
        free.push_back(entry.first);
    }
    while (!free.empty()) {
        const M guy = free.front();
        free.pop_front();
        const int32_t next = nextProposal.at(guy);
        const W gal = guyPreferences.at(guy).at(static_cast<std::size_t>(next));
        nextProposal[guy] = next + 1;
        if (!fiance.containsKey(gal)) {
            fiance.put(gal, guy);
        } else if (rank.at(gal).at(guy) < rank.at(gal).at(fiance.at(gal))) {
            free.push_back(fiance.at(gal));
            fiance.put(gal, guy);
        } else {
            free.push_back(guy);
        }
    }
    LinkedMap<M, W> result;
    for (const auto& entry : fiance.entries()) {
        result.put(entry.second, entry.first);
    }
    return result;
}

/**
 * Every (man, woman) pair who are NOT matched but each prefer the other to their own partner. A matching is
 * stable exactly when there are none. A man missing from the matching raises NoSuchElementException.
 */
template <typename M, typename W>
std::vector<Pair<M, W>> blockingPairs(const LinkedMap<M, W>& matching,
                                      const LinkedMap<M, std::vector<W>>& guyPreferences,
                                      const LinkedMap<W, std::vector<M>>& galPreferences) {
    std::map<W, M> partnerOfGal;
    for (const auto& entry : matching.entries()) {
        partnerOfGal[entry.second] = entry.first;
    }
    std::vector<Pair<M, W>> pairs;
    for (const auto& entry : guyPreferences.entries()) {
        const M& guy = entry.first;
        const std::vector<W>& prefs = entry.second;
        const W* partner = matching.find(guy);
        if (partner == nullptr) {
            throw NoSuchElementException(std::format("no partner for {}", guy));
        }
        const int32_t end = indexOf(prefs, *partner);                  // women he likes better than his partner
        if (end < 0) {
            throw std::out_of_range("toIndex = -1");
        }
        for (int32_t i = 0; i < end; i++) {
            const W& gal = prefs[static_cast<std::size_t>(i)];
            const std::vector<M>& herPrefs = galPreferences.at(gal);
            const auto it = partnerOfGal.find(gal);
            const int32_t herPartner = it == partnerOfGal.end() ? -1 : indexOf(herPrefs, it->second);
            if (indexOf(herPrefs, guy) < herPartner) {
                pairs.push_back(Pair<M, W>{guy, gal});
            }
        }
    }
    return pairs;
}

template <typename M, typename W>
void permute(const std::vector<M>& guys, const std::vector<W>& gals, std::vector<W>& order, std::vector<bool>& used,
             const LinkedMap<M, std::vector<W>>& guyPreferences, const LinkedMap<W, std::vector<M>>& galPreferences,
             std::vector<LinkedMap<M, W>>& result) {
    if (order.size() == gals.size()) {
        LinkedMap<M, W> matching;
        for (std::size_t i = 0; i < guys.size(); i++) {
            matching.put(guys[i], order[i]);
        }
        if (blockingPairs(matching, guyPreferences, galPreferences).empty()) {
            result.push_back(matching);
        }
        return;
    }
    for (std::size_t i = 0; i < gals.size(); i++) {
        if (!used[i]) {
            used[i] = true;
            order.push_back(gals[i]);
            permute(guys, gals, order, used, guyPreferences, galPreferences, result);
            order.pop_back();
            used[i] = false;
        }
    }
}

/** Independent oracle: try every one-to-one assignment (small N only) and keep those with no blocking pair. */
template <typename M, typename W>
std::vector<LinkedMap<M, W>> allStableMatchings(const LinkedMap<M, std::vector<W>>& guyPreferences,
                                                const LinkedMap<W, std::vector<M>>& galPreferences) {
    const std::vector<M> guys = guyPreferences.keys();
    const std::vector<W> gals = galPreferences.keys();
    std::vector<LinkedMap<M, W>> result;
    std::vector<W> order;
    std::vector<bool> used(gals.size(), false);
    permute(guys, gals, order, used, guyPreferences, galPreferences, result);
    return result;
}

// --- Test Suite ---

using Prefs = LinkedMap<std::string, std::vector<std::string>>;
using Matching = LinkedMap<std::string, std::string>;
using Rows = std::vector<std::vector<std::string>>;

/** Builds a preference map from rows of the form {name, best, ..., worst}. */
Prefs prefs(const Rows& rows) {
    Prefs map;
    for (const auto& row : rows) {
        map.put(row[0], std::vector<std::string>(row.begin() + 1, row.end()));
    }
    return map;
}

template <typename A, typename B>
LinkedMap<B, A> invert(const LinkedMap<A, B>& map) {
    LinkedMap<B, A> inverse;
    for (const auto& entry : map.entries()) {
        inverse.put(entry.second, entry.first);
    }
    return inverse;
}

/** Java's Map.toString: {a=x, b=y}. */
std::string fmt(const Matching& map) {
    std::string out = "{";
    bool first = true;
    for (const auto& entry : map.entries()) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += entry.first + "=" + entry.second;
    }
    return out + "}";
}

Prefs randomPreferences(const std::vector<std::string>& owners, const std::vector<std::string>& others, Random& rng) {
    Prefs map;
    for (const auto& owner : owners) {
        std::vector<std::string> shuffled = others;
        shuffle(shuffled, rng);
        map.put(owner, shuffled);
    }
    return map;
}

bool contains(const std::vector<Matching>& list, const Matching& wanted) {
    return std::any_of(list.begin(), list.end(), [&wanted](const Matching& m) { return m == wanted; });
}

}  // namespace

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const Prefs guys = prefs({{"andrew", "caroline", "abigail", "betty"},
                              {"bill", "caroline", "betty", "abigail"},
                              {"chester", "betty", "caroline", "abigail"}});
    const Prefs gals = prefs({{"abigail", "andrew", "bill", "chester"},
                              {"betty", "bill", "andrew", "chester"},
                              {"caroline", "bill", "chester", "andrew"}});

    const Matching result = stableMatching(guys, gals);
    Matching expected;
    expected.put("andrew", "abigail");
    expected.put("bill", "caroline");
    expected.put("chester", "betty");
    check(1, result == expected,
          "prompt example (Caroline prefers Bill to Andrew, so Andrew falls back to Abigail) | Expected: "
              + fmt(expected) + ", Got: " + fmt(result));

    const std::vector<Matching> stable = allStableMatchings(guys, gals);
    check(2, blockingPairs(result, guys, gals).empty() && contains(stable, result),
          "no pair prefers each other to their partners, and exhaustive search agrees it is stable ("
              + std::to_string(stable.size()) + " stable matching(s) exist)");

    // A classic instance with two stable matchings: each side's favourites differ.
    const Prefs guys2 = prefs({{"a", "x", "y"}, {"b", "y", "x"}});
    const Prefs gals2 = prefs({{"x", "b", "a"}, {"y", "a", "b"}});
    const Matching menFirst = stableMatching(guys2, gals2);
    const Matching womenFirst = invert(stableMatching(gals2, guys2));
    const Matching expectedMen = {{"a", "x"}, {"b", "y"}};
    const Matching expectedWomen = {{"a", "y"}, {"b", "x"}};
    check(3, menFirst == expectedMen && womenFirst == expectedWomen && allStableMatchings(guys2, gals2).size() == 2,
          "with two stable matchings the proposing side gets its favourites (swap the roles to favour the women)"
          " | Men propose: " + fmt(menFirst) + ", women propose: " + fmt(womenFirst));

    check(4, stableMatching(Prefs{}, Prefs{}).empty(), "nobody to pair");
    check(5, stableMatching(prefs({{"a", "x"}}), prefs({{"x", "a"}})) == Matching{{"a", "x"}}, "a single couple");

    struct BadCase {
        Rows men;
        Rows women;
    };
    const std::vector<BadCase> badCases = {
        {{{"a", "x", "y"}, {"b", "x", "y"}}, {{"x", "a", "b"}}},                                  // unequal sizes
        {{{"a", "x"}}, {{"x", "a"}, {"y", "a"}}},
        {{{"a", "x"}, {"b", "x", "y"}}, {{"x", "a", "b"}, {"y", "a", "b"}}},                      // a man ranks only one woman
        {{{"a", "x", "x"}, {"b", "y", "x"}}, {{"x", "a", "b"}, {"y", "a", "b"}}},                 // a repeated name
        {{{"a", "x", "z"}, {"b", "y", "x"}}, {{"x", "a", "b"}, {"y", "a", "b"}}},                 // an unknown woman
        {{{"a", "x", "y"}, {"b", "y", "x"}}, {{"x", "a", "a"}, {"y", "a", "b"}}},
    };
    int accepted = 0;
    for (const auto& badCase : badCases) {
        try {
            stableMatching(prefs(badCase.men), prefs(badCase.women));
            accepted++;
        } catch (const std::invalid_argument&) {
            // rejected, as required
        }
    }
    check(6, accepted == 0,
          "incomplete, mismatched or inconsistent preference lists raise IllegalArgumentException | Accepted: "
              + std::to_string(accepted));

    Random rng(140);
    int bad = 0;
    int multiple = 0;
    for (int round = 0; round < 400; round++) {
        const int32_t n = 1 + rng.nextInt(6);
        std::vector<std::string> men;
        std::vector<std::string> women;
        for (int32_t i = 0; i < n; i++) {
            men.push_back("m" + std::to_string(i));
            women.push_back("w" + std::to_string(i));
        }
        const Prefs g = randomPreferences(men, women, rng);
        const Prefs w = randomPreferences(women, men, rng);
        const Matching matching = stableMatching(g, w);
        const std::vector<Matching> every = allStableMatchings(g, w);
        if (every.size() > 1) {
            multiple++;
        }
        const Matching womanToMan = invert(matching);
        bool manOptimal = true;
        bool womanPessimal = true;
        for (const auto& other : every) {
            const Matching otherWomanToMan = invert(other);
            for (const auto& m : men) {
                manOptimal = manOptimal && indexOf(g.at(m), matching.at(m)) <= indexOf(g.at(m), other.at(m));
            }
            for (const auto& x : women) {
                womanPessimal = womanPessimal
                                && indexOf(w.at(x), womanToMan.at(x)) >= indexOf(w.at(x), otherWomanToMan.at(x));
            }
        }
        std::vector<std::string> matchedWomen;
        for (const auto& entry : matching.entries()) {
            matchedWomen.push_back(entry.second);
        }
        if (matching.keySet() != std::set<std::string>(men.begin(), men.end())
            || std::set<std::string>(matchedWomen.begin(), matchedWomen.end())
                   != std::set<std::string>(women.begin(), women.end())
            || !blockingPairs(matching, g, w).empty() || !contains(every, matching) || !manOptimal
            || !womanPessimal) {
            bad++;
        }
    }
    check(7, bad == 0 && multiple > 30,
          "400 seeded random markets (N up to 6): a complete matching, no blocking pair, in the exhaustive list, "
          "best possible for every man and worst for every woman (" + std::to_string(multiple)
              + " markets have several stable matchings) | Bad: " + std::to_string(bad));

    const int32_t n = 300;
    std::vector<std::string> men;
    std::vector<std::string> women;
    for (int32_t i = 0; i < n; i++) {
        men.push_back("m" + std::to_string(i));
        women.push_back("w" + std::to_string(i));
    }
    const Prefs g = randomPreferences(men, women, rng);
    const Prefs w = randomPreferences(women, men, rng);
    const Matching big = stableMatching(g, w);
    check(8, big.size() == static_cast<std::size_t>(n) && blockingPairs(big, g, w).empty(),
          "300 men and 300 women: a stable matching of everyone in O(N^2)");

    Prefs worstG;
    Prefs worstW;
    for (int32_t i = 0; i < n; i++) {
        std::vector<std::string> guyList;
        std::vector<std::string> galList;
        for (int32_t j = 0; j < n; j++) {
            guyList.push_back("w" + std::to_string((i + j) % n));
            galList.push_back("m" + std::to_string((((i - j) % n) + n) % n));   // Math.floorMod(i - j, n)
        }
        worstG.put("m" + std::to_string(i), guyList);
        worstW.put("w" + std::to_string(i), galList);
    }
    const Matching cyclic = stableMatching(worstG, worstW);
    check(9, cyclic.size() == static_cast<std::size_t>(n) && blockingPairs(cyclic, worstG, worstW).empty(),
          "cyclic preferences (many proposals needed) are still resolved and stable");

    return failures > 0 ? 1 : 0;
}
