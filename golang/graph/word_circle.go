//go:build ignore

/*
 * This problem was asked by Dropbox.
 *
 * Given a list of words, determine whether the words can be chained to form
 * a circle. A word X can be placed in front of another word Y in a circle if
 * the last character of X is same as the first character of Y.
 *
 * For example, the words ['chair', 'height', 'racket', touch', 'tunic'] can
 * form the following circle: chair --> racket --> touch --> height --> tunic
 * --> chair
 */

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"slices"
	"strings"
)

// ErrEmptyWord is returned for an empty word (Java: IllegalArgumentException).
var ErrEmptyWord = errors.New("words must not be empty")

type step struct {
	letter rune
	via    int
}

func firstRune(word string) rune {
	return []rune(word)[0]
}

func lastRune(word string) rune {
	r := []rune(word)
	return r[len(r)-1]
}

// WordCircle models every word as a directed edge from its first letter to its last letter (letters are Unicode
// code points). Chaining all the words into a circle is then an Eulerian circuit: a closed walk that uses every
// edge exactly once. Such a circuit exists exactly when
//  1. every letter has as many words starting with it as ending with it (in-degree equals out-degree), and
//  2. all the words are connected to one another through shared letters.
//
// When both hold, Hierholzer's algorithm builds the circuit: walk along unused edges until stuck (back at the
// start, because degrees balance), and splice in sub-loops while backing out.
//
// Returns the words in circle order (the last word's final letter equals the first word's first letter) and
// ok=true, or ok=false if no circle exists. The circle starts with the first word of the input. An empty list
// returns ok=false (there is nothing to form a circle with), and an empty string in the list returns
// ErrEmptyWord.
//
// Time Complexity: O(n) edges and letters
// Space Complexity: O(n)
func WordCircle(words []string) ([]string, bool, error) {
	for _, word := range words {
		if word == "" {
			return nil, false, ErrEmptyWord
		}
	}
	if len(words) == 0 {
		return nil, false, nil
	}

	balance := map[rune]int{}
	adjacent := map[rune][]int{}
	for index, word := range words {
		first := firstRune(word)
		last := lastRune(word)
		balance[first]++
		balance[last]--
		adjacent[first] = append(adjacent[first], index)
	}
	for _, value := range balance {
		if value != 0 {
			return nil, false, nil
		}
	}

	stack := []step{{firstRune(words[0]), -1}}
	var circuit []int
	for len(stack) > 0 {
		top := stack[len(stack)-1]
		unused := adjacent[top.letter]
		if len(unused) > 0 {
			index := unused[len(unused)-1]
			adjacent[top.letter] = unused[:len(unused)-1]
			stack = append(stack, step{lastRune(words[index]), index})
		} else {
			stack = stack[:len(stack)-1]
			if top.via != -1 {
				circuit = append(circuit, top.via)
			}
		}
	}

	if len(circuit) != len(words) {
		return nil, false, nil // some words are not connected to the rest
	}
	result := make([]string, 0, len(circuit))
	for i := len(circuit) - 1; i >= 0; i-- {
		result = append(result, words[circuit[i]])
	}
	return result, true, nil
}

// CanFormCircle reports whether the words can be chained into a circle.
func CanFormCircle(words []string) (bool, error) {
	_, ok, err := WordCircle(words)
	return ok, err
}

// CanFormCircleBruteForce is an independent oracle: try every ordering of the words and test the circle
// condition.
func CanFormCircleBruteForce(words []string) bool {
	if len(words) == 0 {
		return false
	}
	return anyOrderingCloses(words, nil, make([]bool, len(words)))
}

