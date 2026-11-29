/*
 * This problem was asked by Spotify.
 *
 * You have access to ranked lists of songs for various users. Each song is
 * represented as an integer, and more preferred songs appear earlier in each
 * list. For example, the list [4, 1, 7] indicates that a user likes song 4 the
 * best, followed by songs 1 and 7.
 *
 * Given a set of these ranked lists, interleave them to create a playlist that
 * satisfies everyone's priorities.
 *
 * For example, suppose your input is {[1, 7, 3], [2, 1, 6, 7, 9], [3, 9, 5]}. In
 * this case a satisfactory playlist could be [2, 1, 6, 7, 3, 9, 5]
 */

#include <cstddef>
#include <cstdint>
#include <format>
#include <functional>
#include <iostream>
#include <map>
#include <optional>
#include <queue>
#include <set>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace {

using Ranking = std::vector<int32_t>;
using RankedLists = std::vector<Ranking>;

// Java's exact java.util.Random 48-bit LCG so the seeded tests reproduce Java's streams.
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
            return static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        }
        for (int32_t u = r;; u = next(31)) {
            r = u % bound;
            // Java: u - r + m < 0 (int overflow wraps) means "retry"
            if (static_cast<int32_t>(static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m)) >= 0) {
                break;
            }
        }
        return r;
    }

    double nextDouble() {
        const int64_t high = static_cast<int64_t>(next(26)) << 27;
        return static_cast<double>(high + next(27)) * 0x1.0p-53;
    }

private:
    static constexpr uint64_t kMask = (1ULL << 48) - 1;
    uint64_t seed_;

    int32_t next(int bits) {
        seed_ = (seed_ * 0x5DEECE66DULL + 0xBULL) & kMask;
        return static_cast<int32_t>(static_cast<uint32_t>(seed_ >> (48 - bits)));
    }
};

// Collections.shuffle(list, rnd): for i from size down to 2, swap(i - 1, nextInt(i)).
void javaShuffle(std::vector<int32_t>& list, JavaRandom& rng) {
    for (size_t i = list.size(); i > 1; --i) {
        std::swap(list[i - 1], list[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(i)))]);
    }
}

std::string fmt(int32_t value) {
    return std::to_string(value);
}

// Java's List.toString: [1, 2, 3] (nested lists work too).
template <typename T>
std::string fmt(const std::vector<T>& values) {
    std::string out = "[";
    for (size_t i = 0; i < values.size(); ++i) {
        if (i > 0) {
            out += ", ";
        }
        out += fmt(values[i]);
    }
    return out + "]";
}

template <typename T>
std::string fmt(const std::optional<T>& value) {
    return value ? fmt(*value) : std::string("null");
}

}  // namespace

/**
 * A playlist satisfies everyone when, for every user, their songs appear in the playlist in the same relative
 * order as in their list. That is a topological ordering problem: each consecutive pair (a, b) in a list is an
 * edge a -> b ("a before b"), and consecutive pairs are enough because the order is transitive.
 * <ol>
 * <li>Build the edge set and the in-degrees (duplicate edges from different users are counted once).</li>
 * <li>Kahn's algorithm: repeatedly emit a song with no unmet predecessor. A min-heap picks the smallest song
 * number among the ready ones, so the answer is deterministic and is the lexicographically smallest valid
 * playlist. For the prompt example it is exactly [2, 1, 6, 7, 3, 9, 5].</li>
 * <li>If songs remain when no song is ready, the users disagree in a cycle (one wants a before b, another b
 * before a, possibly through other songs): no playlist exists, so std::invalid_argument is thrown.</li>
 * </ol>
 * Every song appears once in the playlist, including songs liked by only one user. A list that repeats a song
 * cannot be ranked and throws std::invalid_argument. Songs are integers (they need an ordering for
 * the tie-break).
 *
 * Time Complexity: O(S log S + L) for S distinct songs and L total list length
 * Space Complexity: O(S + L)
 */
static std::vector<int32_t> buildPlaylist(const RankedLists& rankedLists) {
    std::map<int32_t, std::set<int32_t>> successors;
    std::map<int32_t, int32_t> inDegree;
    for (const Ranking& ranking : rankedLists) {
        if (std::set<int32_t>(ranking.begin(), ranking.end()).size() != ranking.size()) {
            throw std::invalid_argument("a ranked list repeats a song: " + fmt(ranking));
        }
        for (int32_t song : ranking) {
            successors.try_emplace(song);
            inDegree.try_emplace(song, 0);
        }
        for (size_t i = 0; i + 1 < ranking.size(); ++i) {
            const int32_t earlier = ranking[i];
            const int32_t later = ranking[i + 1];
            if (successors[earlier].insert(later).second) {
                ++inDegree[later];
            }
        }
    }

    std::priority_queue<int32_t, std::vector<int32_t>, std::greater<>> ready;
    for (const auto& [song, degree] : inDegree) {
        if (degree == 0) {
            ready.push(song);
        }
    }
    std::vector<int32_t> playlist;
    while (!ready.empty()) {
        const int32_t song = ready.top();
        ready.pop();
        playlist.push_back(song);
        for (int32_t later : successors[song]) {
            if (--inDegree[later] == 0) {
                ready.push(later);
            }
        }
    }
    if (playlist.size() != inDegree.size()) {
        throw std::invalid_argument("the ranked lists contradict each other: no playlist satisfies everyone");
    }
    return playlist;
}

