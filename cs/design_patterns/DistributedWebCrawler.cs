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

#nullable enable

using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Security.Cryptography;
using System.Text;

namespace Dcp_design_patterns_DistributedWebCrawler;

/// <summary>The site refused this client (rate limit exceeded or blacklisted).</summary>
public class BlockedError : Exception
{
    public BlockedError(string clientId) : base(clientId)
    {
    }
}

/// <summary>The page does not exist (any more).</summary>
public class NotFoundError : Exception
{
    public NotFoundError(string url) : base(url)
    {
    }
}

/// <summary>A page revision with its outgoing links (equality compares the link lists element by element, like a Java record).</summary>
public sealed record Page(int Revision, List<string> Links)
{
    public bool Equals(Page? other)
    {
        return other is not null && Revision == other.Revision && Links.SequenceEqual(other.Links);
    }

    public override int GetHashCode()
    {
        int hash = Revision;
        foreach (string link in Links)
        {
            hash = unchecked(hash * 31 + StringComparer.Ordinal.GetHashCode(link));
        }
        return hash;
    }
}

/// <summary>Minimal stand-in for Python's collections.Counter: missing keys read as 0 (insertion-ordered).</summary>
public sealed class Counter<K> where K : notnull
{
    private readonly List<K> order = new List<K>();
    private readonly Dictionary<K, int> counts = new Dictionary<K, int>();

    public void Increment(K key)
    {
        if (counts.TryGetValue(key, out int current))
        {
            counts[key] = current + 1;
        }
        else
        {
            counts[key] = 1;
            order.Add(key);
        }
    }

    public int Get(K key)
    {
        return counts.TryGetValue(key, out int current) ? current : 0;
    }

    public int Total()
    {
        int sum = 0;
        foreach (K key in order)
        {
            sum += counts[key];
        }
        return sum;
    }

    public override string ToString()
    {
        List<string> parts = new List<string>();
        foreach (K key in order)
        {
            parts.Add(key.ToString() + "=" + counts[key].ToString(CultureInfo.InvariantCulture));
        }
        return "{" + string.Join(", ", parts) + "}";
    }
}

/// <summary>
/// An in-process stand-in for Wikipedia so the design can be run and tested: pages with a revision number and
/// outgoing links, an optional per-client request limit (clients over it are blacklisted for good), and counters
/// of full downloads. Fetch() with the revision the caller already holds acts like an HTTP conditional request
/// (If-None-Match): an unchanged page answers NotModified without sending the body.
/// </summary>
public sealed class FakeWeb
{
    private readonly Dictionary<string, Page> pagesByUrl = new Dictionary<string, Page>();
    private readonly int? limit;
    private readonly Counter<string> requests = new Counter<string>();
    public readonly HashSet<string> Blacklisted = new HashSet<string>();
    public readonly Counter<string> Downloads = new Counter<string>();

    /// <summary>maxRequestsPerClient may be null for no limit.</summary>
    public FakeWeb(Dictionary<string, List<string>> linksByPage, int? maxRequestsPerClient = null)
    {
        foreach (KeyValuePair<string, List<string>> entry in linksByPage)
        {
            pagesByUrl[entry.Key] = new Page(1, new List<string>(entry.Value));
        }
        this.limit = maxRequestsPerClient;
    }

    public void AddPage(string url, List<string> links)
    {
        pagesByUrl[url] = new Page(1, new List<string>(links));
    }

    public void EditPage(string url, List<string> links)
    {
        if (!pagesByUrl.TryGetValue(url, out Page? page))
        {
            throw new KeyNotFoundException(url);
        }
        pagesByUrl[url] = new Page(page.Revision + 1, new List<string>(links));
    }

    public void RemovePage(string url)
    {
        if (!pagesByUrl.Remove(url))
        {
            throw new KeyNotFoundException(url);
        }
    }

    /// <summary>A snapshot of url to links.</summary>
    public Dictionary<string, List<string>> Pages()
    {
        Dictionary<string, List<string>> snapshot = new Dictionary<string, List<string>>();
        foreach (KeyValuePair<string, Page> entry in pagesByUrl)
        {
            snapshot[entry.Key] = entry.Value.Links;
        }
        return snapshot;
    }

