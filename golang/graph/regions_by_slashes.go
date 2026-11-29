//go:build ignore

// This problem was asked by Uber.
//
// You are given a 2-d matrix where each cell consists of either /, \, or an
// empty space. Write an algorithm that determines into how many regions the
// slashes divide the space.
//
// For example, suppose the input for a three-by-six grid is the following:
//
// \    /
//  \  /
//   \/
//
// Considering the edges of the matrix as boundaries, this divides the grid
// into three triangles, so you should return 3
//
// (Go: the grid is a []string, one string per row.)

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"sort"
	"strings"
)

const (
	top    = 0
	right  = 1
	bottom = 2
	left   = 3
)

func maxWidth(grid []string) int {
	cols := 0
	for _, row := range grid {
		cols = max(cols, len(row))
	}
	return cols
}

func charAt(row string, c int) byte {
	if c < len(row) {
		return row[c]
	}
	return ' '
}

func find(parent []int, x int) int {
	node := x
	for parent[node] != node {
		parent[node] = parent[parent[node]]
		node = parent[node]
	}
	return node
}

func union(parent []int, a, b int) {
	parent[find(parent, a)] = find(parent, b)
}

// CountRegions cuts every cell into four triangles by its two diagonals: top (0), right (1), bottom (2) and
// left (3). Inside a cell the characters decide which triangles are connected:
//   - ' ' : no wall, all four are one piece;
//   - '/' : the wall runs from bottom-left to top-right, so top joins left and bottom joins right;
//   - '\' : the wall runs from top-left to bottom-right, so top joins right and bottom joins left.
//
// Between cells there is never a wall: a cell's bottom triangle joins the top triangle of the cell below,
// and its right triangle joins the left triangle of the cell to the right. The edges of the grid are the
// outer boundary, so nothing outside is counted. The regions are then the connected components of the
// triangles, counted with union-find.
//
// Rows shorter than the longest are padded on the right with spaces (editors strip trailing blanks, as in
// the prompt's picture). Any character other than '/', '\' and ' ' returns an error.
// An empty grid has 0 regions.
//
// Time Complexity: O(R * C * alpha(R * C))
// Space Complexity: O(R * C)
func CountRegions(grid []string) (int, error) {
	rows := len(grid)
	cols := maxWidth(grid)
	for _, row := range grid {
		for i := 0; i < len(row); i++ {
			ch := row[i]
			if ch != ' ' && ch != '/' && ch != '\\' {
				return 0, errors.New("cells must be '/', '\\' or ' '")
			}
		}
	}
	if rows == 0 || cols == 0 {
		return 0, nil
	}

	parent := make([]int, 4*rows*cols)
	for i := range parent {
		parent[i] = i
	}

	for r := 0; r < rows; r++ {
		for c := 0; c < cols; c++ {
			base := 4 * (r*cols + c)
			ch := charAt(grid[r], c)
			switch ch {
			case ' ':
				union(parent, base+top, base+right)
				union(parent, base+top, base+bottom)
				union(parent, base+top, base+left)
			case '/':
				union(parent, base+top, base+left)
				union(parent, base+bottom, base+right)
			default:
				union(parent, base+top, base+right)
				union(parent, base+bottom, base+left)
			}
			if r+1 < rows {
				union(parent, base+bottom, 4*((r+1)*cols+c)+top)
			}
			if c+1 < cols {
				union(parent, base+right, 4*(r*cols+c+1)+left)
			}
		}
	}
	regions := 0
	for x := range parent {
		if find(parent, x) == x {
			regions++
		}
	}
	return regions, nil
}

