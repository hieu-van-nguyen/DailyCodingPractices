//go:build ignore

// This problem was asked by Facebook.
//
// Mastermind is a two-player game in which the first player attempts to guess the secret code of the second. In this version, the code may be any six-digit number with all distinct digits.
//
// Each turn the first player guesses some number, and the second player responds by saying how many digits in this number correctly matched their location in the secret code. For example, if the secret code were 123456, then a guess of 175286 would score two, since 1 and 6 were correctly placed.
//
// Write an algorithm which, given a sequence of guesses and their scores, determines whether there exists some secret code that could have produced them.
//
// For example, for the following scores you should return True, since they correspond to the secret code 123456:
//
// {175286: 2, 293416: 3, 654321: 0}
// However, it is impossible for any key to result in the following scores, so in this case you should return False:
//
// {123456: 4, 345678: 4, 567890: 4}

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"strconv"
	"strings"
)

const codeLength = 6

// GuessMap is an insertion-ordered {guess: score} map (Java LinkedHashMap): a slice of keys plus a map.
type GuessMap struct {
	keys   []int
	scores map[int]int
}

// NewGuessMap returns an empty GuessMap.
func NewGuessMap() *GuessMap {
	return &GuessMap{scores: make(map[int]int)}
}

// Put sets the score of a guess; an existing guess keeps its original position.
func (m *GuessMap) Put(guess, score int) {
	if _, exists := m.scores[guess]; !exists {
		m.keys = append(m.keys, guess)
	}
	m.scores[guess] = score
}

// pairs returns the entries as {guess, score} pairs in insertion order.
func (m *GuessMap) pairs() [][]int {
	result := make([][]int, 0, len(m.keys))
	for _, key := range m.keys {
		result = append(result, []int{key, m.scores[key]})
	}
	return result
}

// String formats the map like Java's LinkedHashMap.toString().
func (m *GuessMap) String() string {
	parts := make([]string, 0, len(m.keys))
	for _, key := range m.keys {
		parts = append(parts, fmt.Sprintf("%d=%d", key, m.scores[key]))
	}
	return "{" + strings.Join(parts, ", ") + "}"
}

// FindCode does backtracking over the six positions of the secret, left to right, trying each unused digit. For
// every guess we keep how many of its digits matched so far, and abandon a partial code as soon as it cannot lead
// to the required score: matches so far > score (already too many), or matches so far + positions left < score
// (cannot reach the score). A complete code that survives satisfies every score. The search space is at most
// 10*9*8*7*6*5 = 151200 codes and pruning usually cuts it far lower. The code must be a genuine six-digit
// number: distinct digits, no leading zero.
//
// guesses is a list of {guess, score} pairs (so the same guess may appear twice with
// different scores); each guess must be a six-digit integer (100000..999999, digits may repeat in a guess)
// and each score a count from 0 to 6, and each pair must have exactly two entries, otherwise an error is
// returned. Returns a consistent code (found=true), or found=false if no code exists.
//
// Time Complexity: O(10!/4! * G) worst case, a constant for the fixed code length (G guesses)
// Space Complexity: O(G)
func FindCode(guesses [][]int) (code int, found bool, err error) {
	count := len(guesses)
	digitsOf := make([][]int, count)
	scores := make([]int, count)
	for g := 0; g < count; g++ {
		pair := guesses[g]
		if len(pair) != 2 {
			return 0, false, errors.New("each entry must be a {guess, score} pair")
		}
		guess, score := pair[0], pair[1]
		if guess < 100000 || guess > 999999 {
			return 0, false, fmt.Errorf("guess must be a six-digit integer, got %d", guess)
		}
		if score < 0 || score > codeLength {
			return 0, false, fmt.Errorf("score must be between 0 and %d, got %d", codeLength, score)
		}
		text := strconv.Itoa(guess)
		digitsOf[g] = make([]int, codeLength)
		for i := 0; i < codeLength; i++ {
			digitsOf[g][i] = int(text[i] - '0')
		}
		scores[g] = score
	}

	matches := make([]int, count)
	digits := make([]int, codeLength)
	used := make([]bool, 10)
	if !place(0, digitsOf, scores, matches, digits, used) {
		return 0, false, nil
	}
	value := 0
	for _, digit := range digits {
		value = value*10 + digit
	}
	return value, true, nil
}

