//go:build ignore

// This problem was asked by Amazon.
//
// Huffman coding is a method of encoding characters based on their
// frequency. Each letter is assigned a variable-length binary string, such
// as 0101 or 111110, where shorter lengths correspond to more common
// letters. To accomplish this, a binary tree is built such that the path
// from the root to any leaf uniquely maps to a character. When traversing
// the path, descending to a left child corresponds to a 0 in the prefix,
// while descending right corresponds to 1.
//
// Here is an example tree (note that only the leaf nodes have letters):
//
//         *
//       /   \
//     *       *
//    / \     / \
//   *   a   t   *
//  /             \
// c               s
//
// With this encoding, cats would be represented as 0000110111.
//
// Given a dictionary of character frequencies, build a Huffman tree, and use
// it to determine a mapping between characters and their encoded binary
// strings.

package main

import (
	"container/heap"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"reflect"
	"sort"
	"strings"
)

// HuffmanNode is a tree node; ch is meaningful on leaves only (isLeaf).
type HuffmanNode struct {
	isLeaf bool
	ch     rune
	left   *HuffmanNode
	right  *HuffmanNode
}

func leaf(ch rune) *HuffmanNode {
	return &HuffmanNode{isLeaf: true, ch: ch}
}

func node(left, right *HuffmanNode) *HuffmanNode {
	return &HuffmanNode{left: left, right: right}
}

// CharFreq is one entry of an insertion-ordered frequency table (Java used a
// LinkedHashMap; the order decides ties between equal weights).
type CharFreq struct {
	Ch   rune
	Freq int
}

var (
	// ErrNonPositiveFrequency is returned when a frequency is not positive.
	ErrNonPositiveFrequency = errors.New("frequencies must be positive")
	// ErrNoCode is returned when a character has no code.
	ErrNoCode = errors.New("no code for character")
	// ErrIncompleteBits is returned when bits end in the middle of a code.
	ErrIncompleteBits = errors.New("bits end in the middle of a code")
)

type entry struct {
	weight int64
	order  int
	tree   *HuffmanNode
}

type entryHeap []entry

func (h entryHeap) Len() int { return len(h) }
func (h entryHeap) Less(i, j int) bool {
	if h[i].weight != h[j].weight {
		return h[i].weight < h[j].weight
	}
	return h[i].order < h[j].order
}
func (h entryHeap) Swap(i, j int) { h[i], h[j] = h[j], h[i] }
func (h *entryHeap) Push(x any)   { *h = append(*h, x.(entry)) }
func (h *entryHeap) Pop() any {
	old := *h
	n := len(old)
	x := old[n-1]
	*h = old[:n-1]
	return x
}

// BuildHuffmanTree uses greedy merging with a min-heap. Start with one leaf
// per character, weighted by its frequency. Repeatedly remove the two lightest
// trees and join them under a new internal node whose weight is their sum,
// until one tree remains. Rare characters therefore end up deep and common
// ones near the root, and the result minimises the total encoded length (sum
// of frequency x code length). The lighter tree becomes the left child (code
// bit 0). A running counter breaks ties between equal weights, so the output
// is deterministic and nodes are never compared.
//
// Returns the root, or nil for an empty table. A single character gets a root
// that is itself the leaf. Frequencies must be positive (error otherwise). The
// slice order decides ties (as in Python's dict).
//
// Time Complexity: O(n log n)
// Space Complexity: O(n)
func BuildHuffmanTree(frequencies []CharFreq) (*HuffmanNode, error) {
	for _, f := range frequencies {
		if f.Freq <= 0 {
			return nil, ErrNonPositiveFrequency
		}
	}

	h := &entryHeap{}
	order := 0
	for _, f := range frequencies {
		heap.Push(h, entry{int64(f.Freq), order, leaf(f.Ch)})
		order++
	}
	for h.Len() > 1 {
		a := heap.Pop(h).(entry)
		b := heap.Pop(h).(entry)
		heap.Push(h, entry{a.weight + b.weight, order, node(a.tree, b.tree)})
		order++
	}
	if h.Len() == 0 {
		return nil, nil
	}
	return heap.Pop(h).(entry).tree, nil
}

