//go:build ignore

// This problem was asked by Pinterest.
//
// At a party, there is a single person who everyone knows, but who does not
// know anyone in return (the "celebrity").
//
// To help figure out who this is, you have access to an O(1) method called
// knows(a, b), which returns True if person a knows person b, else False.
//
// Given a list of N people and the above operation, find a way to identify
// the celebrity in O(N) time.

package main

import (
	"fmt"
	"math/rand"
	"os"
)

// FindCelebrity identifies the celebrity among the people using only the knows operation.
//
// Each call knows(a, b) rules one of the two out:
//   - if a knows b, a cannot be the celebrity (a celebrity knows nobody);
//   - if a does not know b, b cannot be the celebrity (everyone knows the celebrity).
//
// So keep a single candidate and compare it with each next person: if the candidate knows them, the
// candidate is out and the newcomer takes over; otherwise the newcomer is out. After N - 1 questions only
// one person can still be the celebrity. That person is then CHECKED against everybody else (the
// elimination only says nobody else can be it, not that this person is), costing at most 2(N - 1) more
// questions: 3N in total, O(N).
//
// Returns the celebrity and true, or the zero value and false if there is none (the prompt promises one
// exists, but with bad data this is the honest answer).
//
// Time Complexity: O(N) calls to knows
// Space Complexity: O(1)
func FindCelebrity[T comparable](people []T, knows func(a, b T) bool) (T, bool) {
	var none T
	if len(people) == 0 {
		return none, false
	}
	candidate := people[0]
	for i := 1; i < len(people); i++ {
		person := people[i]
		if knows(candidate, person) {
			candidate = person
		}
	}
	for _, person := range people {
		if person != candidate && (knows(candidate, person) || !knows(person, candidate)) {
			return none, false
		}
	}
	return candidate, true
}

// FindCelebrityByCheckingEveryone is an independent oracle: test each person against the definition,
// O(N^2). Returns false if there is none.
func FindCelebrityByCheckingEveryone[T comparable](people []T, knows func(a, b T) bool) (T, bool) {
	var none T
	for _, c := range people {
		celebrity := true
		for _, p := range people {
			if !(p == c || (knows(p, c) && !knows(c, p))) {
				celebrity = false
				break
			}
		}
		if celebrity {
			return c, true
		}
	}
	return none, false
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

// Party is a party of people 0..n-1 with a set of (a knows b) pairs; it counts the calls made to knows.
type Party struct {
	people        []int
	acquaintances map[int64]struct{}
	calls         int
}

func (p *Party) knows(a, b int) bool {
	p.calls++
	_, ok := p.acquaintances[pair(a, b)]
	return ok
}

func pair(a, b int) int64 {
	return int64(a)<<32 | int64(uint32(b))
}

// makeParty makes everyone know the celebrity (if celebrity >= 0), who knows nobody, plus random other
// acquaintances (only when rng is non-nil).
func makeParty(n int, celebrity int, rng *rand.Rand) *Party {
	people := make([]int, n)
	for i := range people {
		people[i] = i
	}
	acquaintances := map[int64]struct{}{}
	for _, a := range people {
		for _, b := range people {
			if a != b && rng != nil && rng.Float64() < 0.5 {
				acquaintances[pair(a, b)] = struct{}{}
			}
		}
	}
	if celebrity >= 0 {
		kept := map[int64]struct{}{}
		for entry := range acquaintances {
			if int(entry>>32) != celebrity {
				kept[entry] = struct{}{}
			}
		}
		acquaintances = kept
		for _, p := range people {
			if p != celebrity {
				acquaintances[pair(p, celebrity)] = struct{}{}
			}
		}
	}
	return &Party{people: people, acquaintances: acquaintances}
}

func main() {
	rng := rand.New(rand.NewSource(142))

	party := makeParty(5, 3, rng)
	got, ok := FindCelebrity(party.people, party.knows)
	check(1, ok && got == 3, "a party of five with celebrity 3")

	_, ok = FindCelebrity([]int{}, func(a, b int) bool { return true })
	check(2, !ok, "nobody at the party")
	solo, ok := FindCelebrity([]string{"solo"}, func(a, b string) bool { return false })
	check(3, ok && solo == "solo", "a single person is vacuously the celebrity")

	party = makeParty(4, -1, nil)
	_, ok = FindCelebrity(party.people, party.knows)
	check(4, !ok, "nobody knows anybody: no celebrity")

	// everyone knows 2, but 2 also knows 0
	party = &Party{people: []int{0, 1, 2}, acquaintances: map[int64]struct{}{
		pair(0, 2): {}, pair(1, 2): {}, pair(2, 0): {},
	}}
	_, ok = FindCelebrity(party.people, party.knows)
	check(5, !ok, "someone everyone knows who also knows somebody is not a celebrity")

	bad := 0
	firstBad := "[]"
	withCelebrity := 0
	without := 0
	for round := 0; round < 1500; round++ {
		n := 1 + rng.Intn(8)
		pick := rng.Intn(n + 1) // 0 = no celebrity, otherwise person pick - 1
		celebrity := pick - 1   // -1 = no celebrity
		party = makeParty(n, celebrity, rng)
		result, found := FindCelebrity(party.people, party.knows)
		fresh := &Party{people: party.people, acquaintances: party.acquaintances}
		expected, expectedFound := FindCelebrityByCheckingEveryone(fresh.people, fresh.knows)
		if expectedFound {
			withCelebrity++
		} else {
			without++
		}
		if found != expectedFound || (found && result != expected) || party.calls > 3*n {
			if bad == 0 {
				if celebrity < 0 {
					firstBad = fmt.Sprintf("(%d, nil)", n)
				} else {
					firstBad = fmt.Sprintf("(%d, %d)", n, celebrity)
				}
			}
			bad++
		}
	}
	okAll := bad == 0 && withCelebrity > 200 && without > 100
	check(6, okAll, fmt.Sprintf("1500 seeded random parties match the O(N^2) definition check, each using at most 3N calls to knows (%d with a celebrity, %d without) | Bad: %s",
		withCelebrity, without, firstBad))

	n := 100_000
	everyone := make([]int, n)
	knownPairs := map[int64]struct{}{}
	for p := 0; p < n; p++ {
		everyone[p] = p
		if p != n-7 {
			knownPairs[pair(p, n-7)] = struct{}{}
		}
	}
	big := &Party{people: everyone, acquaintances: knownPairs}
	bigResult, bigFound := FindCelebrity(big.people, big.knows)
	check(7, bigFound && bigResult == n-7 && big.calls <= 3*n,
		fmt.Sprintf("%d people: found with %d calls to knows (3N = %d)", n, big.calls, 3*n))

	if failures > 0 {
		os.Exit(1)
	}
}
