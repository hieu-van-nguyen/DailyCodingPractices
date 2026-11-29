//go:build ignore

// This problem was asked by Google.
//
// Implement a PrefixMapSum class with the following methods:
//
// - Insert(key string, value int64): Set a given key's value in the map. If
//   the key already exists, overwrite the value.
// - Sum(prefix string): Return the sum of all values of keys that begin with
//   a given prefix.
//
// For example, you should be able to run the following code:
//
// mapsum.Insert("columnar", 3)
// assert mapsum.Sum("col") == 3
//
// mapsum.Insert("column", 2)
// assert mapsum.Sum("col") == 5

package main

import (
	"errors"
	"fmt"
	"math/rand"
	"os"
	"strings"
)

type prefixNode struct {
	children map[rune]*prefixNode
	total    int64
}

func newPrefixNode() *prefixNode {
	return &prefixNode{children: map[rune]*prefixNode{}}
}

// ErrOverflow is returned (Java: ArithmeticException) when an update would overflow an int64 total.
var ErrOverflow = errors.New("long overflow")

func addExact(a, b int64) (int64, error) {
	s := a + b
	if (a >= 0 && b >= 0 && s < 0) || (a < 0 && b < 0 && s >= 0) {
		return 0, ErrOverflow
	}
	return s, nil
}

func subtractExact(a, b int64) (int64, error) {
	d := a - b
	if (a >= 0 && b < 0 && d < 0) || (a < 0 && b >= 0 && d >= 0) {
		return 0, ErrOverflow
	}
	return d, nil
}

// PrefixMapSum is a trie in which every node stores the running total of the values of all keys passing
// through it, so Sum(prefix) is a walk down the prefix followed by one read. Overwriting a key adds only the
// difference between the new and old value to each node on its path, and a separate map remembers the current
// value of every key. Keys are compared by runes (Java compared UTF-16 chars; identical for BMP text). Values
// and totals are int64; an update that would overflow a total returns ErrOverflow and leaves the map unchanged.
//
// Insert: O(len(key)); Sum: O(len(prefix)); Space: O(total key length)
type PrefixMapSum struct {
	root   *prefixNode
	values map[string]int64
}

// NewPrefixMapSum creates an empty PrefixMapSum.
func NewPrefixMapSum() *PrefixMapSum {
	return &PrefixMapSum{root: newPrefixNode(), values: map[string]int64{}}
}

// Insert sets key to value, overwriting any previous value.
func (m *PrefixMapSum) Insert(key string, value int64) error {
	delta, err := subtractExact(value, m.values[key])
	if err != nil {
		return err
	}

	// First pass: make sure no total on the path would overflow, before changing anything.
	if _, err := addExact(m.root.total, delta); err != nil {
		return err
	}
	probe := m.root
	for _, c := range key {
		probe = probe.children[c]
		if probe == nil {
			break
		}
		if _, err := addExact(probe.total, delta); err != nil {
			return err
		}
	}

	m.values[key] = value
	node := m.root
	node.total += delta
	for _, c := range key {
		next, ok := node.children[c]
		if !ok {
			next = newPrefixNode()
			node.children[c] = next
		}
		node = next
		node.total += delta
	}
	return nil
}

// Sum returns the sum of the values of every key starting with prefix (0 if none; "" means all keys).
func (m *PrefixMapSum) Sum(prefix string) int64 {
	node := m.root
	for _, c := range prefix {
		node = node.children[c]
		if node == nil {
			return 0
		}
	}
	return node.total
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

func randomWord(rng *rand.Rand, length int) string {
	var sb strings.Builder
	for i := 0; i < length; i++ {
		sb.WriteByte("abc"[rng.Intn(3)])
	}
	return sb.String()
}

func main() {
	mapsum := NewPrefixMapSum()
	mapsum.Insert("columnar", 3)
	ok := mapsum.Sum("col") == 3
	mapsum.Insert("column", 2)
	ok = ok && mapsum.Sum("col") == 5
	check(1, ok, "prompt example: 3, then 5")

	mapsum.Insert("columnar", 10)
	ok = mapsum.Sum("col") == 12 && mapsum.Sum("columnar") == 10
	check(2, ok, fmt.Sprintf("overwriting a key replaces its value rather than adding | Got: %d", mapsum.Sum("col")))

	ok = mapsum.Sum("x") == 0 && mapsum.Sum("columnarx") == 0
	check(3, ok, "unknown prefixes sum to 0")

	check(4, mapsum.Sum("") == 12, fmt.Sprintf("the empty prefix covers every key | Got: %d", mapsum.Sum("")))

	fresh := NewPrefixMapSum()
	fresh.Insert("a", 5)
	fresh.Insert("ab", -2)
	fresh.Insert("abc", 4)
	ok = fresh.Sum("a") == 7 && fresh.Sum("ab") == 2 && fresh.Sum("abc") == 4
	check(5, ok, fmt.Sprintf("nested keys and negative values | Got: %d, %d, %d",
		fresh.Sum("a"), fresh.Sum("ab"), fresh.Sum("abc")))

	fresh.Insert("a", 0)
	ok = fresh.Sum("a") == 2 && fresh.Sum("") == 2
	check(6, ok, fmt.Sprintf("overwriting with 0 removes the contribution | Got: %d", fresh.Sum("a")))

	rng := rand.New(rand.NewSource(52))
	random := NewPrefixMapSum()
	reference := map[string]int64{}
	bad := 0
	for round := 0; round < 2000; round++ {
		if rng.Float64() < 0.6 {
			key := randomWord(rng, 1+rng.Intn(4))
			value := int64(rng.Intn(15) - 5)
			random.Insert(key, value)
			reference[key] = value
		} else {
			prefix := randomWord(rng, rng.Intn(4))
			var expected int64
			for k, v := range reference {
				if strings.HasPrefix(k, prefix) {
					expected += v
				}
			}
			if random.Sum(prefix) != expected {
				bad++
			}
		}
	}
	check(7, bad == 0, fmt.Sprintf("2000 seeded random operations match a plain map scan | Bad: %d", bad))

	// Extra (Java): an update that would overflow a long total is rejected and changes nothing.
	huge := NewPrefixMapSum()
	huge.Insert("k", 1<<63-1)
	overflowed := huge.Insert("kk", 1) != nil
	check(8, overflowed && huge.Sum("") == 1<<63-1 && huge.Sum("kk") == 0,
		"a long overflow returns an error (ArithmeticException in Java) and leaves the map unchanged")

	if failures > 0 {
		os.Exit(1)
	}
}
