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

"use strict";

const { createHash } = require("node:crypto");
const { isDeepStrictEqual } = require("node:util");

/** The site refused this client (rate limit exceeded or blacklisted). */
class BlockedError extends Error {
  constructor(clientId) {
    super(clientId);
    this.name = "BlockedError";
  }
}

/** The page does not exist (any more). */
class NotFoundError extends Error {
  constructor(url) {
    super(url);
    this.name = "NotFoundError";
  }
}

/** Java's NoSuchElementException. */
class NoSuchElementError extends Error {
  constructor(message) {
    super(message);
    this.name = "NoSuchElementError";
  }
}

/** A page revision with its outgoing links. */
class Page {
  constructor(revision, links) {
    this.revision = revision;
    this.links = links;
  }
}

/** Answer of a conditional fetch for an unchanged page (compared by identity). */
const NOT_MODIFIED = new Page(-1, []);

/** Minimal stand-in for Python's collections.Counter: missing keys read as 0. */
class Counter {
  constructor() {
    this.counts = new Map();
  }

  increment(key) {
    this.counts.set(key, (this.counts.get(key) ?? 0) + 1);
  }

  get(key) {
    return this.counts.get(key) ?? 0;
  }

  total() {
    let sum = 0;
    for (const value of this.counts.values()) {
      sum += value;
    }
    return sum;
  }

  toString() {
    return "{" + [...this.counts].map(([k, v]) => `${k}=${v}`).join(", ") + "}";
  }
}

/** Small FIFO queue: array plus head index, so removing from the front is O(1) (no shift()). */
class Deque {
  constructor() {
    this.items = [];
    this.head = 0;
  }

  addLast(item) {
    this.items.push(item);
  }

  pollFirst() {
    const item = this.items[this.head++];
    if (this.head > 1024 && this.head * 2 > this.items.length) {
      this.items = this.items.slice(this.head);
      this.head = 0;
    }
    return item;
  }

  isEmpty() {
    return this.head >= this.items.length;
  }

  /** The remaining items in queue order. */
  toArray() {
    return this.items.slice(this.head);
  }
}

/**
 * An in-process stand-in for Wikipedia so the design can be run and tested: pages with a revision number and
 * outgoing links, an optional per-client request limit (clients over it are blacklisted for good), and counters
 * of full downloads. fetch() with the revision the caller already holds acts like an HTTP conditional request
 * (If-None-Match): an unchanged page answers NOT_MODIFIED without sending the body.
 */
class FakeWeb {
  /** linksByPage is a Map (url -> array of links); maxRequestsPerClient may be null for no limit. */
  constructor(linksByPage, maxRequestsPerClient = null) {
    this.pagesByUrl = new Map();
    this.limit = maxRequestsPerClient;
    this.requests = new Counter();
    this.blacklisted = new Set();
    this.downloads = new Counter();
    for (const [url, links] of linksByPage) {
      this.pagesByUrl.set(url, new Page(1, [...links]));
    }
  }

  addPage(url, links) {
    this.pagesByUrl.set(url, new Page(1, [...links]));
  }

  editPage(url, links) {
    const page = this.pagesByUrl.get(url);
    if (page === undefined) {
      throw new NoSuchElementError(url);
    }
    this.pagesByUrl.set(url, new Page(page.revision + 1, [...links]));
  }

  removePage(url) {
    if (!this.pagesByUrl.delete(url)) {
      throw new NoSuchElementError(url);
    }
  }

  /** A snapshot of url to links. */
  pages() {
    const snapshot = new Map();
    for (const [url, page] of this.pagesByUrl) {
      snapshot.set(url, page.links);
    }
    return snapshot;
  }

  /** Returns the page, or NOT_MODIFIED when knownRevision (may be null) is current. */
  fetch(clientId, url, knownRevision) {
    if (this.blacklisted.has(clientId)) {
      throw new BlockedError(clientId);
    }
    this.requests.increment(clientId);
    if (this.limit !== null && this.requests.get(clientId) > this.limit) {
      this.blacklisted.add(clientId);
      throw new BlockedError(clientId);
    }
    const page = this.pagesByUrl.get(url);
    if (page === undefined) {
      throw new NotFoundError(url);
    }
    if (knownRevision !== null && page.revision === knownRevision) {
      return NOT_MODIFIED;
    }
    this.downloads.increment(url);
    return new Page(page.revision, [...page.links]);
  }
}

