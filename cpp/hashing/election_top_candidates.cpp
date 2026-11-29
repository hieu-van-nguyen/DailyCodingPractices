/*
 * This problem was asked by Uber.
 *
 * On election day, a voting machine writes data in the form (voter_id,
 * candidate_id) to a text file.
 *
 * Write a program that reads this file as a stream and returns the top 3
 * candidates at any given time.
 *
 * If you find a voter voting more than once, report this as fraud.
 */

#include <algorithm>
#include <cstdint>
#include <filesystem>
#include <format>
#include <fstream>
#include <functional>
#include <iostream>
#include <optional>
#include <random>
#include <span>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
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

struct NoSuchElementException : std::runtime_error {
    NoSuchElementException() : std::runtime_error("no such element") {}
};

}  // namespace

/** One entry of the leaderboard: a candidate and their counted votes. */
template <typename C>
struct Standing {
    C candidate;
    int32_t votes;

    bool operator==(const Standing&) const = default;
};

/** A parsed vote line. */
struct Vote {
    std::string voter;
    std::string candidate;
};

/** What the stream reports after one vote: the current top candidates and the voter caught cheating, if any. */
struct Update {
    std::vector<Standing<std::string>> top;
    std::optional<std::string> fraudulentVoter;
};

/**
 * Tallies votes one at a time and always knows the current leaders.
 *
 * <p>A map records which voters have already voted, and another holds each candidate's votes. A voter's FIRST
 * vote is the one that counts; any later vote from the same voter (for the same candidate or a different one)
 * is ignored and the voter is reported as fraud.
 *
 * <p>The top-k list is kept up to date incrementally instead of re-sorting every candidate after each vote.
 * Counts only ever go UP, and only the candidate who just received a vote changed, so the new leaders are the
 * old leaders plus, possibly, that one candidate. Updating therefore touches at most k + 1 candidates:
 * O(k log k) per vote, independent of how many candidates there are.
 *
 * <p>Ranking: more votes first; equal votes go to the candidate who received their first counted vote
 * earlier in the stream (this needs nothing of the candidate ids except that they can be map keys).
 *
 * <p>Time Complexity: O(k log k) per vote (k = 3 by default), O(1) for a repeat voter
 * <p>Space Complexity: O(voters + candidates)
 */
template <typename V, typename C>
class VoteCounter {
public:
    VoteCounter() : VoteCounter(3) {}

    explicit VoteCounter(int32_t k) : k_(k) {
        if (k < 1) {
            throw std::invalid_argument("k must be at least 1");
        }
    }

    /** Registers one vote. Returns true if it counted, false if it was fraud (and so ignored). */
    bool cast(const V& voter, const C& candidate) {
        if (votes_.contains(voter)) {
            fraud_.push_back(voter);
            return false;
        }
        votes_.emplace(voter, candidate);
        if (!counts_.contains(candidate)) {
            counts_.emplace(candidate, 0);
            const auto position = static_cast<int32_t>(order_.size());
            order_.emplace(candidate, position);
        }
        counts_[candidate] += 1;

        if (std::find(leaders_.begin(), leaders_.end(), candidate) != leaders_.end()) {
            sortLeaders();
        } else if (leaders_.size() < static_cast<size_t>(k_)) {
            leaders_.push_back(candidate);
            sortLeaders();
        } else if (ranking(candidate, leaders_.back()) < 0) {
            leaders_.back() = candidate;
            sortLeaders();
        }
        return true;
    }

    /** The current leaders as a list of (candidate, votes), best first. */
    std::vector<Standing<C>> top() const {
        std::vector<Standing<C>> result;
        for (const C& candidate : leaders_) {
            result.push_back(Standing<C>{candidate, counts_.at(candidate)});
        }
        return result;
    }

    /** One entry per extra vote, in the order they were cast. */
    std::vector<V> fraudEvents() const {
        return fraud_;
    }

    /** Each voter caught at least once, in the order they were first caught. */
    std::vector<V> fraudulentVoters() const {
        std::vector<V> result;
        std::unordered_set<V> seen;
        for (const V& voter : fraud_) {
            if (seen.insert(voter).second) {
                result.push_back(voter);
            }
        }
        return result;
    }

private:
    int32_t k_;
    std::unordered_map<V, C> votes_;               // voter -> candidate of the counted vote
    std::unordered_map<C, int32_t> counts_;        // candidate -> votes
    std::unordered_map<C, int32_t> order_;         // candidate -> position of first counted vote
    std::vector<C> leaders_;                       // up to k candidates, best first
    std::vector<V> fraud_;                         // one entry per extra vote

