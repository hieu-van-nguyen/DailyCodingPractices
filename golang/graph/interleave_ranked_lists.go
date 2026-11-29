//go:build ignore

// This problem was asked by Spotify.
//
// You have access to ranked lists of songs for various users. Each song is
// represented as an integer, and more preferred songs appear earlier in each
// list. For example, the list [4, 1, 7] indicates that a user likes song 4 the
// best, followed by songs 1 and 7.
//
// Given a set of these ranked lists, interleave them to create a playlist that
// satisfies everyone's priorities.
//
// For example, suppose your input is {[1, 7, 3], [2, 1, 6, 7, 9], [3, 9, 5]}. In
// this case a satisfactory playlist could be [2, 1, 6, 7, 3, 9, 5]

package main

import (
	"container/heap"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"sort"
	"strings"
)

// intHeap is a min-heap of ints (container/heap.Interface).
type intHeap []int

func (h intHeap) Len() int           { return len(h) }
func (h intHeap) Less(i, j int) bool { return h[i] < h[j] }
func (h intHeap) Swap(i, j int)      { h[i], h[j] = h[j], h[i] }
func (h *intHeap) Push(x any)        { *h = append(*h, x.(int)) }
func (h *intHeap) Pop() any {
	old := *h
	n := len(old)
	x := old[n-1]
	*h = old[:n-1]
	return x
}

// BuildPlaylist: a playlist satisfies everyone when, for every user, their songs
// appear in the playlist in the same relative order as in their list. That is a
// topological ordering problem: each consecutive pair (a, b) in a list is an
// edge a -> b ("a before b"), and consecutive pairs are enough because the
// order is transitive.
//  1. Build the edge set and the in-degrees (duplicate edges from different
//     users are counted once).
//  2. Kahn's algorithm: repeatedly emit a song with no unmet predecessor. A
//     min-heap picks the smallest song number among the ready ones, so the
//     answer is deterministic and is the lexicographically smallest valid
//     playlist. For the prompt example it is exactly [2, 1, 6, 7, 3, 9, 5].
//  3. If songs remain when no song is ready, the users disagree in a cycle (one
//     wants a before b, another b before a, possibly through other songs): no
//     playlist exists, so an error is returned.
//
// Every song appears once in the playlist, including songs liked by only one
// user. A list that repeats a song cannot be ranked and returns an error. Songs
// are integers (they need an ordering for the tie-break).
//
// Time Complexity: O(S log S + L) for S distinct songs and L total list length
// Space Complexity: O(S + L)
func BuildPlaylist(rankedLists [][]int) ([]int, error) {
	successors := map[int]map[int]struct{}{}
	inDegree := map[int]int{}
	for _, ranking := range rankedLists {
		distinct := map[int]struct{}{}
		for _, song := range ranking {
			distinct[song] = struct{}{}
		}
		if len(distinct) != len(ranking) {
			return nil, fmt.Errorf("a ranked list repeats a song: %s", javaList(ranking))
		}
		for _, song := range ranking {
			if _, ok := successors[song]; !ok {
				successors[song] = map[int]struct{}{}
			}
			if _, ok := inDegree[song]; !ok {
				inDegree[song] = 0
			}
		}
		for i := 0; i+1 < len(ranking); i++ {
			earlier, later := ranking[i], ranking[i+1]
			if _, dup := successors[earlier][later]; !dup {
				successors[earlier][later] = struct{}{}
				inDegree[later]++
			}
		}
	}

	ready := &intHeap{}
	for song, degree := range inDegree {
		if degree == 0 {
			heap.Push(ready, song)
		}
	}
	playlist := []int{}
	for ready.Len() > 0 {
		song := heap.Pop(ready).(int)
		playlist = append(playlist, song)
		for later := range successors[song] {
			inDegree[later]--
			if inDegree[later] == 0 {
				heap.Push(ready, later)
			}
		}
	}
	if len(playlist) != len(inDegree) {
		return nil, errors.New("the ranked lists contradict each other: no playlist satisfies everyone")
	}
	return playlist, nil
}