/** First 8 bytes of SHA-256("worker|url") as an unsigned 64-bit number (BigInt, so comparison is exact). */
function score(worker, url) {
  const digest = createHash("sha256").update(`${worker}|${url}`, "utf8").digest();
  return digest.readBigUInt64BE(0);
}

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
 * everyone (Error, Java's IllegalStateException).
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
  constructor(web, workerCount, maxReplacements = 100) {
    if (workerCount < 1) {
      throw new RangeError("need at least one client machine");
    }
    this.web = web;
    this.database = new Map(); // url -> Page(revision, links)
    this.workers = [];
    this.retired = [];
    this.handled = new Counter(); // pages handled per client, for load checks
    this.created = 0;
    this.maxReplacements = maxReplacements;
    for (let i = 0; i < workerCount; i++) {
      this.newWorker();
    }
  }

  newWorker() {
    const worker = `client-${this.created}`;
    this.created++;
    this.workers.push(worker);
    return worker;
  }

  /** The one client that owns this URL (rendezvous hashing; the first of equal scores wins). */
  owner(url) {
    let best = null;
    let bestScore = 0n;
    for (const worker of this.workers) {
      const s = score(worker, url);
      if (best === null || s > bestScore) {
        best = worker;
        bestScore = s;
      }
    }
    if (best === null) {
      throw new Error("no client machines");
    }
    return best;
  }

  /**
   * One pass from the seeds. Returns a Counter with the keys downloaded, not_modified, missing, blocked and
   * replaced.
   */
  crawl(seeds) {
    const stats = new Counter();
    const seen = new Set();
    const queues = new Map();
    for (const worker of this.workers) {
      queues.set(worker, new Deque());
    }

    for (const seed of seeds) {
      this.enqueue(seed, seen, queues);
    }

    while (DistributedCrawler.anyPending(queues)) {
      for (const worker of [...this.workers]) {
        const queue = queues.get(worker);
        if (queue.isEmpty()) {
          continue;
        }
        const url = queue.pollFirst();
        const known = this.database.get(url) ?? null;
        let answer;
        try {
          answer = this.web.fetch(worker, url, known !== null ? known.revision : null);
        } catch (e) {
          if (e instanceof BlockedError) {
            stats.increment("blocked");
            if (stats.get("replaced") >= this.maxReplacements) {
              throw new Error("the site keeps blocking new clients; giving up");
            }
            const pending = [url, ...queues.get(worker).toArray()];
            queues.delete(worker);
            this.workers.splice(this.workers.indexOf(worker), 1);
            this.retired.push(worker);
            queues.set(this.newWorker(), new Deque());
            stats.increment("replaced");
            for (const item of pending) {
              queues.get(this.owner(item)).addLast(item);
            }
            continue;
          }
          if (e instanceof NotFoundError) {
            this.database.delete(url);
            stats.increment("missing");
            continue;
          }
          throw e;
        }
        this.handled.increment(worker);
        let links;
        if (answer === NOT_MODIFIED) {
          stats.increment("not_modified");
          links = known.links;
        } else {
          links = answer.links;
          this.database.set(url, new Page(answer.revision, links));
          stats.increment("downloaded");
        }
        for (const link of links) {
          this.enqueue(link, seen, queues);
        }
      }
    }
    return stats;
  }

  enqueue(url, seen, queues) {
    if (!seen.has(url)) {
      seen.add(url);
      queues.get(this.owner(url)).addLast(url);
    }
  }

  static anyPending(queues) {
    for (const queue of queues.values()) {
      if (!queue.isEmpty()) {
        return true;
      }
    }
    return false;
  }
}

// --- Test Suite ---

let failures = 0;
function check(number, ok, description) {
  console.log(`Test ${number}: ${ok ? "PASS" : "FAIL"} | ${description}`);
  if (!ok) failures++;
}

