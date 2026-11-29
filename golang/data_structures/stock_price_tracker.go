//go:build ignore

// This problem was asked by Two Sigma.
//
// You're tracking stock price at a given instance of time. Implement an API with the following functions: Add(), Update(), Remove(), which adds/updates/removes a datapoint for the stock price you are tracking. The data is given as (timestamp, price), where timestamp is specified in unix epoch time.
//
// Also, provide Max(), Min(), and Average() functions that give the max/min/average of all values seen thus far
package main

import (
	"container/heap"
	"errors"
	"fmt"
	"math"
	"math/big"
	"math/rand"
	"os"
	"strconv"
	"strings"
)

// Sentinel errors: ErrInvalidArgument plays the role of IllegalArgumentException and ErrNoSuchElement the role of
// NoSuchElementException.
var (
	ErrInvalidArgument = errors.New("invalid argument")
	ErrNoSuchElement   = errors.New("no such element")
)

type entry struct {
	price     float64
	timestamp int64
}

// entryHeap is a container/heap implementation over entries with a pluggable ordering.
type entryHeap struct {
	items []entry
	less  func(a, b entry) bool
}

func (h *entryHeap) Len() int           { return len(h.items) }
func (h *entryHeap) Less(i, j int) bool { return h.less(h.items[i], h.items[j]) }
func (h *entryHeap) Swap(i, j int)      { h.items[i], h.items[j] = h.items[j], h.items[i] }
func (h *entryHeap) Push(x any)         { h.items = append(h.items, x.(entry)) }
func (h *entryHeap) Pop() any {
	last := len(h.items) - 1
	item := h.items[last]
	h.items = h.items[:last]
	return item
}

// StockPriceTracker keeps datapoints in a map timestamp -> price, together with a running exact sum (a big.Rat
// built from the exact binary value of each float64, so repeated add/remove never drifts the way a float64 total
// would) and a count. Average is therefore O(1). Max and Min use a max-heap and a min-heap of (price, timestamp)
// entries with lazy deletion: Update and Remove do not search the heaps; an entry is simply ignored, and popped,
// when it surfaces on top while the map no longer holds that exact (timestamp, price). Each entry is popped at
// most once, so every operation is O(log n) amortised.
//
// "All values seen thus far" is read as the datapoints currently held: an updated point counts with its new
// price, and a removed point no longer counts. Max, Min and Average return ok=false when there are none. Add on an
// existing timestamp returns ErrInvalidArgument (use Update); Update or Remove on an unknown timestamp returns
// ErrNoSuchElement. Prices must be finite numbers (NaN and infinities return ErrInvalidArgument).
//
// Time Complexity: Add, Update, Remove O(log n); Max, Min O(log n) amortised; Average O(1)
// Space Complexity: O(n + number of updates) until stale heap entries are purged
type StockPriceTracker struct {
	prices  map[int64]float64
	maxHeap *entryHeap // same ordering as the tuples (-price, timestamp)
	minHeap *entryHeap // same ordering as the tuples (price, timestamp)
	total   *big.Rat
}

// NewStockPriceTracker returns an empty tracker.
func NewStockPriceTracker() *StockPriceTracker {
	return &StockPriceTracker{
		prices: make(map[int64]float64),
		maxHeap: &entryHeap{less: func(a, b entry) bool {
			if a.price != b.price {
				return a.price > b.price
			}
			return a.timestamp < b.timestamp
		}},
		minHeap: &entryHeap{less: func(a, b entry) bool {
			if a.price != b.price {
				return a.price < b.price
			}
			return a.timestamp < b.timestamp
		}},
		total: new(big.Rat),
	}
}

func checkPrice(price float64) error {
	if math.IsNaN(price) || math.IsInf(price, 0) {
		return fmt.Errorf("%w: price must be a finite number, got %v", ErrInvalidArgument, price)
	}
	return nil
}

// exact returns the exact binary value of a finite float64.
func exact(price float64) *big.Rat {
	return new(big.Rat).SetFloat64(price)
}

func (t *StockPriceTracker) push(timestamp int64, price float64) {
	e := entry{price: price, timestamp: timestamp}
	heap.Push(t.maxHeap, e)
	heap.Push(t.minHeap, e)
}

