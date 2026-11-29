//go:build ignore

// Good morning! Here's your coding interview problem for today.
//
// Given a 2-D matrix representing an image, a location of a pixel in the
// screen and a color C, replace the color of the given pixel and all
// adjacent same colored pixels with C.
//
// For example, given the following matrix, and location pixel of (2, 2),
// and 'G' for green:
//
// B B W
// W W W
// W W W
// B B B
//
// Becomes
//
// B B G
// G G G
// G G G
// B B B

package main

import (
	"errors"
	"fmt"
	"os"
	"reflect"
	"strings"
)

var errPixelOutside = errors.New("pixel is outside the image")

// FloodFill: iterative DFS from the starting pixel through 4-directionally adjacent pixels that share the
// starting pixel's original color, recoloring each as it is visited. Recoloring doubles as the visited
// marker, which is why the case where the new color equals the old one returns immediately -- otherwise
// nothing would ever look "visited" and the fill would never terminate.
//
// Mutates image in place and returns it. A pixel outside the image returns errPixelOutside.
//
// Time Complexity: O(rows * cols)
// Space Complexity: O(rows * cols) for the stack in the worst case
func FloodFill(image [][]byte, pixel []int, color byte) ([][]byte, error) {
	row, col := pixel[0], pixel[1]
	if !(row >= 0 && row < len(image) && col >= 0 && col < len(image[0])) {
		return nil, fmt.Errorf("pixel %v: %w", pixel, errPixelOutside)
	}

	original := image[row][col]
	if original == color {
		return image, nil
	}

	directions := [][2]int{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}
	stack := [][2]int{{row, col}}
	image[row][col] = color
	for len(stack) > 0 {
		cell := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		for _, d := range directions {
			nr, nc := cell[0]+d[0], cell[1]+d[1]
			if nr >= 0 && nr < len(image) && nc >= 0 && nc < len(image[0]) && image[nr][nc] == original {
				image[nr][nc] = color
				stack = append(stack, [2]int{nr, nc})
			}
		}
	}
	return image, nil
}

func toImage(rows ...string) [][]byte {
	image := make([][]byte, len(rows))
	for i, r := range rows {
		image[i] = []byte(r)
	}
	return image
}

func freshImage() [][]byte {
	return toImage("BBW", "WWW", "WWW", "BBB")
}

func show(image [][]byte) string {
	rows := make([]string, len(image))
	for i, r := range image {
		rows[i] = string(r)
	}
	return "[" + strings.Join(rows, ", ") + "]"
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
	expected := toImage("BBG", "GGG", "GGG", "BBB")
	image := freshImage()
	result, _ := FloodFill(image, []int{2, 2}, 'G')
	check(1, reflect.DeepEqual(result, expected) && &result[0] == &image[0], "prompt example | Got: "+show(result))

	// Same color as the target: must terminate and leave the image alone.
	image = freshImage()
	result, _ = FloodFill(image, []int{2, 2}, 'W')
	check(2, reflect.DeepEqual(result, freshImage()), "new color equals old color (must terminate, no change)")

	// Filling a region that is walled off by a different color.
	image = freshImage()
	FloodFill(image, []int{0, 0}, 'X')
	expected = toImage("XXW", "WWW", "WWW", "BBB")
	check(3, reflect.DeepEqual(image, expected), "fill stops at differently colored pixels | Got: "+show(image))

	// Diagonal neighbours are NOT adjacent.
	image = toImage("AB", "BA")
	FloodFill(image, []int{0, 0}, 'Z')
	check(4, reflect.DeepEqual(image, toImage("ZB", "BA")), "diagonal pixels are not connected | Got: "+show(image))

	// Single pixel image.
	image = toImage("A")
	FloodFill(image, []int{0, 0}, 'B')
	check(5, reflect.DeepEqual(image, toImage("B")), "1x1 image")

	// Fill the whole image.
	image = toImage("AAA", "AAA")
	FloodFill(image, []int{1, 1}, 'C')
	check(6, reflect.DeepEqual(image, toImage("CCC", "CCC")), "uniform image fills completely")

	if _, err := FloodFill(freshImage(), []int{9, 9}, 'G'); errors.Is(err, errPixelOutside) {
		check(7, true, "pixel outside image returns an out-of-bounds error")
	} else {
		check(7, false, fmt.Sprintf("pixel outside image | Expected: out-of-bounds error, Got: %v", err))
	}

	// The fixture builder returns a brand-new board each call, so earlier tests cannot leak mutations into later ones.
	a := freshImage()
	b := freshImage()
	FloodFill(a, []int{2, 2}, 'G')
	check(8, reflect.DeepEqual(b, freshImage()), "boards are independent copies")

	if failures > 0 {
		os.Exit(1)
	}
}
