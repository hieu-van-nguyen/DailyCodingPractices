/*
 * This problem was asked by Quora.
 *
 * You are given a list of (website, user) pairs that represent users visiting
 * websites. Come up with a program that identifies the top k pairs of
 * websites with the greatest similarity.
 *
 * For example, suppose k = 1, and the list of tuples is:
 *
 * [('a', 1), ('a', 3), ('a', 5),
 *  ('b', 2), ('b', 6),
 *  ('c', 1), ('c', 2), ('c', 3), ('c', 4), ('c', 5)
 *  ('d', 4), ('d', 5), ('d', 6), ('d', 7),
 *  ('e', 1), ('e', 3), ('e': 5), ('e', 6)]
 * Then a reasonable similarity metric would most likely conclude that a and e
 * are the most similar, so your program should return [('a', 'e')]
 *
 * (In C++ a (website, user) tuple is a Visit and a returned pair of websites is a Pair.)
 */

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <numeric>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

namespace {

// Java's java.util.Random (48-bit LCG), so the seeded streams match Java exactly.
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed)
        : seed_((static_cast<uint64_t>(seed) ^ 0x5DEECE66DULL) & kMask) {}

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        const int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * r) >> 31);
        } else {
            int32_t u = r;
            for (;;) {
                r = u % bound;
                const uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(t) >= 0) {
                    break;
                }
                u = next(31);
            }
        }
        return r;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;
};

/** One (website, user) row. */
template <typename S, typename U>
struct Visit {
    S site;
    U user;
};

/** A pair of websites, always (smaller name, larger name). */
template <typename S>
struct Pair {
    S first;
    S second;

    bool operator==(const Pair& other) const {
        return first == other.first && second == other.second;
    }

    // Ordered by first, then second (only operator< of S is needed).
    bool operator<(const Pair& other) const {
        if (first < other.first) {
            return true;
        }
        if (other.first < first) {
            return false;
        }
        return second < other.second;
    }

    std::string toString() const {
        return "('" + first + "', '" + second + "')";
    }
};

/**
 * Exact non-negative-denominator fraction in lowest terms (plays the role of Python's Fraction).
 * Java used BigInteger here; numerator and denominator are kept as int64_t and compared by
 * cross-multiplying in __int128, which is exact for every 64-bit numerator/denominator.
 */
class Fraction {
public:
    static const Fraction ZERO;

    static Fraction of(int64_t numerator, int64_t denominator) {
        if (denominator <= 0) {
            throw std::domain_error("denominator must be positive");
        }
        return Fraction(numerator, denominator);
    }

    std::strong_ordering operator<=>(const Fraction& other) const {
        const __int128 left = static_cast<__int128>(num_) * other.den_;
        const __int128 right = static_cast<__int128>(other.num_) * den_;
        return left <=> right;
    }

    bool operator==(const Fraction& other) const {
        return num_ == other.num_ && den_ == other.den_;
    }

    std::string toString() const {
        return den_ == 1 ? std::to_string(num_) : std::to_string(num_) + "/" + std::to_string(den_);
    }

private:
    Fraction(int64_t numerator, int64_t denominator) : num_(numerator), den_(denominator) {
        const int64_t g = std::gcd(numerator, denominator);
        if (g != 0) {
            num_ = numerator / g;
            den_ = denominator / g;
        }
    }

    int64_t num_;
    int64_t den_;
};

const Fraction Fraction::ZERO{0, 1};

/** Jaccard similarity of two user sets: |intersection| / |union| (0 for two empty sets), as an exact Fraction. */
template <typename U>
Fraction similarity(const std::unordered_set<U>& usersA, const std::unordered_set<U>& usersB) {
    std::unordered_set<U> unionSet(usersA);
    unionSet.insert(usersB.begin(), usersB.end());
    if (unionSet.empty()) {
        return Fraction::ZERO;
    }
    int64_t intersection = 0;
    for (const U& user : usersA) {
        if (usersB.contains(user)) {
            ++intersection;
        }
    }
    return Fraction::of(intersection, static_cast<int64_t>(unionSet.size()));
}

/**
 * The chosen metric is Jaccard similarity of the websites' sets of users: shared users divided by all users
 * of either site. It rewards overlap but not sheer size (a huge site that merely contains a small one's
 * users is not "the same"), and it gives a and e 3/4 in the prompt's example, the top pair, as the prompt
 * expects. Ratios are exact fractions, so ties are exact, never decided by rounding.
 *
 * To avoid comparing every pair of sites, build user -> sites and, for each user, count one shared
 * visit for every pair of sites that user visited. That yields |intersection| for every pair that overlaps
 * at all, and |union| = |A| + |B| - |intersection|. Pairs with no shared user have similarity 0 and are
 * only used, in alphabetical order, if fewer than k overlapping pairs exist.
 *
 * Ranking: highest similarity first; ties go to the alphabetically smaller pair. Each pair is returned as
 * (smaller name, larger name). Repeated (website, user) rows count once. k <= 0 returns an empty list, and
 * k larger than the number of pairs returns all of them. Site names must be comparable.
 *
 * (The prompt's sample list has typos: a missing comma after ('c', 5) and ('e': 5) written with a colon.
 * They are read as ('c', 5), ('e', 5).)
 *
 * Time Complexity: O(sum over users of (sites per user)^2 + P log P) for P overlapping pairs
 * Space Complexity: O(P + visits)
 */
