"""
This problem was asked by Google.

Design a system to crawl and copy all of Wikipedia using a distributed network of machines.

More specifically, suppose your server has access to a set of client machines. Your client machines can execute code you have written to access Wikipedia pages, download and parse their data, and write the results to a database.

Some questions you may want to consider as part of your solution are:

How will you reach as many pages as possible?
How can you keep track of pages that have already been visited?
How will you deal with your client machines being blacklisted?
How can you update your database when Wikipedia pages are added or updated?
"""

import hashlib
from collections import Counter, deque


class BlockedError(Exception):
    """The site refused this client (rate limit exceeded or blacklisted)."""


class NotFoundError(Exception):
    """The page does not exist (any more)."""


NOT_MODIFIED = object()


class FakeWeb:
    """
    An in-process stand-in for Wikipedia so the design can be run and tested:
    pages with a revision number and outgoing links, an optional per-client
    request limit (clients over it are blacklisted for good), and counters of
    full downloads. fetch() with the revision the caller already holds acts
    like an HTTP conditional request (If-None-Match): an unchanged page
    answers NOT_MODIFIED without sending the body.
    """

    def __init__(self, links_by_page, max_requests_per_client=None):
        self._pages = {url: (1, tuple(links)) for url, links in links_by_page.items()}
        self._limit = max_requests_per_client
        self._requests = Counter()
        self.blacklisted = set()
        self.downloads = Counter()

    def add_page(self, url, links=()):
        self._pages[url] = (1, tuple(links))

    def edit_page(self, url, links):
        revision, _ = self._pages[url]
        self._pages[url] = (revision + 1, tuple(links))

    def remove_page(self, url):
        del self._pages[url]

    def pages(self):
        return {url: links for url, (_, links) in self._pages.items()}

    def fetch(self, client_id, url, known_revision=None):
        if client_id in self.blacklisted:
            raise BlockedError(client_id)
        self._requests[client_id] += 1
        if self._limit is not None and self._requests[client_id] > self._limit:
            self.blacklisted.add(client_id)
            raise BlockedError(client_id)
        if url not in self._pages:
            raise NotFoundError(url)
        revision, links = self._pages[url]
        if revision == known_revision:
            return NOT_MODIFIED
        self.downloads[url] += 1
        return revision, list(links)


def _score(worker, url):
    return int.from_bytes(hashlib.sha256(f"{worker}|{url}".encode()).digest()[:8], "big")