/** True if fn throws an instance of ErrorClass. */
function throwsError(fn, ErrorClass) {
  try {
    fn();
    return false;
  } catch (e) {
    return e instanceof ErrorClass;
  }
}

/** Small seeded PRNG (mulberry32); Java's Random(seed) stream cannot be reproduced. */
class SeededRandom {
  constructor(seed) {
    this.state = seed >>> 0;
  }

  nextDouble() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(bound) {
    return Math.floor(this.nextDouble() * bound);
  }

  nextBoolean() {
    return this.nextDouble() < 0.5;
  }
}

function setsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const x of a) {
    if (!b.has(x)) return false;
  }
  return true;
}

let names;

function makeWeb(pageCount, seed, limit) {
  const rng = new SeededRandom(seed);
  names = [];
  for (let i = 0; i < pageCount; i++) {
    names.push(`page-${i}`);
  }
  const links = new Map();
  for (let i = 0; i < pageCount; i++) {
    const chosen = new Set();
    const picks = rng.nextInt(4);
    for (let k = 0; k < picks; k++) {
      chosen.add(names[rng.nextInt(names.length)]);
    }
    if (i + 1 < pageCount) {
      chosen.add(names[i + 1]); // a chain, so everything is reachable from page-0
    }
    links.set(names[i], [...chosen].sort()); // sorted like a TreeSet (strings: default order is fine)
  }
  links.set("island-a", ["island-b"]); // unreachable by links from page-0
  links.set("island-b", ["island-a"]);
  return new FakeWeb(links, limit);
}

function reachable(web, seeds) {
  const pages = web.pages();
  const found = new Set();
  const todo = [...seeds].reverse(); // stack: pop() from the end yields seeds in order
  while (todo.length > 0) {
    const url = todo.pop();
    if (found.has(url) || !pages.has(url)) {
      continue;
    }
    found.add(url);
    for (const link of pages.get(url)) {
      todo.push(link);
    }
  }
  return found;
}

function allDownloadedOnce(web, pageNames) {
  for (const name of pageNames) {
    if (web.downloads.get(name) !== 1) {
      return false;
    }
  }
  return true;
}

