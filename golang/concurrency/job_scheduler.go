//go:build ignore

// This problem was asked by Apple.
//
// Implement a job scheduler which takes in a function f and an integer n, and
// calls f after n milliseconds.
package main

import (
	"fmt"
	"os"
	"strings"
	"sync"
	"sync/atomic"
	"time"
)

// Job is a handle on a scheduled call (the analogue of Java's ScheduledFuture): it can be cancelled or waited
// for.
type Job struct {
	mu        sync.Mutex
	timer     *time.Timer
	cancelled bool
	finished  bool
	doneOnce  sync.Once
	done      chan struct{}
}

func (j *Job) closeDone() {
	j.doneOnce.Do(func() { close(j.done) })
}

// Cancel prevents the callback from running if it has not started; it reports false when the job already
// finished or was already cancelled (like ScheduledFuture.cancel(false)).
func (j *Job) Cancel() bool {
	j.mu.Lock()
	defer j.mu.Unlock()
	if j.cancelled || j.finished {
		return false
	}
	j.cancelled = true
	j.timer.Stop()
	j.closeDone()
	return true
}

// IsCancelled reports whether Cancel succeeded.
func (j *Job) IsCancelled() bool {
	j.mu.Lock()
	defer j.mu.Unlock()
	return j.cancelled
}

// Wait blocks until the job finished or was cancelled, or the timeout elapses; it reports whether the job
// finished (not cancelled, not timed out).
func (j *Job) Wait(timeout time.Duration) bool {
	select {
	case <-j.done:
		j.mu.Lock()
		defer j.mu.Unlock()
		return j.finished
	case <-time.After(timeout):
		return false
	}
}

// Schedule runs f after n milliseconds on a background timer goroutine, and returns a *Job so callers can
// Cancel() it if needed (or Wait() for the job to finish). Arguments are passed to f by capturing them in the
// closure, e.g. Schedule(func() { add(3, 4) }, 20). A non-positive n runs the job as soon as a timer
// goroutine is free.
//
// Time Complexity: O(log k) to schedule among k pending jobs (the runtime timer heap); the callback itself
// runs after a delay of n milliseconds, off the calling goroutine.
// Space Complexity: O(1) per scheduled job
func Schedule(f func(), n int64) *Job {
	job := &Job{done: make(chan struct{})}
	if n < 0 {
		n = 0
	}
	job.mu.Lock()
	defer job.mu.Unlock()
	job.timer = time.AfterFunc(time.Duration(n)*time.Millisecond, func() {
		job.mu.Lock()
		if job.cancelled {
			job.mu.Unlock()
			return
		}
		job.mu.Unlock()
		f()
		job.mu.Lock()
		if !job.cancelled {
			job.finished = true
			job.closeDone()
		}
		job.mu.Unlock()
	})
	return job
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

func awaitQuietly(job *Job) {
	job.Wait(time.Second) // a cancelled or timed-out job is reported by the checks below
}

func main() {
	// Test 1: callback fires after the requested delay, not before.
	var fired atomic.Bool
	start := time.Now()
	timer1 := Schedule(func() { fired.Store(true) }, 50)
	firedBeforeDelay := fired.Load() // should be false, we just started it
	awaitQuietly(timer1)
	elapsedMillis := time.Since(start).Milliseconds()
	check(1, !firedBeforeDelay && fired.Load() && elapsedMillis >= 49,
		fmt.Sprintf("callback fires after the requested delay, not before | Elapsed ms: %d", elapsedMillis))

	// Test 2: arguments are passed through correctly.
	var captured atomic.Int64
	captured.Store(-1)
	x, y := 3, 4
	timer2 := Schedule(func() { captured.Store(int64(x + y)) }, 20)
	awaitQuietly(timer2)
	check(2, captured.Load() == 7, fmt.Sprintf("arguments are passed through correctly | Got: %d", captured.Load()))

	// Test 3: Cancel() prevents the callback from firing.
	var cancelFired atomic.Bool
	timer3 := Schedule(func() { cancelFired.Store(true) }, 100)
	cancelled := timer3.Cancel()
	time.Sleep(150 * time.Millisecond) // well past the 100 ms delay
	check(3, cancelled && timer3.IsCancelled() && !cancelFired.Load(), "cancel() prevents the callback from firing")

	// Test 4 (extra): jobs run in order of their delay, regardless of the order they were scheduled in.
	var orderMu sync.Mutex
	var order strings.Builder
	appendOrder := func(c string) {
		orderMu.Lock()
		defer orderMu.Unlock()
		order.WriteString(c)
	}
	late := Schedule(func() { appendOrder("c") }, 90)
	middle := Schedule(func() { appendOrder("b") }, 60)
	early := Schedule(func() { appendOrder("a") }, 30)
	awaitQuietly(late)
	awaitQuietly(middle)
	awaitQuietly(early)
	orderMu.Lock()
	gotOrder := order.String()
	orderMu.Unlock()
	check(4, gotOrder == "abc", fmt.Sprintf("jobs fire in order of their delay | Got: %s", gotOrder))

	// Test 5 (extra): scheduling returns immediately (the caller is not blocked for n milliseconds).
	before := time.Now()
	slow := Schedule(func() {}, 200)
	scheduleMillis := time.Since(before).Milliseconds()
	slow.Cancel()
	check(5, scheduleMillis < 100, fmt.Sprintf("schedule() does not block the caller | Took ms: %d", scheduleMillis))

	if failures > 0 {
		os.Exit(1)
	}
}