// SatisfiesEveryone is true if the playlist holds every song once and keeps each
// user's songs in their order.
func SatisfiesEveryone(playlist []int, rankedLists [][]int) bool {
	songs := map[int]struct{}{}
	for _, ranking := range rankedLists {
		for _, s := range ranking {
			songs[s] = struct{}{}
		}
	}
	position := map[int]int{}
	for i, s := range playlist {
		position[s] = i
	}
	if len(position) != len(playlist) || len(position) != len(songs) {
		return false
	}
	for s := range position {
		if _, ok := songs[s]; !ok {
			return false
		}
	}
	for _, ranking := range rankedLists {
		for i := 0; i+1 < len(ranking); i++ {
			if position[ranking[i]] >= position[ranking[i+1]] {
				return false
			}
		}
	}
	return true
}

// BestPlaylistByBruteForce is an independent oracle: the lexicographically
// smallest permutation of the songs that satisfies everyone, or ok=false.
func BestPlaylistByBruteForce(rankedLists [][]int) (best []int, ok bool) {
	set := map[int]struct{}{}
	for _, ranking := range rankedLists {
		for _, s := range ranking {
			set[s] = struct{}{}
		}
	}
	sorted := make([]int, 0, len(set))
	for s := range set {
		sorted = append(sorted, s)
	}
	sort.Ints(sorted)
	return search(sorted, []int{}, make([]bool, len(sorted)), rankedLists)
}

// search generates permutations in lexicographic order (like itertools.permutations
// on a sorted list); first valid wins.
func search(songs, prefix []int, used []bool, rankedLists [][]int) ([]int, bool) {
	if len(prefix) == len(songs) {
		if SatisfiesEveryone(prefix, rankedLists) {
			return slices.Clone(prefix), true
		}
		return nil, false
	}
	for i := range songs {
		if used[i] {
			continue
		}
		used[i] = true
		found, ok := search(songs, append(prefix, songs[i]), used, rankedLists)
		used[i] = false
		if ok {
			return found, true
		}
	}
	return nil, false
}