function runTests() {
  let web = makeWeb(200, 1, null);
  let pageNames = names;
  let crawler = new DistributedCrawler(web, 4);
  let stats = crawler.crawl(["page-0"]);
  const expected = reachable(web, ["page-0"]);
  check(
    1,
    setsEqual(new Set(crawler.database.keys()), expected) && expected.size === 200 && stats.get("downloaded") === 200,
    `a crawl from one seed copies every reachable page (200), cycles included | Got: ${crawler.database.size} ` +
      `stored, ${stats.get("downloaded")} downloads`,
  );

  check(
    2,
    allDownloadedOnce(web, pageNames) && !crawler.database.has("island-a"),
    "each page is downloaded exactly once; pages without incoming links are not discovered unless seeded",
  );

  const other = new DistributedCrawler(makeWeb(200, 1, null), 4);
  other.crawl(["page-0", "island-a"]);
  check(
    3,
    other.database.has("island-a") && other.database.has("island-b") && other.database.size === 202,
    "adding the isolated page as a seed reaches its island too",
  );

  const share = [];
  let min = Number.MAX_VALUE;
  let max = 0;
  for (const worker of crawler.workers) {
    const s = crawler.handled.get(worker) / 200.0;
    share.push(Math.round(s * 100) / 100.0);
    min = Math.min(min, s);
    max = Math.max(max, s);
  }
  check(4, share.length === 4 && min > 0.12 && max < 0.4, `work is spread over the 4 clients (shares [${share.join(", ")}])`);

  const before = new Map();
  for (const url of pageNames) {
    before.set(url, crawler.owner(url));
  }
  const removed = crawler.workers[0];
  crawler.workers.splice(crawler.workers.indexOf(removed), 1);
  const moved = [];
  let onlyRemovedMoved = true;
  for (const url of pageNames) {
    const after = crawler.owner(url);
    if (before.get(url) !== after) {
      moved.push(url);
      onlyRemovedMoved = onlyRemovedMoved && before.get(url) === removed;
    }
  }
  check(
    5,
    moved.length > 0 && onlyRemovedMoved,
    `removing a client moves only the URLs it owned (${moved.length} of 200); every other URL keeps its owner`,
  );

  web = makeWeb(200, 2, 15);
  pageNames = names;
  crawler = new DistributedCrawler(web, 4);
  stats = crawler.crawl(["page-0"]);
  check(
    6,
    setsEqual(new Set(crawler.database.keys()), reachable(web, ["page-0"])) &&
      stats.get("replaced") >= 5 &&
      stats.get("blocked") === stats.get("replaced"),
    `clients blacklisted after 15 requests: the crawl still copies everything, replacing ${stats.get("replaced")} blocked machines`,
  );

  const activeAndRetired = new Set(crawler.workers.filter((w) => crawler.retired.includes(w)));
  check(
    7,
    allDownloadedOnce(web, pageNames) && activeAndRetired.size === 0 && setsEqual(web.blacklisted, new Set(crawler.retired)),
    "a blocked request re-queues its page (no page lost or downloaded twice), and blocked clients never work again",
  );

  web = makeWeb(30, 3, 0);
  check(
    8,
    throwsError(() => new DistributedCrawler(web, 2, 5).crawl(["page-0"]), Error),
    "a site that blocks every client makes the crawl give up with an Error (IllegalStateException) instead of looping forever",
  );

  web = makeWeb(120, 4, null);
  crawler = new DistributedCrawler(web, 3);
  crawler.crawl(["page-0"]);
  const snapshot = new Map(crawler.database);
  const downloadsBefore = web.downloads.total();
  stats = crawler.crawl(["page-0"]);
  check(
    9,
    stats.get("downloaded") === 0 &&
      stats.get("not_modified") === 120 &&
      web.downloads.total() === downloadsBefore &&
      isDeepStrictEqual(crawler.database, snapshot),
    `re-crawling an unchanged site downloads nothing (120 NOT_MODIFIED answers) and changes nothing | ${stats}`,
  );

  const page10 = new Set(web.pages().get("page-10"));
  page10.add("new-article");
  web.editPage("page-10", [...page10].sort());
  web.addPage("new-article", ["page-3"]);
  const page50 = web.pages().get("page-50").filter((link) => link !== "page-51");
  page50.push("page-51");
  web.editPage("page-50", page50); // edited, same links
  web.removePage("page-77");
  const before2 = web.downloads.total();
  stats = crawler.crawl(["page-0"]);
  const newDownloads = web.downloads.total() - before2;
  // Removing page-77 cuts the chain, so how many existing pages stay reachable depends on the random links:
  // every reachable existing page is either downloaded (3 changed or new) or answered NOT_MODIFIED.
  const reachableExisting = reachable(web, ["page-0"]).size;
  const ok10 =
    stats.get("downloaded") === 3 &&
    newDownloads === 3 &&
    crawler.database.has("new-article") &&
    !crawler.database.has("page-77") &&
    crawler.database.get("page-10").revision === 2 &&
    stats.get("missing") === 1 &&
    stats.get("not_modified") === reachableExisting - 3;
  check(
    10,
    ok10,
    "after 2 edits, 1 new page and 1 deletion, the next pass re-downloads only the 3 changed or new pages, " +
      `finds the new page through the edited one, and drops the deleted page | ${stats}`,
  );

  web = new FakeWeb(
    new Map([
      ["a", ["b", "ghost"]],
      ["b", ["a"]],
    ]),
  );
  crawler = new DistributedCrawler(web, 2);
  stats = crawler.crawl(["a"]);
  check(
    11,
    setsEqual(new Set(crawler.database.keys()), new Set(["a", "b"])) && stats.get("missing") === 1 && stats.get("downloaded") === 2,
    `a link to a missing page is counted and skipped, a two-page cycle terminates | ${stats}`,
  );

  let errors = 0;
  if (throwsError(() => new DistributedCrawler(web, 0), RangeError)) {
    errors++;
  }
  check(12, errors === 1, "zero client machines raises RangeError (IllegalArgumentException)");

  if (failures > 0) process.exitCode = 1;
}

runTests();
