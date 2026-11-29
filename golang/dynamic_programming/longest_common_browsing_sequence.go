//go:build ignore

// This problem was asked by Facebook.
//
// We have some historical clickstream data gathered from our site anonymously using cookies. The histories contain URLs that users have visited in chronological order.
//
// Write a function that takes two users' browsing histories as input and returns the longest contiguous sequence of URLs that appear in both.
//
// For example, given the following two users' histories:
//
// user1 = ['/home', '/register', '/login', '/user', '/one', '/two']
// user2 = ['/home', '/red', '/login', '/user', '/one', '/pink']
// You should return the following:
//
// ['/login', '/user', '/one']

package main

import (
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strconv"
)

// LongestCommonSequence finds the longest common CONTIGUOUS run (longest common substring, over URLs instead
// of characters). run[j] is the length of the common run ending at user1[i] and user2[j]: it extends the run
// ending at the previous pair when the two URLs match, and resets to 0 when they differ. The best length and
// where it ends are tracked, and the run is read back from user1. Only the previous row is kept. Ties go to
// the run that appears first in user1. Returns an empty slice when the histories share no URL.
//
// Time Complexity: O(n * m)
// Space Complexity: O(m)
func LongestCommonSequence(user1, user2 []string) []string {
	bestLength := 0
	bestEnd := 0
	previous := make([]int, len(user2)+1)
	for i := 1; i <= len(user1); i++ {
		url := user1[i-1]
		current := make([]int, len(user2)+1)
		for j := 1; j <= len(user2); j++ {
			if url == user2[j-1] {
				current[j] = previous[j-1] + 1
				if current[j] > bestLength {
					bestLength = current[j]
					bestEnd = i
				}
			}
		}
		previous = current
	}
	return append([]string{}, user1[bestEnd-bestLength:bestEnd]...)
}

// LongestCommonByBruteForce is an independent oracle: the length of the longest user1 slice that occurs as a
// slice of user2.
func LongestCommonByBruteForce(user1, user2 []string) int {
	longest := 0
	for start := 0; start < len(user1); start++ {
		for end := start + 1; end <= len(user1); end++ {
			piece := user1[start:end]
			if occursIn(piece, user2) {
				longest = max(longest, len(piece))
			}
		}
	}
	return longest
}

func occursIn(piece, history []string) bool {
	for k := 0; k+len(piece) <= len(history); k++ {
		if slices.Equal(history[k:k+len(piece)], piece) {
			return true
		}
	}
	return false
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

func list(items ...string) []string {
	if items == nil {
		return []string{}
	}
	return items
}

func main() {
	user1 := list("/home", "/register", "/login", "/user", "/one", "/two")
	user2 := list("/home", "/red", "/login", "/user", "/one", "/pink")
	result := LongestCommonSequence(user1, user2)
	check(1, slices.Equal(result, list("/login", "/user", "/one")), fmt.Sprintf("prompt example | Got: %v", result))

	testCases := [][3][]string{
		{list(), list(), list()},
		{list("a"), list(), list()},
		{list("a"), list("b"), list()},
		{list("a"), list("a"), list("a")},
		{list("a", "b"), list("b", "a"), list("a")},
		{list("a", "b", "c"), list("a", "b", "c"), list("a", "b", "c")},
		{list("a", "b", "c", "d"), list("b", "c"), list("b", "c")},
		{list("a", "x", "b", "c"), list("a", "b", "c"), list("b", "c")},                // a gap breaks contiguity
		{list("a", "b", "x", "c", "d"), list("a", "b", "y", "c", "d"), list("a", "b")}, // tie: the first run in user1
		{list("a", "a", "a"), list("a", "a"), list("a", "a")},
	}
	testNumber := 1
	for _, testCase := range testCases {
		testNumber++
		first := testCase[0]
		second := testCase[1]
		expected := testCase[2]
		result = LongestCommonSequence(first, second)
		check(testNumber, slices.Equal(result, expected),
			fmt.Sprintf("%v vs %v | Expected: %v, Got: %v", first, second, expected, result))
	}

	testNumber++
	rng := rand.New(rand.NewSource(191))
	alphabet := "abc"
	bad := []string{}
	for round := 0; round < 1500; round++ {
		first := []string{}
		for i := rng.Intn(10); i > 0; i-- {
			first = append(first, string(alphabet[rng.Intn(len(alphabet))]))
		}
		second := []string{}
		for i := rng.Intn(10); i > 0; i-- {
			second = append(second, string(alphabet[rng.Intn(len(alphabet))]))
		}
		result = LongestCommonSequence(first, second)
		found := occursIn(result, second) && occursIn(result, first)
		if len(result) != LongestCommonByBruteForce(first, second) || !found {
			bad = append(bad, fmt.Sprintf("%v vs %v", first, second))
		}
	}
	firstBad := "[]"
	if len(bad) > 0 {
		firstBad = bad[0]
	}
	check(testNumber, len(bad) == 0, "1500 seeded random histories: the length equals the brute-force maximum "+
		"and the run really occurs in both | Bad: "+firstBad)

	testNumber++
	first := []string{}
	second := []string{}
	for i := 0; i < 1500; i++ {
		first = append(first, "/page"+strconv.Itoa(i%50))
		second = append(second, "/page"+strconv.Itoa((i+7)%50))
	}
	result = LongestCommonSequence(first, second)
	check(testNumber, len(result) == 1493,
		fmt.Sprintf("two 1500-click histories in O(n*m) with a single row of memory | Got length %d", len(result)))

	if failures > 0 {
		os.Exit(1)
	}
}
