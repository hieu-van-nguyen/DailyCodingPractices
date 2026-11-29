//go:build ignore

// This problem was asked by LinkedIn.
//
// A wall consists of several rows of bricks of various integer lengths and
// uniform height. Your goal is to find a vertical line going from the top to
// the bottom of the wall that cuts through the fewest number of bricks. If
// the line goes through the edge between two bricks, this does not count as a
// cut.
//
// For example, suppose the input is as follows, where values in each row
// represent the lengths of bricks in that row:
//
// [[3, 5, 1, 1],
//  [2, 3, 3, 2],
//  [5, 5],
//  [4, 4, 2],
//  [1, 3, 3, 3],
//  [1, 1, 6, 1, 1]]
//
// The best we can we do here is to draw a line after the eighth brick, which
// will only require cutting through the bricks in the third and fifth row.
//
// Given an input consisting of brick lengths for each row such as the one
// above, return the fewest number of bricks that must be cut to create a
// vertical line.

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
)

var errBadWall = errors.New("rows must be non-empty, equal in total length, with positive bricks")

// FewestBricksCut returns the fewest bricks a vertical line must cut.
//
// A line at position x avoids cutting a row exactly when x is a brick boundary in that row. So count, for
// every position, how many rows have a boundary there (the running sum of the brick lengths) and pick the
// position with the most; every other row is cut once: answer = number of rows - max boundary count.
// The wall's two outer edges are not allowed: the line must run inside the wall, so the last boundary of
// each row (the wall's right edge) is left out. With no interior boundary at all, every row is cut.
//
// (The prompt's "after the eighth brick" means the line at position 8, eight length units from the left,
// not after the eighth brick.)
//
// Every row must have the same total length and positive brick lengths, otherwise an error is returned.
// An empty wall needs no cuts. Positions are summed as int64.
//
// Time Complexity: O(total number of bricks)
// Space Complexity: O(number of distinct boundary positions)
func FewestBricksCut(wall [][]int) (int, error) {
	if len(wall) == 0 {
		return 0, nil
	}
	var width int64
	haveWidth := false
	for _, row := range wall {
		if len(row) == 0 {
			return 0, errBadWall
		}
		var total int64
		for _, brick := range row {
			if brick <= 0 {
				return 0, errBadWall
			}
			total += int64(brick)
		}
		if !haveWidth {
			width = total
			haveWidth = true
		} else if width != total {
			return 0, errBadWall
		}
	}

	boundaries := map[int64]int{}
	mostShared := 0
	for _, row := range wall {
		var position int64
		for i := 0; i < len(row)-1; i++ {
			position += int64(row[i])
			boundaries[position]++
			if boundaries[position] > mostShared {
				mostShared = boundaries[position]
			}
		}
	}
	return len(wall) - mostShared, nil
}

// FewestBricksCutBruteForce is an independent oracle: try every integer position and count the rows in
// which it falls strictly inside a brick.
func FewestBricksCutBruteForce(wall [][]int) int {
	if len(wall) == 0 {
		return 0
	}
	var width int64
	for _, brick := range wall[0] {
		width += int64(brick)
	}
	best := len(wall)
	for x := int64(1); x < width; x++ {
		cuts := 0
		for _, row := range wall {
			var start int64
			for _, brick := range row {
				if start < x && x < start+int64(brick) {
					cuts++
				}
				start += int64(brick)
			}
		}
		if cuts < best {
			best = cuts
		}
	}
	return best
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
	promptWall := [][]int{{3, 5, 1, 1}, {2, 3, 3, 2}, {5, 5}, {4, 4, 2}, {1, 3, 3, 3}, {1, 1, 6, 1, 1}}
	result, _ := FewestBricksCut(promptWall)
	check(1, result == 2, fmt.Sprintf("prompt example: the line at position 8 cuts only rows 3 and 5 | Expected: 2, Got: %d", result))

	names := []string{"empty wall", "one row of bricks: cut at any joint", "one brick per row: every row is cut",
		"single unit-wide column", "all rows share a boundary", "no shared boundary", "two rows, one joint in common",
		"whole-wall edges do not count as a free line"}
	walls := [][][]int{
		{},
		{{1, 2, 3}},
		{{6}, {6}, {6}},
		{{1}, {1}},
		{{2, 2}, {2, 2}, {2, 2}},
		{{1, 3}, {3, 1}, {2, 2}},
		{{1, 2, 1}, {2, 2}},
		{{4}, {1, 3}},
	}
	expecteds := []int{0, 0, 3, 2, 0, 2, 1, 1}
	number := 1
	for i := range names {
		number++
		result, _ = FewestBricksCut(walls[i])
		check(number, result == expecteds[i], fmt.Sprintf("%s | Expected: %d, Got: %d", names[i], expecteds[i], result))
	}

	number++
	invalid := [][][]int{
		{{1, 2}, {4}},
		{{0, 3}, {3}},
		{{}},
		{{-1, 4}, {3}},
	}
	accepted := 0
	for _, bad := range invalid {
		if _, err := FewestBricksCut(bad); err == nil {
			accepted++
		}
	}
	check(number, accepted == 0, fmt.Sprintf("uneven rows, non-positive bricks and empty rows return an error | Accepted: %d", accepted))

	number++
	rng := rand.New(rand.NewSource(104))
	bad := 0
	for round := 0; round < 600; round++ {
		width := rng.Intn(12) + 1
		rowCount := rng.Intn(6) + 1
		random := make([][]int, 0, rowCount)
		for r := 0; r < rowCount; r++ {
			var row []int
			remaining := width
			for remaining > 0 {
				brick := rng.Intn(remaining) + 1
				row = append(row, brick)
				remaining -= brick
			}
			random = append(random, row)
		}
		got, _ := FewestBricksCut(random)
		if got != FewestBricksCutBruteForce(random) {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("600 seeded random walls match trying every position | Bad: %d", bad))

	if failures > 0 {
		os.Exit(1)
	}
}