// FindCodeMap is the convenience overload taking a {guess: score} map, as in the prompt.
func FindCodeMap(guesses *GuessMap) (int, bool, error) {
	return FindCode(guesses.pairs())
}

func place(position int, digitsOf [][]int, scores, matches, code []int, used []bool) bool {
	if position == codeLength {
		for g := range scores {
			if matches[g] != scores[g] {
				return false
			}
		}
		return true
	}
	leftAfter := codeLength - position - 1
	for digit := 0; digit < 10; digit++ {
		if used[digit] || (position == 0 && digit == 0) {
			continue
		}
		ok := true
		for g := range scores {
			if digitsOf[g][position] == digit {
				matches[g]++
			}
		}
		for g := range scores {
			if matches[g] > scores[g] || matches[g]+leftAfter < scores[g] {
				ok = false
				break
			}
		}
		if ok {
			used[digit] = true
			code[position] = digit
			if place(position+1, digitsOf, scores, matches, code, used) {
				return true
			}
			used[digit] = false
		}
		for g := range scores {
			if digitsOf[g][position] == digit {
				matches[g]--
			}
		}
	}
	return false
}

// IsConsistent reports whether some secret code could have produced all of the scores.
func IsConsistent(guesses [][]int) (bool, error) {
	_, found, err := FindCode(guesses)
	return found, err
}

// IsConsistentMap reports whether some secret code could have produced all of the scores (map form).
func IsConsistentMap(guesses *GuessMap) (bool, error) {
	_, found, err := FindCodeMap(guesses)
	return found, err
}

// IsConsistentByBruteForce is an independent oracle: test every code (arrangements of 6 distinct digits, no
// leading zero) against every guess.
func IsConsistentByBruteForce(guesses *GuessMap) bool {
	return bruteForce(make([]int, codeLength), 0, make([]bool, 10), guesses.pairs())
}

func bruteForce(code []int, position int, used []bool, pairs [][]int) bool {
	if position == codeLength {
		for _, pair := range pairs {
			if score(code, pair[0]) != pair[1] {
				return false
			}
		}
		return true
	}
	start := 0
	if position == 0 {
		start = 1
	}
	for digit := start; digit < 10; digit++ {
		if used[digit] {
			continue
		}
		used[digit] = true
		code[position] = digit
		if bruteForce(code, position+1, used, pairs) {
			return true
		}
		used[digit] = false
	}
	return false
}