// CountRegionsByFloodFill is an independent oracle: draw each cell as a 3 x 3 block of pixels with the slash
// drawn as three blocked pixels along a diagonal, then count the 4-connected groups of open pixels with an
// ordinary flood fill.
func CountRegionsByFloodFill(grid []string) int {
	rows := len(grid)
	cols := maxWidth(grid)
	if rows == 0 || cols == 0 {
		return 0
	}
	height := 3 * rows
	width := 3 * cols
	blocked := make([][]bool, height)
	seen := make([][]bool, height)
	for i := range blocked {
		blocked[i] = make([]bool, width)
		seen[i] = make([]bool, width)
	}
	for r := 0; r < rows; r++ {
		for c := 0; c < cols; c++ {
			ch := charAt(grid[r], c)
			for i := 0; i < 3; i++ {
				if ch == '/' {
					blocked[3*r+i][3*c+2-i] = true
				} else if ch == '\\' {
					blocked[3*r+i][3*c+i] = true
				}
			}
		}
	}
	regions := 0
	steps := [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}
	for r := 0; r < height; r++ {
		for c := 0; c < width; c++ {
			if blocked[r][c] || seen[r][c] {
				continue
			}
			regions++
			seen[r][c] = true
			stack := [][2]int{{r, c}}
			for len(stack) > 0 {
				cell := stack[len(stack)-1]
				stack = stack[:len(stack)-1]
				for _, step := range steps {
					ny := cell[0] + step[0]
					nx := cell[1] + step[1]
					if 0 <= ny && ny < height && 0 <= nx && nx < width && !blocked[ny][nx] && !seen[ny][nx] {
						seen[ny][nx] = true
						stack = append(stack, [2]int{ny, nx})
					}
				}
			}
		}
	}
	return regions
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
	promptGrid := []string{"\\    /", " \\  / ", "  \\/  "}
	result, _ := CountRegions(promptGrid)
	check(1, result == 3, fmt.Sprintf("prompt example (a V of slashes) | Expected: 3, Got: %d", result))

	trimmed := []string{"\\    /", " \\  /", "  \\/"}
	trimmedResult, _ := CountRegions(trimmed)
	check(2, trimmedResult == 3, "the same picture with trailing blanks stripped is padded back to width 6")

	names := []string{"empty grid", "one blank cell", "one slash splits its cell", "one backslash splits its cell",
		"all blank 3 x 3", "a diamond of four slashes", "four parallel slashes",
		"an X: four triangles meeting in the middle", "a lone row of slashes"}
	grids := [][]string{{}, {" "}, {"/"}, {"\\"}, {"   ", "   ", "   "}, {"/\\", "\\/"}, {"//", "//"},
		{"\\/", "/\\"}, {"/ /"}}
	expecteds := []int{0, 1, 2, 2, 1, 5, 4, 4, 3}
	number := 2
	for i := range names {
		number++
		result, _ = CountRegions(grids[i])
		oracle := CountRegionsByFloodFill(grids[i])
		check(number, result == expecteds[i] && expecteds[i] == oracle,
			fmt.Sprintf("%s | Expected: %d, Got: %d, flood fill: %d", names[i], expecteds[i], result, oracle))
	}

	number++
	accepted := 0
	for _, bad := range [][]string{{"a"}, {"/ x"}} {
		if _, err := CountRegions(bad); err == nil {
			accepted++
		}
	}
	check(number, accepted == 0, fmt.Sprintf("other characters return an error | Accepted: %d", accepted))

	number++
	rng := rand.New(rand.NewSource(119))
	alphabet := " /\\"
	bad := 0
	seen := map[int]bool{}
	for round := 0; round < 1500; round++ {
		rows := 1 + rng.Intn(5)
		cols := 1 + rng.Intn(6)
		grid := make([]string, rows)
		for r := 0; r < rows; r++ {
			var row strings.Builder
			for c := 0; c < cols; c++ {
				row.WriteByte(alphabet[rng.Intn(3)])
			}
			grid[r] = row.String()
		}
		regions, _ := CountRegions(grid)
		seen[regions] = true
		if regions != CountRegionsByFloodFill(grid) {
			bad++
		}
	}
	seenList := make([]int, 0, len(seen))
	for k := range seen {
		seenList = append(seenList, k)
	}
	sort.Ints(seenList)
	check(number, bad == 0 && len(seen) >= 6,
		fmt.Sprintf("1500 seeded random grids match the 3x-upscaled flood fill (region counts seen: %v) | Bad: %d", seenList, bad))

	if failures > 0 {
		os.Exit(1)
	}
}