/** True if the playlist holds every song once and keeps each user's songs in their order. */
static bool satisfiesEveryone(const std::vector<int32_t>& playlist, const RankedLists& rankedLists) {
    std::set<int32_t> songs;
    for (const Ranking& ranking : rankedLists) {
        songs.insert(ranking.begin(), ranking.end());
    }
    const std::set<int32_t> playlistSet(playlist.begin(), playlist.end());
    if (playlist.size() != playlistSet.size() || playlistSet != songs) {
        return false;
    }
    std::map<int32_t, size_t> position;
    for (size_t i = 0; i < playlist.size(); ++i) {
        position[playlist[i]] = i;
    }
    for (const Ranking& ranking : rankedLists) {
        for (size_t i = 0; i + 1 < ranking.size(); ++i) {
            if (position.at(ranking[i]) >= position.at(ranking[i + 1])) {
                return false;
            }
        }
    }
    return true;
}

/** Generates permutations in lexicographic order (like itertools.permutations on a sorted list); first valid wins. */
static std::optional<std::vector<int32_t>> search(const std::vector<int32_t>& songs, std::vector<int32_t>& prefix,
                                                  std::vector<bool>& used, const RankedLists& rankedLists) {
    if (prefix.size() == songs.size()) {
        if (satisfiesEveryone(prefix, rankedLists)) {
            return prefix;
        }
        return std::nullopt;
    }
    for (size_t i = 0; i < songs.size(); ++i) {
        if (used[i]) {
            continue;
        }
        used[i] = true;
        prefix.push_back(songs[i]);
        std::optional<std::vector<int32_t>> found = search(songs, prefix, used, rankedLists);
        prefix.pop_back();
        used[i] = false;
        if (found) {
            return found;
        }
    }
    return std::nullopt;
}

