/*
 * This problem was asked by Google.
 *
 * Design a system to crawl and copy all of Wikipedia using a distributed network of machines.
 *
 * More specifically, suppose your server has access to a set of client machines. Your client machines can execute code you have written to access Wikipedia pages, download and parse their data, and write the results to a database.
 *
 * Some questions you may want to consider as part of your solution are:
 *
 * How will you reach as many pages as possible?
 * How can you keep track of pages that have already been visited?
 * How will you deal with your client machines being blacklisted?
 * How can you update your database when Wikipedia pages are added or updated?
 */

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <deque>
#include <format>
#include <iostream>
#include <limits>
#include <memory>
#include <optional>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>

/** The site refused this client (rate limit exceeded or blacklisted). */
struct BlockedError : std::runtime_error {
    explicit BlockedError(const std::string& clientId) : std::runtime_error(clientId) {}
};

/** The page does not exist (any more). */
struct NotFoundError : std::runtime_error {
    explicit NotFoundError(const std::string& url) : std::runtime_error(url) {}
};

/** Java's IllegalStateException (kept distinct from std::invalid_argument, which is a std::logic_error). */
struct IllegalStateException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/** Java's NoSuchElementException. */
struct NoSuchElementException : std::runtime_error {
    using std::runtime_error::runtime_error;
};

/** A page revision with its outgoing links. */
struct Page {
    int32_t revision;
    std::vector<std::string> links;

    bool operator==(const Page&) const = default;
};

/** Answer of a conditional fetch for an unchanged page (compared by identity, like Java's ==). */
static const std::shared_ptr<const Page> NOT_MODIFIED = std::make_shared<const Page>(Page{-1, {}});

/** Minimal stand-in for Python's collections.Counter: missing keys read as 0. Insertion-ordered like LinkedHashMap. */
template <typename K>
class Counter {
public:
    void increment(const K& key) {
        auto found = counts_.find(key);
        if (found == counts_.end()) {
            counts_.emplace(key, 1);
            order_.push_back(key);
        } else {
            found->second++;
        }
    }

    int32_t get(const K& key) const {
        auto found = counts_.find(key);
        return found == counts_.end() ? 0 : found->second;
    }

    int32_t total() const {
        int32_t sum = 0;
        for (const auto& entry : counts_) {
            sum += entry.second;
        }
        return sum;
    }

    /** Java's Map.toString() text, e.g. {not_modified=120}. */
    std::string toString() const {
        std::string out = "{";
        for (size_t i = 0; i < order_.size(); i++) {
            if (i > 0) {
                out += ", ";
            }
            out += std::format("{}={}", order_[i], counts_.at(order_[i]));
        }
        return out + "}";
    }

private:
    std::unordered_map<K, int32_t> counts_;
    std::vector<K> order_;
};

/**
 * An in-process stand-in for Wikipedia so the design can be run and tested: pages with a revision number and
 * outgoing links, an optional per-client request limit (clients over it are blacklisted for good), and counters
 * of full downloads. fetch() with the revision the caller already holds acts like an HTTP conditional request
 * (If-None-Match): an unchanged page answers NOT_MODIFIED without sending the body.
 */
class FakeWeb {
public:
    std::unordered_set<std::string> blacklisted;
    Counter<std::string> downloads;

    /** `maxRequestsPerClient` may be nullopt for no limit. */
    explicit FakeWeb(const std::unordered_map<std::string, std::vector<std::string>>& linksByPage,
                     std::optional<int32_t> maxRequestsPerClient = std::nullopt)
        : limit_(maxRequestsPerClient) {
        for (const auto& entry : linksByPage) {
            pages_.insert_or_assign(entry.first, Page{1, entry.second});
        }
    }

    void addPage(const std::string& url, const std::vector<std::string>& links) {
        pages_.insert_or_assign(url, Page{1, links});
    }

    void editPage(const std::string& url, const std::vector<std::string>& links) {
        auto found = pages_.find(url);
        if (found == pages_.end()) {
            throw NoSuchElementException(url);
        }
        int32_t revision = found->second.revision + 1;
        pages_.insert_or_assign(url, Page{revision, links});
    }

    void removePage(const std::string& url) {
        if (pages_.erase(url) == 0) {
            throw NoSuchElementException(url);
        }
    }

