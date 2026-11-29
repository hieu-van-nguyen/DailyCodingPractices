/*
 * This problem was asked by Amazon.
 *
 * At a popular bar, each customer has a set of favorite drinks, and will
 * happily accept any drink among this set. For example, in the following
 * situation, customer 0 will be satisfied with drinks 0, 1, 3, or 6.
 *
 * preferences = {
 *     0: [0, 1, 3, 6],
 *     1: [1, 4, 7],
 *     2: [2, 4, 7, 5],
 *     3: [3, 2, 5],
 *     4: [5, 8]
 * }
 *
 * A lazy bartender working at this bar is trying to reduce his effort by
 * limiting the drink recipes he must memorize. Given a dictionary input such
 * as the one above, return the fewest number of drinks he must learn in order
 * to satisfy all customers.
 *
 * For the input above, the answer would be 2, as drinks 1 and 5 will satisfy
 * everyone.
 */

#include <algorithm>
#include <cstdint>
#include <format>
#include <iostream>
#include <map>
#include <set>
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

// Collections.shuffle(list, rnd): for i from size down to 2, swap(i - 1, rnd.nextInt(i)).
template <typename T>
void shuffle(std::vector<T>& list, JavaRandom& rnd) {
    for (size_t i = list.size(); i > 1; --i) {
        std::swap(list[i - 1], list[static_cast<size_t>(rnd.nextInt(static_cast<int32_t>(i)))]);
    }
}

// Java's String.valueOf(customer) for the customer types used here (breaks ties between equally picky customers).
std::string javaString(int32_t value) {
    return std::to_string(value);
}

std::string javaString(const std::string& value) {
    return value;
}

// Preferences: Java's Map<C, Collection<D>>. A std::map keyed by customer stands in for the LinkedHashMap/Map.of
// inputs: iteration order is never observable here (every tie is broken by value), and every LinkedHashMap in
// the tests is filled with ascending keys, which is exactly std::map's order.
template <typename C, typename D>
using Preferences = std::map<C, std::vector<D>>;

template <typename C, typename D>
std::vector<D> greedy(const Preferences<C, D>& preferences, const std::map<D, std::set<C>>& customersOf) {
    std::set<C> remaining;
    for (const auto& entry : preferences) {
        remaining.insert(entry.first);
    }
    std::vector<D> chosen;
    while (!remaining.empty()) {
        const D* bestDrink = nullptr;
        int32_t bestCount = -1;
        for (const auto& entry : customersOf) {  // sorted drinks; first maximum wins
            int32_t count = 0;
            for (const C& customer : entry.second) {
                if (remaining.contains(customer)) {
                    ++count;
                }
            }
            if (count > bestCount) {
                bestCount = count;
                bestDrink = &entry.first;
            }
        }
        chosen.push_back(*bestDrink);
        for (const C& customer : customersOf.at(*bestDrink)) {
            remaining.erase(customer);
        }
    }
    return chosen;
}

template <typename C, typename D>
class Search {
public:
    Search(const Preferences<C, D>& preferences, const std::map<D, std::set<C>>& customersOf, int32_t mostCoverage)
        : preferences_(preferences), customersOf_(customersOf), mostCoverage_(mostCoverage) {}

    std::vector<D> best;

    void run(const std::set<C>& uncovered, std::vector<D>& chosen) {
        if (uncovered.empty()) {
            if (chosen.size() < best.size()) {
                best = chosen;
            }
            return;
        }
        const int32_t neededMore = (static_cast<int32_t>(uncovered.size()) + mostCoverage_ - 1) / mostCoverage_;
        if (static_cast<int32_t>(chosen.size()) + neededMore >= static_cast<int32_t>(best.size())) {
            return;
        }
        // Collections.min(uncovered, comparingInt(preference count).thenComparing(String::valueOf)); first minimum wins.
        const C* pivot = nullptr;
        for (const C& customer : uncovered) {
            if (pivot == nullptr || pickier(customer, *pivot)) {
                pivot = &customer;
            }
        }
        const std::vector<D>& liked = preferences_.at(*pivot);
        const std::set<D> sortedDrinks(liked.begin(), liked.end());
        for (const D& drink : sortedDrinks) {
            chosen.push_back(drink);
            std::set<C> stillUncovered = uncovered;
            for (const C& customer : customersOf_.at(drink)) {
                stillUncovered.erase(customer);
            }
            run(stillUncovered, chosen);
            chosen.pop_back();
        }
    }

private:
    bool pickier(const C& a, const C& b) const {
        const size_t sizeA = preferences_.at(a).size();
        const size_t sizeB = preferences_.at(b).size();
        if (sizeA != sizeB) {
            return sizeA < sizeB;
        }
        return javaString(a) < javaString(b);
    }

    const Preferences<C, D>& preferences_;
    const std::map<D, std::set<C>>& customersOf_;
    int32_t mostCoverage_;
};