/** Independent oracle: the lexicographically smallest permutation of the songs that satisfies everyone, or std::nullopt. */
static std::optional<std::vector<int32_t>> bestPlaylistByBruteForce(const RankedLists& rankedLists) {
    std::set<int32_t> sorted;
    for (const Ranking& ranking : rankedLists) {
        sorted.insert(ranking.begin(), ranking.end());
    }
    const std::vector<int32_t> songs(sorted.begin(), sorted.end());
    std::vector<int32_t> prefix;
    std::vector<bool> used(sorted.size(), false);
    return search(songs, prefix, used, rankedLists);
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

int main() {
    const RankedLists prompt = {{1, 7, 3}, {2, 1, 6, 7, 9}, {3, 9, 5}};
    std::vector<int32_t> result = buildPlaylist(prompt);
    const std::vector<int32_t> promptPlaylist = {2, 1, 6, 7, 3, 9, 5};
    check(1, result == promptPlaylist && satisfiesEveryone(result, prompt),
          "prompt example | Expected: [2, 1, 6, 7, 3, 9, 5], Got: " + fmt(result));

    check(2,
          satisfiesEveryone(promptPlaylist, prompt) && !satisfiesEveryone({1, 2, 6, 7, 3, 9, 5}, prompt) &&
              !satisfiesEveryone({2, 1, 6, 7, 3, 9}, prompt),
          "sanity check of the validator itself (the prompt's playlist is valid; swapping 2 and 1 breaks the second "
          "list; dropping 5 loses a song)");

    std::vector<RankedLists> inputs;
    std::vector<std::vector<int32_t>> expecteds;
    inputs.push_back(RankedLists{});
    expecteds.push_back({});
    inputs.push_back(RankedLists{Ranking{}});
    expecteds.push_back({});
    inputs.push_back({{4, 1, 7}});
    expecteds.push_back({4, 1, 7});
    inputs.push_back({{3, 2, 1}, {5, 4}});
    expecteds.push_back({3, 2, 1, 5, 4});  // independent lists: smallest ready song first
    inputs.push_back({{1, 2}, {1, 2}});
    expecteds.push_back({1, 2});  // identical users
    inputs.push_back({{1, 3}, {2, 3}});
    expecteds.push_back({1, 2, 3});
    inputs.push_back({{3, 1}, {3, 2}});
    expecteds.push_back({3, 1, 2});
    inputs.push_back({{9}, {8}, {7}});
    expecteds.push_back({7, 8, 9});
    inputs.push_back({{1, 2, 3}, {3, 4}, {2, 4}});
    expecteds.push_back({1, 2, 3, 4});
    int testNumber = 2;
    for (size_t i = 0; i < inputs.size(); ++i) {
        ++testNumber;
        const std::vector<int32_t> got = buildPlaylist(inputs[i]);
        const std::optional<std::vector<int32_t>> oracle = bestPlaylistByBruteForce(inputs[i]);
        check(testNumber, got == expecteds[i] && expecteds[i] == oracle.value_or(std::vector<int32_t>{}),
              std::format("{} | Expected: {}, Got: {}", fmt(inputs[i]), fmt(expecteds[i]), fmt(got)));
    }

    const std::vector<RankedLists> conflicts = {
        {{1, 2}, {2, 1}},
        {{1, 2}, {2, 3}, {3, 1}},
        {{1, 2, 3}, {3, 1}},
        {{1, 1}},
        {{1, 2, 1}},
    };
    ++testNumber;
    std::vector<RankedLists> accepted;
    for (const RankedLists& ranked : conflicts) {
        try {
            buildPlaylist(ranked);
            accepted.push_back(ranked);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(testNumber, accepted.empty(),
          "contradicting users (direct, three-way and long cycles) and a list that repeats a song raise "
          "IllegalArgumentException | Accepted: " + fmt(accepted));

    ++testNumber;
    JavaRandom rng(164);
    std::optional<RankedLists> firstBad;
    int bad = 0;
    int solved = 0;
    int impossible = 0;
    for (int round = 0; round < 1200; ++round) {
        std::vector<int32_t> pool;
        for (int32_t s = 1; s < 30; ++s) {
            pool.push_back(s);
        }
        javaShuffle(pool, rng);
        const auto universeSize = static_cast<std::ptrdiff_t>(1 + rng.nextInt(7));
        const std::vector<int32_t> universe(pool.begin(), pool.begin() + universeSize);
        RankedLists ranked;
        if (rng.nextDouble() < 0.6) {
            std::vector<int32_t> hidden = universe;  // users' tastes are consistent with one hidden order
            javaShuffle(hidden, rng);
            const int32_t users = 1 + rng.nextInt(4);
            for (int32_t u = 0; u < users; ++u) {
                Ranking ranking;
                for (int32_t s : hidden) {
                    if (rng.nextDouble() < 0.6) {
                        ranking.push_back(s);
                    }
                }
                ranked.push_back(ranking);
            }
        } else {
            const int32_t users = 1 + rng.nextInt(4);
            for (int32_t u = 0; u < users; ++u) {
                std::vector<int32_t> copy = universe;
                javaShuffle(copy, rng);
                const auto take = static_cast<std::ptrdiff_t>(rng.nextInt(static_cast<int32_t>(universe.size()) + 1));
                ranked.emplace_back(copy.begin(), copy.begin() + take);
            }
        }
        const std::optional<std::vector<int32_t>> expected = bestPlaylistByBruteForce(ranked);
        std::optional<std::vector<int32_t>> got;
        try {
            got = buildPlaylist(ranked);
        } catch (const std::invalid_argument&) {
            got = std::nullopt;
        }
        if (got != expected) {
            ++bad;
            if (!firstBad) {
                firstBad = ranked;
            }
        }
        if (got && !got->empty()) {
            ++solved;
        }
        if (!got) {
            ++impossible;
        }
    }
    check(testNumber, bad == 0 && solved > 300 && impossible > 100,
          std::format("1200 seeded random inputs ({} solvable, {} contradictory): result and failure both equal the "
                      "lexicographically smallest valid permutation from brute force | Bad: {}",
                      solved, impossible, fmt(firstBad)));

    ++testNumber;
    const int32_t n = 50'000;
    std::vector<int32_t> evens(static_cast<size_t>(n / 2));
    std::vector<int32_t> odds(static_cast<size_t>(n / 2));
    for (int32_t i = 0; i < n / 2; ++i) {
        evens[static_cast<size_t>(i)] = 2 * i;
        odds[static_cast<size_t>(i)] = 2 * i + 1;
    }
    const RankedLists big = {evens, odds, {0, 1}, {n - 2, n - 1}};
    const std::vector<int32_t> bigResult = buildPlaylist(big);
    check(testNumber, bigResult.size() == static_cast<size_t>(n) && satisfiesEveryone(bigResult, big),
          std::format("{} songs across four lists in near-linear time, result satisfies everyone", n));

    return failures > 0 ? 1 : 0;
}
