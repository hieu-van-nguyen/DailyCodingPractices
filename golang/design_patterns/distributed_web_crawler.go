//go:build ignore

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

package main

import (
	"crypto/sha256"
	"encoding/binary"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"reflect"
	"slices"
	"strings"
)

// BlockedError: the site refused this client (rate limit exceeded or blacklisted).
type BlockedError struct{ ClientID string }

func (e *BlockedError) Error() string { return e.ClientID }

// NotFoundError: the page does not exist (any more).
type NotFoundError struct{ URL string }

func (e *NotFoundError) Error() string { return e.URL }

var (
	// errNoSuchPage mirrors Java's NoSuchElementException.
	errNoSuchPage = errors.New("no such page")
	// errGaveUp mirrors Java's IllegalStateException when the site keeps blocking new clients.
	errGaveUp = errors.New("the site keeps blocking new clients; giving up")
	// errNoClients mirrors Java's IllegalStateException when the client pool is empty.
	errNoClients = errors.New("no client machines")
	// errNeedClient mirrors Java's IllegalArgumentException for a pool of zero machines.
	errNeedClient = errors.New("need at least one client machine")
)

// Page is a page revision with its outgoing links.
type Page struct {
	Revision int
	Links    []string
}

// notModified is the answer of a conditional fetch for an unchanged page (compared by identity).
var notModified = &Page{Revision: -1, Links: nil}

// Counter is a minimal stand-in for Python's collections.Counter: missing keys read as 0.
// Keys keep their first-insertion order (like Java's LinkedHashMap) so printing is deterministic.
type Counter[K comparable] struct {
	keys   []K
	counts map[K]int
}

// NewCounter returns an empty Counter.
func NewCounter[K comparable]() *Counter[K] {
	return &Counter[K]{counts: map[K]int{}}
}

// Increment adds one to the key's count.
func (c *Counter[K]) Increment(key K) {
	if _, ok := c.counts[key]; !ok {
		c.keys = append(c.keys, key)
	}
	c.counts[key]++
}

// Get returns the key's count (0 when missing).
func (c *Counter[K]) Get(key K) int {
	return c.counts[key]
}

// Total returns the sum of all counts.
func (c *Counter[K]) Total() int {
	sum := 0
	for _, value := range c.counts {
		sum += value
	}
	return sum
}

// String formats like Java's Map.toString: {a=1, b=2}.
func (c *Counter[K]) String() string {
	parts := make([]string, 0, len(c.keys))
	for _, key := range c.keys {
		parts = append(parts, fmt.Sprintf("%v=%d", key, c.counts[key]))
	}
	return "{" + strings.Join(parts, ", ") + "}"
}

// FakeWeb is an in-process stand-in for Wikipedia so the design can be run and tested: pages with a
// revision number and outgoing links, an optional per-client request limit (clients over it are
// blacklisted for good), and counters of full downloads. Fetch with the revision the caller already
// holds acts like an HTTP conditional request (If-None-Match): an unchanged page answers notModified
// without sending the body.
type FakeWeb struct {
	pages       map[string]Page
	limit       *int
	requests    *Counter[string]
	Blacklisted map[string]struct{}
	Downloads   *Counter[string]
}

// NewFakeWebWithLimit builds a web; maxRequestsPerClient may be nil for no limit.
func NewFakeWebWithLimit(linksByPage map[string][]string, maxRequestsPerClient *int) *FakeWeb {
	w := &FakeWeb{
		pages:       map[string]Page{},
		limit:       maxRequestsPerClient,
		requests:    NewCounter[string](),
		Blacklisted: map[string]struct{}{},
		Downloads:   NewCounter[string](),
	}
	for url, links := range linksByPage {
		w.pages[url] = Page{Revision: 1, Links: slices.Clone(links)}
	}
	return w
}

// NewFakeWeb builds a web with no request limit.
func NewFakeWeb(linksByPage map[string][]string) *FakeWeb {
	return NewFakeWebWithLimit(linksByPage, nil)
}

