//go:build ignore

// This problem was asked by Microsoft.
//
// Implement the singleton pattern with a twist. First, instead of storing
// one instance, store two instances. And in every even call of
// GetInstance(), return the first instance and in every odd call of
// GetInstance(), return the second instance

package main

import (
	"fmt"
	"os"
	"slices"
	"strings"
	"sync"
)

// TwoInstanceSingleton holds at most two instances for the whole program and alternates between them
// on every GetInstance call.
//
// Parity convention: calls are numbered from 0, so the 1st call is call 0 (even) and returns the first
// instance, the 2nd call returns the second, and so on. (Numbering from 1 would simply swap which
// instance comes first.)
//
// Instances are created lazily, only when their slot is first needed. The package mutex makes the call
// counter and creation thread-safe, so exactly two instances ever exist even under concurrent callers.
//
// Time Complexity: O(1) per call
// Space Complexity: O(1)
type TwoInstanceSingleton struct {
	slot int
}

var (
	mu        sync.Mutex
	instances [2]*TwoInstanceSingleton
	calls     int64
)

// Slot returns which of the two slots (0 = first, 1 = second) this instance occupies.
func (t *TwoInstanceSingleton) Slot() int {
	return t.slot
}

// GetInstance returns the first instance on even calls and the second on odd calls.
// The struct has no exported constructor; callers cannot bypass the pattern from another package.
func GetInstance() *TwoInstanceSingleton {
	mu.Lock()
	defer mu.Unlock()
	slot := int(calls % 2)
	calls++
	if instances[slot] == nil {
		instances[slot] = &TwoInstanceSingleton{slot: slot}
	}
	return instances[slot]
}

// reset is a test helper: forget all instances and the call counter.
func reset() {
	mu.Lock()
	defer mu.Unlock()
	instances[0] = nil
	instances[1] = nil
	calls = 0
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

func listStr(values []int) string {
	parts := make([]string, len(values))
	for i, v := range values {
		parts[i] = fmt.Sprint(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	// One program, five consecutive calls (the alternation is global state, so a fresh object per case would
	// hide a broken implementation).
	reset()
	var got []*TwoInstanceSingleton
	for i := 0; i < 5; i++ {
		got = append(got, GetInstance())
	}

	var slots []int
	for _, instance := range got {
		slots = append(slots, instance.Slot())
	}
	check(1, slices.Equal(slots, []int{0, 1, 0, 1, 0}),
		"five calls alternate first/second | Expected: [0, 1, 0, 1, 0], Got: "+listStr(slots))

	samePattern := got[0] == got[2] && got[2] == got[4] && got[1] == got[3]
	check(2, samePattern, "even calls share one object, odd calls the other")

	check(3, got[0] != got[1], "the two instances are distinct objects")

	reset()
	unique := map[*TwoInstanceSingleton]struct{}{}
	for i := 0; i < 20; i++ {
		unique[GetInstance()] = struct{}{}
	}
	check(4, len(unique) == 2, fmt.Sprintf("only two instances ever exist over 20 calls | Expected: 2, Got: %d", len(unique)))

	reset()
	GetInstance()
	lazy := instances[0] != nil && instances[1] == nil
	check(5, lazy, "second instance not created until needed")

	// 10 goroutines x 10 calls = 100 calls. Whatever the interleaving, the lock makes the counter alternate
	// globally: each slot is returned exactly 50 times and only two objects are ever created.
	reset()
	var resultsMu sync.Mutex
	var results []*TwoInstanceSingleton
	var wg sync.WaitGroup
	for t := 0; t < 10; t++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			for i := 0; i < 10; i++ {
				instance := GetInstance()
				resultsMu.Lock()
				results = append(results, instance)
				resultsMu.Unlock()
			}
		}()
	}
	wg.Wait()
	var perSlot [2]int
	distinct := map[*TwoInstanceSingleton]struct{}{}
	for _, instance := range results {
		perSlot[instance.Slot()]++
		distinct[instance] = struct{}{}
	}
	ok := perSlot[0] == 50 && perSlot[1] == 50 && len(distinct) == 2
	check(6, ok, fmt.Sprintf("thread-safe: 100 concurrent calls | Expected: {0: 50, 1: 50}, Got: {0: %d, 1: %d}",
		perSlot[0], perSlot[1]))

	if failures > 0 {
		os.Exit(1)
	}
}