template <typename S, typename U>
std::vector<Pair<S>> topSimilarWebsites(const std::vector<Visit<S, U>>& visits, int32_t k) {
    std::vector<Pair<S>> result;
    if (k <= 0) {
        return result;
    }

    std::map<S, std::unordered_set<U>> usersOf;
    std::unordered_map<U, std::set<S>> sitesOf;
    for (const Visit<S, U>& visit : visits) {
        usersOf[visit.site].insert(visit.user);
        sitesOf[visit.user].insert(visit.site);
    }

    std::map<Pair<S>, int32_t> shared;
    for (const auto& [user, siteSet] : sitesOf) {
        const std::vector<S> sites(siteSet.begin(), siteSet.end());   // a std::set is already sorted
        for (size_t i = 0; i < sites.size(); ++i) {
            for (size_t j = i + 1; j < sites.size(); ++j) {
                ++shared[Pair<S>{sites[i], sites[j]}];
            }
        }
    }

    struct Scored {
        Fraction score;
        Pair<S> pair;
    };
    std::vector<Scored> scored;
    for (const auto& [pair, count] : shared) {
        const auto unionSize = static_cast<int64_t>(usersOf.at(pair.first).size() + usersOf.at(pair.second).size()) - count;
        scored.push_back(Scored{Fraction::of(count, unionSize), pair});
    }
    std::stable_sort(scored.begin(), scored.end(), [](const Scored& x, const Scored& y) {
        const auto byScore = y.score <=> x.score;
        return byScore != 0 ? byScore < 0 : x.pair < y.pair;
    });
    for (size_t i = 0; i < scored.size() && i < static_cast<size_t>(k); ++i) {
        result.push_back(scored[i].pair);
    }

    if (result.size() < static_cast<size_t>(k)) {                     // fill with zero-overlap pairs, alphabetically
        std::vector<S> names;                                         // a std::map's keys are already sorted
        for (const auto& entry : usersOf) {
            names.push_back(entry.first);
        }
        for (size_t i = 0; i < names.size(); ++i) {
            for (size_t j = i + 1; j < names.size(); ++j) {
                Pair<S> pair{names[i], names[j]};
                if (!shared.contains(pair)) {
                    result.push_back(pair);
                    if (result.size() == static_cast<size_t>(k)) {
                        return result;
                    }
                }
            }
        }
    }
    return result;
}