class DistributedCrawler:
    """
    The coordinator ("server") of a crawl over a pool of client machines.

    How pages are reached: a breadth-first crawl from seed pages. Every page
    fetched is parsed for links; each link not yet seen in this pass is
    queued, so everything reachable by links from the seeds is eventually
    visited (pages with no incoming links must be added as extra seeds, e.g.
    from the periodic dump or a category list).

    Splitting the work: each URL has exactly one owner client, chosen by
    rendezvous (highest-random-weight) hashing: the client whose hash with
    the URL is largest. Load spreads evenly, no client needs a central
    lookup, and when a client leaves only ITS URLs move to other clients;
    URLs owned by the rest do not shuffle (plain hash-mod-N would remap
    nearly everything).

    Visited tracking: a set of URLs per pass guarantees a page is queued once
    (so links in cycles do not loop). The database itself records the
    revision of every stored page, which makes the crawl restartable and is
    what update detection uses (below). At real scale the set becomes a
    sharded key-value store or Bloom filter partitioned by the same hash.

    Blacklisting: the coordinator treats BlockedError as that machine's end:
    it retires the client, brings in a fresh one (a new machine/IP), re-queues
    the failed URL and everything that client had pending to the owners the
    hash now picks, and carries on. Politeness (spacing requests, honouring
    robots.txt) is what prevents most blocks in the first place; max_replacements
    stops an endless replace-and-block loop when the site is refusing everyone.

    Updates: running crawl() again over the existing database is an
    incremental update. A known page is requested with its stored revision;
    an unchanged page costs only a cheap NOT_MODIFIED answer and its stored
    links are reused to keep walking, a changed page is re-downloaded and its
    new links are followed (that is how newly added pages are found: some
    page links to them), and a page that has vanished is deleted from the
    database. (Pages that are no longer reachable from any seed are left in
    place rather than guessed to be deleted.)

    Time Complexity: O(P + L) fetches and queue operations per pass for P pages and L links
    Space Complexity: O(P + L) for the database and the visited set
    """

    def __init__(self, web, worker_count=4, max_replacements=100):
        if worker_count < 1:
            raise ValueError("need at least one client machine")
        self.web = web
        self.database = {}                 # url -> (revision, links)
        self.workers = []
        self.retired = []
        self.handled = Counter()           # pages handled per client, for load checks
        self._created = 0
        self._max_replacements = max_replacements
        for _ in range(worker_count):
            self._new_worker()

    def _new_worker(self):
        worker = f"client-{self._created}"
        self._created += 1
        self.workers.append(worker)
        return worker

    def owner(self, url):
        return max(self.workers, key=lambda worker: _score(worker, url))

    def crawl(self, seeds):
        """One pass from the seeds. Returns a Counter: downloaded, not_modified, missing, blocked, replaced."""
        stats = Counter()
        seen = set()
        queues = {worker: deque() for worker in self.workers}

        def enqueue(url):
            if url not in seen:
                seen.add(url)
                queues[self.owner(url)].append(url)

        for seed in seeds:
            enqueue(seed)

        while any(queues.values()):
            for worker in list(self.workers):
                if not queues[worker]:
                    continue
                url = queues[worker].popleft()
                known = self.database.get(url)
                try:
                    answer = self.web.fetch(worker, url, known[0] if known else None)
                except BlockedError:
                    stats["blocked"] += 1
                    if stats["replaced"] >= self._max_replacements:
                        raise RuntimeError("the site keeps blocking new clients; giving up")
                    pending = [url] + list(queues.pop(worker))
                    self.workers.remove(worker)
                    self.retired.append(worker)
                    queues[self._new_worker()] = deque()
                    stats["replaced"] += 1
                    for item in pending:
                        queues[self.owner(item)].append(item)
                    continue
                except NotFoundError:
                    self.database.pop(url, None)
                    stats["missing"] += 1
                    continue
                self.handled[worker] += 1
                if answer is NOT_MODIFIED:
                    stats["not_modified"] += 1
                    links = known[1]
                else:
                    revision, links = answer
                    self.database[url] = (revision, links)
                    stats["downloaded"] += 1
                for link in links:
                    enqueue(link)
        return stats


# --- Test Suite ---