    /// <summary>Returns the page, or NotModified when knownRevision (may be null) is current.</summary>
    public Page Fetch(string clientId, string url, int? knownRevision)
    {
        if (Blacklisted.Contains(clientId))
        {
            throw new BlockedError(clientId);
        }
        requests.Increment(clientId);
        if (limit != null && requests.Get(clientId) > limit.Value)
        {
            Blacklisted.Add(clientId);
            throw new BlockedError(clientId);
        }
        if (!pagesByUrl.TryGetValue(url, out Page? page))
        {
            throw new NotFoundError(url);
        }
        if (knownRevision != null && page.Revision == knownRevision.Value)
        {
            return DistributedWebCrawler.NotModified;
        }
        Downloads.Increment(url);
        return new Page(page.Revision, new List<string>(page.Links));
    }
}

public static class DistributedWebCrawler
{
    /// <summary>Answer of a conditional fetch for an unchanged page (compared by identity).</summary>
    public static readonly Page NotModified = new Page(-1, new List<string>());

    /// <summary>First 8 bytes of SHA-256("worker|url") as an unsigned 64-bit number (compare unsigned).</summary>
    internal static ulong Score(string worker, string url)
    {
        byte[] digest = SHA256.HashData(Encoding.UTF8.GetBytes(worker + "|" + url));
        ulong value = 0;
        for (int i = 0; i < 8; i++)
        {
            value = (value << 8) | (ulong)digest[i];
        }
        return value;
    }
}

/// <summary>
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
/// Blacklisting: the coordinator treats BlockedError as that machine's end: it retires the client, brings in a
/// fresh one (a new machine/IP), re-queues the failed URL and everything that client had pending to the owners
/// the hash now picks, and carries on. Politeness (spacing requests, honouring robots.txt) is what prevents most
/// blocks in the first place; maxReplacements stops an endless replace-and-block loop when the site is refusing
/// everyone (InvalidOperationException).
///
/// Updates: running Crawl() again over the existing database is an incremental update. A known page is
/// requested with its stored revision; an unchanged page costs only a cheap NotModified answer and its stored
/// links are reused to keep walking, a changed page is re-downloaded and its new links are followed (that is how
/// newly added pages are found: some page links to them), and a page that has vanished is deleted from the
/// database. (Pages that are no longer reachable from any seed are left in place rather than guessed to be
/// deleted.)
///
/// Time Complexity: O(P + L) fetches and queue operations per pass for P pages and L links
/// Space Complexity: O(P + L) for the database and the visited set
/// </summary>
public sealed class DistributedCrawler
{
    public readonly FakeWeb Web;
    public readonly Dictionary<string, Page> Database = new Dictionary<string, Page>();      // url -> (revision, links)
    public readonly List<string> Workers = new List<string>();
    public readonly List<string> Retired = new List<string>();
    public readonly Counter<string> Handled = new Counter<string>();         // pages handled per client, for load checks
    private int created = 0;
    private readonly int maxReplacements;

    public DistributedCrawler(FakeWeb web, int workerCount, int maxReplacements = 100)
    {
        if (workerCount < 1)
        {
            throw new ArgumentException("need at least one client machine");
        }
        this.Web = web;
        this.maxReplacements = maxReplacements;
        for (int i = 0; i < workerCount; i++)
        {
            NewWorker();
        }
    }

    private string NewWorker()
    {
        string worker = "client-" + created.ToString(CultureInfo.InvariantCulture);
        created++;
        Workers.Add(worker);
        return worker;
    }

    /// <summary>The one client that owns this URL (rendezvous hashing; the first of equal scores wins).</summary>
    public string Owner(string url)
    {
        string? best = null;
        ulong bestScore = 0;
        foreach (string worker in Workers)
        {
            ulong s = DistributedWebCrawler.Score(worker, url);
            if (best == null || s > bestScore)
            {
                best = worker;
                bestScore = s;
            }
        }
        if (best == null)
        {
            throw new InvalidOperationException("no client machines");
        }
        return best;
    }