/** Independent oracle: score every pair of sites with plain set operations and sort. */
template <typename S, typename U>
std::vector<Pair<S>> topSimilarWebsitesBruteForce(const std::vector<Visit<S, U>>& visits, int32_t k) {
    std::map<S, std::unordered_set<U>> usersOf;
    for (const Visit<S, U>& visit : visits) {
        usersOf[visit.site].insert(visit.user);
    }
    std::vector<S> names;
    for (const auto& entry : usersOf) {
        names.push_back(entry.first);
    }
    std::vector<std::pair<Fraction, Pair<S>>> scored;
    for (size_t i = 0; i < names.size(); ++i) {
        for (size_t j = i + 1; j < names.size(); ++j) {
            scored.emplace_back(similarity(usersOf.at(names[i]), usersOf.at(names[j])), Pair<S>{names[i], names[j]});
        }
    }
    std::stable_sort(scored.begin(), scored.end(), [](const auto& x, const auto& y) {
        const auto byScore = y.first <=> x.first;
        return byScore != 0 ? byScore < 0 : x.second < y.second;
    });
    std::vector<Pair<S>> result;
    for (size_t i = 0; i < scored.size() && i < static_cast<size_t>(std::max(k, 0)); ++i) {
        result.push_back(scored[i].second);
    }
    return result;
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

using SiteVisit = Visit<std::string, int32_t>;
using SitePair = Pair<std::string>;

static SiteVisit v(const std::string& site, int32_t user) {
    return SiteVisit{site, user};
}

// Java's List.toString() of Pairs: [('a', 'e'), ('a', 'c')]
static std::string fmt(const std::vector<SitePair>& pairs) {
    std::string out = "[";
    for (size_t i = 0; i < pairs.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += pairs[i].toString();
    }
    return out + "]";
}

// Java's List.toString() of Fractions: [3/4, 3/5, 1/2]
static std::string fmt(const std::vector<Fraction>& fractions) {
    std::string out = "[";
    for (size_t i = 0; i < fractions.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fractions[i].toString();
    }
    return out + "]";
}

static std::vector<SitePair> pairs(const std::vector<std::string>& names) {
    std::vector<SitePair> result;
    for (size_t i = 0; i < names.size(); i += 2) {
        result.push_back(SitePair{names[i], names[i + 1]});
    }
    return result;
}

int main() {
    using Visits = std::vector<SiteVisit>;
    const Visits visits = {v("a", 1), v("a", 3), v("a", 5),
                           v("b", 2), v("b", 6),
                           v("c", 1), v("c", 2), v("c", 3), v("c", 4), v("c", 5),
                           v("d", 4), v("d", 5), v("d", 6), v("d", 7),
                           v("e", 1), v("e", 3), v("e", 5), v("e", 6)};

    std::vector<SitePair> result = topSimilarWebsites(visits, 1);
    check(1, result == pairs({"a", "e"}), "prompt example, k = 1 | Expected: [('a', 'e')], Got: " + fmt(result));

    result = topSimilarWebsites(visits, 3);
    check(2, result == pairs({"a", "e", "a", "c", "c", "e"}),
          "k = 3: a-e (3/4), a-c (3/5), c-e (1/2) | Got: " + fmt(result));

    std::map<std::string, std::unordered_set<int32_t>> users;
    for (const SiteVisit& visit : visits) {
        users[visit.site].insert(visit.user);
    }
    const std::vector<Fraction> scores = {similarity(users.at("a"), users.at("e")), similarity(users.at("a"), users.at("c")),
                                          similarity(users.at("c"), users.at("e"))};
    check(3, scores == std::vector<Fraction>{Fraction::of(3, 4), Fraction::of(3, 5), Fraction::of(1, 2)},
          "the Jaccard scores worked out by hand | Got: " + fmt(scores));

    result = topSimilarWebsites(visits, 100);
    const std::set<SitePair> distinctPairs(result.begin(), result.end());
    check(4, result.size() == 10 && distinctPairs.size() == 10
                 && std::vector<SitePair>(result.begin(), result.begin() + 3) == pairs({"a", "e", "a", "c", "c", "e"}),
          "k above the number of pairs returns all 10, best first | Got: " + fmt(result));

    check(5, topSimilarWebsites(visits, 0).empty() && topSimilarWebsites(visits, -2).empty(), "k <= 0 gives no pairs");
    check(6, topSimilarWebsites(Visits{}, 3).empty() && topSimilarWebsites(Visits{v("a", 1)}, 3).empty(),
          "fewer than two websites gives no pairs");

    result = topSimilarWebsites(Visits{v("a", 1), v("b", 1), v("c", 1)}, 3);
    check(7, result == pairs({"a", "b", "a", "c", "b", "c"}), "identical audiences tie: alphabetical order | Got: " + fmt(result));

    result = topSimilarWebsites(Visits{v("x", 1), v("y", 2), v("z", 3)}, 2);
    check(8, result == pairs({"x", "y", "x", "z"}),
          "no shared users: zero-similarity pairs fill in alphabetically | Got: " + fmt(result));

    result = topSimilarWebsites(Visits{v("a", 1), v("a", 1), v("b", 1), v("b", 1), v("a", 2)}, 1);
    check(9, result == pairs({"a", "b"}), "repeated (site, user) rows count once");

    Visits bigAudience;
    for (int32_t u = 0; u < 100; ++u) {
        bigAudience.push_back(v("big", u));
    }
    for (const SiteVisit& extra : Visits{v("small", 1), v("small", 2), v("twin1", 500), v("twin1", 501), v("twin2", 500), v("twin2", 501)}) {
        bigAudience.push_back(extra);
    }
    result = topSimilarWebsites(bigAudience, 1);
    check(10, result == pairs({"twin1", "twin2"}),
          "a small site inside a huge one is less similar than two sites with identical audiences | Got: " + fmt(result));

    JavaRandom rng(109);
    int bad = 0;
    for (int round = 0; round < 500; ++round) {
        const int32_t siteCount = rng.nextInt(6) + 1;
        const int32_t rows = rng.nextInt(21);
        Visits data;
        for (int32_t i = 0; i < rows; ++i) {
            // Evaluation order matters for the stream (site first, then user), so draw them in separate statements.
            const int32_t siteIndex = rng.nextInt(siteCount);
            const int32_t user = rng.nextInt(8) + 1;
            data.push_back(v(std::string(1, static_cast<char>('a' + siteIndex)), user));
        }
        const int32_t k = rng.nextInt(18) - 1;
        if (topSimilarWebsites(data, k) != topSimilarWebsitesBruteForce(data, k)) {
            ++bad;
        }
    }
    check(11, bad == 0, "500 seeded random visit logs match scoring every pair directly | Bad: " + std::to_string(bad));

    return failures > 0 ? 1 : 0;
}