    // comparingInt(-votes).thenComparingInt(order): negative when a ranks before b.
    int32_t ranking(const C& a, const C& b) const {
        const int32_t votesA = counts_.at(a);
        const int32_t votesB = counts_.at(b);
        if (votesA != votesB) {
            return votesA > votesB ? -1 : 1;
        }
        const int32_t orderA = order_.at(a);
        const int32_t orderB = order_.at(b);
        return orderA < orderB ? -1 : (orderA > orderB ? 1 : 0);
    }

    // List.sort is stable, so use stable_sort.
    void sortLeaders() {
        std::stable_sort(leaders_.begin(), leaders_.end(),
                         [this](const C& a, const C& b) { return ranking(a, b) < 0; });
    }
};

static bool isJavaWhitespace(char c) {
    const auto u = static_cast<unsigned char>(c);
    return u == ' ' || (u >= 0x09 && u <= 0x0D) || (u >= 0x1C && u <= 0x1F);
}

// String.strip() for ASCII input.
static std::string strip(const std::string& s) {
    size_t begin = 0;
    size_t end = s.size();
    while (begin < end && isJavaWhitespace(s[begin])) {
        ++begin;
    }
    while (end > begin && isJavaWhitespace(s[end - 1])) {
        --end;
    }
    return s.substr(begin, end - begin);
}

/** Reads "voter_id,candidate_id" (surrounding spaces ignored). Both ids stay as strings. */
static Vote parseVote(const std::string& line) {
    // line.split(",", -1): keeps trailing empty strings.
    std::vector<std::string> parts;
    size_t start = 0;
    for (;;) {
        const size_t comma = line.find(',', start);
        if (comma == std::string::npos) {
            parts.push_back(line.substr(start));
            break;
        }
        parts.push_back(line.substr(start, comma - start));
        start = comma + 1;
    }
    for (std::string& part : parts) {
        part = strip(part);
    }
    if (parts.size() != 2 || parts[0].empty() || parts[1].empty()) {
        throw std::invalid_argument("malformed vote line: '" + line + "'");
    }
    return Vote{parts[0], parts[1]};
}

/**
 * Consumes the vote stream line by line (blank lines are skipped) and yields, after EVERY vote, an
 * Update (top candidates, fraudulent voter or std::nullopt), where the voter is set only if that very line was
 * a repeat vote. The result is a lazy iterator over any iterator range of lines (the counterpart of the Python
 * generator), so a file is read lazily and never loaded into memory as a whole. A malformed line makes
 * next() throw std::invalid_argument. The underlying lines must outlive the iterator.
 */
template <typename It>
class UpdateIterator {
public:
    UpdateIterator(It first, It last, int32_t k) : it_(first), end_(last), counter_(k) {}

    bool hasNext() {
        advance();
        return pending_.has_value();
    }

    Update next() {
        advance();
        if (!pending_.has_value()) {
            throw NoSuchElementException();
        }
        Update result = std::move(*pending_);
        pending_.reset();
        return result;
    }

private:
    It it_;
    It end_;
    VoteCounter<std::string, std::string> counter_;
    std::optional<Update> pending_;

    void advance() {
        while (!pending_.has_value() && it_ != end_) {
            const std::string line = *it_;
            ++it_;
            if (strip(line).empty()) {
                continue;
            }
            const Vote vote = parseVote(line);
            const bool counted = counter_.cast(vote.voter, vote.candidate);
            pending_ = Update{counter_.top(), counted ? std::nullopt : std::optional<std::string>(vote.voter)};
        }
    }
};

template <typename It>
static UpdateIterator<It> processStream(It first, It last, int32_t k) {
    return UpdateIterator<It>(first, last, k);
}

static UpdateIterator<std::vector<std::string>::const_iterator> processStream(const std::vector<std::string>& lines,
                                                                              int32_t k) {
    return processStream(lines.begin(), lines.end(), k);
}

/**
 * The same, reading the text file at path as a stream: each line is read, processed and handed to
 * consumer before the next one is read.
 */
static void processFile(const std::filesystem::path& path, int32_t k, const std::function<void(const Update&)>& consumer) {
    std::ifstream reader(path, std::ios::binary);
    if (!reader) {
        throw std::runtime_error("cannot open " + path.string());
    }
    VoteCounter<std::string, std::string> counter(k);
    std::string line;
    while (std::getline(reader, line)) {
        if (!line.empty() && line.back() == '\r') {
            line.pop_back();  // readLine() strips "\r\n" too
        }
        if (strip(line).empty()) {
            continue;
        }
        const Vote vote = parseVote(line);
        const bool counted = counter.cast(vote.voter, vote.candidate);
        consumer(Update{counter.top(), counted ? std::nullopt : std::optional<std::string>(vote.voter)});
    }
}