    /// <summary>
    /// One pass from the seeds. Returns a Counter with the keys downloaded, not_modified, missing, blocked and
    /// replaced.
    /// </summary>
    public Counter<string> Crawl(IEnumerable<string> seeds)
    {
        Counter<string> stats = new Counter<string>();
        HashSet<string> seen = new HashSet<string>();
        Dictionary<string, LinkedList<string>> queues = new Dictionary<string, LinkedList<string>>();
        foreach (string worker in Workers)
        {
            queues[worker] = new LinkedList<string>();
        }

        foreach (string seed in seeds)
        {
            Enqueue(seed, seen, queues);
        }

        while (AnyPending(queues))
        {
            foreach (string worker in new List<string>(Workers))
            {
                LinkedList<string> queue = queues[worker];
                if (queue.Count == 0)
                {
                    continue;
                }
                string url = queue.First!.Value;
                queue.RemoveFirst();
                Database.TryGetValue(url, out Page? known);
                Page answer;
                try
                {
                    answer = Web.Fetch(worker, url, known != null ? known.Revision : (int?)null);
                }
                catch (BlockedError)
                {
                    stats.Increment("blocked");
                    if (stats.Get("replaced") >= maxReplacements)
                    {
                        throw new InvalidOperationException("the site keeps blocking new clients; giving up");
                    }
                    List<string> pending = new List<string>();
                    pending.Add(url);
                    pending.AddRange(queues[worker]);
                    queues.Remove(worker);
                    Workers.Remove(worker);
                    Retired.Add(worker);
                    queues[NewWorker()] = new LinkedList<string>();
                    stats.Increment("replaced");
                    foreach (string item in pending)
                    {
                        queues[Owner(item)].AddLast(item);
                    }
                    continue;
                }
                catch (NotFoundError)
                {
                    Database.Remove(url);
                    stats.Increment("missing");
                    continue;
                }
                Handled.Increment(worker);
                List<string> links;
                if (ReferenceEquals(answer, DistributedWebCrawler.NotModified))
                {
                    stats.Increment("not_modified");
                    links = known!.Links;
                }
                else
                {
                    links = answer.Links;
                    Database[url] = new Page(answer.Revision, links);
                    stats.Increment("downloaded");
                }
                foreach (string link in links)
                {
                    Enqueue(link, seen, queues);
                }
            }
        }
        return stats;
    }

    private void Enqueue(string url, HashSet<string> seen, Dictionary<string, LinkedList<string>> queues)
    {
        if (seen.Add(url))
        {
            queues[Owner(url)].AddLast(url);
        }
    }

    private static bool AnyPending(Dictionary<string, LinkedList<string>> queues)
    {
        foreach (LinkedList<string> queue in queues.Values)
        {
            if (queue.Count != 0)
            {
                return true;
            }
        }
        return false;
    }
}

/// <summary>Exact port of java.util.Random's 48-bit linear congruential generator.</summary>
public sealed class JavaRandom
{
    private const long Mask = (1L << 48) - 1;
    private long seed;

    public JavaRandom(long seedValue)
    {
        seed = (seedValue ^ 0x5DEECE66DL) & Mask;
    }

    private int Next(int bits)
    {
        seed = unchecked(seed * 0x5DEECE66DL + 0xBL) & Mask;
        return unchecked((int)(seed >>> (48 - bits)));
    }

    public int NextInt(int bound)
    {
        if (bound <= 0)
        {
            throw new ArgumentException("bound must be positive");
        }
        int r = Next(31);
        int m = bound - 1;
        if ((bound & m) == 0)
        {
            return unchecked((int)((bound * (long)r) >> 31));
        }
        int u = r;
        while (true)
        {
            r = u % bound;
            if (unchecked(u - r + m) >= 0)
            {
                break;
            }
            u = Next(31);
        }
        return r;
    }
}

// --- Test Suite ---

public static class Program
{
    private static int failures = 0;

    private static void Check(int number, bool ok, string description)
    {
        Console.WriteLine($"Test {number}: {(ok ? "PASS" : "FAIL")} | {description}");
        if (!ok)
        {
            failures++;
        }
    }

    private static List<string> names = new List<string>();

    private static FakeWeb MakeWeb(int pageCount, long seed, int? limit)
    {
        JavaRandom rng = new JavaRandom(seed);
        names = new List<string>();
        for (int i = 0; i < pageCount; i++)
        {
            names.Add("page-" + i.ToString(CultureInfo.InvariantCulture));
        }
        Dictionary<string, List<string>> links = new Dictionary<string, List<string>>();
        for (int i = 0; i < pageCount; i++)
        {
            SortedSet<string> chosen = new SortedSet<string>(StringComparer.Ordinal);
            int picks = rng.NextInt(4);
            for (int k = 0; k < picks; k++)
            {
                chosen.Add(names[rng.NextInt(names.Count)]);
            }
            if (i + 1 < pageCount)
            {
                chosen.Add(names[i + 1]);               // a chain, so everything is reachable from page-0
            }
            links[names[i]] = new List<string>(chosen);
        }
        links["island-a"] = new List<string> { "island-b" };         // unreachable by links from page-0
        links["island-b"] = new List<string> { "island-a" };
        return new FakeWeb(links, limit);
    }