// javaList formats like Java's List.toString: [1, 2, 3].
func javaList(xs []int) string {
	parts := make([]string, len(xs))
	for i, x := range xs {
		parts[i] = fmt.Sprint(x)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func javaLists(xss [][]int) string {
	parts := make([]string, len(xss))
	for i, xs := range xss {
		parts[i] = javaList(xs)
	}
	return "[" + strings.Join(parts, ", ") + "]"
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
	prompt := [][]int{{1, 7, 3}, {2, 1, 6, 7, 9}, {3, 9, 5}}
	result, _ := BuildPlaylist(prompt)
	check(1, slices.Equal(result, []int{2, 1, 6, 7, 3, 9, 5}) && SatisfiesEveryone(result, prompt),
		"prompt example | Expected: [2, 1, 6, 7, 3, 9, 5], Got: "+javaList(result))

	check(2, SatisfiesEveryone([]int{2, 1, 6, 7, 3, 9, 5}, prompt) &&
		!SatisfiesEveryone([]int{1, 2, 6, 7, 3, 9, 5}, prompt) &&
		!SatisfiesEveryone([]int{2, 1, 6, 7, 3, 9}, prompt),
		"sanity check of the validator itself (the prompt's playlist is valid; swapping 2 and 1 breaks the second "+
			"list; dropping 5 loses a song)")

	inputs := [][][]int{
		{},
		{{}},
		{{4, 1, 7}},
		{{3, 2, 1}, {5, 4}}, // independent lists: smallest ready song first
		{{1, 2}, {1, 2}},    // identical users
		{{1, 3}, {2, 3}},
		{{3, 1}, {3, 2}},
		{{9}, {8}, {7}},
		{{1, 2, 3}, {3, 4}, {2, 4}},
	}
	expecteds := [][]int{
		{},
		{},
		{4, 1, 7},
		{3, 2, 1, 5, 4},
		{1, 2},
		{1, 2, 3},
		{3, 1, 2},
		{7, 8, 9},
		{1, 2, 3, 4},
	}
	testNumber := 2
	for i := range inputs {
		testNumber++
		got, _ := BuildPlaylist(inputs[i])
		oracle, ok := BestPlaylistByBruteForce(inputs[i])
		if !ok {
			oracle = []int{}
		}
		check(testNumber, slices.Equal(got, expecteds[i]) && slices.Equal(expecteds[i], oracle),
			javaLists(inputs[i])+" | Expected: "+javaList(expecteds[i])+", Got: "+javaList(got))
	}

	conflicts := [][][]int{
		{{1, 2}, {2, 1}},
		{{1, 2}, {2, 3}, {3, 1}},
		{{1, 2, 3}, {3, 1}},
		{{1, 1}},
		{{1, 2, 1}},
	}
	testNumber++
	accepted := []string{}
	for _, ranked := range conflicts {
		if _, err := BuildPlaylist(ranked); err == nil {
			accepted = append(accepted, javaLists(ranked))
		}
	}
	check(testNumber, len(accepted) == 0, "contradicting users (direct, three-way and long cycles) and a list that "+
		"repeats a song return an error | Accepted: ["+strings.Join(accepted, ", ")+"]")

	testNumber++
	rng := rand.New(rand.NewSource(164))
	var firstBad [][]int
	bad, solved, impossible := 0, 0, 0
	for round := 0; round < 1200; round++ {
		pool := make([]int, 0, 29)
		for s := 1; s < 30; s++ {
			pool = append(pool, s)
		}
		rng.Shuffle(len(pool), func(i, j int) { pool[i], pool[j] = pool[j], pool[i] })
		universe := slices.Clone(pool[:1+rng.Intn(7)])
		ranked := [][]int{}
		if rng.Float64() < 0.6 {
			hidden := slices.Clone(universe) // users' tastes are consistent with one hidden order
			rng.Shuffle(len(hidden), func(i, j int) { hidden[i], hidden[j] = hidden[j], hidden[i] })
			users := 1 + rng.Intn(4)
			for u := 0; u < users; u++ {
				ranking := []int{}
				for _, s := range hidden {
					if rng.Float64() < 0.6 {
						ranking = append(ranking, s)
					}
				}
				ranked = append(ranked, ranking)
			}
		} else {
			users := 1 + rng.Intn(4)
			for u := 0; u < users; u++ {
				cp := slices.Clone(universe)
				rng.Shuffle(len(cp), func(i, j int) { cp[i], cp[j] = cp[j], cp[i] })
				ranked = append(ranked, slices.Clone(cp[:rng.Intn(len(universe)+1)]))
			}
		}
		expected, expectedOK := BestPlaylistByBruteForce(ranked)
		got, err := BuildPlaylist(ranked)
		gotOK := err == nil
		if gotOK != expectedOK || (gotOK && !slices.Equal(got, expected)) {
			bad++
			if firstBad == nil {
				firstBad = ranked
			}
		}
		if gotOK && len(got) > 0 {
			solved++
		}
		if !gotOK {
			impossible++
		}
	}
	firstBadText := "null"
	if firstBad != nil {
		firstBadText = javaLists(firstBad)
	}
	check(testNumber, bad == 0 && solved > 300 && impossible > 100, fmt.Sprintf("1200 seeded random inputs (%d "+
		"solvable, %d contradictory): result and failure both equal the lexicographically "+
		"smallest valid permutation from brute force | Bad: %s", solved, impossible, firstBadText))

	testNumber++
	n := 50_000
	evens := make([]int, n/2)
	odds := make([]int, n/2)
	for i := 0; i < n/2; i++ {
		evens[i] = 2 * i
		odds[i] = 2*i + 1
	}
	big := [][]int{evens, odds, {0, 1}, {n - 2, n - 1}}
	bigResult, _ := BuildPlaylist(big)
	check(testNumber, len(bigResult) == n && SatisfiesEveryone(bigResult, big),
		fmt.Sprintf("%d songs across four lists in near-linear time, result satisfies everyone", n))

	if failures > 0 {
		os.Exit(1)
	}
}
