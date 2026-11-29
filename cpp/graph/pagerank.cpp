/*
 * This problem was asked by Google.
 *
 * PageRank is an algorithm used by Google to rank the importance of different
 * websites. While there have been changes over the years, the central idea is
 * to assign each site a score based on the importance of other pages that
 * link to that page.
 *
 * More mathematically, suppose there are N sites, and each site i has a
 * certain count Ci of outgoing links. Then the score for a particular site Sj
 * is defined as :
 *
 * score(Sj) = (1 - d) / N + d * (score(Sx) / Cx+ score(Sy) / Cy+ ... +
 * score(Sz) / Cz))
 *
 * Here, Sx, Sy, ..., Sz denote the scores of all the other sites that have
 * outgoing links to Sj, and d is a damping factor, usually set to around
 * 0.85, used to model the probability that a user will stop searching.
 *
 * Given a directed graph of links between various websites, write a program
 * that calculates each site's page rank.
 */

#include <algorithm>
#include <charconv>
#include <cmath>
#include <cstdint>
#include <format>
#include <initializer_list>
#include <iostream>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <type_traits>
#include <utility>
#include <vector>

/** Insertion-ordered map (Java's LinkedHashMap): a vector of entries plus a key -> position index. */
template <typename K, typename V>
class LinkedMap {
public:
    using Entry = std::pair<K, V>;

    LinkedMap() = default;

    LinkedMap(std::initializer_list<Entry> init) {
        for (const Entry& entry : init) {
            put(entry.first, entry.second);
        }
    }

    void put(const K& key, V value) {
        const auto it = index_.find(key);
        if (it == index_.end()) {
            index_.emplace(key, entries_.size());
            entries_.emplace_back(key, std::move(value));
        } else {
            entries_[it->second].second = std::move(value);
        }
    }

    const V* find(const K& key) const {
        const auto it = index_.find(key);
        return it == index_.end() ? nullptr : &entries_[it->second].second;
    }

    /** Java's Map.get for a key that must be present. */
    const V& at(const K& key) const {
        const V* found = find(key);
        if (found == nullptr) {
            throw std::out_of_range("no such key");
        }
        return *found;
    }

    bool empty() const { return entries_.empty(); }
    size_t size() const { return entries_.size(); }
    const std::vector<Entry>& entries() const { return entries_; }

private:
    std::vector<Entry> entries_;
    std::map<K, size_t> index_;
};

/** Site -> sites it links to. */
template <typename T>
using Links = LinkedMap<T, std::vector<T>>;

/** Site -> score. */
template <typename T>
using Scores = LinkedMap<T, double>;

/** Java's String.valueOf for the site types used here. */
template <typename T>
static std::string str(const T& value) {
    if constexpr (std::is_same_v<T, std::string>) {
        return value;
    } else {
        return std::to_string(value);
    }
}

/** Java's Double.toString (shortest round-trip digits, "1.0", "1.0E-4" style). */
static std::string javaDouble(double v) {
    if (std::isnan(v)) {
        return "NaN";
    }
    if (std::isinf(v)) {
        return v > 0 ? "Infinity" : "-Infinity";
    }
    if (v == 0) {
        return std::signbit(v) ? "-0.0" : "0.0";
    }
    char buf[64];
    const double magnitude = std::fabs(v);
    if (magnitude >= 1e-3 && magnitude < 1e7) {
        const auto res = std::to_chars(buf, buf + sizeof buf, v, std::chars_format::fixed);
        std::string s(buf, res.ptr);
        if (s.find('.') == std::string::npos) {
            s += ".0";
        }
        return s;
    }
    const auto res = std::to_chars(buf, buf + sizeof buf, v, std::chars_format::scientific);
    const std::string s(buf, res.ptr);
    const size_t e = s.find('e');
    std::string mantissa = s.substr(0, e);
    const int exponent = std::stoi(s.substr(e + 1));
    if (mantissa.find('.') == std::string::npos) {
        mantissa += ".0";
    }
    return mantissa + "E" + std::to_string(exponent);
}

