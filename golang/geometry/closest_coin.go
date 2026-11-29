//go:build ignore

// This problem was asked by Google.
//
// You are writing an AI for a 2D map game. You are somewhere in a 2D grid, and there are coins strewn about over the map.
//
// Given the position of all the coins and your current position, find the closest coin to you in terms of Manhattan distance. That is, you can move around up, down, left, and right, but not diagonally. If there are multiple possible closest coins, return any of them.
//
// For example, given the following map, where you are x, coins are o, and empty spaces are . (top left is 0, 0):
//
// ---------------------
// | . | . | x | . | o |
// ---------------------
// | o | . | . | . | . |
// ---------------------
// | o | . | . | . | o |
// ---------------------
// | . | . | o | . | . |
// ---------------------
// return (0, 4), since that coin is closest. This map would be represented in our question as:
//
// Our position: (0, 2)
// Coins: [(0, 4), (1, 0), (2, 0), (3, 2)]
//
// (In Go a position or coin is an []int{row, column}.)

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
)

func abs64(v int64) int64 {
	if v < 0 {
		return -v
	}
	return v
}

// ClosestCoin: one pass computing |row difference| + |column difference| to every coin and keeping the smallest.
// With no obstacles on the map the walking distance up, down, left and right equals the Manhattan distance, so
// nothing more is needed. Ties go to the coin that appears first in the slice (the prompt allows any).
// Returns nil when there are no coins. Distances are computed in int64 arithmetic, so extreme int32
// coordinates cannot overflow.
//
// Time Complexity: O(n)
// Space Complexity: O(1)
func ClosestCoin(position []int, coins [][]int) []int {
	var best []int
	var bestDistance int64
	for _, coin := range coins {
		distance := abs64(int64(coin[0])-int64(position[0])) + abs64(int64(coin[1])-int64(position[1]))
		if best == nil || distance < bestDistance {
			best = coin
			bestDistance = distance
		}
	}
	return best
}

// WalkingDistance is an independent oracle: breadth-first search over a size x size open grid using only
// up/down/left/right steps. Returns the number of steps, or -1 (Python's None) when the target is not reachable.
func WalkingDistance(start, target []int, size int) int {
	dist := make([][]int, size)
	for r := range dist {
		dist[r] = make([]int, size)
		for c := range dist[r] {
			dist[r][c] = -1
		}
	}
	dist[start[0]][start[1]] = 0
	queue := [][]int{start}
	steps := [][]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}
	for head := 0; head < len(queue); head++ {
		cell := queue[head]
		if cell[0] == target[0] && cell[1] == target[1] {
			return dist[cell[0]][cell[1]]
		}
		for _, step := range steps {
			row := cell[0] + step[0]
			col := cell[1] + step[1]
			if row >= 0 && row < size && col >= 0 && col < size && dist[row][col] < 0 {
				dist[row][col] = dist[cell[0]][cell[1]] + 1
				queue = append(queue, []int{row, col})
			}
		}
	}
	return -1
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

func show(point []int) string {
	if point == nil {
		return "null"
	}
	return fmt.Sprintf("(%d, %d)", point[0], point[1])
}

func main() {
	result := ClosestCoin([]int{0, 2}, [][]int{{0, 4}, {1, 0}, {2, 0}, {3, 2}})
	check(1, slices.Equal(result, []int{0, 4}), "prompt example | Expected: (0, 4), Got: "+show(result))

	positions := [][]int{{0, 0}, {0, 0}, {2, 2}, {0, 0}, {0, 0}, {5, 5}, {0, 0}}
	coinSets := [][][]int{
		{},
		{{5, 5}},
		{{2, 2}, {0, 0}}, // standing on a coin
		{{3, 0}, {0, 2}, {1, 0}},
		{{0, 3}, {3, 0}}, // tie: the first one listed
		{{0, 5}, {5, 0}, {9, 9}, {6, 6}},
		{{-1, -1}, {4, 4}}, // negative coordinates are fine
	}
	expecteds := [][]int{nil, {5, 5}, {2, 2}, {1, 0}, {0, 3}, {6, 6}, {-1, -1}}
	number := 1
	for i := range positions {
		number++
		result = ClosestCoin(positions[i], coinSets[i])
		// Go's slices.Equal treats nil and empty alike; the expected nil must match a nil result exactly.
		ok := slices.Equal(result, expecteds[i]) && (result == nil) == (expecteds[i] == nil)
		check(number, ok, fmt.Sprintf("from %s, %d coins | Expected: %s, Got: %s",
			show(positions[i]), len(coinSets[i]), show(expecteds[i]), show(result)))
	}

	number++
	rng := rand.New(rand.NewSource(182))
	bad := 0
	for round := 0; round < 500; round++ {
		size := rng.Intn(8) + 2
		var cells []int
		seen := map[int]bool{}
		count := rng.Intn(8) + 1
		for i := 0; i < count; i++ {
			r := rng.Intn(size)
			c := rng.Intn(size)
			cell := r*size + c
			if !seen[cell] {
				seen[cell] = true
				cells = append(cells, cell) // insertion order, like a LinkedHashSet
			}
		}
		coins := make([][]int, len(cells))
		for idx, cell := range cells {
			coins[idx] = []int{cell / size, cell % size}
		}
		position := []int{rng.Intn(size), rng.Intn(size)}
		found := ClosestCoin(position, coins)
		best := math.MaxInt32
		for _, coin := range coins {
			best = min(best, WalkingDistance(position, coin, size))
		}
		isCoin := false
		for _, coin := range coins {
			isCoin = isCoin || slices.Equal(coin, found)
		}
		if !isCoin || WalkingDistance(position, found, size) != best {
			bad++
		}
	}
	check(number, bad == 0, fmt.Sprintf("500 seeded random maps: the coin returned is a coin at the true walking distance minimum "+
		"(checked by breadth-first search) | Bad: %d", bad))

	number++
	many := make([][]int, 200_000)
	for i := 1; i <= len(many); i++ {
		many[i-1] = []int{i, -i}
	}
	check(number, slices.Equal(ClosestCoin([]int{0, 0}, many), []int{1, -1}), "200000 coins in a single pass")

	number++
	result = ClosestCoin([]int{math.MinInt32, math.MinInt32},
		[][]int{{math.MaxInt32, math.MaxInt32}, {0, 0}})
	check(number, slices.Equal(result, []int{0, 0}),
		"extreme int coordinates: distances are computed as int64 without overflow | Got: "+show(result))

	if failures > 0 {
		os.Exit(1)
	}
}