// AddPage adds (or replaces) a page at revision 1.
func (w *FakeWeb) AddPage(url string, links []string) {
	w.pages[url] = Page{Revision: 1, Links: slices.Clone(links)}
}

// EditPage bumps the revision and replaces the links; errors if the page does not exist.
func (w *FakeWeb) EditPage(url string, links []string) error {
	page, ok := w.pages[url]
	if !ok {
		return fmt.Errorf("%w: %s", errNoSuchPage, url)
	}
	w.pages[url] = Page{Revision: page.Revision + 1, Links: slices.Clone(links)}
	return nil
}

// RemovePage deletes a page; errors if the page does not exist.
func (w *FakeWeb) RemovePage(url string) error {
	if _, ok := w.pages[url]; !ok {
		return fmt.Errorf("%w: %s", errNoSuchPage, url)
	}
	delete(w.pages, url)
	return nil
}

// Pages returns a snapshot of url to links.
func (w *FakeWeb) Pages() map[string][]string {
	snapshot := make(map[string][]string, len(w.pages))
	for url, page := range w.pages {
		snapshot[url] = page.Links
	}
	return snapshot
}

// Fetch returns the page, or notModified when knownRevision (may be nil) is current.
// Errors are *BlockedError or *NotFoundError.
func (w *FakeWeb) Fetch(clientID, url string, knownRevision *int) (*Page, error) {
	if _, blocked := w.Blacklisted[clientID]; blocked {
		return nil, &BlockedError{ClientID: clientID}
	}
	w.requests.Increment(clientID)
	if w.limit != nil && w.requests.Get(clientID) > *w.limit {
		w.Blacklisted[clientID] = struct{}{}
		return nil, &BlockedError{ClientID: clientID}
	}
	page, ok := w.pages[url]
	if !ok {
		return nil, &NotFoundError{URL: url}
	}
	if knownRevision != nil && page.Revision == *knownRevision {
		return notModified, nil
	}
	w.Downloads.Increment(url)
	return &Page{Revision: page.Revision, Links: slices.Clone(page.Links)}, nil
}

// score is the first 8 bytes of SHA-256("worker|url") as an unsigned 64-bit number.
func score(worker, url string) uint64 {
	digest := sha256.Sum256([]byte(worker + "|" + url))
	return binary.BigEndian.Uint64(digest[:8])
}

// deque is a FIFO queue of URLs (slice with a head index).
type deque struct {
	items []string
	head  int
}

func (d *deque) empty() bool { return d.head >= len(d.items) }

func (d *deque) addLast(s string) { d.items = append(d.items, s) }

func (d *deque) pollFirst() string {
	s := d.items[d.head]
	d.head++
	return s
}

func (d *deque) remaining() []string { return d.items[d.head:] }

// DistributedCrawler is the coordinator ("server") of a crawl over a pool of client machines.
//
// How pages are reached: a breadth-first crawl from seed pages. Every page fetched is parsed for
// links; each link not yet seen in this pass is queued, so everything reachable by links from the
// seeds is eventually visited (pages with no incoming links must be added as extra seeds, e.g. from
// the periodic dump or a category list).
//
// Splitting the work: each URL has exactly one owner client, chosen by rendezvous
// (highest-random-weight) hashing: the client whose hash with the URL is largest. Load spreads
// evenly, no client needs a central lookup, and when a client leaves only ITS URLs move to other
// clients; URLs owned by the rest do not shuffle (plain hash-mod-N would remap nearly everything).
//
// Visited tracking: a set of URLs per pass guarantees a page is queued once (so links in cycles do
// not loop). The database itself records the revision of every stored page, which makes the crawl
// restartable and is what update detection uses (below). At real scale the set becomes a sharded
// key-value store or Bloom filter partitioned by the same hash.
//
// Blacklisting: the coordinator treats BlockedError as that machine's end: it retires the client,
// brings in a fresh one (a new machine/IP), re-queues the failed URL and everything that client had
// pending to the owners the hash now picks, and carries on. Politeness (spacing requests, honouring
// robots.txt) is what prevents most blocks in the first place; maxReplacements stops an endless
// replace-and-block loop when the site is refusing everyone (errGaveUp).
//
// Updates: running Crawl again over the existing database is an incremental update. A known page is
// requested with its stored revision; an unchanged page costs only a cheap notModified answer and
// its stored links are reused to keep walking, a changed page is re-downloaded and its new links are
// followed (that is how newly added pages are found: some page links to them), and a page that has
// vanished is deleted from the database. (Pages that are no longer reachable from any seed are left
// in place rather than guessed to be deleted.)
//
// Time Complexity: O(P + L) fetches and queue operations per pass for P pages and L links
// Space Complexity: O(P + L) for the database and the visited set
type DistributedCrawler struct {
	Web             *FakeWeb
	Database        map[string]Page // url -> (revision, links)
	Workers         []string
	Retired         []string
	Handled         *Counter[string] // pages handled per client, for load checks
	created         int
	maxReplacements int
}

