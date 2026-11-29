// This problem was asked by Google.
//
// Design a system to crawl and copy all of Wikipedia using a distributed network of machines.
//
// More specifically, suppose your server has access to a set of client machines. Your client machines can execute code you have written to access Wikipedia pages, download and parse their data, and write the results to a database.
//
// Some questions you may want to consider as part of your solution are:
//
// How will you reach as many pages as possible?
// How can you keep track of pages that have already been visited?
// How will you deal with your client machines being blacklisted?
// How can you update your database when Wikipedia pages are added or updated?

#![allow(dead_code)]
#![allow(unused_variables, unused_mut, unused_imports)]

use std::collections::{BTreeSet, HashMap, HashSet, VecDeque};
use std::fmt;

/// Why a fetch failed: the site refused this client (rate limit exceeded or blacklisted), or the page does not
/// exist (any more).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum FetchError {
    Blocked(String),
    NotFound(String),
}

/// A page revision with its outgoing links.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Page {
    pub revision: i32,
    pub links: Vec<String>,
}

/// Answer of a fetch: the page, or NotModified for an unchanged page (Java's NOT_MODIFIED sentinel).
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum FetchResult {
    NotModified,
    Fetched(Page),
}

/// Minimal stand-in for Python's collections.Counter: missing keys read as 0. Keeps insertion order for printing.
pub struct Counter {
    counts: HashMap<String, i32>,
    order: Vec<String>,
}

impl Counter {
    pub fn new() -> Counter {
        Counter { counts: HashMap::new(), order: Vec::new() }
    }

    pub fn increment(&mut self, key: &str) {
        if let Some(v) = self.counts.get_mut(key) {
            *v += 1;
            return;
        }
        self.counts.insert(key.to_string(), 1);
        self.order.push(key.to_string());
    }

    pub fn get(&self, key: &str) -> i32 {
        match self.counts.get(key) {
            Some(v) => *v,
            None => 0,
        }
    }

    pub fn total(&self) -> i32 {
        let mut sum = 0;
        for v in self.counts.values() {
            sum += *v;
        }
        sum
    }
}

impl fmt::Display for Counter {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let mut parts: Vec<String> = Vec::new();
        for key in self.order.iter() {
            parts.push(format!("{}={}", key, self.get(key)));
        }
        write!(f, "{{{}}}", parts.join(", "))
    }
}

/// An in-process stand-in for Wikipedia so the design can be run and tested: pages with a revision number and
/// outgoing links, an optional per-client request limit (clients over it are blacklisted for good), and counters
/// of full downloads. fetch() with the revision the caller already holds acts like an HTTP conditional request
/// (If-None-Match): an unchanged page answers NotModified without sending the body.
pub struct FakeWeb {
    pages: HashMap<String, Page>,
    limit: Option<i32>,
    requests: Counter,
    pub blacklisted: HashSet<String>,
    pub downloads: Counter,
}

impl FakeWeb {
    /// `max_requests_per_client` may be None for no limit.
    pub fn new(links_by_page: &HashMap<String, Vec<String>>, max_requests_per_client: Option<i32>) -> FakeWeb {
        let mut pages: HashMap<String, Page> = HashMap::new();
        for (url, links) in links_by_page.iter() {
            pages.insert(url.clone(), Page { revision: 1, links: links.clone() });
        }
        FakeWeb {
            pages,
            limit: max_requests_per_client,
            requests: Counter::new(),
            blacklisted: HashSet::new(),
            downloads: Counter::new(),
        }
    }

    pub fn add_page(&mut self, url: &str, links: Vec<String>) {
        self.pages.insert(url.to_string(), Page { revision: 1, links });
    }

    pub fn edit_page(&mut self, url: &str, links: Vec<String>) -> Result<(), String> {
        let revision: i32 = match self.pages.get(url) {
            Some(page) => page.revision,
            None => return Err(format!("no such page: {}", url)),
        };
        self.pages.insert(url.to_string(), Page { revision: revision + 1, links });
        Ok(())
    }

    pub fn remove_page(&mut self, url: &str) -> Result<(), String> {
        match self.pages.remove(url) {
            Some(_) => Ok(()),
            None => Err(format!("no such page: {}", url)),
        }
    }

    /// A snapshot of url to links.
    pub fn pages(&self) -> HashMap<String, Vec<String>> {
        let mut snapshot: HashMap<String, Vec<String>> = HashMap::new();
        for (url, page) in self.pages.iter() {
            snapshot.insert(url.clone(), page.links.clone());
        }
        snapshot
    }

