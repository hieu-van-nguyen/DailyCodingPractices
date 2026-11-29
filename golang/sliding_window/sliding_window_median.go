//go:build ignore

// This problem was asked by Microsoft.
//
// Given an array of numbers arr and a window of size k, print out the median of each window of size k starting from the left and moving right by one position each time.
//
// For example, given the following array and k = 3:
//
// [-1, 5, 13, 8, 2, 3, 3, 1]
// Your function should print out the following:
//
// 5 <- median of [-1, 5, 13]
// 8 <- median of [5, 13, 8]
// 8 <- median of [13, 8, 2]
// 3 <- median of [8, 2, 3]
// 3 <- median of [2, 3, 3]
// 3 <- median of [3, 3, 1]
// Recall that the median of an even-sized list is the average of the two middle numbers.

package main

import (
	"bytes"
	"container/heap"
	"errors"
	"fmt"
	"io"
	"math"
	"math/rand"
	"os"
	"slices"
	"sort"
	"strconv"
	"strings"
)

var (
	errKNotPositive = errors.New("k must be a positive integer")
	errNaN          = errors.New("values must not be NaN")
)

// floatHeap is a binary heap of float64 values; max selects a max-heap instead of a min-heap.
type floatHeap struct {
	data  []float64
	isMax bool
}

func (h *floatHeap) Len() int { return len(h.data) }
func (h *floatHeap) Less(i, j int) bool {
	if h.isMax {
		return h.data[i] > h.data[j]
	}
	return h.data[i] < h.data[j]
}
func (h *floatHeap) Swap(i, j int) { h.data[i], h.data[j] = h.data[j], h.data[i] }
func (h *floatHeap) Push(x any)    { h.data = append(h.data, x.(float64)) }
func (h *floatHeap) Pop() any {
	last := len(h.data) - 1
	x := h.data[last]
	h.data = h.data[:last]
	return x
}
func (h *floatHeap) peek() float64 { return h.data[0] }
func (h *floatHeap) poll() float64 { return heap.Pop(h).(float64) }
func (h *floatHeap) add(v float64) { heap.Push(h, v) }

// window is the mutable state of the two-heap window (heaps, lazy-delete counters and live sizes).
type window struct {
	low      *floatHeap // max-heap: smaller half
	high     *floatHeap // min-heap: larger half
	delayed  map[float64]int
	lowSize  int
	highSize int
}

func newWindow() *window {
	return &window{
		low:     &floatHeap{isMax: true},
		high:    &floatHeap{},
		delayed: make(map[float64]int),
	}
}

func (w *window) prune(h *floatHeap) {
	for h.Len() > 0 && w.delayed[h.peek()] > 0 {
		w.delayed[h.peek()]--
		h.poll()
	}
}

func (w *window) rebalance() {
	if w.lowSize > w.highSize+1 {
		w.high.add(w.low.poll())
		w.lowSize--
		w.highSize++
		w.prune(w.low)
	} else if w.lowSize < w.highSize {
		w.low.add(w.high.poll())
		w.highSize--
		w.lowSize++
		w.prune(w.high)
	}
}

func (w *window) add(value float64) {
	if w.low.Len() == 0 || value <= w.low.peek() {
		w.low.add(value)
		w.lowSize++
	} else {
		w.high.add(value)
		w.highSize++
	}
	w.rebalance()
}

func (w *window) remove(value float64) {
	w.delayed[value]++
	if value <= w.low.peek() {
		w.lowSize--
		if value == w.low.peek() {
			w.prune(w.low)
		}
	} else {
		w.highSize--
		if w.high.Len() > 0 && value == w.high.peek() {
			w.prune(w.high)
		}
	}
	w.rebalance()
}

func (w *window) median(k int) float64 {
	if k%2 == 1 {
		return w.low.peek()
	}
	return (w.low.peek() + w.high.peek()) / 2
}