/** Java's Map<T, Double>.toString: {a=0.5, b=0.5}. */
template <typename T>
static std::string fmt(const Scores<T>& scores) {
    std::string out = "{";
    bool first = true;
    for (const auto& entry : scores.entries()) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += str(entry.first) + "=" + javaDouble(entry.second);
    }
    return out + "}";
}

/** All sites (sources and targets), ordered by string form (ties keep first-seen order). */
template <typename T>
static std::vector<T> sortedSites(const Links<T>& links) {
    std::set<T> seen;
    std::vector<T> sites;
    for (const auto& entry : links.entries()) {
        if (seen.insert(entry.first).second) {
            sites.push_back(entry.first);
        }
    }
    for (const auto& entry : links.entries()) {
        for (const T& target : entry.second) {
            if (seen.insert(target).second) {
                sites.push_back(target);
            }
        }
    }
    // Java's List.sort is stable, so is std::stable_sort.
    std::stable_sort(sites.begin(), sites.end(), [](const T& a, const T& b) { return str(a) < str(b); });
    return sites;
}

/** For each site index, the distinct other sites (as indices) it links to. */
template <typename T>
static std::vector<std::vector<size_t>> outgoingIndices(const Links<T>& links, const std::vector<T>& sites) {
    std::map<T, size_t> index;
    for (size_t i = 0; i < sites.size(); ++i) {
        index.emplace(sites[i], i);
    }
    std::vector<std::vector<size_t>> outgoing(sites.size());
    for (size_t i = 0; i < sites.size(); ++i) {
        const std::vector<T>* targets = links.find(sites[i]);
        std::vector<size_t> distinct;  // insertion-ordered set
        if (targets != nullptr) {
            for (const T& target : *targets) {
                const size_t j = index.at(target);
                if (i != j && std::find(distinct.begin(), distinct.end(), j) == distinct.end()) {
                    distinct.push_back(j);
                }
            }
        }
        outgoing[i] = std::move(distinct);
    }
    return outgoing;
}

template <typename T>
static Scores<T> toMap(const std::vector<T>& sites, const std::vector<double>& scores) {
    Scores<T> result;
    for (size_t i = 0; i < sites.size(); ++i) {
        result.put(sites[i], scores[i]);
    }
    return result;
}

/**
 * Power iteration on the prompt's formula. Start every site at 1 / N and repeatedly recompute
 *     score(j) = (1 - d) / N + d * sum(score(i) / C_i  for each i linking to j)
 * until no score changes by more than `tolerance`. For d < 1 the update is a contraction, so it
 * converges to the unique fixed point. Defaults: damping 0.85, tolerance 1e-12 and at most 100000
 * iterations.
 *
 * `links` maps a site to the sites it links to. Sites that appear only as targets are included.
 * Repeated links count once, and a link from a site to itself is ignored (the prompt sums over OTHER sites).
 * A "dangling" site with no outgoing links would otherwise leak its score away; the standard convention,
 * used here, is to treat it as linking to every site equally, so scores always add up to 1.
 *
 * Returns {site: score} (ordered by the site's string form, like Python's sort by repr). The damping d
 * must be in [0, 1), otherwise std::invalid_argument.
 *
 * Time Complexity: O(iterations * (N + E))
 * Space Complexity: O(N + E)
 */
template <typename T>
static Scores<T> pagerank(const Links<T>& links, double damping = 0.85, double tolerance = 1e-12,
                          int32_t maxIterations = 100000) {
    if (!(0 <= damping && damping < 1)) {
        throw std::invalid_argument("damping must be in [0, 1)");
    }
    const std::vector<T> sites = sortedSites(links);
    const size_t n = sites.size();
    if (n == 0) {
        return Scores<T>{};
    }
    const double count = static_cast<double>(n);
    const std::vector<std::vector<size_t>> outgoing = outgoingIndices(links, sites);
    std::vector<double> scores(n, 1.0 / count);
    for (int32_t iteration = 0; iteration < maxIterations; ++iteration) {
        double dangling = 0;
        for (size_t s = 0; s < n; ++s) {
            if (outgoing[s].empty()) {
                dangling += scores[s];
            }
        }
        const double base = (1 - damping) / count + damping * dangling / count;
        std::vector<double> next(n, base);
        for (size_t s = 0; s < n; ++s) {
            if (!outgoing[s].empty()) {
                const double share = damping * scores[s] / static_cast<double>(outgoing[s].size());
                for (const size_t target : outgoing[s]) {
                    next[target] += share;
                }
            }
        }
        double change = 0;
        for (size_t s = 0; s < n; ++s) {
            change = std::max(change, std::abs(next[s] - scores[s]));
        }
        scores = std::move(next);
        if (change < tolerance) {
            break;
        }
    }
    return toMap(sites, scores);
}