    /// Returns the page, or NotModified when known_revision (may be None) is current.
    pub fn fetch(&mut self, client_id: &str, url: &str, known_revision: Option<i32>) -> Result<FetchResult, FetchError> {
        if self.blacklisted.contains(client_id) {
            return Err(FetchError::Blocked(client_id.to_string()));
        }
        self.requests.increment(client_id);
        if let Some(limit) = self.limit {
            if self.requests.get(client_id) > limit {
                self.blacklisted.insert(client_id.to_string());
                return Err(FetchError::Blocked(client_id.to_string()));
            }
        }
        let page: Page = match self.pages.get(url) {
            Some(p) => p.clone(),
            None => return Err(FetchError::NotFound(url.to_string())),
        };
        if let Some(known) = known_revision {
            if page.revision == known {
                return Ok(FetchResult::NotModified);
            }
        }
        self.downloads.increment(url);
        Ok(FetchResult::Fetched(page))
    }
}

// --- SHA-256 (std has none) ---

const SHA256_K: [u32; 64] = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

fn sha256(data: &[u8]) -> [u8; 32] {
    let mut h: [u32; 8] = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ];
    let mut msg: Vec<u8> = data.to_vec();
    let bit_len: u64 = (data.len() as u64).wrapping_mul(8);
    msg.push(0x80);
    while msg.len() % 64 != 56 {
        msg.push(0);
    }
    for i in (0..8).rev() {
        msg.push(((bit_len >> (8 * i)) & 0xff) as u8);
    }
    for chunk in msg.chunks(64) {
        let mut w: [u32; 64] = [0u32; 64];
        for i in 0..16 {
            w[i] = u32::from_be_bytes([chunk[4 * i], chunk[4 * i + 1], chunk[4 * i + 2], chunk[4 * i + 3]]);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16].wrapping_add(s0).wrapping_add(w[i - 7]).wrapping_add(s1);
        }
        let mut a = h[0];
        let mut b = h[1];
        let mut c = h[2];
        let mut d = h[3];
        let mut e = h[4];
        let mut f = h[5];
        let mut g = h[6];
        let mut hh = h[7];
        for i in 0..64 {
            let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ ((!e) & g);
            let t1 = hh
                .wrapping_add(s1)
                .wrapping_add(ch)
                .wrapping_add(SHA256_K[i])
                .wrapping_add(w[i]);
            let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let t2 = s0.wrapping_add(maj);
            hh = g;
            g = f;
            f = e;
            e = d.wrapping_add(t1);
            d = c;
            c = b;
            b = a;
            a = t1.wrapping_add(t2);
        }
        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
        h[5] = h[5].wrapping_add(f);
        h[6] = h[6].wrapping_add(g);
        h[7] = h[7].wrapping_add(hh);
    }
    let mut out: [u8; 32] = [0u8; 32];
    for i in 0..8 {
        let bytes: [u8; 4] = h[i].to_be_bytes();
        for k in 0..4 {
            out[4 * i + k] = bytes[k];
        }
    }
    out
}

/// First 8 bytes of SHA-256("worker|url") as an unsigned 64-bit number (big-endian).
fn score(worker: &str, url: &str) -> u64 {
    let text: String = format!("{}|{}", worker, url);
    let digest: [u8; 32] = sha256(text.as_bytes());
    let mut value: u64 = 0;
    for i in 0..8 {
        value = (value << 8) | (digest[i] as u64);
    }
    value
}