    private static HashSet<string> Reachable(FakeWeb web, List<string> seeds)
    {
        Dictionary<string, List<string>> pages = web.Pages();
        HashSet<string> found = new HashSet<string>();
        Stack<string> todo = new Stack<string>();
        for (int i = seeds.Count - 1; i >= 0; i--)
        {
            todo.Push(seeds[i]);
        }
        while (todo.Count > 0)
        {
            string url = todo.Pop();
            if (found.Contains(url) || !pages.ContainsKey(url))
            {
                continue;
            }
            found.Add(url);
            foreach (string link in pages[url])
            {
                todo.Push(link);
            }
        }
        return found;
    }

    private static bool AllDownloadedOnce(FakeWeb web, List<string> pageNames)
    {
        foreach (string name in pageNames)
        {
            if (web.Downloads.Get(name) != 1)
            {
                return false;
            }
        }
        return true;
    }

    private static string JavaDouble(double value)
    {
        string text = value.ToString("R", CultureInfo.InvariantCulture);
        if (text.IndexOf('.') < 0 && text.IndexOf('E') < 0)
        {
            text += ".0";
        }
        return text;
    }

    private static bool DatabaseEquals(Dictionary<string, Page> left, Dictionary<string, Page> right)
    {
        if (left.Count != right.Count)
        {
            return false;
        }
        foreach (KeyValuePair<string, Page> entry in left)
        {
            if (!right.TryGetValue(entry.Key, out Page? other) || !entry.Value.Equals(other))
            {
                return false;
            }
        }
        return true;
    }