template <typename D>
bool anyGroupWorks(const std::vector<std::vector<D>>& likedLists, const std::vector<D>& drinks, size_t size,
                   size_t from, std::set<D>& chosen) {
    if (chosen.size() == size) {
        for (const std::vector<D>& liked : likedLists) {
            bool hit = false;
            for (const D& drink : liked) {
                if (chosen.contains(drink)) {
                    hit = true;
                    break;
                }
            }
            if (!hit) {
                return false;
            }
        }
        return true;
    }
    for (size_t i = from; i < drinks.size(); ++i) {
        chosen.insert(drinks[i]);
        const bool works = anyGroupWorks(likedLists, drinks, size, i + 1, chosen);
        chosen.erase(drinks[i]);
        if (works) {
            return true;
        }
    }
    return false;
}

}  // namespace

/**
 * Minimum set cover: choose the fewest drinks so every customer likes at least one chosen drink. The problem
 * is NP-hard in general, so this is an exact branch-and-bound search that is fast on realistic bar sizes.
 *  - Take the uncovered customer with the FEWEST liked drinks: some drink they like must be chosen, so
 *    branch over exactly those drinks (a small branching factor). Choosing one covers every customer who likes
 *    it.
 *  - Prune a branch when it cannot beat the best answer found so far: even if every further drink covered as
 *    many customers as the best single drink can, the customers still uncovered would need at least
 *    ceil(uncovered / best single coverage) more drinks.
 *  - The search starts from a greedy cover, which supplies a good bound immediately.
 *
 * Returns the chosen drinks as a list sorted by their natural order (one optimal choice; its size is the
 * answer). With no customers it is the empty list. Throws std::invalid_argument (Java's
 * IllegalArgumentException) if some customer likes no drink at all, since nobody can satisfy them. Customers
 * may be any type with an ordering and a javaString() (it breaks ties between equally picky customers); drinks
 * must be mutually comparable.
 *
 * Time Complexity: exponential in the worst case, O(d^k) for answer size k
 * Space Complexity: O(customers + drinks)
 */
template <typename C, typename D>
static std::vector<D> fewestDrinks(const Preferences<C, D>& preferences) {
    std::map<D, std::set<C>> customersOf;
    for (const auto& entry : preferences) {
        if (entry.second.empty()) {
            throw std::invalid_argument("customer " + javaString(entry.first) + " has no favorite drinks");
        }
        for (const D& drink : entry.second) {
            customersOf[drink].insert(entry.first);
        }
    }
    int32_t mostCoverage = 1;
    for (const auto& entry : customersOf) {
        mostCoverage = std::max(mostCoverage, static_cast<int32_t>(entry.second.size()));
    }

    Search<C, D> search(preferences, customersOf, mostCoverage);
    search.best = greedy<C, D>(preferences, customersOf);
    std::set<C> everyone;
    for (const auto& entry : preferences) {
        everyone.insert(entry.first);
    }
    std::vector<D> chosen;
    search.run(everyone, chosen);
    std::vector<D> answer = search.best;
    std::sort(answer.begin(), answer.end());
    return answer;
}

/** Independent oracle: try every group of drinks, smallest size first; returns the size of the first that works. */
template <typename C, typename D>
static int32_t fewestDrinksByCombinations(const Preferences<C, D>& preferences) {
    std::set<D> all;
    std::vector<std::vector<D>> likedLists;
    for (const auto& entry : preferences) {
        all.insert(entry.second.begin(), entry.second.end());
        likedLists.push_back(entry.second);
    }
    const std::vector<D> drinks(all.begin(), all.end());
    for (size_t size = 0; size <= drinks.size(); ++size) {
        std::set<D> chosen;
        if (anyGroupWorks(likedLists, drinks, size, 0, chosen)) {
            return static_cast<int32_t>(size);
        }
    }
    throw std::invalid_argument("unsatisfiable");
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

// Java-style toString for the values printed in descriptions: [1, 2, 3], {0=[1], 1=[2]}.
template <typename T>
static std::string fmt(const T& value) {
    return std::format("{}", value);
}

template <typename T>
static std::string fmt(const std::vector<T>& list) {
    std::string out = "[";
    for (size_t i = 0; i < list.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(list[i]);
    }
    return out + "]";
}

template <typename T>
static std::string fmt(const std::set<T>& values) {
    std::string out = "[";
    bool first = true;
    for (const T& value : values) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += fmt(value);
    }
    return out + "]";
}

template <typename K, typename V>
static std::string fmt(const std::map<K, V>& values) {
    std::string out = "{";
    bool first = true;
    for (const auto& entry : values) {
        if (!first) {
            out += ", ";
        }
        first = false;
        out += fmt(entry.first) + "=" + fmt(entry.second);
    }
    return out + "}";
}