/// The coordinator ("server") of a crawl over a pool of client machines.
///
/// How pages are reached: a breadth-first crawl from seed pages. Every page fetched is parsed for links; each
/// link not yet seen in this pass is queued, so everything reachable by links from the seeds is eventually
/// visited (pages with no incoming links must be added as extra seeds, e.g. from the periodic dump or a category
/// list).
///
/// Splitting the work: each URL has exactly one owner client, chosen by rendezvous (highest-random-weight)
/// hashing: the client whose hash with the URL is largest. Load spreads evenly, no client needs a central lookup,
/// and when a client leaves only ITS URLs move to other clients; URLs owned by the rest do not shuffle (plain
/// hash-mod-N would remap nearly everything).
///
/// Visited tracking: a set of URLs per pass guarantees a page is queued once (so links in cycles do not loop).
/// The database itself records the revision of every stored page, which makes the crawl restartable and is what
/// update detection uses (below). At real scale the set becomes a sharded key-value store or Bloom filter
/// partitioned by the same hash.
///
/// Blacklisting: the coordinator treats a Blocked error as that machine's end: it retires the client, brings in a
/// fresh one (a new machine/IP), re-queues the failed URL and everything that client had pending to the owners
/// the hash now picks, and carries on. Politeness (spacing requests, honouring robots.txt) is what prevents most
/// blocks in the first place; max_replacements stops an endless replace-and-block loop when the site is refusing
/// everyone (crawl returns Err, Java's IllegalStateException).
///
/// Updates: running crawl() again over the existing database is an incremental update. A known page is
/// requested with its stored revision; an unchanged page costs only a cheap NotModified answer and its stored
/// links are reused to keep walking, a changed page is re-downloaded and its new links are followed (that is how
/// newly added pages are found: some page links to them), and a page that has vanished is deleted from the
/// database. (Pages that are no longer reachable from any seed are left in place rather than guessed to be
/// deleted.)
///
/// Rust adaptation: the crawler does not hold the web; crawl() borrows it mutably for the duration of a pass, so
/// the caller can still edit the site and read its counters between passes.
///
/// Time Complexity: O(P + L) fetches and queue operations per pass for P pages and L links
/// Space Complexity: O(P + L) for the database and the visited set
pub struct DistributedCrawler {
    pub database: HashMap<String, Page>, // url -> (revision, links)
    pub workers: Vec<String>,
    pub retired: Vec<String>,
    pub handled: Counter, // pages handled per client, for load checks
    created: usize,
    max_replacements: usize,
}

impl DistributedCrawler {
    pub fn new(worker_count: usize) -> Result<DistributedCrawler, String> {
        DistributedCrawler::with_max_replacements(worker_count, 100)
    }

    pub fn with_max_replacements(worker_count: usize, max_replacements: usize) -> Result<DistributedCrawler, String> {
        if worker_count < 1 {
            return Err("need at least one client machine".to_string());
        }
        let mut crawler = DistributedCrawler {
            database: HashMap::new(),
            workers: Vec::new(),
            retired: Vec::new(),
            handled: Counter::new(),
            created: 0,
            max_replacements,
        };
        for _i in 0..worker_count {
            crawler.new_worker();
        }
        Ok(crawler)
    }

    fn new_worker(&mut self) -> String {
        let worker: String = format!("client-{}", self.created);
        self.created += 1;
        self.workers.push(worker.clone());
        worker
    }

    /// The one client that owns this URL (rendezvous hashing; the first of equal scores wins).
    pub fn owner(&self, url: &str) -> Result<String, String> {
        let mut best: Option<String> = None;
        let mut best_score: u64 = 0;
        for worker in self.workers.iter() {
            let s: u64 = score(worker, url);
            if best.is_none() || s > best_score {
                best = Some(worker.clone());
                best_score = s;
            }
        }
        match best {
            Some(b) => Ok(b),
            None => Err("no client machines".to_string()),
        }
    }

    /// One pass from the seeds. Returns a Counter with the keys downloaded, not_modified, missing, blocked and
    /// replaced. Err when the site keeps blocking new clients (more than max_replacements replacements).
    pub fn crawl(&mut self, web: &mut FakeWeb, seeds: &[String]) -> Result<Counter, String> {
        let mut stats = Counter::new();
        let mut seen: HashSet<String> = HashSet::new();
        let mut queues: HashMap<String, VecDeque<String>> = HashMap::new();
        for worker in self.workers.iter() {
            queues.insert(worker.clone(), VecDeque::new());
        }

        for seed in seeds.iter() {
            self.enqueue(seed, &mut seen, &mut queues)?;
        }

        while any_pending(&queues) {
            let snapshot: Vec<String> = self.workers.clone();
            for worker in snapshot {
                let url: String = match queues.get_mut(&worker) {
                    Some(queue) => match queue.pop_front() {
                        Some(u) => u,
                        None => continue,
                    },
                    None => continue,
                };
                let known: Option<Page> = self.database.get(&url).cloned();
                let known_revision: Option<i32> = match &known {
                    Some(p) => Some(p.revision),
                    None => None,
                };
                let answer: FetchResult = match web.fetch(&worker, &url, known_revision) {
                    Ok(a) => a,
                    Err(FetchError::Blocked(_)) => {
                        stats.increment("blocked");
                        if (stats.get("replaced") as usize) >= self.max_replacements {
                            return Err("the site keeps blocking new clients; giving up".to_string());
                        }
                        let mut pending: Vec<String> = Vec::new();
                        pending.push(url.clone());
                        if let Some(old_queue) = queues.remove(&worker) {
                            for item in old_queue {
                                pending.push(item);
                            }
                        }
                        self.workers.retain(|w| *w != worker);
                        self.retired.push(worker.clone());
                        let replacement: String = self.new_worker();
                        queues.insert(replacement, VecDeque::new());
                        stats.increment("replaced");
                        for item in pending {
                            let owner: String = self.owner(&item)?;
                            if let Some(queue) = queues.get_mut(&owner) {
                                queue.push_back(item);
                            }
                        }
                        continue;
                    }
                    Err(FetchError::NotFound(_)) => {
                        self.database.remove(&url);
                        stats.increment("missing");
                        continue;
                    }
                };
                self.handled.increment(&worker);
                let links: Vec<String> = match answer {
                    FetchResult::NotModified => {
                        stats.increment("not_modified");
                        match &known {
                            Some(k) => k.links.clone(),
                            None => Vec::new(),
                        }
                    }
                    FetchResult::Fetched(page) => {
                        self.database
                            .insert(url.clone(), Page { revision: page.revision, links: page.links.clone() });
                        stats.increment("downloaded");
                        page.links
                    }
                };
                for link in links.iter() {
                    self.enqueue(link, &mut seen, &mut queues)?;
                }
            }
        }
        Ok(stats)
    }