    /** A snapshot of url to links. */
    std::unordered_map<std::string, std::vector<std::string>> pages() const {
        std::unordered_map<std::string, std::vector<std::string>> snapshot;
        for (const auto& entry : pages_) {
            snapshot.emplace(entry.first, entry.second.links);
        }
        return snapshot;
    }

    /** Returns the page, or NOT_MODIFIED when knownRevision (may be nullopt) is current. */
    std::shared_ptr<const Page> fetch(const std::string& clientId, const std::string& url,
                                      std::optional<int32_t> knownRevision) {
        if (blacklisted.contains(clientId)) {
            throw BlockedError(clientId);
        }
        requests_.increment(clientId);
        if (limit_ && requests_.get(clientId) > *limit_) {
            blacklisted.insert(clientId);
            throw BlockedError(clientId);
        }
        auto found = pages_.find(url);
        if (found == pages_.end()) {
            throw NotFoundError(url);
        }
        const Page& page = found->second;
        if (knownRevision && page.revision == *knownRevision) {
            return NOT_MODIFIED;
        }
        downloads.increment(url);
        return std::make_shared<const Page>(Page{page.revision, page.links});
    }

private:
    std::unordered_map<std::string, Page> pages_;
    std::optional<int32_t> limit_;
    Counter<std::string> requests_;
};

namespace {

/** Minimal SHA-256 (replaces Java's MessageDigest). */
std::array<uint8_t, 32> sha256(const std::string& message) {
    static constexpr std::array<uint32_t, 64> kRound = {
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2};
    std::array<uint32_t, 8> h = {0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
                                 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19};
    auto rotr = [](uint32_t x, unsigned n) { return (x >> n) | (x << (32U - n)); };

    std::vector<uint8_t> data(message.begin(), message.end());
    uint64_t bitLength = static_cast<uint64_t>(data.size()) * 8U;
    data.push_back(0x80);
    while (data.size() % 64 != 56) {
        data.push_back(0);
    }
    for (int shift = 56; shift >= 0; shift -= 8) {
        data.push_back(static_cast<uint8_t>(bitLength >> shift));
    }

    for (size_t offset = 0; offset < data.size(); offset += 64) {
        std::array<uint32_t, 64> w{};
        for (size_t i = 0; i < 16; i++) {
            w[i] = (static_cast<uint32_t>(data[offset + 4 * i]) << 24) | (static_cast<uint32_t>(data[offset + 4 * i + 1]) << 16)
                   | (static_cast<uint32_t>(data[offset + 4 * i + 2]) << 8) | static_cast<uint32_t>(data[offset + 4 * i + 3]);
        }
        for (size_t i = 16; i < 64; i++) {
            uint32_t s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >> 3);
            uint32_t s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16] + s0 + w[i - 7] + s1;
        }
        std::array<uint32_t, 8> v = h;
        for (size_t i = 0; i < 64; i++) {
            uint32_t s1 = rotr(v[4], 6) ^ rotr(v[4], 11) ^ rotr(v[4], 25);
            uint32_t ch = (v[4] & v[5]) ^ (~v[4] & v[6]);
            uint32_t t1 = v[7] + s1 + ch + kRound[i] + w[i];
            uint32_t s0 = rotr(v[0], 2) ^ rotr(v[0], 13) ^ rotr(v[0], 22);
            uint32_t maj = (v[0] & v[1]) ^ (v[0] & v[2]) ^ (v[1] & v[2]);
            uint32_t t2 = s0 + maj;
            v[7] = v[6];
            v[6] = v[5];
            v[5] = v[4];
            v[4] = v[3] + t1;
            v[3] = v[2];
            v[2] = v[1];
            v[1] = v[0];
            v[0] = t1 + t2;
        }
        for (size_t i = 0; i < 8; i++) {
            h[i] += v[i];
        }
    }

    std::array<uint8_t, 32> digest{};
    for (size_t i = 0; i < 8; i++) {
        digest[4 * i] = static_cast<uint8_t>(h[i] >> 24);
        digest[4 * i + 1] = static_cast<uint8_t>(h[i] >> 16);
        digest[4 * i + 2] = static_cast<uint8_t>(h[i] >> 8);
        digest[4 * i + 3] = static_cast<uint8_t>(h[i]);
    }
    return digest;
}

