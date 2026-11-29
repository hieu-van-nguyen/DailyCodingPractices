//go:build ignore

// This problem was asked by LinkedIn.
//
// Given a set of characters C and an integer k, a De Bruijn sequence is a
// cyclic sequence in which every possible k-length string of characters in C
// occurs exactly once.
//
// For example, suppose C = {0, 1} and k = 3. Then our sequence should
// contain the substrings {'000', '001', '010', '011', '100', '101', '110',
// '111'}, and one possible solution would be 00010111.
//
// Create an algorithm that finds a De Bruijn sequence.

package main

import (
	"errors"
	"fmt"
	"math"
	"os"
	"slices"
	"strings"
)

// DeBruijn is the classic recursive construction from Lyndon words (the Fredricksen-Kessler-Maiorana
// algorithm). The sequence is the concatenation, in lexicographic order, of every Lyndon word (a word strictly
// smaller than all of its rotations) whose length divides k. The recursion below generates exactly those words:
// work[1..t] is the word under construction, period the length of the Lyndon prefix it repeats, and a
// full-length word is emitted only when its period divides k. The result has length |alphabet|^k and, read
// cyclically, contains each possible k-letter word exactly once.
//
// alphabet is a string of single characters (duplicates are ignored; the characters are used in sorted
// order), and k >= 1 (an error for an empty alphabet or k < 1). Returns the sequence as a string. For "01"
// and k = 3 this is exactly the prompt's 00010111.
//
// Time Complexity: O(|alphabet|^k) to produce the output
// Space Complexity: O(k) recursion plus the output
func DeBruijn(alphabet string, k int) (string, error) {
	symbols := []rune(alphabet)
	slices.Sort(symbols)
	symbols = slices.Compact(symbols)
	if len(symbols) == 0 {
		return "", errors.New("alphabet must not be empty")
	}
	if k < 1 {
		return "", errors.New("k must be at least 1")
	}

	work := make([]int, len(symbols)*k+1)
	var sequence strings.Builder
	build(1, 1, k, symbols, work, &sequence)
	return sequence.String(), nil
}

func build(t, period, k int, symbols []rune, work []int, sequence *strings.Builder) {
	if t > k {
		if k%period == 0 {
			for i := 1; i <= period; i++ {
				sequence.WriteRune(symbols[work[i]])
			}
		}
		return
	}
	work[t] = work[t-period]
	build(t+1, period, k, symbols, work, sequence)
	for symbol := work[t-period] + 1; symbol < len(symbols); symbol++ {
		work[t] = symbol
		build(t+1, t, k, symbols, work, sequence)
	}
}

// CoversEveryWordOnce is an independent check: every cyclic window of length k is distinct, and there are
// |alphabet|^k of them.
func CoversEveryWordOnce(sequence, alphabet string, k int) bool {
	letters := map[rune]struct{}{}
	for _, c := range alphabet {
		letters[c] = struct{}{}
	}
	expected := 1
	for i := 0; i < k; i++ {
		expected *= len(letters)
	}
	seq := []rune(sequence)
	length := len(seq)
	if length != expected {
		return false
	}
	windows := map[string]struct{}{}
	for i := 0; i < length; i++ {
		window := make([]rune, 0, k)
		for j := 0; j < k; j++ {
			c := seq[(i+j)%length]
			if _, ok := letters[c]; !ok {
				return false
			}
			window = append(window, c)
		}
		windows[string(window)] = struct{}{}
	}
	return len(windows) == expected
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

func throwsIllegalArgument(alphabet string, k int) bool {
	_, err := DeBruijn(alphabet, k)
	return err != nil
}

// must returns the sequence, ignoring the error (tests only use it where success is expected).
func must(alphabet string, k int) string {
	r, _ := DeBruijn(alphabet, k)
	return r
}

func main() {
	result := must("01", 3)
	check(1, result == "00010111", "prompt example | Expected: 00010111, Got: "+result)

	result = must("01", 1)
	check(2, result == "01", "k = 1 lists the alphabet | Got: "+result)

	result = must("ab", 2)
	check(3, result == "aabb", "two letters, k = 2 | Got: "+result)

	result = must("a", 4)
	check(4, result == "a" && CoversEveryWordOnce(result, "a", 4), "a one-letter alphabet | Got: "+result)

	result = must("cba", 2)
	ok := result == must("abc", 2) && CoversEveryWordOnce(result, "abc", 2)
	check(5, ok, "the alphabet order of the input does not matter | Got: "+result)

	bad := 0
	for _, alphabet := range []string{"01", "012", "0123", "abcde"} {
		for k := 1; k <= 5; k++ {
			if math.Pow(float64(len(alphabet)), float64(k)) <= 4096 && !CoversEveryWordOnce(must(alphabet, k), alphabet, k) {
				bad++
			}
		}
	}
	check(6, bad == 0, fmt.Sprintf("binary to 5-letter alphabets, k up to 5: every k-letter word appears exactly once cyclically | Bad: %d", bad))

	result = must("0123456789", 4)
	check(7, CoversEveryWordOnce(result, "0123456789", 4),
		fmt.Sprintf("a 4-digit PIN lock: all 10000 PINs in a 10000-digit sequence | Length: %d", len(result)))

	check(8, throwsIllegalArgument("", 2), "alphabet='', k=2 raises IllegalArgumentException (error)")
	check(9, throwsIllegalArgument("01", 0), "alphabet='01', k=0 raises IllegalArgumentException (error)")

	if failures > 0 {
		os.Exit(1)
	}
}
