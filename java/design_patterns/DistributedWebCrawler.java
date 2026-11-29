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

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Deque;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.TreeSet;

public final class DistributedWebCrawler {

    private DistributedWebCrawler() {
    }

    /** The site refused this client (rate limit exceeded or blacklisted). */
    public static class BlockedError extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public BlockedError(String clientId) {
            super(clientId);
        }
    }

    /** The page does not exist (any more). */
    public static class NotFoundError extends RuntimeException {
        private static final long serialVersionUID = 1L;

        public NotFoundError(String url) {
            super(url);
        }
    }

    /** A page revision with its outgoing links. */
    public record Page(int revision, List<String> links) {
    }

    /** Answer of a conditional fetch for an unchanged page (compared by identity). */
    public static final Page NOT_MODIFIED = new Page(-1, List.of());

    /** Minimal stand-in for Python's collections.Counter: missing keys read as 0. */
    public static final class Counter<K> {
        private final Map<K, Integer> counts = new LinkedHashMap<>();

        public void increment(K key) {
            counts.merge(key, 1, Integer::sum);
        }

        public int get(K key) {
            return counts.getOrDefault(key, 0);
        }

        public int total() {
            int sum = 0;
            for (int value : counts.values()) {
                sum += value;
            }
            return sum;
        }

        @Override
        public String toString() {
            return counts.toString();
        }
    }

    /**
     * An in-process stand-in for Wikipedia so the design can be run and tested: pages with a revision number and
     * outgoing links, an optional per-client request limit (clients over it are blacklisted for good), and counters
     * of full downloads. fetch() with the revision the caller already holds acts like an HTTP conditional request
     * (If-None-Match): an unchanged page answers NOT_MODIFIED without sending the body.
     */
    public static final class FakeWeb {
        private final Map<String, Page> pages = new HashMap<>();
        private final Integer limit;
        private final Counter<String> requests = new Counter<>();
        public final Set<String> blacklisted = new HashSet<>();
        public final Counter<String> downloads = new Counter<>();

        /** {@code maxRequestsPerClient} may be null for no limit. */
        public FakeWeb(Map<String, List<String>> linksByPage, Integer maxRequestsPerClient) {
            for (Map.Entry<String, List<String>> entry : linksByPage.entrySet()) {
                pages.put(entry.getKey(), new Page(1, List.copyOf(entry.getValue())));
            }
            this.limit = maxRequestsPerClient;
        }

        public FakeWeb(Map<String, List<String>> linksByPage) {
            this(linksByPage, null);
        }

        public void addPage(String url, List<String> links) {
            pages.put(url, new Page(1, List.copyOf(links)));
        }

        public void editPage(String url, List<String> links) {
            Page page = pages.get(url);
            if (page == null) {
                throw new java.util.NoSuchElementException(url);
            }
            pages.put(url, new Page(page.revision() + 1, List.copyOf(links)));
        }

        public void removePage(String url) {
            if (pages.remove(url) == null) {
                throw new java.util.NoSuchElementException(url);
            }
        }

        /** A snapshot of url to links. */
        public Map<String, List<String>> pages() {
            Map<String, List<String>> snapshot = new HashMap<>();
            for (Map.Entry<String, Page> entry : pages.entrySet()) {
                snapshot.put(entry.getKey(), entry.getValue().links());
            }
            return snapshot;
        }

        /** Returns the page, or NOT_MODIFIED when knownRevision (may be null) is current. */
        public Page fetch(String clientId, String url, Integer knownRevision) {
            if (blacklisted.contains(clientId)) {
                throw new BlockedError(clientId);
            }
            requests.increment(clientId);
            if (limit != null && requests.get(clientId) > limit) {
                blacklisted.add(clientId);
                throw new BlockedError(clientId);
            }
            Page page = pages.get(url);
            if (page == null) {
                throw new NotFoundError(url);
            }
            if (knownRevision != null && page.revision() == knownRevision) {
                return NOT_MODIFIED;
            }
            downloads.increment(url);
            return new Page(page.revision(), new ArrayList<>(page.links()));
        }
    }

    /** First 8 bytes of SHA-256("worker|url") as an unsigned 64-bit number (kept in a long; compare unsigned). */
    private static long score(String worker, String url) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest((worker + "|" + url).getBytes(StandardCharsets.UTF_8));
            long value = 0;
            for (int i = 0; i < 8; i++) {
                value = (value << 8) | (digest[i] & 0xFF);
            }
            return value;
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /**
     * The coordinator ("server") of a crawl over a pool of client machines.
     *
     * <p>How pages are reached: a breadth-first crawl from seed pages. Every page fetched is parsed for links; each
     * link not yet seen in this pass is queued, so everything reachable by links from the seeds is eventually
     * visited (pages with no incoming links must be added as extra seeds, e.g. from the periodic dump or a category
     * list).
     *
     * <p>Splitting the work: each URL has exactly one owner client, chosen by rendezvous (highest-random-weight)
     * hashing: the client whose hash with the URL is largest. Load spreads evenly, no client needs a central lookup,
     * and when a client leaves only ITS URLs move to other clients; URLs owned by the rest do not shuffle (plain
     * hash-mod-N would remap nearly everything).
     *
     * <p>Visited tracking: a set of URLs per pass guarantees a page is queued once (so links in cycles do not loop).
     * The database itself records the revision of every stored page, which makes the crawl restartable and is what
     * update detection uses (below). At real scale the set becomes a sharded key-value store or Bloom filter
     * partitioned by the same hash.
     *
     * <p>Blacklisting: the coordinator treats BlockedError as that machine's end: it retires the client, brings in a
     * fresh one (a new machine/IP), re-queues the failed URL and everything that client had pending to the owners
     * the hash now picks, and carries on. Politeness (spacing requests, honouring robots.txt) is what prevents most
     * blocks in the first place; maxReplacements stops an endless replace-and-block loop when the site is refusing
     * everyone (IllegalStateException).
     *
     * <p>Updates: running crawl() again over the existing database is an incremental update. A known page is
     * requested with its stored revision; an unchanged page costs only a cheap NOT_MODIFIED answer and its stored
     * links are reused to keep walking, a changed page is re-downloaded and its new links are followed (that is how
     * newly added pages are found: some page links to them), and a page that has vanished is deleted from the
     * database. (Pages that are no longer reachable from any seed are left in place rather than guessed to be
     * deleted.)
     *
     * <p>Time Complexity: O(P + L) fetches and queue operations per pass for P pages and L links
     * <p>Space Complexity: O(P + L) for the database and the visited set
     */
    public static final class DistributedCrawler {
        public final FakeWeb web;
        public final Map<String, Page> database = new HashMap<>();      // url -> (revision, links)
        public final List<String> workers = new ArrayList<>();
        public final List<String> retired = new ArrayList<>();
        public final Counter<String> handled = new Counter<>();         // pages handled per client, for load checks
        private int created = 0;
        private final int maxReplacements;

        public DistributedCrawler(FakeWeb web, int workerCount) {
            this(web, workerCount, 100);
        }

        public DistributedCrawler(FakeWeb web, int workerCount, int maxReplacements) {
            if (workerCount < 1) {
                throw new IllegalArgumentException("need at least one client machine");
            }
            this.web = web;
            this.maxReplacements = maxReplacements;
            for (int i = 0; i < workerCount; i++) {
                newWorker();
            }
        }

        private String newWorker() {
            String worker = "client-" + created;
            created++;
            workers.add(worker);
            return worker;
        }

        /** The one client that owns this URL (rendezvous hashing; the first of equal scores wins). */
        public String owner(String url) {
            String best = null;
            long bestScore = 0;
            for (String worker : workers) {
                long s = score(worker, url);
                if (best == null || Long.compareUnsigned(s, bestScore) > 0) {
                    best = worker;
                    bestScore = s;
                }
            }
            if (best == null) {
                throw new IllegalStateException("no client machines");
            }
            return best;
        }

        /**
         * One pass from the seeds. Returns a Counter with the keys downloaded, not_modified, missing, blocked and
         * replaced.
         */
        public Counter<String> crawl(Collection<String> seeds) {
            Counter<String> stats = new Counter<>();
            Set<String> seen = new HashSet<>();
            Map<String, Deque<String>> queues = new HashMap<>();
            for (String worker : workers) {
                queues.put(worker, new ArrayDeque<>());
            }

            for (String seed : seeds) {
                enqueue(seed, seen, queues);
            }

            while (anyPending(queues)) {
                for (String worker : new ArrayList<>(workers)) {
                    Deque<String> queue = queues.get(worker);
                    if (queue.isEmpty()) {
                        continue;
                    }
                    String url = queue.pollFirst();
                    Page known = database.get(url);
                    Page answer;
                    try {
                        answer = web.fetch(worker, url, known != null ? known.revision() : null);
                    } catch (BlockedError e) {
                        stats.increment("blocked");
                        if (stats.get("replaced") >= maxReplacements) {
                            throw new IllegalStateException("the site keeps blocking new clients; giving up");
                        }
                        List<String> pending = new ArrayList<>();
                        pending.add(url);
                        pending.addAll(queues.remove(worker));
                        workers.remove(worker);
                        retired.add(worker);
                        queues.put(newWorker(), new ArrayDeque<>());
                        stats.increment("replaced");
                        for (String item : pending) {
                            queues.get(owner(item)).addLast(item);
                        }
                        continue;
                    } catch (NotFoundError e) {
                        database.remove(url);
                        stats.increment("missing");
                        continue;
                    }
                    handled.increment(worker);
                    List<String> links;
                    if (answer == NOT_MODIFIED) {
                        stats.increment("not_modified");
                        links = known.links();
                    } else {
                        links = answer.links();
                        database.put(url, new Page(answer.revision(), links));
                        stats.increment("downloaded");
                    }
                    for (String link : links) {
                        enqueue(link, seen, queues);
                    }
                }
            }
            return stats;
        }

        private void enqueue(String url, Set<String> seen, Map<String, Deque<String>> queues) {
            if (seen.add(url)) {
                queues.get(owner(url)).addLast(url);
            }
        }

        private static boolean anyPending(Map<String, Deque<String>> queues) {
            for (Deque<String> queue : queues.values()) {
                if (!queue.isEmpty()) {
                    return true;
                }
            }
            return false;
        }
    }

    // --- Test Suite ---

    private static int failures = 0;

    private static void check(int number, boolean ok, String description) {
        System.out.println("Test " + number + ": " + (ok ? "PASS" : "FAIL") + " | " + description);
        if (!ok) {
            failures++;
        }
    }

    private static List<String> names;

    private static FakeWeb makeWeb(int pageCount, long seed, Integer limit) {
        Random rng = new Random(seed);
        names = new ArrayList<>();
        for (int i = 0; i < pageCount; i++) {
            names.add("page-" + i);
        }
        Map<String, List<String>> links = new HashMap<>();
        for (int i = 0; i < pageCount; i++) {
            Set<String> chosen = new TreeSet<>();
            int picks = rng.nextInt(4);
            for (int k = 0; k < picks; k++) {
                chosen.add(names.get(rng.nextInt(names.size())));
            }
            if (i + 1 < pageCount) {
                chosen.add(names.get(i + 1));               // a chain, so everything is reachable from page-0
            }
            links.put(names.get(i), new ArrayList<>(chosen));
        }
        links.put("island-a", List.of("island-b"));         // unreachable by links from page-0
        links.put("island-b", List.of("island-a"));
        return new FakeWeb(links, limit);
    }

    private static Set<String> reachable(FakeWeb web, List<String> seeds) {
        Map<String, List<String>> pages = web.pages();
        Set<String> found = new HashSet<>();
        Deque<String> todo = new ArrayDeque<>(seeds);
        while (!todo.isEmpty()) {
            String url = todo.pop();
            if (found.contains(url) || !pages.containsKey(url)) {
                continue;
            }
            found.add(url);
            for (String link : pages.get(url)) {
                todo.push(link);
            }
        }
        return found;
    }

    private static boolean allDownloadedOnce(FakeWeb web, List<String> pageNames) {
        for (String name : pageNames) {
            if (web.downloads.get(name) != 1) {
                return false;
            }
        }
        return true;
    }

    public static void main(String[] args) {
        FakeWeb web = makeWeb(200, 1, null);
        List<String> pageNames = names;
        DistributedCrawler crawler = new DistributedCrawler(web, 4);
        Counter<String> stats = crawler.crawl(List.of("page-0"));
        Set<String> expected = reachable(web, List.of("page-0"));
        check(1, crawler.database.keySet().equals(expected) && expected.size() == 200 && stats.get("downloaded") == 200,
                "a crawl from one seed copies every reachable page (200), cycles included | Got: " + crawler.database.size()
                        + " stored, " + stats.get("downloaded") + " downloads");

        check(2, allDownloadedOnce(web, pageNames) && !crawler.database.containsKey("island-a"),
                "each page is downloaded exactly once; pages without incoming links are not discovered unless seeded");

        DistributedCrawler other = new DistributedCrawler(makeWeb(200, 1, null), 4);
        other.crawl(List.of("page-0", "island-a"));
        check(3, other.database.containsKey("island-a") && other.database.containsKey("island-b")
                        && other.database.size() == 202,
                "adding the isolated page as a seed reaches its island too");

        List<Double> share = new ArrayList<>();
        double min = Double.MAX_VALUE;
        double max = 0;
        for (String worker : crawler.workers) {
            double s = crawler.handled.get(worker) / 200.0;
            share.add(Math.round(s * 100) / 100.0);
            min = Math.min(min, s);
            max = Math.max(max, s);
        }
        check(4, share.size() == 4 && min > 0.12 && max < 0.40,
                "work is spread over the 4 clients (shares " + share + ")");

        Map<String, String> before = new HashMap<>();
        for (String url : pageNames) {
            before.put(url, crawler.owner(url));
        }
        String removed = crawler.workers.get(0);
        crawler.workers.remove(removed);
        List<String> moved = new ArrayList<>();
        boolean onlyRemovedMoved = true;
        for (String url : pageNames) {
            String after = crawler.owner(url);
            if (!before.get(url).equals(after)) {
                moved.add(url);
                onlyRemovedMoved &= before.get(url).equals(removed);
            }
        }
        check(5, !moved.isEmpty() && onlyRemovedMoved,
                "removing a client moves only the URLs it owned (" + moved.size()
                        + " of 200); every other URL keeps its owner");

        web = makeWeb(200, 2, 15);
        pageNames = names;
        crawler = new DistributedCrawler(web, 4);
        stats = crawler.crawl(List.of("page-0"));
        check(6, crawler.database.keySet().equals(reachable(web, List.of("page-0"))) && stats.get("replaced") >= 5
                        && stats.get("blocked") == stats.get("replaced"),
                "clients blacklisted after 15 requests: the crawl still copies everything, replacing "
                        + stats.get("replaced") + " blocked machines");

        Set<String> activeAndRetired = new HashSet<>(crawler.workers);
        activeAndRetired.retainAll(new HashSet<>(crawler.retired));
        check(7, allDownloadedOnce(web, pageNames) && activeAndRetired.isEmpty()
                        && web.blacklisted.equals(new HashSet<>(crawler.retired)),
                "a blocked request re-queues its page (no page lost or downloaded twice), and blocked clients never work again");

        web = makeWeb(30, 3, 0);
        boolean ok;
        try {
            new DistributedCrawler(web, 2, 5).crawl(List.of("page-0"));
            ok = false;
        } catch (IllegalStateException e) {
            ok = true;
        }
        check(8, ok, "a site that blocks every client makes the crawl give up with IllegalStateException instead of looping forever");

        web = makeWeb(120, 4, null);
        crawler = new DistributedCrawler(web, 3);
        crawler.crawl(List.of("page-0"));
        Map<String, Page> snapshot = new HashMap<>(crawler.database);
        int downloadsBefore = web.downloads.total();
        stats = crawler.crawl(List.of("page-0"));
        check(9, stats.get("downloaded") == 0 && stats.get("not_modified") == 120 && web.downloads.total() == downloadsBefore
                        && crawler.database.equals(snapshot),
                "re-crawling an unchanged site downloads nothing (120 NOT_MODIFIED answers) and changes nothing | " + stats);

        Set<String> page10 = new TreeSet<>(web.pages().get("page-10"));
        page10.add("new-article");
        web.editPage("page-10", new ArrayList<>(page10));
        web.addPage("new-article", List.of("page-3"));
        List<String> page50 = new ArrayList<>();
        for (String link : web.pages().get("page-50")) {
            if (!link.equals("page-51")) {
                page50.add(link);
            }
        }
        page50.add("page-51");
        web.editPage("page-50", page50);                          // edited, same links
        web.removePage("page-77");
        int before2 = web.downloads.total();
        stats = crawler.crawl(List.of("page-0"));
        int newDownloads = web.downloads.total() - before2;
        // Removing page-77 cuts the chain, so how many existing pages stay reachable depends on the random links:
        // every reachable existing page is either downloaded (3 changed or new) or answered NOT_MODIFIED.
        int reachableExisting = reachable(web, List.of("page-0")).size();
        ok = stats.get("downloaded") == 3 && newDownloads == 3 && crawler.database.containsKey("new-article")
                && !crawler.database.containsKey("page-77") && crawler.database.get("page-10").revision() == 2
                && stats.get("missing") == 1 && stats.get("not_modified") == reachableExisting - 3;
        check(10, ok, "after 2 edits, 1 new page and 1 deletion, the next pass re-downloads only the 3 changed or new pages, "
                + "finds the new page through the edited one, and drops the deleted page | " + stats);

        web = new FakeWeb(Map.of("a", List.of("b", "ghost"), "b", List.of("a")));
        crawler = new DistributedCrawler(web, 2);
        stats = crawler.crawl(List.of("a"));
        check(11, crawler.database.keySet().equals(Set.of("a", "b")) && stats.get("missing") == 1
                        && stats.get("downloaded") == 2,
                "a link to a missing page is counted and skipped, a two-page cycle terminates | " + stats);

        int errors = 0;
        try {
            new DistributedCrawler(web, 0);
        } catch (IllegalArgumentException e) {
            errors++;
        }
        check(12, errors == 1, "zero client machines raises IllegalArgumentException");

        if (failures > 0) {
            System.exit(1);
        }
    }
}