/** First 8 bytes of SHA-256("worker|url") as an unsigned 64-bit number (a uint64_t, so it compares unsigned). */
uint64_t score(const std::string& worker, const std::string& url) {
    std::array<uint8_t, 32> digest = sha256(worker + "|" + url);
    uint64_t value = 0;
    for (size_t i = 0; i < 8; i++) {
        value = (value << 8) | digest[i];
    }
    return value;
}

}  // namespace

/**
 * The coordinator ("server") of a crawl over a pool of client machines.
 *
 * How pages are reached: a breadth-first crawl from seed pages. Every page fetched is parsed for links; each
 * link not yet seen in this pass is queued, so everything reachable by links from the seeds is eventually
 * visited (pages with no incoming links must be added as extra seeds, e.g. from the periodic dump or a category
 * list).
 *
 * Splitting the work: each URL has exactly one owner client, chosen by rendezvous (highest-random-weight)
 * hashing: the client whose hash with the URL is largest. Load spreads evenly, no client needs a central lookup,
 * and when a client leaves only ITS URLs move to other clients; URLs owned by the rest do not shuffle (plain
 * hash-mod-N would remap nearly everything).
 *
 * Visited tracking: a set of URLs per pass guarantees a page is queued once (so links in cycles do not loop).
 * The database itself records the revision of every stored page, which makes the crawl restartable and is what
 * update detection uses (below). At real scale the set becomes a sharded key-value store or Bloom filter
 * partitioned by the same hash.
 *
 * Blacklisting: the coordinator treats BlockedError as that machine's end: it retires the client, brings in a
 * fresh one (a new machine/IP), re-queues the failed URL and everything that client had pending to the owners
 * the hash now picks, and carries on. Politeness (spacing requests, honouring robots.txt) is what prevents most
 * blocks in the first place; maxReplacements stops an endless replace-and-block loop when the site is refusing
 * everyone (IllegalStateException).
 *
 * Updates: running crawl() again over the existing database is an incremental update. A known page is
 * requested with its stored revision; an unchanged page costs only a cheap NOT_MODIFIED answer and its stored
 * links are reused to keep walking, a changed page is re-downloaded and its new links are followed (that is how
 * newly added pages are found: some page links to them), and a page that has vanished is deleted from the
 * database. (Pages that are no longer reachable from any seed are left in place rather than guessed to be
 * deleted.)
 *
 * Time Complexity: O(P + L) fetches and queue operations per pass for P pages and L links
 * Space Complexity: O(P + L) for the database and the visited set
 */
class DistributedCrawler {
public:
    std::shared_ptr<FakeWeb> web;
    std::unordered_map<std::string, Page> database;     // url -> (revision, links)
    std::vector<std::string> workers;
    std::vector<std::string> retired;
    Counter<std::string> handled;                       // pages handled per client, for load checks

    DistributedCrawler(std::shared_ptr<FakeWeb> webToCrawl, int32_t workerCount, int32_t maxReplacementsAllowed = 100)
        : web(std::move(webToCrawl)), maxReplacements_(maxReplacementsAllowed) {
        if (workerCount < 1) {
            throw std::invalid_argument("need at least one client machine");
        }
        for (int32_t i = 0; i < workerCount; i++) {
            newWorker();
        }
    }

    /** The one client that owns this URL (rendezvous hashing; the first of equal scores wins). */
    std::string owner(const std::string& url) const {
        const std::string* best = nullptr;
        uint64_t bestScore = 0;
        for (const std::string& worker : workers) {
            uint64_t s = score(worker, url);
            if (best == nullptr || s > bestScore) {
                best = &worker;
                bestScore = s;
            }
        }
        if (best == nullptr) {
            throw IllegalStateException("no client machines");
        }
        return *best;
    }