// CodesFromTree walks the tree: left is 0, right is 1, and the path to a leaf
// is its code. A tree that is only a single leaf has an empty path, but a code
// must have at least one bit, so that lone character gets "0". Works for any
// tree, including the prompt's (which is not an optimal one).
//
// Time Complexity: O(total code length)
// Space Complexity: O(total code length)
func CodesFromTree(root *HuffmanNode) map[rune]string {
	codes := map[rune]string{}
	if root == nil {
		return codes
	}
	if root.isLeaf {
		codes[root.ch] = "0"
		return codes
	}

	type item struct {
		n      *HuffmanNode
		prefix string
	}
	stack := []item{{root, ""}}
	for len(stack) > 0 {
		top := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		if top.n.isLeaf {
			codes[top.n.ch] = top.prefix
			continue
		}
		if top.n.right != nil {
			stack = append(stack, item{top.n.right, top.prefix + "1"})
		}
		if top.n.left != nil {
			stack = append(stack, item{top.n.left, top.prefix + "0"})
		}
	}
	return codes
}

// HuffmanCodes is the mapping the prompt asks for: character -> binary string.
func HuffmanCodes(frequencies []CharFreq) (map[rune]string, error) {
	root, err := BuildHuffmanTree(frequencies)
	if err != nil {
		return nil, err
	}
	return CodesFromTree(root), nil
}

// Encode concatenates the code of every character; a character without a code
// returns ErrNoCode.
func Encode(text string, codes map[rune]string) (string, error) {
	var bits strings.Builder
	for _, c := range text {
		code, ok := codes[c]
		if !ok {
			return "", fmt.Errorf("%w '%c'", ErrNoCode, c)
		}
		bits.WriteString(code)
	}
	return bits.String(), nil
}

// Decode reads the prefix-free bit string back into text; bits ending
// mid-code return ErrIncompleteBits.
func Decode(bits string, codes map[rune]string) (string, error) {
	reverse := map[string]rune{}
	for ch, code := range codes {
		reverse[code] = ch
	}
	var text strings.Builder
	var current strings.Builder
	for _, bit := range bits {
		current.WriteRune(bit)
		if c, ok := reverse[current.String()]; ok {
			text.WriteRune(c)
			current.Reset()
		}
	}
	if current.Len() > 0 {
		return "", ErrIncompleteBits
	}
	return text.String(), nil
}

