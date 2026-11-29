//go:build ignore

/*
 * This problem was asked by Triplebyte.
 *
 * Implement a data structure which carries out the following operations
 * without resizing the underlying array:
 *
 * add(value): Add a value to the set of values.
 * check(value): Check whether a value is in the set.
 * The check method may return occasional false positives (in other words,
 * incorrectly identifying an element as part of the set), but should always
 * correctly identify a true element.
 */

package main

import (
	"crypto/sha256"
	"encoding/binary"
	"errors"
	"fmt"
	"math"
	"math/bits"
	"math/rand"
	"os"
)

// BloomFilter is a fixed array of numBits bits and numHashes hash functions. Add sets the bit at each of the
// value's hash positions; Check answers true only if ALL of those bits are set. A value that was added always
// finds its own bits set, so there are never false negatives; a value that was not added may happen to find
// every one of its bits set by other values, which is the allowed occasional false positive. The array never
// grows, and the memory is the same however many values are added (the false-positive rate simply rises as it
// fills).
//
// The k positions come from ONE strong hash split into two numbers (double hashing:
// position_i = h1 + i * h2 mod m). SHA-256 (truncated to 16 bytes) is used because the identity of arbitrary
// objects need not be stable between runs, which would make behaviour differ between runs. (The Python original
// uses blake2b, so the exact bit positions differ.)
//
// Values are keyed by their dynamic type and string form, so 1, 1.0, "1" and []int{1} are four different
// values. Anything with a stable %v formatting (numbers, strings, slices of them, ...) works.
//
// Add / Check: O(numHashes) time, O(1) extra space.
type BloomFilter struct {
	numBits   int
	numHashes int
	bits      []byte
	count     int // number of Add() calls
}

// ErrInvalidArgument is returned for invalid sizes (Java: IllegalArgumentException).
var ErrInvalidArgument = errors.New("invalid argument")

// NewBloomFilter creates a filter with numBits bits and numHashes hash functions.
func NewBloomFilter(numBits, numHashes int) (*BloomFilter, error) {
	if numBits < 1 || numHashes < 1 {
		return nil, fmt.Errorf("%w: numBits and numHashes must be at least 1", ErrInvalidArgument)
	}
	return &BloomFilter{
		numBits:   numBits,
		numHashes: numHashes,
		bits:      make([]byte, (int64(numBits)+7)/8),
	}, nil
}

// ForCapacity sizes the filter with the standard formulas: m = -n ln p / (ln 2)^2 bits, k = (m / n) ln 2 hashes.
func ForCapacity(expectedItems int, falsePositiveRate float64) (*BloomFilter, error) {
	if expectedItems < 1 || !(0 < falsePositiveRate && falsePositiveRate < 1) {
		return nil, fmt.Errorf("%w: need expectedItems >= 1 and 0 < falsePositiveRate < 1", ErrInvalidArgument)
	}
	ln2 := math.Log(2)
	bitCount := int64(math.Ceil(-float64(expectedItems) * math.Log(falsePositiveRate) / (ln2 * ln2)))
	if bitCount > math.MaxInt32-8 {
		return nil, fmt.Errorf("%w: filter would be too large", ErrInvalidArgument)
	}
	// RoundToEven rounds halves to even, like Python's round() and Java's Math.rint.
	hashes := max(int64(1), int64(math.RoundToEven(float64(bitCount)/float64(expectedItems)*ln2)))
	return NewBloomFilter(int(bitCount), int(min(hashes, math.MaxInt32)))
}

// NumBits is the size of the bit array.
func (b *BloomFilter) NumBits() int { return b.numBits }

// NumHashes is the number of hash positions per value.
func (b *BloomFilter) NumHashes() int { return b.numHashes }

// Count is the number of Add() calls so far.
func (b *BloomFilter) Count() int { return b.count }

func (b *BloomFilter) positions(value any) []int {
	key := fmt.Sprintf("%T:%v", value, value)
	digest := sha256.Sum256([]byte(key))
	first := binary.BigEndian.Uint64(digest[0:8])
	step := binary.BigEndian.Uint64(digest[8:16])
	step |= 1 // odd, so it never gets stuck on a short cycle
	m := uint64(b.numBits)
	firstMod := first % m
	stepMod := step % m
	result := make([]int, b.numHashes)
	for i := 0; i < b.numHashes; i++ {
		result[i] = int((firstMod + (uint64(i)%m)*stepMod) % m) // both factors < 2^31, so no overflow
	}
	return result
}

// Add adds a value to the set.
func (b *BloomFilter) Add(value any) {
	for _, position := range b.positions(value) {
		b.bits[position>>3] |= byte(1 << (position & 7))
	}
	b.count++
}

// Check returns true if the value may be in the set (never a false negative); false if it is definitely not.
func (b *BloomFilter) Check(value any) bool {
	for _, position := range b.positions(value) {
		if (b.bits[position>>3]>>(position&7))&1 == 0 {
			return false
		}
	}
	return true
}

// Contains is the same as Check, the counterpart of Python's `in` operator.
func (b *BloomFilter) Contains(value any) bool {
	return b.Check(value)
}