    /**
     * One pass from the seeds. Returns a Counter with the keys downloaded, not_modified, missing, blocked and
     * replaced.
     */
    Counter<std::string> crawl(const std::vector<std::string>& seeds) {
        Counter<std::string> stats;
        std::unordered_set<std::string> seen;
        std::unordered_map<std::string, std::deque<std::string>> queues;
        for (const std::string& worker : workers) {
            queues.emplace(worker, std::deque<std::string>());
        }

        for (const std::string& seed : seeds) {
            enqueue(seed, seen, queues);
        }

        while (anyPending(queues)) {
            for (const std::string& worker : std::vector<std::string>(workers)) {
                std::deque<std::string>& queue = queues.at(worker);
                if (queue.empty()) {
                    continue;
                }
                std::string url = queue.front();
                queue.pop_front();
                std::optional<Page> known;
                auto inDatabase = database.find(url);
                if (inDatabase != database.end()) {
                    known = inDatabase->second;
                }
                std::shared_ptr<const Page> answer;
                try {
                    answer = web->fetch(worker, url, known ? std::optional<int32_t>(known->revision) : std::nullopt);
                } catch (const BlockedError&) {
                    stats.increment("blocked");
                    if (stats.get("replaced") >= maxReplacements_) {
                        throw IllegalStateException("the site keeps blocking new clients; giving up");
                    }
                    std::vector<std::string> pending;
                    pending.push_back(url);
                    for (std::string& item : queues.at(worker)) {
                        pending.push_back(std::move(item));
                    }
                    queues.erase(worker);
                    workers.erase(std::find(workers.begin(), workers.end(), worker));
                    retired.push_back(worker);
                    queues.emplace(newWorker(), std::deque<std::string>());
                    stats.increment("replaced");
                    for (const std::string& item : pending) {
                        queues.at(owner(item)).push_back(item);
                    }
                    continue;
                } catch (const NotFoundError&) {
                    database.erase(url);
                    stats.increment("missing");
                    continue;
                }
                handled.increment(worker);
                std::vector<std::string> links;
                if (answer == NOT_MODIFIED) {
                    stats.increment("not_modified");
                    links = known->links;
                } else {
                    links = answer->links;
                    database.insert_or_assign(url, Page{answer->revision, links});
                    stats.increment("downloaded");
                }
                for (const std::string& link : links) {
                    enqueue(link, seen, queues);
                }
            }
        }
        return stats;
    }

private:
    int32_t created_ = 0;
    int32_t maxReplacements_;

    std::string newWorker() {
        std::string worker = "client-" + std::to_string(created_);
        created_++;
        workers.push_back(worker);
        return worker;
    }

    void enqueue(const std::string& url, std::unordered_set<std::string>& seen,
                 std::unordered_map<std::string, std::deque<std::string>>& queues) const {
        if (seen.insert(url).second) {
            queues.at(owner(url)).push_back(url);
        }
    }