    public static int Main()
    {
        CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

        FakeWeb web = MakeWeb(200, 1, null);
        List<string> pageNames = names;
        DistributedCrawler crawler = new DistributedCrawler(web, 4);
        Counter<string> stats = crawler.Crawl(new List<string> { "page-0" });
        HashSet<string> expected = Reachable(web, new List<string> { "page-0" });
        Check(1, crawler.Database.Keys.ToHashSet().SetEquals(expected) && expected.Count == 200 && stats.Get("downloaded") == 200,
            "a crawl from one seed copies every reachable page (200), cycles included | Got: " + crawler.Database.Count
                + " stored, " + stats.Get("downloaded") + " downloads");

        Check(2, AllDownloadedOnce(web, pageNames) && !crawler.Database.ContainsKey("island-a"),
            "each page is downloaded exactly once; pages without incoming links are not discovered unless seeded");

        DistributedCrawler other = new DistributedCrawler(MakeWeb(200, 1, null), 4);
        other.Crawl(new List<string> { "page-0", "island-a" });
        Check(3, other.Database.ContainsKey("island-a") && other.Database.ContainsKey("island-b")
                && other.Database.Count == 202,
            "adding the isolated page as a seed reaches its island too");

        List<string> share = new List<string>();
        double min = double.MaxValue;
        double max = 0;
        foreach (string worker in crawler.Workers)
        {
            double s = crawler.Handled.Get(worker) / 200.0;
            share.Add(JavaDouble(Math.Floor(s * 100 + 0.5) / 100.0));
            min = Math.Min(min, s);
            max = Math.Max(max, s);
        }
        Check(4, share.Count == 4 && min > 0.12 && max < 0.40,
            "work is spread over the 4 clients (shares [" + string.Join(", ", share) + "])");

        Dictionary<string, string> before = new Dictionary<string, string>();
        foreach (string url in pageNames)
        {
            before[url] = crawler.Owner(url);
        }
        string removed = crawler.Workers[0];
        crawler.Workers.Remove(removed);
        List<string> moved = new List<string>();
        bool onlyRemovedMoved = true;
        foreach (string url in pageNames)
        {
            string after = crawler.Owner(url);
            if (before[url] != after)
            {
                moved.Add(url);
                onlyRemovedMoved &= before[url] == removed;
            }
        }
        Check(5, moved.Count > 0 && onlyRemovedMoved,
            "removing a client moves only the URLs it owned (" + moved.Count
                + " of 200); every other URL keeps its owner");

        web = MakeWeb(200, 2, 15);
        pageNames = names;
        crawler = new DistributedCrawler(web, 4);
        stats = crawler.Crawl(new List<string> { "page-0" });
        Check(6, crawler.Database.Keys.ToHashSet().SetEquals(Reachable(web, new List<string> { "page-0" }))
                && stats.Get("replaced") >= 5 && stats.Get("blocked") == stats.Get("replaced"),
            "clients blacklisted after 15 requests: the crawl still copies everything, replacing "
                + stats.Get("replaced") + " blocked machines");

        HashSet<string> activeAndRetired = new HashSet<string>(crawler.Workers);
        activeAndRetired.IntersectWith(new HashSet<string>(crawler.Retired));
        Check(7, AllDownloadedOnce(web, pageNames) && activeAndRetired.Count == 0
                && web.Blacklisted.SetEquals(new HashSet<string>(crawler.Retired)),
            "a blocked request re-queues its page (no page lost or downloaded twice), and blocked clients never work again");

        web = MakeWeb(30, 3, 0);
        bool ok;
        try
        {
            new DistributedCrawler(web, 2, 5).Crawl(new List<string> { "page-0" });
            ok = false;
        }
        catch (InvalidOperationException)
        {
            ok = true;
        }
        Check(8, ok, "a site that blocks every client makes the crawl give up with InvalidOperationException instead of looping forever");

        web = MakeWeb(120, 4, null);
        crawler = new DistributedCrawler(web, 3);
        crawler.Crawl(new List<string> { "page-0" });
        Dictionary<string, Page> snapshot = new Dictionary<string, Page>(crawler.Database);
        int downloadsBefore = web.Downloads.Total();
        stats = crawler.Crawl(new List<string> { "page-0" });
        Check(9, stats.Get("downloaded") == 0 && stats.Get("not_modified") == 120 && web.Downloads.Total() == downloadsBefore
                && DatabaseEquals(crawler.Database, snapshot),
            "re-crawling an unchanged site downloads nothing (120 NOT_MODIFIED answers) and changes nothing | " + stats);

        SortedSet<string> page10 = new SortedSet<string>(web.Pages()["page-10"], StringComparer.Ordinal);
        page10.Add("new-article");
        web.EditPage("page-10", new List<string>(page10));
        web.AddPage("new-article", new List<string> { "page-3" });
        List<string> page50 = new List<string>();
        foreach (string link in web.Pages()["page-50"])
        {
            if (link != "page-51")
            {
                page50.Add(link);
            }
        }
        page50.Add("page-51");
        web.EditPage("page-50", page50);                          // edited, same links
        web.RemovePage("page-77");
        int before2 = web.Downloads.Total();
        stats = crawler.Crawl(new List<string> { "page-0" });
        int newDownloads = web.Downloads.Total() - before2;
        // Removing page-77 cuts the chain, so how many existing pages stay reachable depends on the random links:
        // every reachable existing page is either downloaded (3 changed or new) or answered NOT_MODIFIED.
        int reachableExisting = Reachable(web, new List<string> { "page-0" }).Count;
        ok = stats.Get("downloaded") == 3 && newDownloads == 3 && crawler.Database.ContainsKey("new-article")
            && !crawler.Database.ContainsKey("page-77")
            && crawler.Database.TryGetValue("page-10", out Page? page10Stored) && page10Stored.Revision == 2
            && stats.Get("missing") == 1 && stats.Get("not_modified") == reachableExisting - 3;
        Check(10, ok, "after 2 edits, 1 new page and 1 deletion, the next pass re-downloads only the 3 changed or new pages, "
            + "finds the new page through the edited one, and drops the deleted page | " + stats);

        web = new FakeWeb(new Dictionary<string, List<string>>
        {
            ["a"] = new List<string> { "b", "ghost" },
            ["b"] = new List<string> { "a" }
        });
        crawler = new DistributedCrawler(web, 2);
        stats = crawler.Crawl(new List<string> { "a" });
        Check(11, crawler.Database.Keys.ToHashSet().SetEquals(new[] { "a", "b" }) && stats.Get("missing") == 1
                && stats.Get("downloaded") == 2,
            "a link to a missing page is counted and skipped, a two-page cycle terminates | " + stats);

        int errors = 0;
        try
        {
            new DistributedCrawler(web, 0);
        }
        catch (ArgumentException)
        {
            errors++;
        }
        Check(12, errors == 1, "zero client machines raises ArgumentException");

        return failures > 0 ? 1 : 0;
    }
}
