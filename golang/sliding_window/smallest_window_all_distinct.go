//go:build ignore

// This problem was asked by Amazon.
//
// Given a string, find the length of the smallest window that contains every
// distinct character. Characters may appear more than once in the window.
//
// For example, given "jiujitsu", you should return 5, corresponding to the
// final five letters.

package main

import (
	"fmt"
	"math/rand"
	"os"
	"strings"
)

// Window is a window's length together with its text (the Python version returns the tuple (length, window)).
type Window struct {
	Length int
	Text   string
}

// String formats like a Java record: Window[length=5, text=ujits].
func (w Window) String() string {
	return fmt.Sprintf("Window[length=%d, text=%s]", w.Length, w.Text)
}

// SmallestWindow is a variable-size sliding window. Let D be the number of distinct characters in the whole
// string. Grow the window on the right, counting how many distinct characters it currently contains;
// whenever it holds all D, record its size and then shrink it from the left as far as it still holds all D
// (dropping a character that occurs more than once in the window keeps it valid; dropping the last copy of
// one breaks it, which ends the shrinking). Every character is added once and removed at most once.
//
// Returns the shortest window, the leftmost one if several tie (for the prompt's "jiujitsu" that is
// "ujits"; the final five letters "jitsu" are an equally short window); an empty string gives (0, "").
// Characters are runes (Unicode code points).
//
// Time Complexity: O(n)
// Space Complexity: O(D)
func SmallestWindow(text string) Window {
	runes := []rune(text)
	all := make(map[rune]struct{})
	for _, c := range runes {
		all[c] = struct{}{}
	}
	distinct := len(all)
	counts := make(map[rune]int)
	held := 0
	bestLength := int(^uint(0) >> 1)
	bestStart := 0
	left := 0
	for right := 0; right < len(runes); right++ {
		c := runes[right]
		counts[c]++
		if counts[c] == 1 {
			held++
		}
		for held == distinct {
			if right-left+1 < bestLength {
				bestLength = right - left + 1
				bestStart = left
			}
			leaving := runes[left]
			counts[leaving]--
			if counts[leaving] == 0 {
				held--
			}
			left++
		}
	}
	if len(runes) == 0 {
		return Window{0, ""}
	}
	return Window{bestLength, string(runes[bestStart : bestStart+bestLength])}
}

// SmallestWindowLength returns the number the prompt asks for.
//
// Time Complexity: O(n)
// Space Complexity: O(D)
func SmallestWindowLength(text string) int {
	return SmallestWindow(text).Length
}

// SmallestWindowByBruteForce is an independent oracle: examine every substring from shortest to longest and
// take the first that has every distinct character.
func SmallestWindowByBruteForce(text string) Window {
	runes := []rune(text)
	distinct := make(map[rune]struct{})
	for _, c := range runes {
		distinct[c] = struct{}{}
	}
	for length := 1; length <= len(runes); length++ {
		for start := 0; start+length <= len(runes); start++ {
			inside := make(map[rune]struct{})
			for i := start; i < start+length; i++ {
				inside[runes[i]] = struct{}{}
			}
			if len(inside) == len(distinct) {
				return Window{length, string(runes[start : start+length])}
			}
		}
	}
	return Window{0, ""}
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
	result := SmallestWindow("jiujitsu")
	ok := result == Window{5, "ujits"} && len("jitsu") == result.Length
	check(1, ok, "prompt example: length 5. The prompt's window (the final five letters, 'jitsu') is one of two "+
		"shortest; the leftmost, 'ujits', is returned | Got: "+result.String())

	texts := []string{"", "a", "aaaa", "abc", "abcabc", "aabcbcdbca", "abbbbbbbc", "aaabbbaaa", "xyyzyzyx", "aabbaabb"}
	expecteds := []Window{
		{0, ""}, {1, "a"}, {1, "a"}, {3, "abc"}, {3, "abc"},
		{4, "dbca"}, {9, "abbbbbbbc"}, {2, "ab"}, {3, "zyx"},
		{2, "ab"},
	}
	number := 1
	for i := range texts {
		number++
		got := SmallestWindow(texts[i])
		oracle := SmallestWindowByBruteForce(texts[i])
		check(number, got.Length == oracle.Length && got == expecteds[i], fmt.Sprintf("\"%s\" | Expected: %s, Got: %s, brute force: %s",
			texts[i], expecteds[i], got, oracle))
	}

	number++
	check(number, SmallestWindowLength("jiujitsu") == 5, "the length helper returns just the number")

	number++
	rng := rand.New(rand.NewSource(132))
	var bad []string
	for round := 0; round < 1500; round++ {
		alphabet := 1 + rng.Intn(5)
		var sb strings.Builder
		length := rng.Intn(15)
		for i := 0; i < length; i++ {
			sb.WriteByte(byte('a' + rng.Intn(alphabet)))
		}
		text := sb.String()
		if SmallestWindow(text) != SmallestWindowByBruteForce(text) {
			bad = append(bad, text)
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("1500 seeded random strings match trying every substring (length and leftmost "+
		"window) | Bad: %v", bad[:min(3, len(bad))]))

	number++
	big := strings.Repeat("ab", 100_000) + "c" + strings.Repeat("ba", 100_000)
	check(number, SmallestWindow(big).Length == 3, "a 400001-character string is handled in linear time")

	if failures > 0 {
		os.Exit(1)
	}
}