    static bool anyPending(const std::unordered_map<std::string, std::deque<std::string>>& queues) {
        for (const auto& entry : queues) {
            if (!entry.second.empty()) {
                return true;
            }
        }
        return false;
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

/** Exact port of java.util.Random (48-bit LCG) so the seeded streams match Java. */
class JavaRandom {
public:
    explicit JavaRandom(int64_t seed) : seed_((static_cast<uint64_t>(seed) ^ kMultiplier) & kMask) {}

    int32_t nextInt(int32_t bound) {
        if (bound <= 0) {
            throw std::invalid_argument("bound must be positive");
        }
        int32_t r = next(31);
        int32_t m = bound - 1;
        if ((bound & m) == 0) {
            r = static_cast<int32_t>((static_cast<int64_t>(bound) * static_cast<int64_t>(r)) >> 31);
        } else {
            int32_t u = r;
            for (;;) {
                r = u % bound;
                // Java: u - r + m < 0 (int overflow wraps), done on uint32_t
                uint32_t t = static_cast<uint32_t>(u) - static_cast<uint32_t>(r) + static_cast<uint32_t>(m);
                if (static_cast<int32_t>(t) >= 0) {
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

static std::vector<std::string> names;

static std::shared_ptr<FakeWeb> makeWeb(int32_t pageCount, int64_t seed, std::optional<int32_t> limit) {
    JavaRandom rng(seed);
    names.clear();
    for (int32_t i = 0; i < pageCount; i++) {
        names.push_back("page-" + std::to_string(i));
    }
    std::unordered_map<std::string, std::vector<std::string>> links;
    for (int32_t i = 0; i < pageCount; i++) {
        std::set<std::string> chosen;
        int32_t picks = rng.nextInt(4);
        for (int32_t k = 0; k < picks; k++) {
            chosen.insert(names[static_cast<size_t>(rng.nextInt(static_cast<int32_t>(names.size())))]);
        }
        if (i + 1 < pageCount) {
            chosen.insert(names[static_cast<size_t>(i) + 1]);               // a chain, so everything is reachable from page-0
        }
        links[names[static_cast<size_t>(i)]] = std::vector<std::string>(chosen.begin(), chosen.end());
    }
    links["island-a"] = {"island-b"};         // unreachable by links from page-0
    links["island-b"] = {"island-a"};
    return std::make_shared<FakeWeb>(links, limit);
}

static std::unordered_set<std::string> reachable(const FakeWeb& web, const std::vector<std::string>& seeds) {
    std::unordered_map<std::string, std::vector<std::string>> pages = web.pages();
    std::unordered_set<std::string> found;
    std::deque<std::string> todo(seeds.begin(), seeds.end());
    while (!todo.empty()) {
        std::string url = todo.front();   // ArrayDeque.pop() takes from the front; push() adds to the front
        todo.pop_front();
        if (found.contains(url) || !pages.contains(url)) {
            continue;
        }
        found.insert(url);
        for (const std::string& link : pages.at(url)) {
            todo.push_front(link);
        }
    }
    return found;
}

static bool allDownloadedOnce(const FakeWeb& web, const std::vector<std::string>& pageNames) {
    for (const std::string& name : pageNames) {
        if (web.downloads.get(name) != 1) {
            return false;
        }
    }
    return true;
}

static std::unordered_set<std::string> keysOf(const std::unordered_map<std::string, Page>& database) {
    std::unordered_set<std::string> keys;
    for (const auto& entry : database) {
        keys.insert(entry.first);
    }
    return keys;
}

/** Java's Double.toString for the small positive values printed here (always shows a fractional part). */
static std::string javaDouble(double value) {
    std::string text = std::format("{}", value);
    if (text.find('.') == std::string::npos) {
        text += ".0";
    }
    return text;
}

int main() {
    std::shared_ptr<FakeWeb> web = makeWeb(200, 1, std::nullopt);
    std::vector<std::string> pageNames = names;
    auto crawler = std::make_unique<DistributedCrawler>(web, 4);
    Counter<std::string> stats = crawler->crawl({"page-0"});
    std::unordered_set<std::string> expected = reachable(*web, {"page-0"});
    check(1, keysOf(crawler->database) == expected && expected.size() == 200 && stats.get("downloaded") == 200,
          std::format("a crawl from one seed copies every reachable page (200), cycles included | Got: {} stored, {} downloads",
                      crawler->database.size(), stats.get("downloaded")));

    check(2, allDownloadedOnce(*web, pageNames) && !crawler->database.contains("island-a"),
          "each page is downloaded exactly once; pages without incoming links are not discovered unless seeded");

    DistributedCrawler other(makeWeb(200, 1, std::nullopt), 4);
    other.crawl({"page-0", "island-a"});
    check(3, other.database.contains("island-a") && other.database.contains("island-b") && other.database.size() == 202,
          "adding the isolated page as a seed reaches its island too");

    std::vector<double> share;
    double min = std::numeric_limits<double>::max();
    double max = 0;
    for (const std::string& worker : crawler->workers) {
        double s = crawler->handled.get(worker) / 200.0;
        share.push_back(std::floor(s * 100 + 0.5) / 100.0);   // Math.round(s * 100) / 100.0
        min = std::min(min, s);
        max = std::max(max, s);
    }
    std::string shareText = "[";
    for (size_t i = 0; i < share.size(); i++) {
        shareText += (i > 0 ? ", " : "") + javaDouble(share[i]);
    }
    shareText += "]";
    check(4, share.size() == 4 && min > 0.12 && max < 0.40,
          "work is spread over the 4 clients (shares " + shareText + ")");

    std::unordered_map<std::string, std::string> before;
    for (const std::string& url : pageNames) {
        before[url] = crawler->owner(url);
    }
    std::string removed = crawler->workers[0];
    crawler->workers.erase(std::find(crawler->workers.begin(), crawler->workers.end(), removed));
    std::vector<std::string> moved;
    bool onlyRemovedMoved = true;
    for (const std::string& url : pageNames) {
        std::string after = crawler->owner(url);
        if (before.at(url) != after) {
            moved.push_back(url);
            onlyRemovedMoved = onlyRemovedMoved && before.at(url) == removed;
        }
    }
    check(5, !moved.empty() && onlyRemovedMoved,
          std::format("removing a client moves only the URLs it owned ({} of 200); every other URL keeps its owner",
                      moved.size()));

    web = makeWeb(200, 2, 15);
    pageNames = names;
    crawler = std::make_unique<DistributedCrawler>(web, 4);
    stats = crawler->crawl({"page-0"});
    check(6, keysOf(crawler->database) == reachable(*web, {"page-0"}) && stats.get("replaced") >= 5
                 && stats.get("blocked") == stats.get("replaced"),
          std::format("clients blacklisted after 15 requests: the crawl still copies everything, replacing {} blocked machines",
                      stats.get("replaced")));

    std::unordered_set<std::string> activeAndRetired;
    for (const std::string& worker : crawler->workers) {
        if (std::find(crawler->retired.begin(), crawler->retired.end(), worker) != crawler->retired.end()) {
            activeAndRetired.insert(worker);
        }
    }
    check(7, allDownloadedOnce(*web, pageNames) && activeAndRetired.empty()
                 && web->blacklisted == std::unordered_set<std::string>(crawler->retired.begin(), crawler->retired.end()),
          "a blocked request re-queues its page (no page lost or downloaded twice), and blocked clients never work again");

    web = makeWeb(30, 3, 0);
    bool ok = false;
    try {
        DistributedCrawler(web, 2, 5).crawl({"page-0"});
        ok = false;
    } catch (const IllegalStateException&) {
        ok = true;
    }
    check(8, ok, "a site that blocks every client makes the crawl give up with IllegalStateException instead of looping forever");

    web = makeWeb(120, 4, std::nullopt);
    crawler = std::make_unique<DistributedCrawler>(web, 3);
    crawler->crawl({"page-0"});
    std::unordered_map<std::string, Page> snapshot = crawler->database;
    int32_t downloadsBefore = web->downloads.total();
    stats = crawler->crawl({"page-0"});
    check(9, stats.get("downloaded") == 0 && stats.get("not_modified") == 120 && web->downloads.total() == downloadsBefore
                 && crawler->database == snapshot,
          "re-crawling an unchanged site downloads nothing (120 NOT_MODIFIED answers) and changes nothing | "
              + stats.toString());

    std::vector<std::string> page10Links = web->pages().at("page-10");
    std::set<std::string> page10(page10Links.begin(), page10Links.end());
    page10.insert("new-article");
    web->editPage("page-10", std::vector<std::string>(page10.begin(), page10.end()));
    web->addPage("new-article", {"page-3"});
    std::vector<std::string> page50;
    for (const std::string& link : web->pages().at("page-50")) {
        if (link != "page-51") {
            page50.push_back(link);
        }
    }
    page50.push_back("page-51");
    web->editPage("page-50", page50);                          // edited, same links
    web->removePage("page-77");
    int32_t before2 = web->downloads.total();
    stats = crawler->crawl({"page-0"});
    int32_t newDownloads = web->downloads.total() - before2;
    // Removing page-77 cuts the chain, so how many existing pages stay reachable depends on the random links:
    // every reachable existing page is either downloaded (3 changed or new) or answered NOT_MODIFIED.
    int32_t reachableExisting = static_cast<int32_t>(reachable(*web, {"page-0"}).size());
    ok = stats.get("downloaded") == 3 && newDownloads == 3 && crawler->database.contains("new-article")
         && !crawler->database.contains("page-77") && crawler->database.at("page-10").revision == 2
         && stats.get("missing") == 1 && stats.get("not_modified") == reachableExisting - 3;
    check(10, ok,
          "after 2 edits, 1 new page and 1 deletion, the next pass re-downloads only the 3 changed or new pages, "
          "finds the new page through the edited one, and drops the deleted page | " + stats.toString());

    web = std::make_shared<FakeWeb>(std::unordered_map<std::string, std::vector<std::string>>{
        {"a", {"b", "ghost"}}, {"b", {"a"}}});
    crawler = std::make_unique<DistributedCrawler>(web, 2);
    stats = crawler->crawl({"a"});
    check(11, keysOf(crawler->database) == std::unordered_set<std::string>{"a", "b"} && stats.get("missing") == 1
                  && stats.get("downloaded") == 2,
          "a link to a missing page is counted and skipped, a two-page cycle terminates | " + stats.toString());

    int errors = 0;
    try {
        DistributedCrawler(web, 0);
    } catch (const std::invalid_argument&) {
        errors++;
    }
    check(12, errors == 1, "zero client machines raises IllegalArgumentException");

    return failures > 0 ? 1 : 0;
}