    fn enqueue(
        &self,
        url: &str,
        seen: &mut HashSet<String>,
        queues: &mut HashMap<String, VecDeque<String>>,
    ) -> Result<(), String> {
        if seen.insert(url.to_string()) {
            let owner: String = self.owner(url)?;
            if let Some(queue) = queues.get_mut(&owner) {
                queue.push_back(url.to_string());
            }
        }
        Ok(())
    }
}

fn any_pending(queues: &HashMap<String, VecDeque<String>>) -> bool {
    for queue in queues.values() {
        if !queue.is_empty() {
            return true;
        }
    }
    false
}

// --- Test Suite ---

struct Tester {
    failures: u32,
}

impl Tester {
    fn check(&mut self, number: u32, ok: bool, description: &str) {
        println!("Test {}: {} | {}", number, if ok { "PASS" } else { "FAIL" }, description);
        if !ok {
            self.failures += 1;
        }
    }
}

/// Small deterministic generator (splitmix64) standing in for java.util.Random.
struct Rng {
    state: u64,
}

impl Rng {
    fn new(seed: u64) -> Rng {
        Rng { state: seed }
    }

    fn next_u64(&mut self) -> u64 {
        self.state = self.state.wrapping_add(0x9E3779B97F4A7C15u64);
        let mut z: u64 = self.state;
        z = (z ^ (z >> 30)).wrapping_mul(0xBF58476D1CE4E5B9u64);
        z = (z ^ (z >> 27)).wrapping_mul(0x94D049BB133111EBu64);
        z ^ (z >> 31)
    }

    /// Uniform-ish integer in [0, bound).
    fn next_int(&mut self, bound: usize) -> usize {
        ((self.next_u64() >> 1) % (bound as u64)) as usize
    }
}

fn strs(items: &[&str]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for item in items.iter() {
        out.push(item.to_string());
    }
    out
}

/// Builds the random site; returns it with the page names page-0 .. page-(n-1).
fn make_web(page_count: usize, seed: u64, limit: Option<i32>) -> (FakeWeb, Vec<String>) {
    let mut rng = Rng::new(seed);
    let mut names: Vec<String> = Vec::new();
    for i in 0..page_count {
        names.push(format!("page-{}", i));
    }
    let mut links: HashMap<String, Vec<String>> = HashMap::new();
    for i in 0..page_count {
        let mut chosen: BTreeSet<String> = BTreeSet::new();
        let picks: usize = rng.next_int(4);
        for _k in 0..picks {
            let idx: usize = rng.next_int(names.len());
            chosen.insert(names[idx].clone());
        }
        if i + 1 < page_count {
            chosen.insert(names[i + 1].clone()); // a chain, so everything is reachable from page-0
        }
        let list: Vec<String> = chosen.into_iter().collect();
        links.insert(names[i].clone(), list);
    }
    links.insert("island-a".to_string(), strs(&["island-b"])); // unreachable by links from page-0
    links.insert("island-b".to_string(), strs(&["island-a"]));
    (FakeWeb::new(&links, limit), names)
}