// Add records a new datapoint; an existing timestamp is an error (use Update).
func (t *StockPriceTracker) Add(timestamp int64, price float64) error {
	if err := checkPrice(price); err != nil {
		return err
	}
	if _, exists := t.prices[timestamp]; exists {
		return fmt.Errorf("%w: timestamp %d already has a price; use update", ErrInvalidArgument, timestamp)
	}
	t.prices[timestamp] = price
	t.total.Add(t.total, exact(price))
	t.push(timestamp, price)
	return nil
}

// Update replaces the price of an existing datapoint.
func (t *StockPriceTracker) Update(timestamp int64, price float64) error {
	if err := checkPrice(price); err != nil {
		return err
	}
	old, exists := t.prices[timestamp]
	if !exists {
		return fmt.Errorf("%w: unknown timestamp %d", ErrNoSuchElement, timestamp)
	}
	t.total.Add(t.total, exact(price))
	t.total.Sub(t.total, exact(old))
	t.prices[timestamp] = price
	if price != old {
		t.push(timestamp, price)
	}
	return nil
}

// Remove deletes an existing datapoint.
func (t *StockPriceTracker) Remove(timestamp int64) error {
	old, exists := t.prices[timestamp]
	if !exists {
		return fmt.Errorf("%w: unknown timestamp %d", ErrNoSuchElement, timestamp)
	}
	delete(t.prices, timestamp)
	t.total.Sub(t.total, exact(old))
	return nil
}

func (t *StockPriceTracker) isLive(e entry) bool {
	current, exists := t.prices[e.timestamp]
	return exists && current == e.price
}

// Max returns the highest current price, or ok=false when the tracker is empty.
func (t *StockPriceTracker) Max() (price float64, ok bool) {
	for t.maxHeap.Len() > 0 && !t.isLive(t.maxHeap.items[0]) {
		heap.Pop(t.maxHeap)
	}
	if t.maxHeap.Len() == 0 {
		return 0, false
	}
	return t.maxHeap.items[0].price, true
}

// Min returns the lowest current price, or ok=false when the tracker is empty.
func (t *StockPriceTracker) Min() (price float64, ok bool) {
	for t.minHeap.Len() > 0 && !t.isLive(t.minHeap.items[0]) {
		heap.Pop(t.minHeap)
	}
	if t.minHeap.Len() == 0 {
		return 0, false
	}
	return t.minHeap.items[0].price, true
}

// Average returns the average of the current prices (exact sum, one final rounding to float64), or ok=false when
// empty.
func (t *StockPriceTracker) Average() (avg float64, ok bool) {
	if len(t.prices) == 0 {
		return 0, false
	}
	return exactAverage(t.total, len(t.prices)), true
}

// Size returns the number of datapoints currently held.
func (t *StockPriceTracker) Size() int {
	return len(t.prices)
}

