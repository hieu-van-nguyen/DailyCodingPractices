//go:build ignore

// This problem was asked by Facebook.
//
// Given a function f, and N return a debounced f of N milliseconds.
//
// That is, as long as the debounced f continues to be invoked, f itself
// will not be called for N milliseconds.
package main

import (
	"fmt"
	"os"
	"slices"
	"sync"
	"time"
)

// Handle is an opaque token returned by Scheduler.Schedule and later passed to Scheduler.Cancel.
type Handle interface{}

// Scheduler can run a callback after a delay and cancel it again. Injectable so tests control time.
type Scheduler interface {
	Schedule(delayMs int64, fn func()) Handle
	Cancel(handle Handle)
}

// ThreadingScheduler is a real-time scheduler: it runs the callback on a timer goroutine.
type ThreadingScheduler struct{}

// NewThreadingScheduler creates a real-time scheduler.
func NewThreadingScheduler() *ThreadingScheduler {
	return &ThreadingScheduler{}
}

// Schedule runs fn after delayMs milliseconds.
func (s *ThreadingScheduler) Schedule(delayMs int64, fn func()) Handle {
	return time.AfterFunc(time.Duration(delayMs)*time.Millisecond, fn)
}

// Cancel stops the timer if it has not fired yet.
func (s *ThreadingScheduler) Cancel(handle Handle) {
	handle.(*time.Timer).Stop()
}

type pendingJob struct {
	id      int64
	dueTime int64
	fn      func()
}

// FakeScheduler is a manually advanced clock so tests never sleep.
type FakeScheduler struct {
	now        int64
	nextHandle int64
	pending    []pendingJob // kept in handle-id (insertion) order, like Java's LinkedHashMap
}

// NewFakeScheduler creates a fake scheduler whose clock starts at 0.
func NewFakeScheduler() *FakeScheduler {
	return &FakeScheduler{}
}

type idHandle struct {
	id int64
}

// Schedule registers fn to run delayMs after the current fake time.
func (s *FakeScheduler) Schedule(delayMs int64, fn func()) Handle {
	id := s.nextHandle
	s.nextHandle++
	s.pending = append(s.pending, pendingJob{id: id, dueTime: s.now + delayMs, fn: fn})
	return idHandle{id: id}
}

// Cancel removes a pending callback (no-op if it already fired).
func (s *FakeScheduler) Cancel(handle Handle) {
	id := handle.(idHandle).id
	s.pending = slices.DeleteFunc(s.pending, func(p pendingJob) bool { return p.id == id })
}

// Advance moves the clock forward, firing every callback that comes due, earliest (then oldest handle) first.
func (s *FakeScheduler) Advance(ms int64) {
	target := s.now + ms
	for {
		best := -1
		for i, p := range s.pending {
			if p.dueTime > target {
				continue
			}
			if best == -1 {
				best = i
				continue
			}
			b := s.pending[best]
			if p.dueTime < b.dueTime || (p.dueTime == b.dueTime && p.id < b.id) {
				best = i
			}
		}
		if best == -1 {
			break
		}
		due := s.pending[best]
		s.pending = slices.Delete(s.pending, best, best+1)
		s.now = due.dueTime
		due.fn()
	}
	s.now = target
}

// Debounce is a trailing-edge debounce. The returned function remembers one pending timer: every call cancels
// the previous timer and schedules a new one nMs in the future that will invoke f with that call's argument.
// So f runs only once calls have been quiet for nMs, and it receives the argument of the *last* call in the
// burst.
//
// The scheduler is injectable so tests can drive time manually instead of sleeping; DebounceRealTime uses
// real timers.
//
// Time Complexity: O(1) per call
// Space Complexity: O(1)
func Debounce[T any](f func(T), nMs int64, scheduler Scheduler) func(T) {
	var mu sync.Mutex
	var pending Handle

	return func(arg T) {
		mu.Lock()
		defer mu.Unlock()
		if pending != nil {
			scheduler.Cancel(pending)
		}
		pending = scheduler.Schedule(nMs, func() { f(arg) })
	}
}

// DebounceBi is the same as Debounce for a two-argument function (the Python version forwarded any
// positional/keyword args).
func DebounceBi[A, B any](f func(A, B), nMs int64, scheduler Scheduler) func(A, B) {
	type args struct {
		a A
		b B
	}
	single := Debounce(func(x args) { f(x.a, x.b) }, nMs, scheduler)
	return func(a A, b B) { single(args{a, b}) }
}

// DebounceRealTime debounces using real time (timer goroutines).
func DebounceRealTime[T any](f func(T), nMs int64) func(T) {
	return Debounce(f, nMs, NewThreadingScheduler())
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

func main() {
	var calls []string
	scheduler := NewFakeScheduler()
	d := Debounce(func(s string) { calls = append(calls, s) }, 100, scheduler)

	d("a") // t=0   -> would fire at 100
	scheduler.Advance(50)
	d("b") // t=50  -> would fire at 150
	scheduler.Advance(50)
	d("c") // t=100 -> fires at 200

	scheduler.Advance(99) // t=199: still inside the window
	check(1, len(calls) == 0, fmt.Sprintf("f not called during the quiet window | Expected: [], Got: %v", calls))

	scheduler.Advance(1) // t=200
	check(2, slices.Equal(calls, []string{"c"}), fmt.Sprintf("fires once, with the last call's args | Expected: [c], Got: %v", calls))

	d("d")
	scheduler.Advance(100)
	check(3, slices.Equal(calls, []string{"c", "d"}), fmt.Sprintf("a later burst fires separately | Expected: [c d], Got: %v", calls))

	var calls2 []int
	scheduler2 := NewFakeScheduler()
	d2 := Debounce(func(x int) { calls2 = append(calls2, x) }, 100, scheduler2)
	scheduler2.Advance(1000)
	check(4, len(calls2) == 0, fmt.Sprintf("never invoked -> f never called | Expected: [], Got: %v", calls2))

	// Continuous invocation every 50ms keeps postponing f indefinitely.
	for i := 0; i < 10; i++ {
		d2(i)
		if i < 9 {
			scheduler2.Advance(50)
		}
	}
	scheduler2.Advance(99)
	before := slices.Clone(calls2)
	scheduler2.Advance(1)
	ok := len(before) == 0 && slices.Equal(calls2, []int{9})
	check(5, ok, fmt.Sprintf("steady invocations postpone f until quiet | Expected: [] then [9], Got: %v then %v", before, calls2))

	// Several arguments are forwarded (Python: positional and keyword arguments; Go: DebounceBi, the two-argument variant).
	var calls3 []string
	scheduler3 := NewFakeScheduler()
	d3 := DebounceBi(func(x, y int) { calls3 = append(calls3, fmt.Sprintf("(%d, %d)", x, y)) }, 10, scheduler3)
	d3(1, 2)
	scheduler3.Advance(10)
	check(6, slices.Equal(calls3, []string{"(1, 2)"}), fmt.Sprintf("multiple args forwarded | Expected: [(1, 2)], Got: %v", calls3))

	if failures > 0 {
		os.Exit(1)
	}
}