func anyOrderingCloses(words []string, order []string, used []bool) bool {
	n := len(words)
	if len(order) == n {
		for i := 0; i < n; i++ {
			current := order[i]
			next := order[(i+1)%n]
			if lastRune(current) != firstRune(next) {
				return false
			}
		}
		return true
	}
	for i := 0; i < n; i++ {
		if !used[i] {
			used[i] = true
			if anyOrderingCloses(words, append(order, words[i]), used) {
				used[i] = false
				return true
			}
			used[i] = false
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

func isValidCircle(words, circle []string) bool {
	sortedWords := slices.Clone(words)
	sortedCircle := slices.Clone(circle)
	slices.Sort(sortedWords)
	slices.Sort(sortedCircle)
	if !slices.Equal(sortedWords, sortedCircle) {
		return false
	}
	for i := 0; i < len(circle); i++ {
		current := circle[i]
		next := circle[(i+1)%len(circle)]
		if current[len(current)-1] != next[0] {
			return false
		}
	}
	return true
}

// show formats an optional word list the way Java prints a nullable List.
func show(circle []string, ok bool) string {
	if !ok {
		return "null"
	}
	return "[" + strings.Join(circle, ", ") + "]"
}

func main() {
	words := []string{"chair", "height", "racket", "touch", "tunic"}
	circle, found, _ := WordCircle(words)
	ok := found && isValidCircle(words, circle) && circle[0] == "chair"
	check(1, ok, "prompt example | Got: "+show(circle, found))

	_, found, _ = WordCircle([]string{"ab", "bc", "cd"})
	check(2, !found, "a chain that does not close | Expected: null")
	_, found, _ = WordCircle([]string{"ab", "bc", "ca"})
	check(3, found, "a triangle of letters | Expected: a circle")
	circle, found, _ = WordCircle([]string{"aba"})
	check(4, found && slices.Equal(circle, []string{"aba"}),
		"a word that starts and ends with the same letter is a circle by itself")
	_, found, _ = WordCircle([]string{"ab"})
	check(5, !found, "a lone word with different ends | Expected: null")
	_, found, _ = WordCircle([]string{})
	check(6, !found, "empty list | Expected: null")

	// Degrees are balanced, but {a, b} and {c, d} never meet: two separate circles, not one.
	_, found, _ = WordCircle([]string{"ab", "ba", "cd", "dc"})
	check(7, !found, "balanced degrees but disconnected | Expected: null")

	words = []string{"ab", "ba", "ab", "ba"}
	circle, found, _ = WordCircle(words)
	check(8, found && isValidCircle(words, circle), "repeated words are used once each | Got: "+show(circle, found))

	// A figure of eight: two loops sharing the letter 'a' must be spliced together.
	words = []string{"ab", "ba", "ac", "ca"}
	circle, found, _ = WordCircle(words)
	check(9, found && isValidCircle(words, circle),
		"two loops through one letter are spliced into one circle | Got: "+show(circle, found))

	_, _, err := WordCircle([]string{"ab", ""})
	check(10, errors.Is(err, ErrEmptyWord), "empty word returns ErrEmptyWord (IllegalArgumentException)")

	rng := rand.New(rand.NewSource(65))
	bad := 0
	outcomes := map[bool]bool{}
	firstBad := ""
	alphabet := "abc"
	for round := 0; round < 500; round++ {
		count := rng.Intn(7)
		random := []string{}
		for w := 0; w < count; w++ {
			var sb strings.Builder
			length := 1 + rng.Intn(3)
			for c := 0; c < length; c++ {
				sb.WriteByte(alphabet[rng.Intn(len(alphabet))])
			}
			random = append(random, sb.String())
		}
		got, gotOk, _ := WordCircle(random)
		outcomes[gotOk] = true
		if gotOk != CanFormCircleBruteForce(random) || (gotOk && !isValidCircle(random, got)) {
			if bad == 0 {
				firstBad = "[" + strings.Join(random, ", ") + "]"
			}
			bad++
		}
	}
	check(11, bad == 0 && len(outcomes) == 2,
		fmt.Sprintf("500 seeded random word lists match an all-orderings search; every circle returned is valid | Bad: %d %s",
			bad, firstBad))

	// Extra (beyond the Python suite): a long chain of words closing into one big circle.
	ring := []string{}
	size := 50_000
	from := []string{"a", "b", "c"}
	to := []string{"b", "c", "a"}
	for i := 0; i < size; i++ {
		ring = append(ring, from[i%3]+to[i%3])
	}
	ringCircle, ringFound, _ := WordCircle(ring)
	var ringOk bool
	if size%3 == 2 {
		ringOk = !ringFound
	} else {
		ringOk = ringFound && isValidCircle(ring, ringCircle)
	}
	check(12, ringOk,
		"50000 words around the letters a, b, c are chained (or rejected when the cycle does not close)")

	if failures > 0 {
		os.Exit(1)
	}
}
