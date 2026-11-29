//go:build ignore

// This problem was asked by Netflix.
//
// Given an array of integers, determine whether it contains a Pythagorean
// triplet.
//
// Recall that a Pythogorean triplet (a, b, c) is defined by the equation a2+
// b2= c2

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strconv"
	"strings"
)

// FindPythagoreanTriplet: Pythagorean triplets are made of POSITIVE integers, so zeros and negative numbers are
// ignored (otherwise 0, 5, 5 or -3, 4, 5 would "qualify" through a degenerate or sign-flipped reading). Three
// elements at three different positions are needed; equal values at different positions are fine.
//
// Square the positive values and sort them. For each candidate c^2 from the largest down, look for two smaller
// squares adding up to it with the classic two-pointer sweep (move the low pointer up when the sum is too small,
// the high pointer down when it is too large). Squares are exact integers (held in int64: a positive int32
// squared is below 2^62, and the sum of two such squares is below 2^63), so there is no rounding.
//
// Returns a triplet {a, b, c} of the original values with a <= b < c, or nil if there is none.
//
// Time Complexity: O(n^2)
// Space Complexity: O(n)
func FindPythagoreanTriplet(numbers []int) []int {
	var values []int
	for _, v := range numbers {
		if v > 0 {
			values = append(values, v)
		}
	}
	slices.Sort(values)
	for c := len(values) - 1; c > 1; c-- {
		target := square(values[c])
		low := 0
		high := c - 1
		for low < high {
			total := square(values[low]) + square(values[high])
			if total == target {
				return []int{min(values[low], values[high]), max(values[low], values[high]), values[c]}
			}
			if total < target {
				low++
			} else {
				high--
			}
		}
	}
	return nil
}

// HasPythagoreanTriplet is the yes/no answer the prompt asks for.
func HasPythagoreanTriplet(numbers []int) bool {
	return FindPythagoreanTriplet(numbers) != nil
}

// HasPythagoreanTripletBruteForce is an independent oracle: test every choice of three positions.
func HasPythagoreanTripletBruteForce(numbers []int) bool {
	n := len(numbers)
	for i := 0; i < n; i++ {
		for j := i + 1; j < n; j++ {
			for k := j + 1; k < n; k++ {
				trio := []int{numbers[i], numbers[j], numbers[k]}
				if trio[0] > 0 && trio[1] > 0 && trio[2] > 0 {
					slices.Sort(trio)
					if square(trio[0])+square(trio[1]) == square(trio[2]) {
						return true
					}
				}
			}
		}
	}
	return false
}

func square(value int) int64 {
	return int64(value) * int64(value)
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

// showInts formats like Java's Arrays.toString.
func showInts(a []int) string {
	parts := make([]string, len(a))
	for i, v := range a {
		parts[i] = strconv.Itoa(v)
	}
	return "[" + strings.Join(parts, ", ") + "]"
}

func show(triplet []int) string {
	if triplet == nil {
		return "None"
	}
	return showInts(triplet)
}

func count(array []int, value int) int {
	count := 0
	for _, v := range array {
		if v == value {
			count++
		}
	}
	return count
}

func main() {
	result := FindPythagoreanTriplet([]int{3, 1, 4, 6, 5})
	check(1, slices.Equal(result, []int{3, 4, 5}), "3, 4, 5 hidden in the array | Expected: [3, 4, 5], Got: "+show(result))

	result = FindPythagoreanTriplet([]int{10, 4, 6, 12, 5})
	check(2, result == nil, "no triplet | Expected: None, Got: "+show(result))

	result = FindPythagoreanTriplet([]int{13, 5, 12, 100})
	check(3, slices.Equal(result, []int{5, 12, 13}), "5, 12, 13 | Got: "+show(result))

	check(4, FindPythagoreanTriplet([]int{}) == nil && FindPythagoreanTriplet([]int{3, 4}) == nil,
		"fewer than three numbers")
	check(5, !HasPythagoreanTriplet([]int{-3, -4, -5}) && !HasPythagoreanTriplet([]int{-3, 4, 5}),
		"negative numbers are ignored (triplets are positive)")
	check(6, !HasPythagoreanTriplet([]int{0, 5, 5}) && !HasPythagoreanTriplet([]int{0, 0, 0}),
		"zeros do not make degenerate triplets")
	check(7, !HasPythagoreanTriplet([]int{5, 5, 7}) && !HasPythagoreanTriplet([]int{1, 1, 1}),
		"no triple from repeated values alone")

	result = FindPythagoreanTriplet([]int{6, 8, 10, 6, 8, 10})
	check(8, slices.Equal(result, []int{6, 8, 10}), "duplicated values are fine | Got: "+show(result))

	result = FindPythagoreanTriplet([]int{20, 99, 101, 1000})
	check(9, slices.Equal(result, []int{20, 99, 101}), "larger values (20, 99, 101) | Got: "+show(result))

	rng := rand.New(rand.NewSource(105))
	var bad []string
	withTriplet := 0
	without := 0
	for round := 0; round < 5000; round++ {
		numbers := make([]int, rng.Intn(11))
		for i := range numbers {
			numbers[i] = rng.Intn(19) - 2
		}
		found := FindPythagoreanTriplet(numbers)
		expected := HasPythagoreanTripletBruteForce(numbers)
		if expected {
			withTriplet++
		} else {
			without++
		}
		valid := found == nil
		if !valid {
			valid = square(found[0])+square(found[1]) == square(found[2]) && slices.Min(found) > 0
			for _, v := range found {
				valid = valid && count(numbers, v) >= count(found, v)
			}
		}
		if (found != nil) != expected || !valid {
			bad = append(bad, showInts(numbers)+" -> "+show(found))
		}
	}
	ok := len(bad) == 0 && withTriplet > 100 && without > 100
	check(10, ok, fmt.Sprintf("5000 seeded random arrays match the three-loop oracle, and any triple returned really is one taken from the input (%d with, %d without) | Bad: [%s]",
		withTriplet, without, strings.Join(bad[:min(2, len(bad))], ", ")))

	if failures > 0 {
		os.Exit(1)
	}
}