// OptimalCost is an independent oracle for the minimum total encoded length:
// with the classic fact that the cost equals the sum of every merged weight,
// found here by repeatedly merging the two smallest values of a plain sorted
// list (no tree, no heap).
func OptimalCost(frequencies []CharFreq) int64 {
	weights := make([]int64, 0, len(frequencies))
	for _, f := range frequencies {
		weights = append(weights, int64(f.Freq))
	}
	sort.Slice(weights, func(i, j int) bool { return weights[i] < weights[j] })
	var cost int64
	for len(weights) > 1 {
		merged := weights[0] + weights[1]
		cost += merged
		weights = append(append([]int64{}, weights[2:]...), merged)
		sort.Slice(weights, func(i, j int) bool { return weights[i] < weights[j] })
	}
	return cost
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

func prefixFree(codeMap map[rune]string) bool {
	values := make([]string, 0, len(codeMap))
	for _, v := range codeMap {
		values = append(values, v)
	}
	for i := range values {
		for j := range values {
			if i != j && strings.HasPrefix(values[j], values[i]) {
				return false
			}
		}
	}
	return true
}

func totalCost(freqs []CharFreq, codes map[rune]string) int64 {
	lookup := map[rune]int{}
	for _, f := range freqs {
		lookup[f.Ch] = f.Freq
	}
	var cost int64
	for ch, code := range codes {
		cost += int64(lookup[ch]) * int64(len(code))
	}
	return cost
}

func sortedLengths(codes map[rune]string) []int {
	lengths := []int{}
	for _, code := range codes {
		lengths = append(lengths, len(code))
	}
	sort.Ints(lengths)
	return lengths
}

func mustCodes(freqs []CharFreq) map[rune]string {
	codes, err := HuffmanCodes(freqs)
	if err != nil {
		panic(err)
	}
	return codes
}

func main() {
	c := leaf('c')
	a := leaf('a')
	t := leaf('t')
	s := leaf('s')
	promptTree := node(
		node(node(c, nil), a),
		node(t, node(nil, s)))
	codes := CodesFromTree(promptTree)
	promptCodes := map[rune]string{'c': "000", 'a': "01", 't': "10", 's': "111"}
	enc, _ := Encode("cats", codes)
	check(1, reflect.DeepEqual(codes, promptCodes) && enc == "0000110111",
		fmt.Sprintf("the prompt's tree encodes 'cats' as 0000110111 | Got: %v", codes))

	frequencies := []CharFreq{{'a', 45}, {'b', 13}, {'c', 12}, {'d', 16}, {'e', 9}, {'f', 5}}
	codes = mustCodes(frequencies)
	cost := totalCost(frequencies, codes)
	check(2, cost == 224 && cost == OptimalCost(frequencies) &&
		reflect.DeepEqual(sortedLengths(codes), []int{1, 3, 3, 3, 4, 4}),
		fmt.Sprintf("the textbook example: total cost 224 and code lengths 1, 3, 3, 3, 4, 4 | Got: %v", codes))

	maxLen := 0
	for _, code := range codes {
		maxLen = max(maxLen, len(code))
	}
	var kraftScaled int64 // sum of 2^-len scaled by 2^maxLen, so the check is exact
	for _, code := range codes {
		kraftScaled += int64(1) << (maxLen - len(code))
	}
	check(3, prefixFree(codes) && kraftScaled == int64(1)<<maxLen,
		fmt.Sprintf("no code is a prefix of another and the code space is exactly full (Kraft sum %d/%d)",
			kraftScaled, int64(1)<<maxLen))

	text := "abacabadabacabaeabacabadabacabaf"
	var counts []CharFreq // insertion-ordered (LinkedHashMap in Java)
	index := map[rune]int{}
	for _, ch := range text {
		if i, ok := index[ch]; ok {
			counts[i].Freq++
		} else {
			index[ch] = len(counts)
			counts = append(counts, CharFreq{ch, 1})
		}
	}
	bits, _ := Encode(text, mustCodes(counts))
	decoded, _ := Decode(bits, mustCodes(counts))
	check(4, decoded == text, fmt.Sprintf("encoding then decoding gives the text back (%d bits for %d characters)",
		len(bits), len(text)))

	check(5, reflect.DeepEqual(mustCodes([]CharFreq{{'x', 7}}), map[rune]string{'x': "0"}),
		"a single character still gets one bit")
	check(6, len(mustCodes(nil)) == 0, "no characters, no codes")

	codes = mustCodes([]CharFreq{{'p', 5}, {'q', 5}, {'r', 5}, {'s', 5}})
	check(7, reflect.DeepEqual(sortedLengths(codes), []int{2, 2, 2, 2}),
		fmt.Sprintf("four equal frequencies give four 2-bit codes | Got: %v", codes))

	check(8, reflect.DeepEqual(mustCodes(frequencies), mustCodes(append([]CharFreq{}, frequencies...))),
		"the same input always gives the same codes")

	if _, err := HuffmanCodes([]CharFreq{{'a', 0}}); err != nil {
		check(9, errors.Is(err, ErrNonPositiveFrequency), "non-positive frequency returns an error")
	} else {
		check(9, false, "zero frequency | Expected: error")
	}

	rng := rand.New(rand.NewSource(91))
	var bad [][]CharFreq
	for round := 0; round < 300; round++ {
		var freqs []CharFreq
		size := 2 + rng.Intn(8)
		for i := 0; i < size; i++ {
			freqs = append(freqs, CharFreq{rune('a' + i), 1 + rng.Intn(30)})
		}
		randomCodes := mustCodes(freqs)
		sameKeys := len(randomCodes) == len(freqs)
		for _, f := range freqs {
			if _, ok := randomCodes[f.Ch]; !ok {
				sameKeys = false
			}
		}
		if totalCost(freqs, randomCodes) != OptimalCost(freqs) || !prefixFree(randomCodes) || !sameKeys {
			bad = append(bad, freqs)
		}
	}
	badDesc := "[]"
	if len(bad) > 0 {
		badDesc = fmt.Sprint(bad[0])
	}
	check(10, len(bad) == 0, "300 seeded random alphabets: prefix-free codes with the minimum possible total "+
		"length | Bad: "+badDesc)

	// Go port: decode/encode error handling via returned sentinel errors.
	_, decodeErr := Decode("0", map[rune]string{'a': "00", 'b': "01"})
	decodeFails := errors.Is(decodeErr, ErrIncompleteBits)
	_, encodeErr := Encode("z", mustCodes(frequencies))
	encodeFails := errors.Is(encodeErr, ErrNoCode)
	check(11, decodeFails && encodeFails,
		"bits ending mid-code return ErrIncompleteBits; an unknown character returns ErrNoCode")

	if failures > 0 {
		os.Exit(1)
	}
}
