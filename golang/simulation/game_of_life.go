//go:build ignore

// This problem was asked by Dropbox.
//
// Conway's Game of Life takes place on an infinite two-dimensional board of
// square cells. Each cell is either dead or alive, and at each tick, the
// following rules apply:
//
// Any live cell with less than two live neighbours dies.
// Any live cell with two or three live neighbours remains living.
// Any live cell with more than three live neighbours dies.
// Any dead cell with exactly three live neighbours becomes a live cell.
// A cell neighbours another cell if it is horizontally, vertically, or
// diagonally adjacent.
//
// Implement Conway's Game of Life. It should be able to be initialized with
// a starting list of live cell coordinates and the number of steps it
// should run for. Once initialized, it should print out the board state at
// each step. Since it's an infinite board, print out only the relevant
// coordinates, i.e. from the top-leftmost live cell to bottom-rightmost
// live cell.
//
// You can represent a live cell with an asterisk (*) and a dead cell with a
// dot (.).

package main

import (
	"fmt"
	"math"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// Cell is a cell coordinate (row, column). Coordinates must stay well inside the int range (no overflow handling).
type Cell struct {
	Row, Col int
}

// CellSet is a set of live cells.
type CellSet map[Cell]struct{}

func newCellSet(cells ...Cell) CellSet {
	set := CellSet{}
	for _, cell := range cells {
		set[cell] = struct{}{}
	}
	return set
}

func (s CellSet) has(cell Cell) bool {
	_, ok := s[cell]
	return ok
}

func (s CellSet) equal(other CellSet) bool {
	if len(s) != len(other) {
		return false
	}
	for cell := range s {
		if !other.has(cell) {
			return false
		}
	}
	return true
}

var neighborOffsets = [][2]int{
	{-1, -1}, {-1, 0}, {-1, 1},
	{0, -1}, {0, 1},
	{1, -1}, {1, 0}, {1, 1},
}

// Step uses a sparse representation: only live cells are tracked, so the "infinite" board costs nothing when
// mostly dead. Neighbor counts are tallied by incrementing a counter for every neighbor of every live cell -- a
// dead cell that ends up alive next tick will show up here even though it was never itself alive this tick.
//
// Time Complexity: O(L), where L is the number of live cells (each has a constant 8 neighbors)
// Space Complexity: O(L)
func Step(liveCells CellSet) CellSet {
	neighborCounts := map[Cell]int{}
	for cell := range liveCells {
		for _, offset := range neighborOffsets {
			neighborCounts[Cell{cell.Row + offset[0], cell.Col + offset[1]}]++
		}
	}

	nextLive := CellSet{}
	for cell, count := range neighborCounts {
		if count == 3 || (count == 2 && liveCells.has(cell)) {
			nextLive[cell] = struct{}{}
		}
	}
	return nextLive
}

// Render shows only the bounding box from the top-leftmost to the bottom-rightmost live cell. An empty board
// renders as an empty list of lines.
func Render(liveCells CellSet) []string {
	lines := []string{}
	if len(liveCells) == 0 {
		return lines
	}

	minR, maxR := math.MaxInt, math.MinInt
	minC, maxC := math.MaxInt, math.MinInt
	for cell := range liveCells {
		minR = min(minR, cell.Row)
		maxR = max(maxR, cell.Row)
		minC = min(minC, cell.Col)
		maxC = max(maxC, cell.Col)
	}

	for r := minR; r <= maxR; r++ {
		var line strings.Builder
		for c := minC; c <= maxC; c++ {
			if liveCells.has(Cell{r, c}) {
				line.WriteByte('*')
			} else {
				line.WriteByte('.')
			}
		}
		lines = append(lines, line.String())
	}
	return lines
}

// Simulate returns a list of board renders, one per tick, starting with the initial state (tick 0) through steps
// ticks later. A non-positive steps yields just the initial render.
func Simulate(initialLiveCells []Cell, steps int) [][]string {
	liveCells := newCellSet(initialLiveCells...)
	boards := [][]string{Render(liveCells)}

	for i := 0; i < steps; i++ {
		liveCells = Step(liveCells)
		boards = append(boards, Render(liveCells))
	}
	return boards
}

// PrintSimulation prints every board of Simulate, separated by a blank line, as the prompt asks.
func PrintSimulation(initialLiveCells []Cell, steps int) {
	for _, board := range Simulate(initialLiveCells, steps) {
		for _, line := range board {
			fmt.Println(line)
		}
		fmt.Println()
	}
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

// denseSteps is an independent oracle: a dense padded grid (the pattern cannot grow beyond the padding in the
// steps tested).
func denseSteps(start CellSet, steps, pad, size int) CellSet {
	n := size + 2*pad
	grid := make([][]bool, n)
	for i := range grid {
		grid[i] = make([]bool, n)
	}
	for cell := range start {
		grid[cell.Row+pad][cell.Col+pad] = true
	}
	for s := 0; s < steps; s++ {
		next := make([][]bool, n)
		for r := 0; r < n; r++ {
			next[r] = make([]bool, n)
			for c := 0; c < n; c++ {
				count := 0
				for dr := -1; dr <= 1; dr++ {
					for dc := -1; dc <= 1; dc++ {
						rr, cc := r+dr, c+dc
						if (dr != 0 || dc != 0) && rr >= 0 && rr < n && cc >= 0 && cc < n && grid[rr][cc] {
							count++
						}
					}
				}
				next[r][c] = count == 3 || (count == 2 && grid[r][c])
			}
		}
		grid = next
	}
	result := CellSet{}
	for r := 0; r < n; r++ {
		for c := 0; c < n; c++ {
			if grid[r][c] {
				result[Cell{r - pad, c - pad}] = struct{}{}
			}
		}
	}
	return result
}

func main() {
	// Blinker: a 3-cell horizontal line oscillates with a 3-cell vertical line every other tick.
	blinker := []Cell{{0, 0}, {0, 1}, {0, 2}}
	boards := Simulate(blinker, 2)

	expectedTick0 := []string{"***"}
	// Vertical blinker after one tick is the column through (0,1): live cells become {(-1, 1), (0, 1), (1, 1)},
	// which renders as a single-column 3-row board.
	expectedTick1 := []string{"*", "*", "*"}
	expectedTick2 := []string{"***"} // back to horizontal (period-2 oscillator)

	check(1, slices.Equal(boards[0], expectedTick0), fmt.Sprintf("Tick 0: %v", boards[0]))
	check(2, slices.Equal(boards[1], expectedTick1), fmt.Sprintf("Tick 1: %v", boards[1]))
	check(3, slices.Equal(boards[2], expectedTick2), fmt.Sprintf("Tick 2: %v", boards[2]))

	// Single live cell dies out completely within one tick.
	deadBoards := Simulate([]Cell{{5, 5}}, 1)
	check(4, slices.Equal(deadBoards[0], []string{"*"}), fmt.Sprintf("Tick 0: %v", deadBoards[0]))
	check(5, len(deadBoards[1]) == 0, fmt.Sprintf("Tick 1 (died out): %v", deadBoards[1]))

	// Empty starting board stays empty.
	emptyBoards := Simulate(nil, 1)
	check(6, len(emptyBoards[0]) == 0 && len(emptyBoards[1]) == 0, "Empty board stays empty")

	// Extra (Java): a 2x2 block is a still life.
	block := newCellSet(Cell{0, 0}, Cell{0, 1}, Cell{1, 0}, Cell{1, 1})
	check(7, Step(block).equal(block), "a 2x2 block is a still life")

	// Extra (Java): a glider moves one cell down and right every 4 ticks, including through negative coordinates.
	glider := newCellSet(Cell{-3, -2}, Cell{-2, -1}, Cell{-1, -3}, Cell{-1, -2}, Cell{-1, -1})
	moved := glider
	for i := 0; i < 4; i++ {
		moved = Step(moved)
	}
	expectedGlider := CellSet{}
	for cell := range glider {
		expectedGlider[Cell{cell.Row + 1, cell.Col + 1}] = struct{}{}
	}
	check(8, moved.equal(expectedGlider), "a glider translates by (1, 1) after 4 ticks (negative coordinates work)")

	// Extra (Java): 200 seeded random 8x8 patterns match a dense-grid simulation for 5 ticks.
	rng := rand.New(rand.NewSource(77))
	bad := 0
	for round := 0; round < 200; round++ {
		start := CellSet{}
		for r := 0; r < 8; r++ {
			for c := 0; c < 8; c++ {
				if rng.Float64() < 0.4 {
					start[Cell{r, c}] = struct{}{}
				}
			}
		}
		sparse := start
		for i := 0; i < 5; i++ {
			sparse = Step(sparse)
		}
		if !sparse.equal(denseSteps(start, 5, 8, 8)) {
			bad++
		}
	}
	check(9, bad == 0, fmt.Sprintf("200 seeded random patterns match a dense-grid oracle over 5 ticks | Bad: %d", bad))

	// Extra (Java): the render covers exactly the bounding box of the live cells.
	lShape := Render(newCellSet(Cell{2, 3}, Cell{4, 3}, Cell{4, 5}))
	check(10, slices.Equal(lShape, []string{"*..", "...", "*.*"}), fmt.Sprintf("render shows only the bounding box | Got: %v", lShape))

	if failures > 0 {
		os.Exit(1)
	}
}