// SlidingWindowMedians uses two heaps to hold the current window: low is a max-heap with the smaller half
// and high a min-heap with the larger half, kept so that low has either as many items as high or one more.
// The median is then low's top (odd k) or the average of both tops (even k). Sliding the window by one adds
// the new element to the right heap, removes the old one and rebalances. Removing from the middle of a heap
// is O(k), so removal is LAZY: the outgoing value is only recorded in a delayed counter and its stale entry
// is discarded when it reaches the top of its heap; the heap sizes that matter are tracked separately as
// counts of live (non-delayed) items. Each element is pushed and popped at most once.
//
// Returns the medians as float64 (an odd-size window gives the element itself, an even-size one the
// average of the two middle values). k must be positive (errKNotPositive otherwise); if k is larger than
// the slice the result is empty. NaN values are rejected with errNaN (they have no order); -0.0 is treated
// as 0.0.
//
// Time Complexity: O(n log k)
// Space Complexity: O(k) live items, plus stale entries awaiting removal
func SlidingWindowMedians(arr []float64, k int) ([]float64, error) {
	if k < 1 {
		return nil, errKNotPositive
	}
	n := len(arr)
	values := make([]float64, n)
	for i := 0; i < n; i++ {
		if math.IsNaN(arr[i]) {
			return nil, errNaN
		}
		values[i] = arr[i] + 0.0 // turns -0.0 into 0.0 so equal values hash and compare alike
	}
	if k > n {
		return []float64{}, nil
	}

	w := newWindow()
	for i := 0; i < k; i++ {
		w.add(values[i])
	}
	result := make([]float64, n-k+1)
	result[0] = w.median(k)
	for i := k; i < n; i++ {
		w.add(values[i])
		w.remove(values[i-k])
		result[i-k+1] = w.median(k)
	}
	return result, nil
}

// SlidingWindowMediansInts is the convenience overload for int slices.
func SlidingWindowMediansInts(arr []int, k int) ([]float64, error) {
	return SlidingWindowMedians(toFloats(arr), k)
}

func toFloats(arr []int) []float64 {
	values := make([]float64, len(arr))
	for i, v := range arr {
		values[i] = float64(v)
	}
	return values
}

func show(value float64) string {
	if value == math.Round(value) && math.Abs(value) < 1e15 {
		return strconv.FormatInt(int64(value), 10)
	}
	return strconv.FormatFloat(value, 'g', -1, 64)
}

