//go:build ignore

// This problem was asked by Yahoo.
//
// You are given a string of length N and a parameter k. The string can be
// manipulated by taking one of the first k letters and moving it to the end.
//
// Write a program to determine the lexicographically smallest string that can
// be created after an unlimited number of moves.
//
// For example, suppose we are given the string daily and k = 1. The best we
// can create in this case is ailyd

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// SmallestString handles two cases.
//
//   - k = 1: the only move takes the FIRST letter to the end, i.e. a rotation, and repeated moves reach every
//     rotation. So the answer is the smallest rotation. It is found in linear time with the classic
//     two-candidate scan (like comparing two rotation starts i and j and skipping ahead past a common prefix).
//   - k >= 2: any letter among the first two can be sent to the end, which is enough to perform an adjacent
//     swap anywhere (rotate so the pair sits at the front, send them to the end in the order wanted, rotate
//     back), so every permutation is reachable and the answer is just the letters sorted. A larger k only adds
//     moves.
//
// k larger than the string is treated as the string's length. k < 1 returns an error. Characters are compared
// as code points (runes).
//
// Time Complexity: O(N) for k = 1, O(N log N) for k >= 2
// Space Complexity: O(N)
func SmallestString(text string, k int) (string, error) {
	if k < 1 {
		return "", errors.New("k must be at least 1")
	}
	chars := []rune(text)
	n := len(chars)
	if n < 2 {
		return text, nil
	}
	if k >= 2 {
		letters := slices.Clone(chars)
		slices.Sort(letters)
		return string(letters), nil
	}

	i := 0
	j := 1
	length := 0 // candidate starts i and j, `length` matched characters so far
	for i < n && j < n && length < n {
		a := chars[(i+length)%n]
		b := chars[(j+length)%n]
		if a == b {
			length++
			continue
		}
		if a > b {
			i += length + 1
		} else {
			j += length + 1
		}
		if i == j {
			j++
		}
		length = 0
	}
	start := min(i, j)
	return string(chars[start:]) + string(chars[:start]), nil
}

// SmallestStringBySearch is an independent oracle: breadth-first search over every string reachable by the moves.
func SmallestStringBySearch(text string, k int) string {
	seen := map[string]struct{}{text: {}}
	frontier := []string{text}
	for len(frontier) > 0 {
		var next []string
		for _, current := range frontier {
			chars := []rune(current)
			for index := 0; index < min(k, len(chars)); index++ {
				moved := string(chars[:index]) + string(chars[index+1:]) + string(chars[index])
				if _, ok := seen[moved]; !ok {
					seen[moved] = struct{}{}
					next = append(next, moved)
				}
			}
		}
		frontier = next
	}
	best := text
	for s := range seen {
		if s < best {
			best = s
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
	result, _ := SmallestString("daily", 1)
	check(1, result == "ailyd", "prompt example: daily, k = 1 | Expected: ailyd, Got: "+result)

	result, _ = SmallestString("daily", 2)
	check(2, result == "adily", "k = 2 allows any order: the letters sorted | Expected: adily, Got: "+result)

	texts := []string{"", "a", "ba", "cba", "cba", "aaaa", "abab", "baba", "zzza", "dcba"}
	ks := []int{1, 1, 1, 1, 2, 1, 1, 1, 1, 100}
	expecteds := []string{"", "a", "ab", "acb", "abc", "aaaa", "abab", "abab", "azzz", "abcd"}
	testNumber := 2
	for i := range texts {
		testNumber++
		result, _ = SmallestString(texts[i], ks[i])
		ok := result == expecteds[i] &&
			expecteds[i] == SmallestStringBySearch(texts[i], min(ks[i], max(len(texts[i]), 1)))
		check(testNumber, ok, fmt.Sprintf("'%s', k=%d | Expected: '%s', Got: '%s'", texts[i], ks[i], expecteds[i], result))
	}

	testNumber++
	_, err := SmallestString("abc", 0)
	check(testNumber, err != nil, "k < 1 returns an error")

	testNumber++
	rng := rand.New(rand.NewSource(154))
	var bad []string
	for round := 0; round < 1500; round++ {
		alphabet := 1 + rng.Intn(3)
		var sb strings.Builder
		length := rng.Intn(8)
		for i := 0; i < length; i++ {
			sb.WriteByte(byte('a' + rng.Intn(alphabet)))
		}
		text := sb.String()
		k := 1 + rng.Intn(4)
		got, _ := SmallestString(text, k)
		if got != SmallestStringBySearch(text, k) {
			bad = append(bad, fmt.Sprintf("%s/%d", text, k))
		}
	}
	check(testNumber, len(bad) == 0, fmt.Sprintf("1500 seeded random strings and values of k match the exhaustive "+
		"search over reachable strings | Bad: %v", bad[:min(2, len(bad))]))

	testNumber++
	var bigBuilder strings.Builder
	for i := 0; i < 200_000; i++ {
		bigBuilder.WriteByte(byte('a' + rng.Intn(2)))
	}
	big := bigBuilder.String()
	rotation, _ := SmallestString(big, 1)
	check(testNumber, len(rotation) == len(big) && strings.Contains(big+big, rotation) && rotation <= big,
		"200000 characters, k = 1, in linear time: a rotation no larger than the original")

	if failures > 0 {
		os.Exit(1)
	}
}