/**
 * Independent oracle: the scores are the solution of the linear system (I - d * M) s = (1 - d) / N * 1, with
 * M the column-stochastic link matrix (dangling columns uniform). Solved by Gaussian elimination with
 * partial pivoting, no iteration.
 */
template <typename T>
static Scores<T> pagerankByLinearSolve(const Links<T>& links, double damping) {
    const std::vector<T> sites = sortedSites(links);
    const size_t n = sites.size();
    const double count = static_cast<double>(n);
    const std::vector<std::vector<size_t>> outgoing = outgoingIndices(links, sites);
    std::vector<std::vector<double>> matrix(n, std::vector<double>(n, 0.0));
    for (size_t column = 0; column < n; ++column) {
        if (!outgoing[column].empty()) {
            for (const size_t target : outgoing[column]) {
                matrix[target][column] += 1.0 / static_cast<double>(outgoing[column].size());
            }
        } else {
            for (size_t row = 0; row < n; ++row) {
                matrix[row][column] += 1.0 / count;
            }
        }
    }
    std::vector<std::vector<double>> system(n, std::vector<double>(n + 1, 0.0));
    for (size_t r = 0; r < n; ++r) {
        for (size_t c = 0; c < n; ++c) {
            system[r][c] = (r == c ? 1.0 : 0.0) - damping * matrix[r][c];
        }
        system[r][n] = (1 - damping) / count;
    }
    for (size_t col = 0; col < n; ++col) {
        size_t pivot = col;
        for (size_t r = col + 1; r < n; ++r) {
            if (std::abs(system[r][col]) > std::abs(system[pivot][col])) {
                pivot = r;
            }
        }
        std::swap(system[col], system[pivot]);
        for (size_t row = 0; row < n; ++row) {
            if (row != col) {
                const double factor = system[row][col] / system[col][col];
                for (size_t k = col; k <= n; ++k) {
                    system[row][k] -= factor * system[col][k];
                }
            }
        }
    }
    std::vector<double> scores(n, 0.0);
    for (size_t i = 0; i < n; ++i) {
        scores[i] = system[i][n] / system[i][i];
    }
    return toMap(sites, scores);
}

