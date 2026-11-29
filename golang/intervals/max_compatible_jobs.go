//go:build ignore

// This problem was asked by Microsoft.
//
// You are given a list of jobs to be done, where each job is represented by a start time and end time. Two jobs are compatible if they don't overlap. Find the largest subset of compatible jobs.
//
// For example, given the following jobs (there is no guarantee that jobs will be sorted):
//
// [(0, 6),
// (1, 4),
// (3, 5),
// (3, 8),
// (4, 7),
// (5, 9),
// (6, 10),
// (8, 11)]
//
// (In Go: a [][]int64 {{0, 6}, {1, 4}, {3, 5}, {3, 8}, {4, 7}, {5, 9}, {6, 10}, {8, 11}}, one {start, end}
// pair per job.)
//
// Return:
//
// [(1, 4),
// (4, 7),
// (8, 11)]

package main

import (
	"cmp"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// compareByEnd orders jobs by end time, ties by start time.
func compareByEnd(a, b []int64) int {
	return cmp.Or(cmp.Compare(a[1], b[1]), cmp.Compare(a[0], b[0]))
}

// compareByStart orders jobs by start time, ties by end time.
func compareByStart(a, b []int64) int {
	return cmp.Or(cmp.Compare(a[0], b[0]), cmp.Compare(a[1], b[1]))
}

// MaxCompatibleJobs is activity selection, solved greedily: always take the job that FINISHES first among those
// compatible with what has been chosen, because that leaves the most room for the rest (an exchange argument:
// replacing the first job of any optimal schedule by the earliest-finishing one never makes it worse).
//
//  1. Sort jobs by end time (ties by start time).
//  2. Scan; take a job if it starts at or after the end of the last job taken.
//
// Jobs that merely touch (one ends at 4, the next starts at 4) do not overlap, so they are compatible:
// (1, 4) and (4, 7) both fit, as in the prompt. The result is listed in time order. A job with start after end
// returns an error (Java: IllegalArgumentException, Python: ValueError). Several optimal subsets can exist; this
// returns the one the greedy rule gives (for the prompt it is exactly the prompt's). The input is not modified.
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func MaxCompatibleJobs(jobs [][]int64) ([][]int64, error) {
	for _, job := range jobs {
		if len(job) != 2 {
			return nil, errors.New("a job must be a {start, end} pair")
		}
		if job[0] > job[1] {
			return nil, fmt.Errorf("job (%d, %d) ends before it starts", job[0], job[1])
		}
	}
	sorted := slices.Clone(jobs)
	slices.SortStableFunc(sorted, compareByEnd)
	chosen := [][]int64{}
	haveLast := false
	var lastEnd int64
	for _, job := range sorted {
		if !haveLast || job[0] >= lastEnd {
			chosen = append(chosen, []int64{job[0], job[1]})
			lastEnd = job[1]
			haveLast = true
		}
	}
	return chosen, nil
}

// maxCompatibleCountByDp is an independent oracle: sort by start and take the best of 'skip this job' and
// 'take it, then continue from the next job that starts after it ends' (memoised on the position and the last
// job taken).
func maxCompatibleCountByDp(jobs [][]int64) int {
	ordered := slices.Clone(jobs)
	slices.SortStableFunc(ordered, compareByStart)
	memo := make([][]int, len(ordered)+1)
	for i := range memo {
		memo[i] = make([]int, len(ordered)+1)
		for j := range memo[i] {
			memo[i][j] = -1
		}
	}
	return best(ordered, 0, -1, memo)
}

// best returns the best count from jobs[index..] when the last job taken is ordered[last] (-1 for none, i.e.
// free from -inf).
func best(ordered [][]int64, index, last int, memo [][]int) int {
	if index == len(ordered) {
		return 0
	}
	if memo[index][last+1] >= 0 {
		return memo[index][last+1]
	}
	result := best(ordered, index+1, last, memo)
	if last < 0 || ordered[index][0] >= ordered[last][1] {
		result = max(result, 1+best(ordered, index+1, index, memo))
	}
	memo[index][last+1] = result
	return result
}

// AreCompatible reports whether no two of the jobs overlap (touching is fine).
func AreCompatible(jobs [][]int64) bool {
	ordered := slices.Clone(jobs)
	slices.SortStableFunc(ordered, compareByStart)
	for i := 0; i+1 < len(ordered); i++ {
		if ordered[i][1] > ordered[i+1][0] {
			return false
		}
	}
	return true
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

// show formats jobs like Java's Arrays.deepToString: [[0, 6], [1, 4]].
func show(jobs [][]int64) string {
	parts := make([]string, len(jobs))
	for i, job := range jobs {
		items := make([]string, len(job))
		for j, v := range job {
			items[j] = fmt.Sprint(v)
		}
		parts[i] = "[" + strings.Join(items, ", ") + "]"
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

// equalJobs compares two lists of jobs by value (an empty and a nil list are equal).
func equalJobs(a, b [][]int64) bool {
	return slices.EqualFunc(a, b, func(x, y []int64) bool { return slices.Equal(x, y) })
}

// mustJobs runs MaxCompatibleJobs and panics on error.
func mustJobs(jobs [][]int64) [][]int64 {
	result, err := MaxCompatibleJobs(jobs)
	if err != nil {
		panic(err)
	}
	return result
}

func main() {
	jobs := [][]int64{{0, 6}, {1, 4}, {3, 5}, {3, 8}, {4, 7}, {5, 9}, {6, 10}, {8, 11}}
	result := mustJobs(jobs)
	check(1, equalJobs(result, [][]int64{{1, 4}, {4, 7}, {8, 11}}), "prompt example | Got: "+show(result))

	shuffled := slices.Clone(jobs)
	shuffler := rand.New(rand.NewSource(5))
	shuffler.Shuffle(len(shuffled), func(a, b int) { shuffled[a], shuffled[b] = shuffled[b], shuffled[a] })
	check(2, equalJobs(mustJobs(shuffled), result), "the order of the input does not matter")

	inputs := [][][]int64{
		{},
		{{1, 2}},
		{{1, 5}, {2, 3}, {4, 6}},
		{{1, 3}, {3, 5}},
		{{1, 10}, {2, 3}, {4, 5}, {6, 7}},
		{{1, 4}, {2, 5}, {3, 6}},
		{{2, 2}, {2, 2}},
		{{0, 100}},
	}
	expecteds := [][][]int64{
		{},
		{{1, 2}},
		{{2, 3}, {4, 6}},
		{{1, 3}, {3, 5}},
		{{2, 3}, {4, 5}, {6, 7}},
		{{1, 4}},
		{{2, 2}, {2, 2}},
		{{0, 100}},
	}
	testNumber := 2
	for i, input := range inputs {
		testNumber++
		result = mustJobs(input)
		check(testNumber, equalJobs(result, expecteds[i]) && len(result) == maxCompatibleCountByDp(input),
			fmt.Sprintf("%s | Expected: %s, Got: %s", show(input), show(expecteds[i]), show(result)))
	}

	testNumber++
	_, err := MaxCompatibleJobs([][]int64{{5, 1}})
	check(testNumber, err != nil, "a job that ends before it starts returns an error (Java: IllegalArgumentException)")

	testNumber++
	rng := rand.New(rand.NewSource(197))
	var bad [][][]int64
	for round := 0; round < 1500; round++ {
		items := make([][]int64, rng.Intn(11))
		for i := range items {
			start := int64(rng.Intn(21))
			items[i] = []int64{start, start + int64(rng.Intn(9))}
		}
		chosen := mustJobs(items)
		remaining := slices.Clone(items)
		subsetOk := true
		for _, job := range chosen {
			found := slices.IndexFunc(remaining, func(r []int64) bool { return slices.Equal(r, job) })
			if found >= 0 {
				remaining = slices.Delete(remaining, found, found+1)
			} else {
				subsetOk = false
			}
		}
		if !subsetOk || !AreCompatible(chosen) || len(chosen) != maxCompatibleCountByDp(items) {
			bad = append(bad, items)
		}
	}
	badText := "[]"
	if len(bad) > 0 {
		badText = show(bad[0])
	}
	check(testNumber, len(bad) == 0,
		"1500 seeded random job sets: the answer is a compatible subset of the input and its size equals the "+
			"DP optimum | Bad: "+badText)

	testNumber++
	big := make([][]int64, 300_000)
	for i := range big {
		big[i] = []int64{int64(i), int64(i) + 3}
	}
	check(testNumber, len(mustJobs(big)) == 100_000,
		"300000 overlapping jobs (each 3 long) in O(n log n): every third one is taken")

	if failures > 0 {
		os.Exit(1)
	}
}