// NewDistributedCrawler creates a crawler with workerCount clients and up to 100 replacements.
func NewDistributedCrawler(web *FakeWeb, workerCount int) (*DistributedCrawler, error) {
	return NewDistributedCrawlerWithMax(web, workerCount, 100)
}

// NewDistributedCrawlerWithMax creates a crawler; errors when workerCount < 1.
func NewDistributedCrawlerWithMax(web *FakeWeb, workerCount, maxReplacements int) (*DistributedCrawler, error) {
	if workerCount < 1 {
		return nil, errNeedClient
	}
	c := &DistributedCrawler{
		Web:             web,
		Database:        map[string]Page{},
		Handled:         NewCounter[string](),
		maxReplacements: maxReplacements,
	}
	for i := 0; i < workerCount; i++ {
		c.newWorker()
	}
	return c, nil
}

func (c *DistributedCrawler) newWorker() string {
	worker := fmt.Sprintf("client-%d", c.created)
	c.created++
	c.Workers = append(c.Workers, worker)
	return worker
}

// Owner returns the one client that owns this URL (rendezvous hashing; the first of equal scores wins).
func (c *DistributedCrawler) Owner(url string) (string, error) {
	best := ""
	found := false
	var bestScore uint64
	for _, worker := range c.Workers {
		s := score(worker, url)
		if !found || s > bestScore {
			best = worker
			bestScore = s
			found = true
		}
	}
	if !found {
		return "", errNoClients
	}
	return best, nil
}

// Crawl does one pass from the seeds. Returns a Counter with the keys downloaded, not_modified,
// missing, blocked and replaced.
func (c *DistributedCrawler) Crawl(seeds []string) (*Counter[string], error) {
	stats := NewCounter[string]()
	seen := map[string]struct{}{}
	queues := map[string]*deque{}
	for _, worker := range c.Workers {
		queues[worker] = &deque{}
	}

	for _, seed := range seeds {
		if err := c.enqueue(seed, seen, queues); err != nil {
			return nil, err
		}
	}

	for anyPending(queues) {
		for _, worker := range slices.Clone(c.Workers) {
			queue := queues[worker]
			if queue.empty() {
				continue
			}
			url := queue.pollFirst()
			known, hasKnown := c.Database[url]
			var knownRevision *int
			if hasKnown {
				revision := known.Revision
				knownRevision = &revision
			}
			answer, err := c.Web.Fetch(worker, url, knownRevision)
			if err != nil {
				var blocked *BlockedError
				var missing *NotFoundError
				switch {
				case errors.As(err, &blocked):
					stats.Increment("blocked")
					if stats.Get("replaced") >= c.maxReplacements {
						return nil, errGaveUp
					}
					pending := []string{url}
					pending = append(pending, queue.remaining()...)
					delete(queues, worker)
					c.Workers = removeFirst(c.Workers, worker)
					c.Retired = append(c.Retired, worker)
					queues[c.newWorker()] = &deque{}
					stats.Increment("replaced")
					for _, item := range pending {
						owner, ownerErr := c.Owner(item)
						if ownerErr != nil {
							return nil, ownerErr
						}
						queues[owner].addLast(item)
					}
					continue
				case errors.As(err, &missing):
					delete(c.Database, url)
					stats.Increment("missing")
					continue
				default:
					return nil, err
				}
			}
			c.Handled.Increment(worker)
			var links []string
			if answer == notModified {
				stats.Increment("not_modified")
				links = known.Links
			} else {
				links = answer.Links
				c.Database[url] = Page{Revision: answer.Revision, Links: links}
				stats.Increment("downloaded")
			}
			for _, link := range links {
				if err := c.enqueue(link, seen, queues); err != nil {
					return nil, err
				}
			}
		}
	}
	return stats, nil
}

