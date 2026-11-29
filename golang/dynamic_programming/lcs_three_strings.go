//go:build ignore

// This problem was asked by YouTube.
//
// Write a program that computes the length of the longest common
// subsequence of three given strings. For example, given "epidemiologist",
// "refrigeration", and "supercalifragilisticexpialodocious", it should
// return 5, since the longest common subsequence is "eieio"

package main

import (
	"errors"
	"fmt"
	"math/bits"
	"math/rand"
	"os"
	"sort"
	"strings"
)

// Lcs3Length is the two-string LCS recurrence with one more dimension. Let L[i][j][k] be the LCS length of
// the prefixes a[:i], b[:j], c[:k]:
//
//	if a[i-1] == b[j-1] == c[k-1]:  L[i][j][k] = L[i-1][j-1][k-1] + 1
//	else: the best of dropping the last character of one string:
//	      max(L[i-1][j][k], L[i][j-1][k], L[i][j][k-1])
//
// Row i only needs row i - 1, so just two (len(b)+1) x (len(c)+1) layers are kept. Strings are compared as
// sequences of runes (code points).
//
// Time Complexity: O(n * m * p)
// Space Complexity: O(m * p)
func Lcs3Length(sa, sb, sc string) int {
	a, b, c := []rune(sa), []rune(sb), []rune(sc)
	m := len(b)
	p := len(c)
	previous := newGrid(m+1, p+1)
	for i := 1; i <= len(a); i++ {
		current := newGrid(m+1, p+1)
		for j := 1; j <= m; j++ {
			for k := 1; k <= p; k++ {
				if a[i-1] == b[j-1] && b[j-1] == c[k-1] {
					current[j][k] = previous[j-1][k-1] + 1
				} else {
					current[j][k] = max(previous[j][k], max(current[j-1][k], current[j][k-1]))
				}
			}
		}
		previous = current
	}
	return previous[m][p]
}

func newGrid(rows, cols int) [][]int {
	grid := make([][]int, rows)
	for i := range grid {
		grid[i] = make([]int, cols)
	}
	return grid
}

// Lcs3BruteForce is an independent oracle: longest subsequence of the shortest string that is also one of the
// others (every subset of the shortest string's positions is tried, so the shortest string may have at most
// 30 characters; an error is returned otherwise).
func Lcs3BruteForce(a, b, c string) (int, error) {
	sorted := []string{a, b, c}
	sort.SliceStable(sorted, func(i, j int) bool { return len(sorted[i]) < len(sorted[j]) })
	shortest := []rune(sorted[0])
	if len(shortest) > 30 {
		return 0, errors.New("the brute-force oracle supports at most 30 characters")
	}
	other1, other2 := []rune(sorted[1]), []rune(sorted[2])
	best := 0
	for mask := 1; mask < (1 << len(shortest)); mask++ {
		length := bits.OnesCount(uint(mask))
		if length <= best {
			continue
		}
		candidate := make([]rune, 0, length)
		for i := range shortest {
			if mask>>i&1 == 1 {
				candidate = append(candidate, shortest[i])
			}
		}
		if isSubsequence(candidate, other1) && isSubsequence(candidate, other2) {
			best = length
		}
	}
	return best, nil
}

func isSubsequence(small, big []rune) bool {
	at := 0
	for i := 0; i < len(big) && at < len(small); i++ {
		if big[i] == small[at] {
			at++
		}
	}
	return at == len(small)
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
	result := Lcs3Length("epidemiologist", "refrigeration", "supercalifragilisticexpialodocious")
	check(1, result == 5, fmt.Sprintf("prompt example (eieio) | Expected: 5, Got: %d", result))

	triples := [][3]string{
		{"abc", "abc", "abc"},
		{"abc", "def", "ghi"},
		{"", "abc", "abc"},
		{"abcd", "acbd", "abdc"}, // "abd" is in all three
		{"aaaa", "aa", "aaa"},
		{"xyz", "xyz", ""},
		{"axbycz", "abc", "aabbcc"},
	}
	expected := []int{3, 0, 0, 3, 2, 0, 3}
	number := 1
	for i := range triples {
		number++
		result = Lcs3Length(triples[i][0], triples[i][1], triples[i][2])
		check(number, result == expected[i], fmt.Sprintf("'%s', '%s', '%s' | Expected: %d, Got: %d",
			triples[i][0], triples[i][1], triples[i][2], expected[i], result))
	}

	number++
	ok := Lcs3Length("abcde", "bdxe", "xbde") == 3 && Lcs3Length("xbde", "abcde", "bdxe") == 3 &&
		Lcs3Length("bdxe", "xbde", "abcde") == 3
	check(number, ok, "argument order does not matter (bde) | Expected: 3")

	number++
	rng := rand.New(rand.NewSource(35))
	bad := []string{}
	for round := 0; round < 300; round++ {
		strs := make([]string, 3)
		for s := 0; s < 3; s++ {
			var sb strings.Builder
			length := rng.Intn(8)
			for i := 0; i < length; i++ {
				sb.WriteByte("abc"[rng.Intn(3)])
			}
			strs[s] = sb.String()
		}
		oracle, _ := Lcs3BruteForce(strs[0], strs[1], strs[2])
		if Lcs3Length(strs[0], strs[1], strs[2]) != oracle {
			bad = append(bad, strings.Join(strs, "/"))
		}
	}
	check(number, len(bad) == 0, fmt.Sprintf("300 seeded random triples match the subsequence-enumeration oracle | Bad: %v",
		bad[:min(2, len(bad))]))

	if failures > 0 {
		os.Exit(1)
	}
}