def run_tests():
    import random

    def make_web(page_count, seed, limit=None):
        rng = random.Random(seed)
        names = [f"page-{i}" for i in range(page_count)]
        links = {}
        for i, name in enumerate(names):
            chosen = {rng.choice(names) for _ in range(rng.randint(0, 3))}
            if i + 1 < page_count:
                chosen.add(names[i + 1])               # a chain, so everything is reachable from page-0
            links[name] = sorted(chosen)
        links["island-a"] = ["island-b"]               # unreachable by links from page-0
        links["island-b"] = ["island-a"]
        return FakeWeb(links, limit), names

    def reachable(web, seeds):
        pages, found, todo = web.pages(), set(), list(seeds)
        while todo:
            url = todo.pop()
            if url in found or url not in pages:
                continue
            found.add(url)
            todo.extend(pages[url])
        return found

    web, names = make_web(200, 1)
    crawler = DistributedCrawler(web, 4)
    stats = crawler.crawl(["page-0"])
    expected = reachable(web, ["page-0"])
    print(f"Test 1: {'PASS' if set(crawler.database) == expected and len(expected) == 200 and stats['downloaded'] == 200 else 'FAIL'} | a crawl from one seed copies every reachable page (200), cycles included | Got: {len(crawler.database)} stored, {stats['downloaded']} downloads")

    print(f"Test 2: {'PASS' if all(web.downloads[name] == 1 for name in names) and 'island-a' not in crawler.database else 'FAIL'} | each page is downloaded exactly once; pages without incoming links are not discovered unless seeded")

    other = DistributedCrawler(make_web(200, 1)[0], 4)
    other.crawl(["page-0", "island-a"])
    print(f"Test 3: {'PASS' if 'island-a' in other.database and 'island-b' in other.database and len(other.database) == 202 else 'FAIL'} | adding the isolated page as a seed reaches its island too")

    share = [crawler.handled[w] / 200 for w in crawler.workers]
    print(f"Test 4: {'PASS' if len(share) == 4 and min(share) > 0.12 and max(share) < 0.40 else 'FAIL'} | work is spread over the 4 clients (shares {[round(x, 2) for x in share]})")

    before = {url: crawler.owner(url) for url in names}
    removed = crawler.workers[0]
    crawler.workers.remove(removed)
    after = {url: crawler.owner(url) for url in names}
    moved = [url for url in names if before[url] != after[url]]
    print(f"Test 5: {'PASS' if moved and all(before[url] == removed for url in moved) else 'FAIL'} | removing a client moves only the URLs it owned ({len(moved)} of 200); every other URL keeps its owner")

    web, names = make_web(200, 2, limit=15)
    crawler = DistributedCrawler(web, 4)
    stats = crawler.crawl(["page-0"])
    print(f"Test 6: {'PASS' if set(crawler.database) == reachable(web, ['page-0']) and stats['replaced'] >= 5 and stats['blocked'] == stats['replaced'] else 'FAIL'} | clients blacklisted after 15 requests: the crawl still copies everything, replacing {stats['replaced']} blocked machines")

    print(f"Test 7: {'PASS' if all(web.downloads[n] == 1 for n in names) and not set(crawler.workers) & set(crawler.retired) and web.blacklisted == set(crawler.retired) else 'FAIL'} | a blocked request re-queues its page (no page lost or downloaded twice), and blocked clients never work again")

    web, names = make_web(30, 3, limit=0)
    try:
        DistributedCrawler(web, 2, max_replacements=5).crawl(["page-0"])
        ok = False
    except RuntimeError:
        ok = True
    print(f"Test 8: {'PASS' if ok else 'FAIL'} | a site that blocks every client makes the crawl give up with RuntimeError instead of looping forever")

    web, names = make_web(120, 4)
    crawler = DistributedCrawler(web, 3)
    crawler.crawl(["page-0"])
    snapshot = dict(crawler.database)
    downloads_before = sum(web.downloads.values())
    stats = crawler.crawl(["page-0"])
    print(f"Test 9: {'PASS' if stats['downloaded'] == 0 and stats['not_modified'] == 120 and sum(web.downloads.values()) == downloads_before and crawler.database == snapshot else 'FAIL'} | re-crawling an unchanged site downloads nothing (120 NOT_MODIFIED answers) and changes nothing | {dict(stats)}")

    web.edit_page("page-10", sorted(set(web.pages()["page-10"]) | {"new-article"}))
    web.add_page("new-article", ["page-3"])
    web.edit_page("page-50", [l for l in web.pages()["page-50"] if l != "page-51"] + ["page-51"])   # edited, same links
    web.remove_page("page-77")
    before = sum(web.downloads.values())
    stats = crawler.crawl(["page-0"])
    new_downloads = sum(web.downloads.values()) - before
    ok = (stats["downloaded"] == 3 and new_downloads == 3 and "new-article" in crawler.database and "page-77" not in crawler.database
          and crawler.database["page-10"][0] == 2 and stats["missing"] == 1 and stats["not_modified"] == 116)
    print(f"Test 10: {'PASS' if ok else 'FAIL'} | after 2 edits, 1 new page and 1 deletion, the next pass re-downloads only the 3 changed or new pages, finds the new page through the edited one, and drops the deleted page | {dict(stats)}")

    web = FakeWeb({"a": ["b", "ghost"], "b": ["a"]})
    crawler = DistributedCrawler(web, 2)
    stats = crawler.crawl(["a"])
    print(f"Test 11: {'PASS' if set(crawler.database) == {'a', 'b'} and stats['missing'] == 1 and stats['downloaded'] == 2 else 'FAIL'} | a link to a missing page is counted and skipped, a two-page cycle terminates | {dict(stats)}")

    errors = 0
    try:
        DistributedCrawler(web, 0)
    except ValueError:
        errors += 1
    print(f"Test 12: {'PASS' if errors == 1 else 'FAIL'} | zero client machines raises ValueError")


if __name__ == "__main__":
    run_tests()