func (c *DistributedCrawler) enqueue(url string, seen map[string]struct{}, queues map[string]*deque) error {
	if _, ok := seen[url]; ok {
		return nil
	}
	seen[url] = struct{}{}
	owner, err := c.Owner(url)
	if err != nil {
		return err
	}
	queues[owner].addLast(url)
	return nil
}

func anyPending(queues map[string]*deque) bool {
	for _, queue := range queues {
		if !queue.empty() {
			return true
		}
	}
	return false
}

// removeFirst removes the first occurrence of value (like Java's List.remove(Object)).
func removeFirst(items []string, value string) []string {
	if i := slices.Index(items, value); i >= 0 {
		return slices.Delete(items, i, i+1)
	}
	return items
}

// --- Test Suite ---

var failures int

func check(number int, ok bool, description string) {
	status := "PASS"
	if !ok {
		status = "FAIL"
		failures++
	}
	fmt.Printf("Test %d: %s | %s\n", number, status, description)
}

var names []string

func intPtr(v int) *int { return &v }

func mustNil(err error) {
	if err != nil {
		panic(err)
	}
}

func mustCrawler(c *DistributedCrawler, err error) *DistributedCrawler {
	mustNil(err)
	return c
}

func mustCrawl(stats *Counter[string], err error) *Counter[string] {
	mustNil(err)
	return stats
}

func mustOwner(owner string, err error) string {
	mustNil(err)
	return owner
}

func makeWeb(pageCount int, seed int64, limit *int) *FakeWeb {
	rng := rand.New(rand.NewSource(seed))
	names = nil
	for i := 0; i < pageCount; i++ {
		names = append(names, fmt.Sprintf("page-%d", i))
	}
	links := map[string][]string{}
	for i := 0; i < pageCount; i++ {
		chosen := map[string]struct{}{}
		picks := rng.Intn(4)
		for k := 0; k < picks; k++ {
			chosen[names[rng.Intn(len(names))]] = struct{}{}
		}
		if i+1 < pageCount {
			chosen[names[i+1]] = struct{}{} // a chain, so everything is reachable from page-0
		}
		links[names[i]] = sortedKeys(chosen)
	}
	links["island-a"] = []string{"island-b"} // unreachable by links from page-0
	links["island-b"] = []string{"island-a"}
	return NewFakeWebWithLimit(links, limit)
}