func showWindow(arr []float64, start, k int) string {
	parts := make([]string, 0, k)
	for i := start; i < start+k; i++ {
		parts = append(parts, show(arr[i]))
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

// PrintWindowMediansTo writes each median with the window it belongs to, as in the prompt.
func PrintWindowMediansTo(out io.Writer, arr []float64, k int) error {
	medians, err := SlidingWindowMedians(arr, k)
	if err != nil {
		return err
	}
	for start := range medians {
		fmt.Fprintln(out, show(medians[start])+" <- median of "+showWindow(arr, start, k))
	}
	return nil
}

// PrintWindowMedians prints each median with the window it belongs to, as in the prompt.
func PrintWindowMedians(arr []float64, k int) error {
	return PrintWindowMediansTo(os.Stdout, arr, k)
}

// PrintWindowMediansInts is the int-slice overload of PrintWindowMedians.
func PrintWindowMediansInts(out io.Writer, arr []int, k int) error {
	return PrintWindowMediansTo(out, toFloats(arr), k)
}

// SlidingWindowMediansBySorting is an independent oracle: sort every window.
func SlidingWindowMediansBySorting(arr []float64, k int) []float64 {
	count := max(0, len(arr)-k+1)
	result := make([]float64, count)
	for start := 0; start < count; start++ {
		win := slices.Clone(arr[start : start+k])
		sort.Float64s(win)
		if k%2 == 1 {
			result[start] = win[k/2]
		} else {
			result[start] = (win[k/2-1] + win[k/2]) / 2
		}
	}
	return result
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

// sameValues is numeric (not bitwise) equality, so 0.0 and -0.0 compare equal as they do in Python.
func sameValues(a, b []float64) bool {
	if len(a) != len(b) {
		return false
	}
	for i := range a {
		if a[i] != b[i] {
			return false
		}
	}
	return true
}

// javaDoubles formats like Java's Arrays.toString(double[]): [1.0, 2.5].
func javaDoubles(values []float64) string {
	parts := make([]string, len(values))
	for i, v := range values {
		if v == math.Round(v) && math.Abs(v) < 1e7 {
			parts[i] = strconv.FormatFloat(v, 'f', 1, 64)
		} else {
			parts[i] = strconv.FormatFloat(v, 'g', -1, 64)
		}
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func d(values ...float64) []float64 {
	if values == nil {
		return []float64{}
	}
	return values
}

func rejects(values []float64, k int) bool {
	_, err := SlidingWindowMedians(values, k)
	return err != nil
}

// mustMedians panics on error; every call site passes valid arguments.
func mustMedians(values []float64, k int) []float64 {
	result, err := SlidingWindowMedians(values, k)
	if err != nil {
		panic(err)
	}
	return result
}

func main() {
	arr := []int{-1, 5, 13, 8, 2, 3, 3, 1}
	result, _ := SlidingWindowMediansInts(arr, 3)
	check(1, sameValues(result, d(5, 8, 8, 3, 3, 3)),
		"prompt example, k=3 | Expected: [5, 8, 8, 3, 3, 3], Got: "+javaDoubles(result))

	var buffer bytes.Buffer
	_ = PrintWindowMediansInts(&buffer, arr, 3)
	expectedOutput := "5 <- median of [-1, 5, 13]\n8 <- median of [5, 13, 8]\n8 <- median of [13, 8, 2]\n" +
		"3 <- median of [8, 2, 3]\n3 <- median of [2, 3, 3]\n3 <- median of [3, 3, 1]\n"
	check(2, buffer.String() == expectedOutput, "the printed output matches the prompt line by line")

	values := [][]float64{
		d(1, 2, 3, 4), d(1, 2, 3, 4), d(5), d(4, 4, 4, 4), d(1, 2), d(),
		d(math.MaxInt32, math.MaxInt32), d(1, 3, -1, -3, 5, 3, 6, 7),
	}
	ks := []int{2, 4, 1, 2, 3, 1, 2, 3}
	expecteds := [][]float64{
		d(1.5, 2.5, 3.5), d(2.5), d(5), d(4, 4, 4), d(), d(), d(math.MaxInt32), d(1, -1, -1, 3, 5, 6),
	}
	number := 2
	for i := range values {
		number++
		got := mustMedians(values[i], ks[i])
		check(number, sameValues(got, expecteds[i]) && sameValues(expecteds[i], SlidingWindowMediansBySorting(values[i], ks[i])),
			fmt.Sprintf("%s, k=%d | Expected: %s, Got: %s", javaDoubles(values[i]), ks[i], javaDoubles(expecteds[i]),
				javaDoubles(got)))
	}

	// The Python test also feeds non-integer / non-numeric k; Go's type system rules those out, so the
	// nearest meaningful cases are k below 1 (including math.MinInt32) and NaN values.
	number++
	allRejected := rejects(d(1, 2, 3), 0) && rejects(d(1, 2, 3), -2) && rejects(d(1, 2, 3), math.MinInt32) &&
		rejects(d(1, math.NaN(), 3), 2)
	check(number, allRejected, "k below 1 (and NaN values) return an error")

	number++
	rng := rand.New(rand.NewSource(183))
	bad := 0
	for round := 0; round < 2000; round++ {
		v := make([]float64, rng.Intn(26))
		for i := range v {
			v[i] = float64(rng.Intn(13) - 6)
		}
		k := 1 + rng.Intn(8)
		if !sameValues(mustMedians(v, k), SlidingWindowMediansBySorting(v, k)) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("2000 seeded random arrays (many duplicate values) match sorting each window | Bad: %d", bad))

	number++
	floats := make([]float64, 300)
	for i := range floats {
		floats[i] = rng.Float64()*200 - 100
	}
	ok := true
	for _, k := range []int{1, 2, 5, 50, 299, 300} {
		ok = ok && sameValues(mustMedians(floats, k), SlidingWindowMediansBySorting(floats, k))
	}
	check(number, ok, "floats, window sizes from 1 to the whole array")

	number++
	n := 100_000
	big := make([]int, n)
	bigAsDouble := make([]float64, n)
	for i := 0; i < n; i++ {
		big[i] = i * 7919 % 10007
		bigAsDouble[i] = float64(big[i])
	}
	bigResult, _ := SlidingWindowMediansInts(big, 1001)
	firstWindow := SlidingWindowMediansBySorting(bigAsDouble[0:1001], 1001)
	lastWindow := SlidingWindowMediansBySorting(bigAsDouble[n-1001:n], 1001)
	check(number, len(bigResult) == n-1000 && bigResult[0] == firstWindow[0] &&
		bigResult[len(bigResult)-1] == lastWindow[0],
		fmt.Sprintf("%d elements with a window of 1001 in O(n log k) (first and last windows checked)", n))

	// Extra: -0.0 and 0.0 are the same value, and a huge k simply gives no windows.
	number++
	negZero := math.Copysign(0, -1)
	check(number, sameValues(mustMedians(d(negZero, 0.0, negZero, 1.0), 2), d(0, 0, 0.5)) &&
		len(mustMedians(d(1, 2, 3), math.MaxInt32)) == 0,
		"-0.0 equals 0.0 in the lazy-deletion bookkeeping; k larger than the array gives no medians")

	if failures > 0 {
		os.Exit(1)
	}
}