template <typename C, typename D>
static bool satisfiesAll(const Preferences<C, D>& preferences, const std::vector<D>& chosen) {
    for (const auto& entry : preferences) {
        bool hit = false;
        for (const D& drink : entry.second) {
            if (std::find(chosen.begin(), chosen.end(), drink) != chosen.end()) {
                hit = true;
                break;
            }
        }
        if (!hit) {
            return false;
        }
    }
    return true;
}

template <class E, class F>
static bool throwsAs(F&& f) {
    try {
        f();
    } catch (const E&) {
        return true;
    } catch (...) {
        return false;
    }
    return false;
}

int main() {
    using IntPrefs = Preferences<int32_t, int32_t>;
    using IntList = std::vector<int32_t>;

    IntPrefs preferences;
    preferences[0] = {0, 1, 3, 6};
    preferences[1] = {1, 4, 7};
    preferences[2] = {2, 4, 7, 5};
    preferences[3] = {3, 2, 5};
    preferences[4] = {5, 8};
    IntList result = fewestDrinks(preferences);
    check(1, result.size() == 2, std::format("prompt example: two drinks suffice | Expected: 2 drinks, Got: {}", fmt(result)));

    check(2, satisfiesAll(preferences, result) && result == IntList{1, 5},
          std::format("the chosen drinks satisfy everyone (the prompt's pair 1 and 5) | Got: {}", fmt(result)));

    check(3, fewestDrinks(IntPrefs{}).empty(), "no customers, no drinks to learn");
    check(4, fewestDrinks(IntPrefs{{0, {4}}, {1, {4}}, {2, {4, 9}}}).size() == 1, "one drink everyone likes");
    check(5, fewestDrinks(IntPrefs{{0, {1}}, {1, {2}}, {2, {3}}}).size() == 3, "nobody shares a favorite");

    // Drinks A = {1,2,3,4}, B = {1,3,5}, C = {2,4,6} (customers 1-6). Greedy-by-coverage takes A first and then
    // needs both B and C (3 drinks); the optimum is B + C (2 drinks).
    const Preferences<int32_t, std::string> tricky = {
        {1, {"A", "B"}}, {2, {"A", "C"}}, {3, {"A", "B"}}, {4, {"A", "C"}}, {5, {"B"}}, {6, {"C"}}};
    const std::vector<std::string> trickyResult = fewestDrinks(tricky);
    check(6, trickyResult == std::vector<std::string>{"B", "C"} && fewestDrinksByCombinations(tricky) == 2,
          std::format("a case where the greedy choice (A first) is not optimal | Got: {}", fmt(trickyResult)));

    IntPrefs hopeless;
    hopeless[0] = {1};
    hopeless[1] = {};
    check(7, throwsAs<std::invalid_argument>([&] { fewestDrinks(hopeless); }),
          "a customer with no favorite drinks raises IllegalArgumentException");

    const std::vector<std::string> named =
        fewestDrinks(Preferences<std::string, std::string>{{"ann", {"tea", "milk"}}, {"bob", {"milk"}}, {"cy", {"tea"}}});
    check(8, named == std::vector<std::string>{"milk", "tea"}, std::format("string names | Got: {}", fmt(named)));

    JavaRandom rng(115);
    std::vector<std::string> bad;
    std::set<int32_t> sizes;
    for (int round = 0; round < 600; ++round) {
        const int32_t drinks = 1 + rng.nextInt(8);
        const int32_t customers = rng.nextInt(9);
        IntPrefs data;
        for (int32_t c = 0; c < customers; ++c) {
            IntList pool;
            for (int32_t d = 0; d < drinks; ++d) {
                pool.push_back(d);
            }
            shuffle(pool, rng);
            const int32_t count = 1 + rng.nextInt(std::min(drinks, 4));
            data[c] = IntList(pool.begin(), pool.begin() + count);
        }
        const IntList chosen = fewestDrinks(data);
        sizes.insert(static_cast<int32_t>(chosen.size()));
        if (static_cast<int32_t>(chosen.size()) != fewestDrinksByCombinations(data) || !satisfiesAll(data, chosen)) {
            bad.push_back(fmt(data));
        }
    }
    const std::vector<std::string> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(1, bad.size())));
    const bool ok = bad.empty() && sizes.size() >= 3;
    check(9, ok,
          std::format("600 seeded random bars: the answer is optimal (equals trying every group) and satisfies "
                      "everyone; answer sizes seen: {} | Bad: {}",
                      fmt(sizes), fmt(badHead)));

    IntPrefs bar;
    for (int32_t c = 0; c < 60; ++c) {
        bar[c] = {c % 12, (c * 5 + 3) % 12, (c * 7 + 1) % 12};
    }
    result = fewestDrinks(bar);
    check(10, static_cast<int32_t>(result.size()) == fewestDrinksByCombinations(bar) && satisfiesAll(bar, result),
          std::format("a 60-customer, 12-drink bar is still solved exactly | Got: {}", fmt(result)));

    return failures > 0 ? 1 : 0;
}