// sortedKeys returns the keys of a set in sorted order (Java used a TreeSet).
func sortedKeys[V any](m map[string]V) []string {
	keys := make([]string, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	slices.Sort(keys)
	return keys
}

func reachable(web *FakeWeb, seeds []string) map[string]struct{} {
	pages := web.Pages()
	found := map[string]struct{}{}
	todo := slices.Clone(seeds) // used as a stack
	for len(todo) > 0 {
		url := todo[len(todo)-1]
		todo = todo[:len(todo)-1]
		if _, ok := found[url]; ok {
			continue
		}
		links, ok := pages[url]
		if !ok {
			continue
		}
		found[url] = struct{}{}
		todo = append(todo, links...)
	}
	return found
}

func allDownloadedOnce(web *FakeWeb, pageNames []string) bool {
	for _, name := range pageNames {
		if web.Downloads.Get(name) != 1 {
			return false
		}
	}
	return true
}

// sameKeys reports whether the database holds exactly the given set of URLs.
func sameKeys(database map[string]Page, set map[string]struct{}) bool {
	if len(database) != len(set) {
		return false
	}
	for url := range database {
		if _, ok := set[url]; !ok {
			return false
		}
	}
	return true
}

func setOf(items ...string) map[string]struct{} {
	set := map[string]struct{}{}
	for _, item := range items {
		set[item] = struct{}{}
	}
	return set
}

func main() {
	web := makeWeb(200, 1, nil)
	pageNames := names
	crawler := mustCrawler(NewDistributedCrawler(web, 4))
	stats := mustCrawl(crawler.Crawl([]string{"page-0"}))
	expected := reachable(web, []string{"page-0"})
	check(1, sameKeys(crawler.Database, expected) && len(expected) == 200 && stats.Get("downloaded") == 200,
		fmt.Sprintf("a crawl from one seed copies every reachable page (200), cycles included | Got: %d stored, %d downloads",
			len(crawler.Database), stats.Get("downloaded")))

	_, hasIslandA := crawler.Database["island-a"]
	check(2, allDownloadedOnce(web, pageNames) && !hasIslandA,
		"each page is downloaded exactly once; pages without incoming links are not discovered unless seeded")

	other := mustCrawler(NewDistributedCrawler(makeWeb(200, 1, nil), 4))
	mustCrawl(other.Crawl([]string{"page-0", "island-a"}))
	_, a := other.Database["island-a"]
	_, b := other.Database["island-b"]
	check(3, a && b && len(other.Database) == 202,
		"adding the isolated page as a seed reaches its island too")

	var share []string
	minShare := 1e300
	maxShare := 0.0
	for _, worker := range crawler.Workers {
		s := float64(crawler.Handled.Get(worker)) / 200.0
		share = append(share, fmt.Sprintf("%g", float64(int(s*100+0.5))/100.0))
		minShare = min(minShare, s)
		maxShare = max(maxShare, s)
	}
	check(4, len(share) == 4 && minShare > 0.12 && maxShare < 0.40,
		"work is spread over the 4 clients (shares ["+strings.Join(share, ", ")+"])")

	before := map[string]string{}
	for _, url := range pageNames {
		before[url] = mustOwner(crawler.Owner(url))
	}
	removed := crawler.Workers[0]
	crawler.Workers = removeFirst(crawler.Workers, removed)
	var moved []string
	onlyRemovedMoved := true
	for _, url := range pageNames {
		after := mustOwner(crawler.Owner(url))
		if before[url] != after {
			moved = append(moved, url)
			onlyRemovedMoved = onlyRemovedMoved && before[url] == removed
		}
	}
	check(5, len(moved) > 0 && onlyRemovedMoved,
		fmt.Sprintf("removing a client moves only the URLs it owned (%d of 200); every other URL keeps its owner", len(moved)))

	web = makeWeb(200, 2, intPtr(15))
	pageNames = names
	crawler = mustCrawler(NewDistributedCrawler(web, 4))
	stats = mustCrawl(crawler.Crawl([]string{"page-0"}))
	check(6, sameKeys(crawler.Database, reachable(web, []string{"page-0"})) && stats.Get("replaced") >= 5 &&
		stats.Get("blocked") == stats.Get("replaced"),
		fmt.Sprintf("clients blacklisted after 15 requests: the crawl still copies everything, replacing %d blocked machines",
			stats.Get("replaced")))

	activeAndRetired := 0
	for _, worker := range crawler.Workers {
		if slices.Contains(crawler.Retired, worker) {
			activeAndRetired++
		}
	}
	blacklistedMatchesRetired := len(web.Blacklisted) == len(setOf(crawler.Retired...))
	for _, worker := range crawler.Retired {
		if _, ok := web.Blacklisted[worker]; !ok {
			blacklistedMatchesRetired = false
		}
	}
	check(7, allDownloadedOnce(web, pageNames) && activeAndRetired == 0 && blacklistedMatchesRetired,
		"a blocked request re-queues its page (no page lost or downloaded twice), and blocked clients never work again")

	web = makeWeb(30, 3, intPtr(0))
	ok := false
	if c8, err := NewDistributedCrawlerWithMax(web, 2, 5); err == nil {
		_, err = c8.Crawl([]string{"page-0"})
		ok = errors.Is(err, errGaveUp)
	}
	check(8, ok, "a site that blocks every client makes the crawl give up with an error (Java: IllegalStateException) instead of looping forever")

	web = makeWeb(120, 4, nil)
	crawler = mustCrawler(NewDistributedCrawler(web, 3))
	mustCrawl(crawler.Crawl([]string{"page-0"}))
	snapshot := make(map[string]Page, len(crawler.Database))
	for url, page := range crawler.Database {
		snapshot[url] = page
	}
	downloadsBefore := web.Downloads.Total()
	stats = mustCrawl(crawler.Crawl([]string{"page-0"}))
	check(9, stats.Get("downloaded") == 0 && stats.Get("not_modified") == 120 && web.Downloads.Total() == downloadsBefore &&
		reflect.DeepEqual(crawler.Database, snapshot),
		"re-crawling an unchanged site downloads nothing (120 NOT_MODIFIED answers) and changes nothing | "+stats.String())

	page10 := setOf(web.Pages()["page-10"]...)
	page10["new-article"] = struct{}{}
	mustNil(web.EditPage("page-10", sortedKeys(page10)))
	web.AddPage("new-article", []string{"page-3"})
	var page50 []string
	for _, link := range web.Pages()["page-50"] {
		if link != "page-51" {
			page50 = append(page50, link)
		}
	}
	page50 = append(page50, "page-51")
	mustNil(web.EditPage("page-50", page50)) // edited, same links
	mustNil(web.RemovePage("page-77"))
	before2 := web.Downloads.Total()
	stats = mustCrawl(crawler.Crawl([]string{"page-0"}))
	newDownloads := web.Downloads.Total() - before2
	// Removing page-77 cuts the chain, so how many existing pages stay reachable depends on the random links:
	// every reachable existing page is either downloaded (3 changed or new) or answered NOT_MODIFIED.
	reachableExisting := len(reachable(web, []string{"page-0"}))
	_, hasNew := crawler.Database["new-article"]
	_, has77 := crawler.Database["page-77"]
	ok = stats.Get("downloaded") == 3 && newDownloads == 3 && hasNew && !has77 &&
		crawler.Database["page-10"].Revision == 2 && stats.Get("missing") == 1 &&
		stats.Get("not_modified") == reachableExisting-3
	check(10, ok, "after 2 edits, 1 new page and 1 deletion, the next pass re-downloads only the 3 changed or new pages, "+
		"finds the new page through the edited one, and drops the deleted page | "+stats.String())

	web = NewFakeWeb(map[string][]string{"a": {"b", "ghost"}, "b": {"a"}})
	crawler = mustCrawler(NewDistributedCrawler(web, 2))
	stats = mustCrawl(crawler.Crawl([]string{"a"}))
	check(11, sameKeys(crawler.Database, setOf("a", "b")) && stats.Get("missing") == 1 && stats.Get("downloaded") == 2,
		"a link to a missing page is counted and skipped, a two-page cycle terminates | "+stats.String())

	errCount := 0
	if _, err := NewDistributedCrawler(web, 0); errors.Is(err, errNeedClient) {
		errCount++
	}
	check(12, errCount == 1, "zero client machines returns an error (Java: IllegalArgumentException)")

	if failures > 0 {
		os.Exit(1)
	}
}