fn reachable(web: &FakeWeb, seeds: &[String]) -> HashSet<String> {
    let pages: HashMap<String, Vec<String>> = web.pages();
    let mut found: HashSet<String> = HashSet::new();
    let mut todo: Vec<String> = seeds.to_vec();
    while let Some(url) = todo.pop() {
        if found.contains(&url) || !pages.contains_key(&url) {
            continue;
        }
        found.insert(url.clone());
        if let Some(links) = pages.get(&url) {
            for link in links.iter() {
                todo.push(link.clone());
            }
        }
    }
    found
}

fn all_downloaded_once(web: &FakeWeb, page_names: &[String]) -> bool {
    for name in page_names.iter() {
        if web.downloads.get(name) != 1 {
            return false;
        }
    }
    true
}

fn key_set(database: &HashMap<String, Page>) -> HashSet<String> {
    let mut keys: HashSet<String> = HashSet::new();
    for k in database.keys() {
        keys.insert(k.clone());
    }
    keys
}

fn main() {
    let mut t = Tester { failures: 0 };

    let (mut web, page_names) = make_web(200, 1, None);
    let mut crawler = DistributedCrawler::new(4).unwrap();
    let mut stats = crawler.crawl(&mut web, &strs(&["page-0"])).unwrap();
    let expected: HashSet<String> = reachable(&web, &strs(&["page-0"]));
    t.check(
        1,
        key_set(&crawler.database) == expected && expected.len() == 200 && stats.get("downloaded") == 200,
        &format!(
            "a crawl from one seed copies every reachable page (200), cycles included | Got: {} stored, {} downloads",
            crawler.database.len(),
            stats.get("downloaded")
        ),
    );

    t.check(
        2,
        all_downloaded_once(&web, &page_names) && !crawler.database.contains_key("island-a"),
        "each page is downloaded exactly once; pages without incoming links are not discovered unless seeded",
    );

    let (mut web_other, _names_other) = make_web(200, 1, None);
    let mut other = DistributedCrawler::new(4).unwrap();
    other.crawl(&mut web_other, &strs(&["page-0", "island-a"])).unwrap();
    t.check(
        3,
        other.database.contains_key("island-a")
            && other.database.contains_key("island-b")
            && other.database.len() == 202,
        "adding the isolated page as a seed reaches its island too",
    );

    let mut share: Vec<f64> = Vec::new();
    let mut min: f64 = f64::MAX;
    let mut max: f64 = 0.0;
    for worker in crawler.workers.iter() {
        let s: f64 = (crawler.handled.get(worker) as f64) / 200.0;
        share.push((s * 100.0).round() / 100.0);
        if s < min {
            min = s;
        }
        if s > max {
            max = s;
        }
    }
    t.check(
        4,
        share.len() == 4 && min > 0.12 && max < 0.40,
        &format!("work is spread over the 4 clients (shares {:?})", share),
    );

    let mut before: HashMap<String, String> = HashMap::new();
    for url in page_names.iter() {
        before.insert(url.clone(), crawler.owner(url).unwrap());
    }
    let removed: String = crawler.workers[0].clone();
    crawler.workers.retain(|w| *w != removed);
    let mut moved: Vec<String> = Vec::new();
    let mut only_removed_moved = true;
    for url in page_names.iter() {
        let after: String = crawler.owner(url).unwrap();
        let was: String = before.get(url).unwrap().clone();
        if was != after {
            moved.push(url.clone());
            only_removed_moved = only_removed_moved && was == removed;
        }
    }
    t.check(
        5,
        !moved.is_empty() && only_removed_moved,
        &format!(
            "removing a client moves only the URLs it owned ({} of 200); every other URL keeps its owner",
            moved.len()
        ),
    );

    let (mut web, page_names) = make_web(200, 2, Some(15));
    let mut crawler = DistributedCrawler::new(4).unwrap();
    let mut stats = crawler.crawl(&mut web, &strs(&["page-0"])).unwrap();
    t.check(
        6,
        key_set(&crawler.database) == reachable(&web, &strs(&["page-0"]))
            && stats.get("replaced") >= 5
            && stats.get("blocked") == stats.get("replaced"),
        &format!(
            "clients blacklisted after 15 requests: the crawl still copies everything, replacing {} blocked machines",
            stats.get("replaced")
        ),
    );

    let mut active_and_retired: HashSet<String> = HashSet::new();
    for w in crawler.workers.iter() {
        if crawler.retired.contains(w) {
            active_and_retired.insert(w.clone());
        }
    }
    let retired_set: HashSet<String> = crawler.retired.iter().cloned().collect();
    t.check(
        7,
        all_downloaded_once(&web, &page_names) && active_and_retired.is_empty() && web.blacklisted == retired_set,
        "a blocked request re-queues its page (no page lost or downloaded twice), and blocked clients never work again",
    );

    let (mut web, _names8) = make_web(30, 3, Some(0));
    let mut small = DistributedCrawler::with_max_replacements(2, 5).unwrap();
    let ok8: bool = small.crawl(&mut web, &strs(&["page-0"])).is_err();
    t.check(
        8,
        ok8,
        "a site that blocks every client makes the crawl give up with an error (IllegalStateException in Java) instead of looping forever",
    );

    let (mut web, _names9) = make_web(120, 4, None);
    let mut crawler = DistributedCrawler::new(3).unwrap();
    crawler.crawl(&mut web, &strs(&["page-0"])).unwrap();
    let snapshot: HashMap<String, Page> = crawler.database.clone();
    let downloads_before: i32 = web.downloads.total();
    let mut stats = crawler.crawl(&mut web, &strs(&["page-0"])).unwrap();
    t.check(
        9,
        stats.get("downloaded") == 0
            && stats.get("not_modified") == 120
            && web.downloads.total() == downloads_before
            && crawler.database == snapshot,
        &format!(
            "re-crawling an unchanged site downloads nothing (120 NOT_MODIFIED answers) and changes nothing | {}",
            stats
        ),
    );

    let mut page10: BTreeSet<String> = BTreeSet::new();
    for link in web.pages().get("page-10").unwrap().iter() {
        page10.insert(link.clone());
    }
    page10.insert("new-article".to_string());
    web.edit_page("page-10", page10.into_iter().collect()).unwrap();
    web.add_page("new-article", strs(&["page-3"]));
    let mut page50: Vec<String> = Vec::new();
    for link in web.pages().get("page-50").unwrap().iter() {
        if link != "page-51" {
            page50.push(link.clone());
        }
    }
    page50.push("page-51".to_string());
    web.edit_page("page-50", page50).unwrap(); // edited, same links
    web.remove_page("page-77").unwrap();
    let before2: i32 = web.downloads.total();
    let mut stats = crawler.crawl(&mut web, &strs(&["page-0"])).unwrap();
    let new_downloads: i32 = web.downloads.total() - before2;
    // Removing page-77 cuts the chain, so how many existing pages stay reachable depends on the random links:
    // every reachable existing page is either downloaded (3 changed or new) or answered NOT_MODIFIED.
    let reachable_existing: i32 = reachable(&web, &strs(&["page-0"])).len() as i32;
    let page10_revision_is_2: bool = match crawler.database.get("page-10") {
        Some(p) => p.revision == 2,
        None => false,
    };
    let ok10: bool = stats.get("downloaded") == 3
        && new_downloads == 3
        && crawler.database.contains_key("new-article")
        && !crawler.database.contains_key("page-77")
        && page10_revision_is_2
        && stats.get("missing") == 1
        && stats.get("not_modified") == reachable_existing - 3;
    t.check(
        10,
        ok10,
        &format!(
            "after 2 edits, 1 new page and 1 deletion, the next pass re-downloads only the 3 changed or new pages, finds the new page through the edited one, and drops the deleted page | {}",
            stats
        ),
    );

    let mut tiny: HashMap<String, Vec<String>> = HashMap::new();
    tiny.insert("a".to_string(), strs(&["b", "ghost"]));
    tiny.insert("b".to_string(), strs(&["a"]));
    let mut web = FakeWeb::new(&tiny, None);
    let mut crawler = DistributedCrawler::new(2).unwrap();
    let mut stats = crawler.crawl(&mut web, &strs(&["a"])).unwrap();
    let ab: HashSet<String> = strs(&["a", "b"]).into_iter().collect();
    t.check(
        11,
        key_set(&crawler.database) == ab && stats.get("missing") == 1 && stats.get("downloaded") == 2,
        &format!("a link to a missing page is counted and skipped, a two-page cycle terminates | {}", stats),
    );

    let mut errors = 0;
    if DistributedCrawler::new(0).is_err() {
        errors += 1;
    }
    t.check(12, errors == 1, "zero client machines is rejected with an error (IllegalArgumentException in Java)");

    if t.failures > 0 {
        std::process::exit(1);
    }
}