/** Independent oracle: recount a whole prefix of the stream from nothing and sort. */
static std::vector<Standing<std::string>> topFromScratch(std::span<const Vote> votes, int32_t k) {
    std::unordered_map<std::string, std::string> firstVote;
    std::unordered_map<std::string, int32_t> order;  // candidate -> index of first appearance (LinkedHashMap order)
    for (const Vote& vote : votes) {
        if (!firstVote.contains(vote.voter)) {
            firstVote.emplace(vote.voter, vote.candidate);
            const auto position = static_cast<int32_t>(order.size());
            order.emplace(vote.candidate, position);  // putIfAbsent
        }
    }
    std::unordered_map<std::string, int32_t> counts;
    for (const auto& entry : firstVote) {
        counts[entry.second] += 1;
    }
    std::vector<std::string> ranked;
    for (const auto& entry : counts) {
        ranked.push_back(entry.first);
    }
    std::stable_sort(ranked.begin(), ranked.end(), [&](const std::string& a, const std::string& b) {
        if (counts.at(a) != counts.at(b)) {
            return counts.at(a) > counts.at(b);
        }
        return order.at(a) < order.at(b);
    });
    std::vector<Standing<std::string>> result;
    const size_t limit = std::min(static_cast<size_t>(k), ranked.size());
    for (size_t i = 0; i < limit; ++i) {
        result.push_back(Standing<std::string>{ranked[i], counts.at(ranked[i])});
    }
    return result;
}

// --- Test Suite ---

static int failures = 0;

static void check(int number, bool ok, const std::string& description) {
    std::cout << "Test " << number << ": " << (ok ? "PASS" : "FAIL") << " | " << description << '\n';
    if (!ok) {
        ++failures;
    }
}

static std::string fmt(const std::string& s) {
    return s;
}

static std::string fmt(int32_t v) {
    return std::to_string(v);
}

static std::string fmt(bool v) {
    return v ? "true" : "false";
}

static std::string fmt(const std::optional<std::string>& v) {
    return v.has_value() ? *v : "null";
}

static std::string fmt(const Standing<std::string>& s) {
    return std::format("Standing[candidate={}, votes={}]", s.candidate, s.votes);
}

template <typename T>
static std::string fmt(const std::vector<T>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
        out += (i > 0 ? ", " : "") + fmt(v[i]);
    }
    return out + "]";
}

static Standing<std::string> s(const std::string& candidate, int32_t votes) {
    return Standing<std::string>{candidate, votes};
}

// Removes the temp file and folder when the test leaves scope (Java's finally block).
struct TempFolder {
    std::filesystem::path folder;
    std::filesystem::path path;

    TempFolder() {
        std::random_device device;
        folder = std::filesystem::temp_directory_path() / ("votes" + std::to_string(device()));
        std::filesystem::create_directories(folder);
        path = folder / "votes.txt";
    }

    ~TempFolder() {
        std::error_code ec;
        std::filesystem::remove(path, ec);
        std::filesystem::remove(folder, ec);
    }

    TempFolder(const TempFolder&) = delete;
    TempFolder& operator=(const TempFolder&) = delete;
};