// ExpectedFalsePositiveRate is the theoretical chance that a value NOT in the set is reported present, given
// what was added so far.
func (b *BloomFilter) ExpectedFalsePositiveRate() float64 {
	return math.Pow(1-math.Exp(-float64(b.numHashes)*float64(b.count)/float64(b.numBits)), float64(b.numHashes))
}

// BitsSet is the number of bits currently set.
func (b *BloomFilter) BitsSet() int {
	total := 0
	for _, x := range b.bits {
		total += bits.OnesCount8(x)
	}
	return total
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

// mustFilter builds a filter from sizes that are known to be valid.
func mustFilter(numBits, numHashes int) *BloomFilter {
	f, err := NewBloomFilter(numBits, numHashes)
	if err != nil {
		panic(err)
	}
	return f
}

func main() {
	empty := mustFilter(1024, 4)
	anyPresent := false
	for v := 0; v < 1000; v++ {
		anyPresent = empty.Check(v) || anyPresent
	}
	check(1, !anyPresent && empty.BitsSet() == 0, "a new filter reports nothing as present")

	bloom := mustFilter(256, 3)
	for _, word := range []string{"apple", "banana", "cherry"} {
		bloom.Add(word)
	}
	check(2, bloom.Contains("apple") && bloom.Contains("banana") && bloom.Contains("cherry"),
		"values that were added are found")

	check(3, !bloom.Check("durian"), "a value that was not added is (here) correctly absent")

	bloom = mustFilter(2048, 3)
	bloom.Add(1)
	check(4, bloom.Check(1) && !bloom.Check("1") && !bloom.Check(1.0) && !bloom.Check([]int{1}),
		`1, "1", 1.0 and [1] are different values`)

	rng := rand.New(rand.NewSource(118))
	bloom = mustFilter(4096, 4)
	items := []string{}
	for i := 0; i < 5000; i++ {
		items = append(items, fmt.Sprintf("user-%d", rng.Int63()&((int64(1)<<40)-1)))
	}
	for _, item := range items {
		bloom.Add(item)
	}
	missed := []string{}
	for _, item := range items {
		if !bloom.Check(item) {
			missed = append(missed, item)
		}
	}
	check(5, len(missed) == 0,
		fmt.Sprintf("no false negatives, even when the filter is badly overfilled (5000 values in 4096 bits) | Missed: %v",
			missed[:min(2, len(missed))]))

	bloom = mustFilter(64, 3)
	storage := bloom.bits
	size := len(bloom.bits)
	for i := 0; i < 10_000; i++ {
		bloom.Add(i)
	}
	check(6, &bloom.bits[0] == &storage[0] && len(bloom.bits) == size && size == 8,
		fmt.Sprintf("the underlying array is never resized or replaced (%d bytes before and after 10000 adds)", size))

	allYes := true
	for i := 2000; i < 3000; i++ {
		allYes = bloom.Check(i) && allYes
	}
	check(7, allYes && bloom.Check("never added"),
		"a saturated filter says yes to everything: false positives are the price of the fixed size")

	bloom, _ = ForCapacity(1000, 0.01)
	members := []string{}
	for i := 0; i < 1000; i++ {
		members = append(members, fmt.Sprintf("member-%d", i))
	}
	for _, member := range members {
		bloom.Add(member)
	}
	strangers := 20_000
	falsePositives := 0
	for i := 0; i < strangers; i++ {
		if bloom.Check(fmt.Sprintf("stranger-%d", i)) {
			falsePositives++
		}
	}
	measured := float64(falsePositives) / float64(strangers)
	predicted := bloom.ExpectedFalsePositiveRate()
	allMembers := true
	for _, member := range members {
		allMembers = bloom.Check(member) && allMembers
	}
	ok := allMembers && measured < 0.02 && math.Abs(measured-predicted) < 0.01
	check(8, ok, fmt.Sprintf("sized for 1000 values at 1%%: %d bits, %d hashes; measured false-positive rate %.4f vs predicted %.4f",
		bloom.NumBits(), bloom.NumHashes(), measured, predicted))

	first := mustFilter(500, 3)
	second := mustFilter(500, 3)
	for v := 0; v < 50; v++ {
		first.Add(v)
		second.Add(v)
	}
	check(9, string(first.bits) == string(second.bits),
		"the same adds give the same bits in every run (hashing is not randomised)")

	errs := []string{}
	badSizes := [][2]int{{0, 3}, {10, 0}}
	for _, sizes := range badSizes {
		if _, err := NewBloomFilter(sizes[0], sizes[1]); err == nil {
			errs = append(errs, fmt.Sprint(sizes))
		}
	}
	badItems := []int{0, 10, 10}
	badRates := []float64{0.01, 0, 1}
	for i := range badItems {
		if _, err := ForCapacity(badItems[i], badRates[i]); err == nil {
			errs = append(errs, fmt.Sprintf("(%d, %v)", badItems[i], badRates[i]))
		}
	}
	if _, err := ForCapacity(10, math.NaN()); err == nil {
		errs = append(errs, "NaN rate")
	}
	check(10, len(errs) == 0, fmt.Sprintf("invalid sizes return an error (IllegalArgumentException) | Accepted: %v", errs))

	if failures > 0 {
		os.Exit(1)
	}
}
