//go:build ignore

// This problem was asked by Google.
//
// Given an array of strictly the characters 'R', 'G', and 'B', segregate
// the values of the array so that all the Rs come first, the Gs come
// second, and the Bs come last. You can only swap elements of the array.
//
// Do this in linear time and in-place.
//
// For example, given the array ['G', 'B', 'R', 'R', 'B', 'R', 'G'], it
// should become ['R', 'R', 'R', 'G', 'G', 'B', 'B'].

package main

import (
	"fmt"
	"os"
	"slices"
	"strings"
)

// SortColors is a Dutch National Flag three-way partition. Three pointers: everything before low is confirmed
// 'R', everything from low to mid - 1 is confirmed 'G', everything after high is confirmed 'B'; mid scans the
// unknown middle region. A single left-to-right pass classifies and swaps each element into its final zone. The
// slice is rearranged in place and also returned.
//
// Time Complexity: O(n), single pass
// Space Complexity: O(1), in-place
func SortColors(arr []byte) []byte {
	low := 0
	mid := 0
	high := len(arr) - 1

	for mid <= high {
		if arr[mid] == 'R' {
			arr[low], arr[mid] = arr[mid], arr[low]
			low++
			mid++
		} else if arr[mid] == 'G' {
			mid++
		} else { // 'B'
			arr[mid], arr[high] = arr[high], arr[mid]
			high--
		}
	}

	return arr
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

// showChars formats like Java's Arrays.toString(char[]).
func showChars(a []byte) string {
	parts := make([]string, len(a))
	for i, v := range a {
		parts[i] = string(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func main() {
	testCases := [][2]string{
		{"GBRRBRG", "RRRGGBB"},
		{"", ""},
		{"R", "R"},
		{"BGR", "RGB"},
		{"RRR", "RRR"},
		{"BBGGRR", "RRGGBB"},
	}

	for i, tc := range testCases {
		arr := []byte(tc[0])
		expected := []byte(tc[1])
		result := SortColors(slices.Clone(arr))
		check(i+1, slices.Equal(result, expected), fmt.Sprintf("Input: %s | Expected: %s, Got: %s",
			showChars(arr), showChars(expected), showChars(result)))
	}

	if failures > 0 {
		os.Exit(1)
	}
}