int main() {
    std::vector<std::string> lines = {"1,a", "2,a", "3,b", "4,c", "5,b", "6,a", "7,d", "8,d", "9,d", "10,d"};
    std::vector<std::vector<Standing<std::string>>> snapshots;
    for (auto it = processStream(lines, 3); it.hasNext();) {
        snapshots.push_back(it.next().top);
    }
    bool ok = snapshots[2] == std::vector<Standing<std::string>>{s("a", 2), s("b", 1)}
              && snapshots[5] == std::vector<Standing<std::string>>{s("a", 3), s("b", 2), s("c", 1)}
              && snapshots.back() == std::vector<Standing<std::string>>{s("d", 4), s("a", 3), s("b", 2)};
    check(1, ok, "the top 3 is correct after every vote, not only at the end | Got: " + fmt(snapshots.back()));

    VoteCounter<std::string, std::string> counter;
    counter.cast("v1", "a");
    const bool r1 = counter.cast("v1", "a");
    const bool r2 = counter.cast("v1", "b");
    const bool r3 = counter.cast("v2", "b");
    const std::vector<bool> results = {r1, r2, r3};
    check(2, !r1 && !r2 && r3 && counter.top() == std::vector<Standing<std::string>>{s("a", 1), s("b", 1)},
          "a repeat vote is ignored, even for a different candidate | Got: "
              + std::format("[{}, {}, {}]", fmt(r1), fmt(r2), fmt(r3)) + ", " + fmt(counter.top()));
    check(3,
          counter.fraudulentVoters() == std::vector<std::string>{"v1"}
              && counter.fraudEvents() == std::vector<std::string>{"v1", "v1"},
          "the voter is reported as fraud (once in the voter list, twice in the event log)");

    std::vector<std::optional<std::string>> flagged;
    const std::vector<std::string> flaggedLines = {"1,a", "2,b", "1,c", "3,a", "2,b"};
    for (auto it = processStream(flaggedLines, 3); it.hasNext();) {
        flagged.push_back(it.next().fraudulentVoter);
    }
    const std::vector<std::optional<std::string>> expectedFlags = {std::nullopt, std::nullopt, "1", std::nullopt, "2"};
    check(4, flagged == expectedFlags,
          "the stream reports fraud on exactly the offending lines | Got: " + fmt(flagged));

    counter = VoteCounter<std::string, std::string>();
    const std::vector<std::vector<std::string>> tieVotes = {{"1", "x"}, {"2", "y"}, {"3", "y"}, {"4", "x"}};
    for (const auto& vote : tieVotes) {
        counter.cast(vote[0], vote[1]);
    }
    check(5, counter.top() == std::vector<Standing<std::string>>{s("x", 2), s("y", 2)},
          "a tie goes to the candidate who got their first vote earlier | Got: " + fmt(counter.top()));

    check(6, VoteCounter<std::string, std::string>().top().empty(), "before any vote there are no leaders");

    counter = VoteCounter<std::string, std::string>();
    const std::vector<std::vector<std::string>> allTied = {{"1", "a"}, {"2", "b"}, {"3", "c"}, {"4", "d"}};
    for (const auto& vote : allTied) {
        counter.cast(vote[0], vote[1]);
    }
    std::vector<std::string> leaders;
    for (const auto& standing : counter.top()) {
        leaders.push_back(standing.candidate);
    }
    check(7, leaders == std::vector<std::string>{"a", "b", "c"},
          "with all candidates tied, a latecomer does not displace the leaders");

    std::vector<std::string> errors;
    for (const std::string bad : {"1", "1,2,3", ",a", "1,"}) {
        try {
            parseVote(bad);
            errors.push_back(bad);
        } catch (const std::invalid_argument&) {
            // expected
        }
    }
    check(8, errors.empty(), "malformed lines raise IllegalArgumentException | Accepted: " + fmt(errors));

    JavaRandom rng(117);
    std::vector<Vote> votes;
    for (int i = 0; i < 600; ++i) {
        const int32_t voterId = rng.nextInt(400) + 1;  // sequenced: Java evaluates left to right
        const int32_t candidateId = rng.nextInt(12) + 1;
        votes.push_back(Vote{std::to_string(voterId), "c" + std::to_string(candidateId)});
    }
    std::vector<int32_t> bad;
    int32_t frauds = 0;
    {
        TempFolder temp;
        std::string text;
        for (size_t i = 0; i < votes.size(); ++i) {
            text += (i > 0 ? "\n" : "") + votes[i].voter + "," + votes[i].candidate;
        }
        text += "\n\n";
        {
            std::ofstream writer(temp.path, std::ios::binary);
            writer << text;
        }
        int32_t index = 0;
        processFile(temp.path, 3, [&](const Update& update) {
            if (update.fraudulentVoter.has_value()) {
                ++frauds;
            }
            const std::span<const Vote> prefix(votes.data(), static_cast<size_t>(index) + 1);
            if (update.top != topFromScratch(prefix, 3)) {
                bad.push_back(index);
            }
            ++index;
        });
    }
    std::unordered_set<std::string> votersSeen;
    for (const Vote& vote : votes) {
        votersSeen.insert(vote.voter);
    }
    ok = bad.empty() && static_cast<size_t>(frauds) == votes.size() - votersSeen.size() && frauds > 50;
    const std::vector<int32_t> badHead(bad.begin(), bad.begin() + static_cast<std::ptrdiff_t>(std::min<size_t>(3, bad.size())));
    check(9, ok,
          std::format("a 600-vote file read as a stream: after every vote the top 3 equals a recount from scratch, and "
                      "{} repeat votes are flagged | Bad prefixes: {}",
                      frauds, fmt(badHead)));

    try {
        VoteCounter<std::string, std::string> invalid(0);
        check(10, false, "k = 0 | Expected: IllegalArgumentException");
    } catch (const std::invalid_argument&) {
        check(10, true, "k < 1 raises IllegalArgumentException");
    }

    return failures > 0 ? 1 : 0;
}