// --- Java's java.util.Random (48-bit LCG), so seeded tests reproduce Java's exact streams ---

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
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;;) {
            r = u % bound;
            const uint32_t probe = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
            if (static_cast<int32_t>(probe) >= 0) {
                break;
            }
            u = next(31);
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

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static bool isClose(double a, double b, double tol) {
    return std::abs(a - b) <= std::max(1e-9 * std::max(std::abs(a), std::abs(b)), tol);
}

template <typename T>
static bool mapsClose(const Scores<T>& a, const Scores<T>& b, double tol = 1e-9) {
    if (a.size() != b.size()) {
        return false;
    }
    for (const auto& entry : a.entries()) {
        const double* other = b.find(entry.first);
        if (other == nullptr || !isClose(entry.second, *other, tol)) {
            return false;
        }
    }
    return true;
}

template <typename T>
static double total(const Scores<T>& scores) {
    double sum = 0;
    for (const auto& entry : scores.entries()) {
        sum += entry.second;
    }
    return sum;
}

int main() {
    using SLinks = Links<std::string>;
    using SScores = Scores<std::string>;

    const SLinks twoSites = SLinks({{"a", {"b"}}, {"b", {"a"}}});
    SScores result = pagerank(twoSites);
    check(1, mapsClose(result, SScores({{"a", 0.5}, {"b", 0.5}})),
          "two sites linking to each other share the rank equally | Got: " + fmt(result));

    const SLinks links = SLinks({{"a", {"b", "c"}}, {"b", {"c"}}, {"c", {"a"}}});
    result = pagerank(links);
    check(2,
          isClose(total(result), 1, 1e-9) && result.at("c") > result.at("a") && result.at("a") > result.at("b"),
          "a 3-site web: scores sum to 1, c (linked from both) first, then a, then b | Got: " + fmt(result));

    const SScores first = result;
    const double d = 0.85;
    const bool ok = isClose(first.at("a"), (1 - d) / 3 + d * first.at("c"), 1e-9) &&
                    isClose(first.at("b"), (1 - d) / 3 + d * first.at("a") / 2, 1e-9) &&
                    isClose(first.at("c"), (1 - d) / 3 + d * (first.at("a") / 2 + first.at("b")), 1e-9);
    check(3, ok, "the scores satisfy the prompt's formula exactly for every site");

    check(4, pagerank(SLinks{}).empty(), "no sites");

    const SLinks single = SLinks({{"x", {}}});
    check(5, mapsClose(pagerank(single), SScores({{"x", 1.0}})), "a single site holds all the rank");

    const SLinks star = SLinks({{"hub", {}}, {"s1", {"hub"}}, {"s2", {"hub"}}, {"s3", {"hub"}}});
    result = pagerank(star);
    check(6,
          isClose(total(result), 1, 1e-9) && result.at("hub") > 2 * result.at("s1") &&
              isClose(result.at("s1"), result.at("s2"), 0),
          "a dangling hub (no outgoing links) keeps the total at 1 | Got: " + fmt(result));

    Links<int32_t> ring;
    Scores<int32_t> uniform;
    for (int32_t i = 0; i < 6; ++i) {
        ring.put(i, std::vector<int32_t>{(i + 1) % 6});
        uniform.put(i, 1.0 / 6);
    }
    check(7, mapsClose(pagerank(ring), uniform), "a symmetric ring gives every site 1/6");

    check(8, mapsClose(pagerank(links, 0), SScores({{"a", 1.0 / 3}, {"b", 1.0 / 3}, {"c", 1.0 / 3}})),
          "with damping 0 every site scores exactly 1/N");

    std::vector<double> errors;
    for (const double invalid : {1.0, 1.5, -0.1}) {
        try {
            pagerank(links, invalid);
            errors.push_back(invalid);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    std::string accepted = "[";
    for (size_t i = 0; i < errors.size(); ++i) {
        accepted += (i > 0 ? ", " : "") + javaDouble(errors[i]);
    }
    accepted += "]";
    check(9, errors.empty(), "damping outside [0, 1) raises IllegalArgumentException | Accepted: " + accepted);

    JavaRandom rng(143);
    const double dampings[] = {0.5, 0.85, 0.99};
    int bad = 0;
    for (int round = 0; round < 200; ++round) {
        const int32_t n = 1 + rng.nextInt(8);
        Links<int32_t> data;
        for (int32_t i = 0; i < n; ++i) {
            std::vector<int32_t> targets;
            const int32_t count = rng.nextInt(4);
            for (int32_t k = 0; k < count; ++k) {
                targets.push_back(rng.nextInt(n));
            }
            data.put(i, targets);
        }
        const double damping = dampings[rng.nextInt(3)];
        const Scores<int32_t> iterated = pagerank(data, damping);
        if (!mapsClose(iterated, pagerankByLinearSolve(data, damping), 1e-8) || !isClose(total(iterated), 1, 1e-8)) {
            ++bad;
        }
    }
    check(10, bad == 0,
          std::format("200 seeded random webs (dangling sites, self-links, repeats) match the direct linear-system "
                      "solution and sum to 1 | Bad: {}",
                      bad));

    return failures > 0 ? 1 : 0;
}