func exactAverage(sum *big.Rat, count int) float64 {
	q := new(big.Rat).Quo(sum, new(big.Rat).SetInt64(int64(count)))
	f, _ := q.Float64()
	return f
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

// jf formats a float64 the way Java's Double.toString does for simple values (1.0 instead of 1).
func jf(x float64) string {
	s := strconv.FormatFloat(x, 'f', -1, 64)
	if !strings.Contains(s, ".") {
		s += ".0"
	}
	return s
}

// mustOK drops the error of a call that is expected to succeed in the test setup.
func mustOK(err error) {
	if err != nil {
		panic(err)
	}
}

func main() {
	tracker := NewStockPriceTracker()
	_, hasMax := tracker.Max()
	_, hasMin := tracker.Min()
	_, hasAvg := tracker.Average()
	ok := !hasMax && !hasMin && !hasAvg && tracker.Size() == 0
	check(1, ok, "an empty tracker has no max, min or average")

	mustOK(tracker.Add(1600000000, 100.0))
	mustOK(tracker.Add(1600000060, 105.5))
	mustOK(tracker.Add(1600000120, 98.25))
	mx, _ := tracker.Max()
	mn, _ := tracker.Min()
	avg, _ := tracker.Average()
	ok = mx == 105.5 && mn == 98.25 && math.Abs(avg-(100+105.5+98.25)/3) < 1e-12
	check(2, ok, "three datapoints: max 105.5, min 98.25, average "+fmt.Sprintf("%.4f", avg))

	mustOK(tracker.Update(1600000060, 90.0))
	mx, _ = tracker.Max()
	mn, _ = tracker.Min()
	avg, _ = tracker.Average()
	ok = mx == 100.0 && mn == 90.0 && math.Abs(avg-(100+90+98.25)/3) < 1e-12
	check(3, ok, "updating the old maximum down to 90 moves max to 100 and min to 90 | Got: "+jf(mx)+", "+jf(mn))

	mustOK(tracker.Remove(1600000000))
	mx, _ = tracker.Max()
	mn, _ = tracker.Min()
	ok = mx == 98.25 && mn == 90.0 && tracker.Size() == 2
	check(4, ok, "removing the 100 datapoint leaves max 98.25 | Got: "+jf(mx))

	mustOK(tracker.Update(1600000060, 90.0))
	mustOK(tracker.Update(1600000060, 99.0))
	mustOK(tracker.Update(1600000060, 90.0))
	mn, _ = tracker.Min()
	mx, _ = tracker.Max()
	ok = mn == 90.0 && mx == 98.25
	check(5, ok, "a price going away and coming back is handled (stale heap entries are never trusted)")

	// The Python test also feeds "9" and True; wrong types cannot be expressed with a float64 parameter, so
	// an update with NaN and a -infinity add take their places.
	t := tracker
	actions := []func() error{
		func() error { return t.Add(1600000060, 1) },
		func() error { return t.Update(5, 1) },
		func() error { return t.Remove(5) },
		func() error { return t.Add(7, math.NaN()) },
		func() error { return t.Add(7, math.Inf(1)) },
		func() error { return t.Add(7, math.Inf(-1)) },
		func() error { return t.Update(1600000060, math.NaN()) },
	}
	errCount := 0
	for _, action := range actions {
		err := action()
		if errors.Is(err, ErrInvalidArgument) || errors.Is(err, ErrNoSuchElement) {
			errCount++
		}
	}
	mn, _ = tracker.Min()
	mx, _ = tracker.Max()
	check(6, errCount == 7 && tracker.Size() == 2 && mn == 90.0 && mx == 98.25,
		"duplicate add, unknown update/remove and non-finite prices are rejected without changing state")

	tracker = NewStockPriceTracker()
	for i := int64(0); i < 1000; i++ {
		mustOK(tracker.Add(i, 0.1))
	}
	for i := int64(0); i < 1000; i++ {
		mustOK(tracker.Remove(i))
	}
	mustOK(tracker.Add(5, 0.1))
	avg, _ = tracker.Average()
	check(7, avg == 0.1, "the exact running sum has no double drift after 1000 adds and removes "+
		"(average is exactly 0.1) | Got: "+jf(avg))

	testNumber := 7
	seedsAndSpans := [][2]int64{{176, 8}, {177, 60}, {178, 1000}}
	for _, seedAndSpan := range seedsAndSpans {
		testNumber++
		span := int(seedAndSpan[1])
		rng := rand.New(rand.NewSource(seedAndSpan[0]))
		subject := NewStockPriceTracker()
		oracle := make(map[int64]float64)
		bad := ""
		for step := 0; step < 5000; step++ {
			timestamp := int64(rng.Intn(span))
			var price float64
			if rng.Intn(2) == 0 {
				price = float64(1 + rng.Intn(50))
			} else {
				price = math.Floor((1+rng.Float64()*49)*100+0.5) / 100.0
			}
			if _, exists := oracle[timestamp]; !exists {
				mustOK(subject.Add(timestamp, price))
				oracle[timestamp] = price
			} else if rng.Float64() < 0.5 {
				mustOK(subject.Update(timestamp, price))
				oracle[timestamp] = price
			} else {
				mustOK(subject.Remove(timestamp))
				delete(oracle, timestamp)
			}
			if len(oracle) > 0 {
				sum := new(big.Rat)
				expectedMax := math.Inf(-1)
				expectedMin := math.Inf(1)
				for _, v := range oracle {
					sum.Add(sum, exact(v))
					expectedMax = math.Max(expectedMax, v)
					expectedMin = math.Min(expectedMin, v)
				}
				want := exactAverage(sum, len(oracle))
				gotMax, _ := subject.Max()
				gotMin, _ := subject.Min()
				gotAvg, _ := subject.Average()
				if gotMax != expectedMax || gotMin != expectedMin || gotAvg != want {
					bad = fmt.Sprintf("mismatch at step %d", step)
					break
				}
			} else {
				_, m := subject.Max()
				_, a := subject.Average()
				if m || a {
					bad = fmt.Sprintf("expected empty at step %d", step)
					break
				}
			}
		}
		check(testNumber, bad == "", fmt.Sprintf("5000 seeded random add/update/remove over %d timestamps: max, "+
			"min and average match a recomputation after every step | %s", span, bad))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