func score(code []int, guess int) int {
	text := strconv.Itoa(guess)
	matched := 0
	for i := 0; i < codeLength; i++ {
		if int(text[i]-'0') == code[i] {
			matched++
		}
	}
	return matched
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

// guessMap builds an ordered {guess: score} map from alternating guess, score values.
func guessMap(keyValues ...int) *GuessMap {
	result := NewGuessMap()
	for i := 0; i < len(keyValues); i += 2 {
		result.Put(keyValues[i], keyValues[i+1])
	}
	return result
}

// pairs builds a list of {guess, score} pairs from alternating guess, score values.
func pairs(keyValues ...int) [][]int {
	var result [][]int
	for i := 0; i < len(keyValues); i += 2 {
		result = append(result, []int{keyValues[i], keyValues[i+1]})
	}
	return result
}

// yes unwraps a consistency answer for inputs that are expected to be valid.
func yes(ok bool, err error) bool {
	if err != nil {
		panic(err)
	}
	return ok
}

// firstN returns at most n leading entries of a list.
func firstN(list []string, n int) []string {
	return list[:min(n, len(list))]
}

func main() {
	first := guessMap(175286, 2, 293416, 3, 654321, 0)
	result, found, _ := FindCodeMap(first)
	resultText := "nil"
	if found {
		resultText = strconv.Itoa(result)
	}
	check(1, yes(IsConsistentMap(first)) && found, "prompt example 1: consistent (123456 works) | Got: "+resultText)

	checks := found
	if found {
		code := make([]int, codeLength)
		codeText := strconv.Itoa(result)
		seen := make([]bool, 10)
		distinct := len(codeText) == codeLength
		for i := 0; distinct && i < codeLength; i++ {
			code[i] = int(codeText[i] - '0')
			distinct = !seen[code[i]]
			seen[code[i]] = true
		}
		for _, key := range first.keys {
			checks = checks && score(code, key) == first.scores[key]
		}
		checks = checks && distinct
	}
	check(2, checks, "the code returned reproduces every score and has six distinct digits | Code: "+resultText)

	second := guessMap(123456, 4, 345678, 4, 567890, 4)
	_, secondFound, _ := FindCodeMap(second)
	check(3, !yes(IsConsistentMap(second)) && !secondFound, "prompt example 2: impossible")

	perfect, perfectFound, _ := FindCodeMap(guessMap(123456, 6))
	check(4, yes(IsConsistentMap(NewGuessMap())) && yes(IsConsistentMap(guessMap(123456, 6))) &&
		perfectFound && perfect == 123456,
		"no guesses, or a perfect score, are consistent")

	check(5, !yes(IsConsistent(pairs(123456, 6, 123456, 5))) && yes(IsConsistent(pairs(123456, 5))),
		"the same guess with two different scores is rejected, while a lone score of 5 is possible "+
			"(the sixth digit comes from 0, 7, 8 or 9)")

	check(6, !yes(IsConsistentMap(guessMap(112233, 6))) && yes(IsConsistentMap(guessMap(112233, 2))),
		"a guess with repeated digits can never score 6 but can score less")

	testNumber := 6
	// Python also rejects a str guess and a float score; those cannot be expressed with int pairs, so they are
	// replaced by a pair of the wrong length.
	malformed := [][][]int{
		pairs(12345, 1), pairs(1234567, 1), pairs(123456, 7), pairs(123456, -1), pairs(-12345, 1),
		{{123456}},
	}
	var accepted []string
	for _, entry := range malformed {
		if _, _, err := FindCode(entry); err == nil {
			if len(entry[0]) > 0 {
				accepted = append(accepted, strconv.Itoa(entry[0][0]))
			} else {
				accepted = append(accepted, "?")
			}
		}
	}
	testNumber++
	check(testNumber, len(accepted) == 0, fmt.Sprintf("malformed guesses or scores return an error | Accepted: %v", accepted))

	rng := rand.New(rand.NewSource(165))
	testNumber++
	var bad []string
	for round := 0; round < 300; round++ {
		secret := make([]int, codeLength)
		secret[0] = 1 + rng.Intn(9)
		var pool []int
		for d := 0; d < 10; d++ {
			if d != secret[0] {
				pool = append(pool, d)
			}
		}
		rng.Shuffle(len(pool), func(i, j int) { pool[i], pool[j] = pool[j], pool[i] })
		for i := 1; i < codeLength; i++ {
			secret[i] = pool[i-1]
		}
		guesses := NewGuessMap()
		games := 1 + rng.Intn(5)
		for k := 0; k < games; k++ {
			guess := 1 + rng.Intn(9)
			for i := 1; i < codeLength; i++ {
				guess = guess*10 + rng.Intn(10)
			}
			guesses.Put(guess, score(secret, guess))
		}
		if !yes(IsConsistentMap(guesses)) {
			bad = append(bad, guesses.String())
		}
	}
	check(testNumber, len(bad) == 0,
		fmt.Sprintf("300 seeded random games generated from a hidden secret are all reported consistent | Bad: %v",
			firstN(bad, 1)))

	testNumber++
	bad = nil
	inconsistent := 0
	for round := 0; round < 40; round++ {
		guesses := NewGuessMap()
		games := 2 + rng.Intn(3)
		for k := 0; k < games; k++ {
			guesses.Put(100000+rng.Intn(900000), rng.Intn(6))
		}
		expected := IsConsistentByBruteForce(guesses)
		if !expected {
			inconsistent++
		}
		if yes(IsConsistentMap(guesses)) != expected {
			bad = append(bad, guesses.String())
		}
	}
	check(testNumber, len(bad) == 0, fmt.Sprintf("40 seeded random score sets (so %d are impossible) match the exhaustive check over all codes | Bad: %v",
		inconsistent, firstN(bad, 1)))

	if failures > 0 {
		os.Exit(1)
	}
}
